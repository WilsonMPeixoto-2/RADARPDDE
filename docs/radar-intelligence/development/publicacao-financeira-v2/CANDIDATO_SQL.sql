-- CANDIDATO ISOLADO: não executar no banco institucional sem revisão.
-- Publicação observada após commit, sem reescrever timestamps antigos.
begin;
create table radar_private.pdde_financial_batches (
 batch_id text primary key check(batch_id ~ '^[a-zA-Z0-9._:-]{1,160}$'),
 expected_sha256 text not null check(expected_sha256 ~ '^[a-f0-9]{64}$'),
 opened_xid text not null,
 opened_at timestamptz not null
);
create table radar_private.pdde_financial_batch_seals (
 batch_id text primary key references radar_private.pdde_financial_batches(batch_id),
 manifest_sha256 text not null check(manifest_sha256 ~ '^[a-f0-9]{64}$'),
 manifest_counts jsonb not null,
 sealed_at timestamptz not null
);
create table radar_private.pdde_financial_publications (
 batch_id text primary key references radar_private.pdde_financial_batches(batch_id),
 manifest_sha256 text not null check(manifest_sha256 ~ '^[a-f0-9]{64}$'),
 manifest_counts jsonb not null,
 available_by timestamptz not null
);
do $$
declare t text;
begin
 foreach t in array array['pdde_financial_batches','pdde_financial_batch_seals','pdde_financial_publications'] loop
   execute format('alter table radar_private.%I enable row level security',t);
   execute format('revoke all on radar_private.%I from public, anon, authenticated, service_role',t);
   execute format('create trigger immutable_batch before update or delete on radar_private.%I for each row execute function radar_private.pdde_financial_reject_mutation()',t);
   execute format('create trigger no_batch_truncate before truncate on radar_private.%I for each statement execute function radar_private.pdde_financial_reject_mutation()',t);
 end loop;
 foreach t in array array['pdde_financial_sources','pdde_financial_accounts','pdde_financial_statement_revisions','pdde_financial_movement_revisions','pdde_financial_invoice_allocations'] loop
   -- Somente adição nullable aos registros anteriores, sem UPDATE/backfill.
   execute format('alter table radar_private.%I add column batch_id text references radar_private.pdde_financial_batches(batch_id)',t);
   execute format('create index %I on radar_private.%I(batch_id) where batch_id is not null',t||'_batch_idx',t);
 end loop;
end $$;

create function radar_private.pdde_financial_batch_inventory(p_batch text)
returns jsonb language sql stable security invoker set search_path=pg_catalog,radar_private as $$
 with rows as (
 select 'sources' typ, to_jsonb(t)-array['recorded_at','batch_id'] obj from radar_private.pdde_financial_sources t where batch_id=p_batch
 union all select 'accounts',to_jsonb(t)-array['recorded_at','batch_id'] from radar_private.pdde_financial_accounts t where batch_id=p_batch
 union all select 'statements',to_jsonb(t)-array['recorded_at','batch_id'] from radar_private.pdde_financial_statement_revisions t where batch_id=p_batch
 union all select 'movements',to_jsonb(t)-array['recorded_at','batch_id'] from radar_private.pdde_financial_movement_revisions t where batch_id=p_batch
 union all select 'allocations',to_jsonb(t)-'batch_id' from radar_private.pdde_financial_invoice_allocations t where batch_id=p_batch
 ), kinds as (select unnest(array['sources','accounts','statements','movements','allocations']) typ),
 grouped as (
 select k.typ,count(r.obj) n,coalesce(jsonb_agg(r.obj order by r.obj::text collate "C") filter(where r.obj is not null),'[]'::jsonb) payload
 from kinds k left join rows r using(typ) group by k.typ
 ), result as (
 select jsonb_object_agg(typ,n) counts,jsonb_object_agg(typ,payload) manifest,sum(n) total from grouped
 ) select jsonb_build_object('counts',counts,'sha256',encode(sha256(convert_to(manifest::text,'UTF8')),'hex'),'total',total)
 from result
$$;

-- Prévia somente leitura do manifesto tipado. Campos desconhecidos ou
-- carimbos impostos pelo banco são rejeitados em vez de desaparecerem.
create function radar_private.pdde_financial_manifest_preview(p_manifest jsonb)
returns jsonb language plpgsql stable security invoker set search_path=pg_catalog,radar_private as $$
declare k text; tbl text; keys text[]; obj jsonb; payload jsonb:='{}'::jsonb; counts jsonb:='{}'::jsonb; n bigint; total bigint:=0;
begin
 if jsonb_typeof(p_manifest) is distinct from 'object' or
    (select array_agg(x order by x) from jsonb_object_keys(p_manifest) x)
       is distinct from array['accounts','allocations','movements','sources','statements']::text[] then
   raise exception using errcode='23514',message='FINANCIAL_MANIFEST_INVALID_SHAPE';
 end if;
 for k,tbl in select * from (values
    ('sources','pdde_financial_sources'),('accounts','pdde_financial_accounts'),
    ('statements','pdde_financial_statement_revisions'),('movements','pdde_financial_movement_revisions'),
    ('allocations','pdde_financial_invoice_allocations')) s loop
   if jsonb_typeof(p_manifest->k) is distinct from 'array' then
     raise exception using errcode='23514',message='FINANCIAL_MANIFEST_INVALID_ARRAY';
   end if;
   select array_agg(a.attname::text) into keys from pg_attribute a
    join pg_class c on c.oid=a.attrelid join pg_namespace ns on ns.oid=c.relnamespace
    where ns.nspname='radar_private' and c.relname=tbl and a.attnum>0 and not a.attisdropped
      and a.attname not in ('recorded_at','batch_id');
   -- Primeiro tipo, depois chaves: não chamar jsonb_object_keys em escalares.
   if exists(select 1 from jsonb_array_elements(p_manifest->k) x where jsonb_typeof(x) is distinct from 'object') then
     raise exception using errcode='23514',message='FINANCIAL_MANIFEST_INVALID_ROW';
   end if;
   if exists(select 1 from jsonb_array_elements(p_manifest->k) x cross join lateral jsonb_object_keys(x) a(key)
     where not (a.key=any(keys))) then
     raise exception using errcode='23514',message='FINANCIAL_MANIFEST_UNKNOWN_FIELD';
   end if;
   execute format('select coalesce(jsonb_agg(v order by v::text collate "C"),''[]''::jsonb),count(*) from (select to_jsonb(r)-array[''recorded_at'',''batch_id''] v from jsonb_populate_recordset(null::radar_private.%I,$1) r) a',tbl)
     into obj,n using p_manifest->k;
   payload:=payload||jsonb_build_object(k,obj);counts:=counts||jsonb_build_object(k,n);total:=total+n;
 end loop;
 return jsonb_build_object('counts',counts,'sha256',encode(sha256(convert_to(payload::text,'UTF8')),'hex'),'total',total);
end $$;

create function radar_private.pdde_financial_open_batch() returns trigger
language plpgsql set search_path=pg_catalog as $$
begin
 new.opened_xid:=pg_current_xact_id()::text;
 new.opened_at:=clock_timestamp();
 return new;
end $$;
create trigger open_batch before insert on radar_private.pdde_financial_batches
 for each row execute function radar_private.pdde_financial_open_batch();

-- Um lote errado ou vazio nunca deixa chaves bloqueadas. O fechamento
-- verifica o manifesto e impede novos membros ANTES de permitir o commit.
-- O constraint não pode ser contornado adiantando SET CONSTRAINTS.
create function radar_private.pdde_financial_seal_batch() returns trigger
language plpgsql set search_path=pg_catalog,radar_private as $$
declare b radar_private.pdde_financial_batches%rowtype; v jsonb;
begin
 select * into strict b from radar_private.pdde_financial_batches where batch_id=new.batch_id;
 if b.opened_xid is distinct from pg_current_xact_id()::text then
   raise exception using errcode='23514',message='FINANCIAL_BATCH_SEAL_REQUIRES_OPEN_TRANSACTION';
 end if;
 v:=radar_private.pdde_financial_batch_inventory(new.batch_id);
 if (v->>'total')::bigint=0 or v->>'sha256'<>b.expected_sha256 then
   raise exception using errcode='23514',message='FINANCIAL_BATCH_MANIFEST_MISMATCH';
 end if;
 new.manifest_sha256:=v->>'sha256';
 new.manifest_counts:=v->'counts';
 new.sealed_at:=clock_timestamp();
 return new;
end $$;
create trigger seal_batch before insert on radar_private.pdde_financial_batch_seals
 for each row execute function radar_private.pdde_financial_seal_batch();

create function radar_private.pdde_financial_assert_batch_inventory() returns trigger
language plpgsql set search_path=pg_catalog,radar_private as $$
begin
 if not exists(select 1 from radar_private.pdde_financial_batch_seals s
   where s.batch_id=new.batch_id and s.manifest_sha256=new.expected_sha256) then
   raise exception using errcode='23514',message='FINANCIAL_BATCH_NOT_SEALED';
 end if;
 return new;
end $$;
create constraint trigger assert_batch_inventory after insert on radar_private.pdde_financial_batches
 deferrable initially deferred for each row execute function radar_private.pdde_financial_assert_batch_inventory();

create function radar_private.pdde_financial_dependency_ready(p_other text,p_current text)
returns boolean language sql stable security invoker set search_path=pg_catalog,radar_private as $$
 select p_other is null or p_other=p_current or exists(select 1 from radar_private.pdde_financial_publications p where p.batch_id=p_other)
$$;

-- Impedir adicionar linhas em lote já gravado, agrupar por source_key ou
-- "publicar" uma revisão antes da predecessora. Reusar apenas chaves de
-- evidência e contas legadas ou de lote já publicado.
create function radar_private.pdde_financial_guard_batch() returns trigger
language plpgsql set search_path=pg_catalog,radar_private as $$
declare v_xid text; prior text; dep text;
begin
 if new.batch_id is null then
   raise exception using errcode='23514',message='FINANCIAL_BATCH_REQUIRED';
 end if;
 select opened_xid into v_xid from radar_private.pdde_financial_batches b where b.batch_id=new.batch_id;
 if v_xid is distinct from pg_current_xact_id()::text then
   raise exception using errcode='23514',message='FINANCIAL_BATCH_NOT_OPEN_IN_TRANSACTION';
 end if;
 if exists(select 1 from radar_private.pdde_financial_batch_seals s where s.batch_id=new.batch_id) then
   raise exception using errcode='23514',message='FINANCIAL_BATCH_ALREADY_SEALED';
 end if;
 if tg_table_name='pdde_financial_sources' then
   if not exists(select 1 from radar_private.pdde_evidence_runs r
     where r.run_id=new.evidence_run_id and r.recorded_at<transaction_timestamp()) then
     raise exception using errcode='23514',message='FINANCIAL_BATCH_SOURCE_RUN_MUST_PREEXIST';
   end if;
 else
   select s.batch_id into strict dep from radar_private.pdde_financial_sources s where (s.school_id,s.source_key)=(new.school_id,new.source_key);
   if not radar_private.pdde_financial_dependency_ready(dep,new.batch_id) then
     raise exception using errcode='23514',message='FINANCIAL_BATCH_SOURCE_UNPUBLISHED';
   end if;
 end if;
 if tg_table_name in ('pdde_financial_statement_revisions','pdde_financial_movement_revisions','pdde_financial_invoice_allocations') then
   select a.batch_id into strict dep from radar_private.pdde_financial_accounts a where (a.school_id,a.account_key)=(new.school_id,new.account_key);
   if not radar_private.pdde_financial_dependency_ready(dep,new.batch_id) then
     raise exception using errcode='23514',message='FINANCIAL_BATCH_ACCOUNT_UNPUBLISHED';
   end if;
 end if;
 if tg_table_name='pdde_financial_statement_revisions' then
   -- Mesmo lock serializador da regra de revisão existente; reentrante.
   perform pg_advisory_xact_lock(hashtextextended('pdde.statement:'||new.school_id||':'||new.account_key||':'||new.period_start||':'||new.period_end,0));
   select s.batch_id into prior from radar_private.pdde_financial_statement_revisions s
   where (s.school_id,s.account_key,s.period_start,s.period_end)=(new.school_id,new.account_key,new.period_start,new.period_end)
   order by revision desc limit 1;
 elsif tg_table_name='pdde_financial_movement_revisions' then
   perform pg_advisory_xact_lock(hashtextextended('pdde.movement:'||new.school_id||':'||new.account_key||':'||new.movement_key,0));
   select m.batch_id into prior from radar_private.pdde_financial_movement_revisions m
   where (m.school_id,m.account_key,m.movement_key)=(new.school_id,new.account_key,new.movement_key)
   order by revision desc limit 1;
 elsif tg_table_name='pdde_financial_invoice_allocations' then
   select m.batch_id into strict dep from radar_private.pdde_financial_movement_revisions m
   where (m.school_id,m.account_key,m.movement_key,m.revision)=(new.school_id,new.account_key,new.movement_key,new.movement_revision);
   if dep is distinct from new.batch_id then
     raise exception using errcode='23514',message='FINANCIAL_BATCH_ALLOCATION_CROSS_BATCH';
   end if;
 end if;
 if tg_table_name in ('pdde_financial_statement_revisions','pdde_financial_movement_revisions')
    and not radar_private.pdde_financial_dependency_ready(prior,new.batch_id) then
   raise exception using errcode='23514',message='FINANCIAL_BATCH_PREDECESSOR_UNPUBLISHED';
 end if;
 return new;
end $$;

do $$
declare t text;
begin
 foreach t in array array['pdde_financial_sources','pdde_financial_accounts','pdde_financial_statement_revisions','pdde_financial_movement_revisions','pdde_financial_invoice_allocations'] loop
   execute format('create trigger aa_financial_batch_guard before insert on radar_private.%I for each row execute function radar_private.pdde_financial_guard_batch()',t);
 end loop;
end $$;

-- Confirmação independente: só um segundo transaction ID consegue
-- atestar uma leitura do lote já persistido. Carimbo = limite superior
-- observado da disponibilidade do conteúdo, não instante de commit.
create function radar_private.pdde_financial_observe_publication() returns trigger
language plpgsql set search_path=pg_catalog,radar_private as $$
declare b radar_private.pdde_financial_batches%rowtype; v jsonb;
begin
 select * into strict b from radar_private.pdde_financial_batches where batch_id=new.batch_id;
 if b.opened_xid=pg_current_xact_id()::text then
   raise exception using errcode='23514',message='FINANCIAL_PUBLICATION_REQUIRES_LATER_TRANSACTION';
 end if;
 v:=radar_private.pdde_financial_batch_inventory(new.batch_id);
 if (v->>'total')::bigint=0 or v->>'sha256'<>b.expected_sha256 or not exists(
   select 1 from radar_private.pdde_financial_batch_seals s where s.batch_id=b.batch_id
   and s.manifest_sha256=v->>'sha256' and s.manifest_counts=v->'counts') then
   raise exception using errcode='23514',message='FINANCIAL_PUBLICATION_MANIFEST_MISMATCH';
 end if;
 new.manifest_sha256:=v->>'sha256';
 new.manifest_counts:=v->'counts';
 new.available_by:=clock_timestamp();
 return new;
end $$;
create trigger observe_publication before insert on radar_private.pdde_financial_publications
 for each row execute function radar_private.pdde_financial_observe_publication();

create function radar_private.pdde_financial_visible(p_batch text,p_recorded timestamptz,p_cut timestamptz)
returns boolean language sql stable security invoker set search_path=pg_catalog,radar_private as $$
 select coalesce(p_recorded<=p_cut and (p_batch is null or exists(
 select 1 from radar_private.pdde_financial_publications p where p.batch_id=p_batch and p.available_by<=p_cut)),false)
$$;
create function radar_private.pdde_financial_available_by(p_batch text)
returns timestamptz language sql stable security invoker set search_path=pg_catalog,radar_private as $$
 select available_by from radar_private.pdde_financial_publications where batch_id=p_batch
$$;

revoke all on function radar_private.pdde_financial_batch_inventory(text),radar_private.pdde_financial_manifest_preview(jsonb),radar_private.pdde_financial_open_batch(),
radar_private.pdde_financial_assert_batch_inventory(),radar_private.pdde_financial_seal_batch(),radar_private.pdde_financial_dependency_ready(text,text),
radar_private.pdde_financial_guard_batch(),radar_private.pdde_financial_observe_publication(),
radar_private.pdde_financial_visible(text,timestamptz,timestamptz),radar_private.pdde_financial_available_by(text) from public,anon,authenticated,service_role;

create or replace function radar_private.pdde_financial_period(
  p_school_id text, p_account_key text, p_start date, p_end date, p_cut timestamptz
) returns jsonb language sql stable security invoker set search_path=pg_catalog,radar_private as $$
with account as (
  select a.account_key,a.batch_id from radar_private.pdde_financial_accounts a
    where (a.school_id,a.account_key)=(p_school_id,p_account_key) and radar_private.pdde_financial_visible(a.batch_id,a.recorded_at,p_cut)
      and p_end>=p_start and p_cut is not null
), statement as (
  select s.* from radar_private.pdde_financial_statement_revisions s
  join account a on a.account_key=s.account_key
  where (s.school_id,s.period_start,s.period_end)=(p_school_id,p_start,p_end) and radar_private.pdde_financial_visible(s.batch_id,s.recorded_at,p_cut)
  order by s.revision desc limit 1
), latest as (
  select distinct on(m.movement_key) m.*
  from radar_private.pdde_financial_movement_revisions m join account a on a.account_key=m.account_key
  where m.school_id=p_school_id and radar_private.pdde_financial_visible(m.batch_id,m.recorded_at,p_cut)
  order by m.movement_key,m.revision desc
), movements as (
  select * from latest where state='observado' and effective_on between p_start and p_end
), amounts as (
  select count(*) n, sum(amount_cents) net,
    count(*) filter(where kind in ('nao_identificado','outro')) unknowns
  from movements
), assessed as (
  select a.*,s.revision statement_revision,s.source_key,s.source_locator,s.observed_on,s.recorded_at,
    s.opening_cents,s.closing_cents,s.reported_movement_count,s.coverage,
    case
      when s.revision is null then 'sem_extrato_periodo_exato'
      when s.coverage<>'integral' then 'cobertura_parcial'
      when s.reported_movement_count<>a.n then 'quantidade_divergente'
      when s.opening_cents is null or s.closing_cents is null then 'saldo_sem_prova'
      when s.opening_cents::numeric+coalesce(a.net,0)<>s.closing_cents::numeric then 'saldo_divergente'
      else 'aritmetica_confere'
    end reconciliation
  from amounts a left join statement s on true
), by_kind as (
  select k.kind,sum(m.amount_cents) total_observed
  from unnest(array['repasse','rendimento','juros_credito','juros_debito','deposito','ressarcimento',
     'pagamento','tarifa','devolucao','transferencia_interna','aplicacao','resgate','estorno','outro','nao_identificado']) k(kind)
  left join movements m on m.kind=k.kind
  group by k.kind
)
select case when not exists(select 1 from account) then null else jsonb_build_object(
  'school_id',p_school_id,'account_key',p_account_key,'period_start',p_start,'period_end',p_end,'cut',p_cut,
  'account_publication',(select jsonb_build_object('batch_id',c.batch_id,'available_by',radar_private.pdde_financial_available_by(c.batch_id)) from account c),
  'statement',(select (to_jsonb(s)-'school_id'-'account_key')||jsonb_build_object('available_by',radar_private.pdde_financial_available_by(s.batch_id),'source',to_jsonb(f)-'school_id')
    from statement s join radar_private.pdde_financial_sources f
    on (f.school_id,f.source_key)=(s.school_id,s.source_key)),
  'reconciliation',a.reconciliation,'observed_movements',a.n,'unclassified_movements',a.unknowns,
  'observed_net_cents',a.net,
  'reconciled_net_cents',case when a.reconciliation='aritmetica_confere' then coalesce(a.net,0) end,
  'balance_delta_cents',case when a.reconciliation in ('aritmetica_confere','saldo_divergente')
    then a.closing_cents::numeric-a.opening_cents::numeric-coalesce(a.net,0) end,
  'observed_totals_by_kind_cents',(select jsonb_object_agg(kind,total_observed) from by_kind),
  'reconciled_totals_by_kind_cents',case when a.reconciliation='aritmetica_confere' and a.unknowns=0 then
    (select jsonb_object_agg(kind,coalesce(total_observed,0)) from by_kind) end,
  'movement_revisions',coalesce((select jsonb_agg(jsonb_build_object(
    'movement_key',m.movement_key,'revision',m.revision,'effective_on',m.effective_on,
    'competence_id',m.competence_id,'program_id',m.program_id,'kind',m.kind,'amount_cents',m.amount_cents,
    'source_key',m.source_key,'source_locator',m.source_locator,'observed_on',m.observed_on,'recorded_at',m.recorded_at,
    'batch_id',m.batch_id,'available_by',radar_private.pdde_financial_available_by(m.batch_id),
    'source',(select to_jsonb(f)-'school_id' from radar_private.pdde_financial_sources f
      where (f.school_id,f.source_key)=(m.school_id,m.source_key)),
    'allocation_count',m.allocation_count,
    'invoice_links',coalesce((select jsonb_agg((to_jsonb(l)-'school_id'-'account_key'-'movement_key'-'movement_revision')
      ||jsonb_build_object('source',to_jsonb(f)-'school_id','invoice_face_value_cents',(a.new_record->>'amount')::numeric*100,
        'invoice_audit_at',a.occurred_at)
        order by l.invoice_id) from radar_private.pdde_financial_invoice_allocations l
      join radar_private.pdde_financial_sources f on (f.school_id,f.source_key)=(l.school_id,l.source_key)
      join public.audit_events a on a.id=l.invoice_audit_event_id
      where (l.school_id,l.account_key,l.movement_key,l.movement_revision)=(m.school_id,m.account_key,m.movement_key,m.revision)),
      '[]'::jsonb))
    order by m.effective_on,m.movement_key) from movements m),'[]'::jsonb)
) end from assessed a
$$;


-- Percorrer em sentido inverso: uma NF pode ter várias alocações de
-- movimentos em diferentes competências/contas. Não certificar quitação a
-- partir da soma parcial: o valor documental e os pagamentos são distintos.
create or replace function radar_private.pdde_financial_invoice_links(
  p_school_id text,p_invoice_id text,p_cut timestamptz
) returns jsonb language sql stable security invoker set search_path=pg_catalog,radar_private as $$
with latest as (
  select distinct on (m.account_key,m.movement_key) m.*
  from radar_private.pdde_financial_movement_revisions m
  where m.school_id=p_school_id and radar_private.pdde_financial_visible(m.batch_id,m.recorded_at,p_cut)
  order by m.account_key,m.movement_key,m.revision desc
), links as (
  select l.invoice_revision,l.invoice_audit_event_id,a.occurred_at invoice_audit_at,
    (a.new_record->>'amount')::numeric*100 invoice_face_value_cents,
    m.account_key,m.movement_key,m.revision movement_revision,m.effective_on,m.competence_id,m.kind,
    m.recorded_at,m.batch_id,radar_private.pdde_financial_available_by(m.batch_id) available_by,m.amount_cents movement_cents,l.allocated_cents,
    case when m.amount_cents<0 then -l.allocated_cents else l.allocated_cents end signed_allocation_cents,
    l.source_locator,to_jsonb(f)-'school_id' source
  from latest m join radar_private.pdde_financial_invoice_allocations l
    on (l.school_id,l.account_key,l.movement_key,l.movement_revision)=(m.school_id,m.account_key,m.movement_key,m.revision)
  join radar_private.pdde_financial_sources f on (f.school_id,f.source_key)=(l.school_id,l.source_key)
  join public.audit_events a on a.id=l.invoice_audit_event_id
  where m.state='observado' and l.invoice_id=p_invoice_id
)
select jsonb_build_object('school_id',p_school_id,'invoice_id',p_invoice_id,'cut',p_cut,
  'observed_links',count(*),
  'observed_debits_allocated_cents',sum(allocated_cents) filter(where signed_allocation_cents<0),
  'observed_credits_allocated_cents',sum(allocated_cents) filter(where signed_allocation_cents>0),
  'observed_net_allocated_cents',sum(signed_allocation_cents),
  'links',coalesce(jsonb_agg(to_jsonb(links) order by effective_on,account_key,movement_key),'[]'::jsonb),
  'limite','Valores observados, não comprovam quitação nem cobertura integral. NULL não representa zero.')
from links
$$;


commit;
