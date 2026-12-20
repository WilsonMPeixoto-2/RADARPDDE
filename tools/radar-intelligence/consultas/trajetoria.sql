-- ID exato, inclusive após mudança de competência, ou exclusão.
with entrada as (
  select 'pendencies'::text as tabela, 'SUBSTITUIR_ID'::text as identificador
), eventos as (
  select a.id,a.occurred_at,a.action,a.changed_fields,a.old_record,a.new_record,
    lag(a.new_record) over(order by a.occurred_at,a.id) anterior
  from public.audit_events a join entrada e on (a.table_name,a.record_id)=(e.tabela,e.identificador)
  where e.tabela in ('pendencies','registered_invoices','verifications','assets','pendency_attempts','pendency_contacts')
)
select e.tabela,e.identificador,a.id evento,a.occurred_at,a.action,a.changed_fields,
  case when a.id is null then 'sem_evento_visivel'
       when a.action='INSERT' and a.anterior is null then 'inicio'
       when a.old_record is distinct from a.anterior then 'verificar_continuidade_ou_mudanca_de_esquema'
       else 'encadeado' end as controle,
  a.old_record-array['payload','created_by','drive_url'] as antes,
  a.new_record-array['payload','created_by','drive_url'] as depois
from entrada e left join eventos a on true order by a.occurred_at,a.id;
