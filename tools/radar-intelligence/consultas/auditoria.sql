-- Confronta com o último evento de cada ID. Executar para auditar, não para cada e-mail.
-- Não compara exclusão com linha ativa, nem usa a data de criação como última versão.
with ultimos as materialized (
  select distinct on (table_name,record_id) table_name,record_id,id,action
  from public.audit_events
  where table_name in ('pendencies','verifications','registered_invoices','assets','pendency_contacts','pendency_attempts','quality_provisional_movements')
  order by table_name,record_id,occurred_at desc,id desc
), eventos as (
  select u.table_name,u.record_id,a.new_record
  from ultimos u join public.audit_events a on a.id=u.id where u.action<>'DELETE'
), atual as (
  select 'pendencies' tabela,p.id,to_jsonb(p) obj from public.pendencies p
  union all select 'verifications',p.id,to_jsonb(p) from public.verifications p
  union all select 'registered_invoices',p.id,to_jsonb(p) from public.registered_invoices p
  union all select 'assets',p.id,to_jsonb(p) from public.assets p
  union all select 'pendency_contacts',p.id,to_jsonb(p) from public.pendency_contacts p
  union all select 'pendency_attempts',p.id,to_jsonb(p) from public.pendency_attempts p
  union all select 'quality_provisional_movements',p.id::text,to_jsonb(p) from public.quality_provisional_movements p
)
select coalesce(l.tabela,e.table_name) tabela,count(l.id) atuais,count(e.record_id) auditados,
  count(*) filter(where l.id is null or e.record_id is null) ausentes,
  count(*) filter(where l.obj->>'row_version' is distinct from e.new_record->>'row_version'
    or (l.obj->>'updated_at')::timestamptz is distinct from (e.new_record->>'updated_at')::timestamptz) versao_ou_data,
  count(*) filter(where l.obj is distinct from e.new_record) comparar_campos
from atual l full join eventos e on (l.tabela,l.id)=(e.table_name,e.record_id)
group by 1 order by 1;
