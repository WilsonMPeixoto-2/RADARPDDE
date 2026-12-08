-- Read-only diagnostic. No institutional rows, SQL bodies or credentials are returned.
-- This is evidence collection, not an approval to apply or repair migrations.
-- Execute as ONE prepared statement with CLI --read-only and bounded PGOPTIONS.
-- psql callers must establish their own READ ONLY transaction and timeouts.

with
migration_history as (
    select version, name,
           cardinality(statements) as statement_count,
           octet_length(coalesce(array_to_string(statements, E'\n'), '')) as sql_bytes,
           md5(coalesce(array_to_string(statements, E'\n'), '')) as statements_md5,
           case when version in ('20261203193122', '20261203194118', '20261205013707') then
             (select coalesce(jsonb_agg(jsonb_build_object(
                 'ordinal', item.ordinal,
                 'bytes', octet_length(item.sql),
                 'md5', md5(item.sql),
                 'first_keyword', upper(substring(
                     regexp_replace(item.sql, '/\*.*?\*/|--[^\r\n]*', '', 'gs') from '[A-Za-z]+')),
                 'contains_data_or_executable_block_keyword', item.sql ~* '\m(insert|update|delete|copy|do|execute|call)\M',
                 'contains_credential_marker', item.sql ~* '(sb_secret_|service_role_key|database_password|db_password|password\s*=|eyJ[A-Za-z0-9_-]+\.)'
             ) order by item.ordinal), '[]'::jsonb)
              from unnest(statements) with ordinality as item(sql, ordinal))
           else null end as recovery_screening
      from supabase_migrations.schema_migrations
),
relations as (
    select c.oid, n.nspname as schema_name, c.relname as relation_name,
           c.relkind::text as kind, c.relrowsecurity as rls_enabled,
           c.relforcerowsecurity as rls_forced,
           pg_get_userbyid(c.relowner) as owner,
           coalesce((select jsonb_agg(jsonb_build_object(
               'grantor', pg_get_userbyid(a.grantor),
               'grantee', case when a.grantee = 0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end,
               'privilege', a.privilege_type, 'grantable', a.is_grantable
           ) order by a.grantor::regrole::text, a.grantee::regrole::text, a.privilege_type, a.is_grantable)
           from aclexplode(coalesce(c.relacl, acldefault(case when c.relkind = 'S' then 's'::"char" else 'r'::"char" end, c.relowner))) a), '[]'::jsonb) as privileges
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
     where n.nspname in ('public', 'radar_private') and c.relkind in ('r','p','v','m','S','f')
),
columns as (
    select n.nspname as schema_name, c.relname as relation_name, a.attnum as position,
           a.attname as column_name, format_type(a.atttypid,a.atttypmod) as type,
           a.attnotnull as not_null, a.attidentity::text as identity,
           a.attgenerated::text as generated,
           md5(coalesce(pg_get_expr(d.adbin,d.adrelid),'')) as default_md5
      from pg_attribute a join pg_class c on c.oid=a.attrelid
      join pg_namespace n on n.oid=c.relnamespace
      left join pg_attrdef d on d.adrelid=a.attrelid and d.adnum=a.attnum
     where n.nspname in ('public','radar_private') and a.attnum>0 and not a.attisdropped
       and c.relkind in ('r','p','v','m','f')
),
constraints as (
    select n.nspname as schema_name, c.relname as relation_name, x.conname as name,
           x.contype::text as type, x.convalidated as validated,
           x.condeferrable as deferrable, x.condeferred as initially_deferred,
           md5(pg_get_constraintdef(x.oid,true)) as definition_md5
      from pg_constraint x join pg_class c on c.oid=x.conrelid
      join pg_namespace n on n.oid=c.relnamespace
     where n.nspname in ('public','radar_private')
),
indexes as (
    select n.nspname as schema_name, c.relname as relation_name, i.relname as name,
           x.indisvalid as valid, x.indisready as ready,
           md5(pg_get_indexdef(x.indexrelid)) as definition_md5
      from pg_index x join pg_class c on c.oid=x.indrelid
      join pg_class i on i.oid=x.indexrelid join pg_namespace n on n.oid=c.relnamespace
     where n.nspname in ('public','radar_private')
),
triggers as (
    select n.nspname as schema_name,c.relname as relation_name,t.tgname as name,
           t.tgenabled::text as enabled, md5(pg_get_triggerdef(t.oid,true)) as definition_md5
      from pg_trigger t join pg_class c on c.oid=t.tgrelid
      join pg_namespace n on n.oid=c.relnamespace
     where n.nspname in ('public','radar_private') and not t.tgisinternal
),
functions as (
    select n.nspname as schema_name,p.proname as name,
           pg_get_function_identity_arguments(p.oid) as identity_arguments,
           p.prosecdef as security_definer, pg_get_userbyid(p.proowner) as owner,
           md5(pg_get_functiondef(p.oid)) as definition_md5,
           coalesce((select jsonb_agg(jsonb_build_object(
               'grantor', pg_get_userbyid(a.grantor),
               'grantee', case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end,
               'privilege', a.privilege_type, 'grantable', a.is_grantable
           ) order by a.grantor::regrole::text,a.grantee::regrole::text,a.privilege_type,a.is_grantable)
           from aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a),'[]'::jsonb) as privileges
      from pg_proc p join pg_namespace n on n.oid=p.pronamespace
     where n.nspname in ('public','radar_private') and p.prokind in ('f','p')
),
policies as (
    select schemaname as schema_name,tablename as relation_name,policyname as name,
           permissive,roles,cmd,md5(coalesce(qual,'')) as using_md5,
           md5(coalesce(with_check,'')) as with_check_md5
      from pg_policies where schemaname in ('public','radar_private')
),
schemas as (
    select n.nspname as name,pg_get_userbyid(n.nspowner) as owner,
           coalesce((select jsonb_agg(jsonb_build_object(
               'grantor', pg_get_userbyid(a.grantor),
               'grantee', case when a.grantee=0 then 'PUBLIC' else pg_get_userbyid(a.grantee) end,
               'privilege', a.privilege_type, 'grantable', a.is_grantable
           ) order by a.grantor::regrole::text,a.grantee::regrole::text,a.privilege_type,a.is_grantable)
           from aclexplode(coalesce(n.nspacl,acldefault('n',n.nspowner))) a),'[]'::jsonb) as privileges
      from pg_namespace n where n.nspname in ('public','radar_private')
)
select jsonb_build_object(
    'schema_version',1,
    'observed_at',clock_timestamp(),
    'transaction_read_only',current_setting('transaction_read_only'),
    'server_version',current_setting('server_version'),
    'migrations',coalesce((select jsonb_agg(to_jsonb(h) order by h.version) from migration_history h),'[]'::jsonb),
    'schemas',coalesce((select jsonb_agg(to_jsonb(s) order by s.name) from schemas s),'[]'::jsonb),
    'relations',coalesce((select jsonb_agg(to_jsonb(r)-'oid' order by r.schema_name,r.relation_name) from relations r),'[]'::jsonb),
    'columns',coalesce((select jsonb_agg(to_jsonb(c) order by c.schema_name,c.relation_name,c.position) from columns c),'[]'::jsonb),
    'constraints',coalesce((select jsonb_agg(to_jsonb(c) order by c.schema_name,c.relation_name,c.name) from constraints c),'[]'::jsonb),
    'indexes',coalesce((select jsonb_agg(to_jsonb(i) order by i.schema_name,i.relation_name,i.name) from indexes i),'[]'::jsonb),
    'triggers',coalesce((select jsonb_agg(to_jsonb(t) order by t.schema_name,t.relation_name,t.name) from triggers t),'[]'::jsonb),
    'functions',coalesce((select jsonb_agg(to_jsonb(f) order by f.schema_name,f.name,f.identity_arguments) from functions f),'[]'::jsonb),
    'policies',coalesce((select jsonb_agg(to_jsonb(p) order by p.schema_name,p.relation_name,p.name) from policies p),'[]'::jsonb)
) as integrity_metadata;
