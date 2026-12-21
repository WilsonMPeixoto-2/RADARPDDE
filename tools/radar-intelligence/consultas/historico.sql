-- Posição conhecida pelo RADAR até o instante indicado, inclusive. Não serve para cobrança.
-- O mês é o da linha no corte. Use o fuso na hora de corte e horários anteriores à consulta.
with entrada as (
  select '2026-10'::text as mes, array['04.31.011']::text[] as escolas,
         '2026-12-19T23:59:59-03:00'::timestamptz as corte, 'resumo'::text as modo
), ultimos as materialized (
  -- O filtro por escola, competência e situação só pode ocorrer APÓS esta seleção.
  select distinct on (a.table_name,a.record_id) a.table_name,a.record_id,a.id,a.action,a.occurred_at
  from public.audit_events a cross join entrada e
  where a.table_name in ('pendencies','registered_invoices','verifications','assets','pendency_attempts','pendency_contacts')
    and a.occurred_at<=e.corte
  order by a.table_name,a.record_id,a.occurred_at desc,a.id desc
), recorte as materialized (
  select u.table_name,u.record_id,u.id,u.occurred_at,a.new_record j
  from ultimos u join public.audit_events a on a.id=u.id cross join entrada e
  where u.action<>'DELETE' and u.table_name in ('pendencies','registered_invoices','verifications','assets')
    and (e.escolas is null or a.new_record->>'school_id'=any(e.escolas))
    and (case when u.table_name='pendencies' then a.new_record->>'competence_origin'
              else a.new_record->>'competence_id' end)=e.mes
), registros as (
  select r.j->>'school_id' escola,r.table_name,r.record_id,r.id,r.occurred_at,r.j from recorte r
  union all
  select p.j->>'school_id',u.table_name,u.record_id,u.id,u.occurred_at,a.new_record
  from ultimos u join public.audit_events a on a.id=u.id
  join recorte p on p.table_name='pendencies' and p.record_id=a.new_record->>'pendency_id'
  where u.action<>'DELETE' and u.table_name in ('pendency_attempts','pendency_contacts')
), gerais as (
  -- Contatos conhecidos até o corte e sem ocorrência vinculada, fora dos totais do mês.
  select a.new_record->>'school_id' escola,count(*) quantidade,
    case when e.modo='ficha' then jsonb_agg(jsonb_build_object(
      'id',u.record_id,'evento',u.id,'data_evento',u.occurred_at,
      'contact_date',a.new_record->>'contact_date','contact_type',a.new_record->>'contact_type',
      'row_version',a.new_record->'row_version','official_charge',a.new_record->'official_charge')
      order by a.new_record->>'contact_date' desc,u.record_id) end contatos
  from ultimos u join public.audit_events a on a.id=u.id cross join entrada e
  where u.table_name='pendency_contacts' and u.action<>'DELETE'
    and a.new_record->>'pendency_id' is null
    and (e.escolas is null or a.new_record->>'school_id'=any(e.escolas))
    and e.corte<=statement_timestamp() and e.mes ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'
    and e.modo in ('resumo','ficha')
  group by 1,e.modo
), por_escola as (
  select escola,count(*) registros,
    count(*) filter(where table_name='verifications') fichas,
    count(*) filter(where table_name='registered_invoices') despesas,
    count(*) filter(where table_name='assets') bens,
    count(*) filter(where table_name='pendencies') ocorrencias,
    count(*) filter(where table_name='pendencies' and j->>'status'='Aberta') abertas,
    count(*) filter(where table_name='pendencies' and j->>'status'='Aguardando reanálise') reanalise,
    count(*) filter(where table_name='pendencies' and j->>'status'='Resolvida') resolvidas,
    count(*) filter(where table_name='pendencies' and j->>'status'='Cancelada') canceladas,
    case when (select modo from entrada)='ficha' then
      jsonb_agg(jsonb_build_object('evento',id,'data_evento',occurred_at,'tabela',table_name,'id',record_id,
        'registro',j-array['payload','created_by','actor_user_id','drive_url','created_at','updated_at'])
        order by table_name,record_id) end as detalhes
  from registros group by escola
), solicitadas as (
  select unnest(escolas) as escola from entrada
  union select escola from por_escola
  union select escola from gerais
)
select e.mes, e.corte, s.escola codigo,
  case when e.corte is null or e.corte>statement_timestamp() then 'corte_invalido'
       when e.mes is null or e.mes !~ '^[0-9]{4}-(0[1-9]|1[0-2])$' or e.modo not in ('resumo','ficha') or e.modo is null then 'entrada_invalida'
       when p.registros is null then 'sem_evidencia_no_corte'
       else 'reconstrucao_por_eventos' end as controle,
  case when e.corte<=statement_timestamp() and e.modo in ('resumo','ficha') and e.mes ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'
       then to_jsonb(p)-'escola' end as posicao,
  case when e.corte<=statement_timestamp() and e.modo in ('resumo','ficha') and e.mes ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'
       then coalesce(g.quantidade,0) end qtd_contatos_sem_vinculo,g.contatos contatos_sem_vinculo
from entrada e left join solicitadas s on true left join por_escola p on p.escola=s.escola
left join gerais g on g.escola=s.escola order by 3;
