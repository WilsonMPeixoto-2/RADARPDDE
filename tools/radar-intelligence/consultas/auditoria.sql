-- Confronta com o último evento de cada ID. Executar para auditar, não para cada e-mail.
-- Não compara exclusão com linha ativa, nem usa a data de criação como última versão.
with fontes as (
  select table_name,record_id,id,action,occurred_at,new_record
  from public.audit_events
  where table_name in ('pendencies','verifications','registered_invoices','assets','pendency_contacts','pendency_attempts')
  union all
  select table_name,record_id,id,action,occurred_at,new_record
  from radar_private.pdde_provisional_memory_history
), ultimos as materialized (
  select distinct on (table_name,record_id) table_name,record_id,id,action,new_record
  from fontes
  order by table_name,record_id,occurred_at desc,id desc nulls last
), eventos as (
  select table_name,record_id,new_record,action from ultimos where action<>'DELETE'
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
  count(*) filter(where e.action='OBSERVACAO_INICIAL') observacao_inicial,
  count(*) filter(where l.obj->>'row_version' is distinct from e.new_record->>'row_version'
    or (l.obj->>'updated_at')::timestamptz is distinct from (e.new_record->>'updated_at')::timestamptz) versao_ou_data,
  count(*) filter(where l.obj is distinct from e.new_record) comparar_campos
from atual l full join eventos e on (l.tabela,l.id)=(e.table_name,e.record_id)
group by 1 order by 1;
