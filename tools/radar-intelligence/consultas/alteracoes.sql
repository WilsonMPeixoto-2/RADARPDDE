-- Compara a posição conhecida no corte com o registro atual da mesma competência.
-- O saldo é de ocorrências abertas. A quantidade de pedidos depende da triagem de hoje.
with entrada as (
  select '2026-11'::text as mes,array['04.31.001']::text[] as escolas,
         '2026-12-19T23:59:59-03:00'::timestamptz as corte
), escolas as (
  select unnest(escolas) escola from entrada
  union select s.id from public.schools s cross join entrada e where e.escolas is null
), eventos as materialized (
  select a.record_id,a.occurred_at,a.id,a.action,
    a.new_record->>'school_id' escola,a.new_record->>'competence_origin' mes,
    a.new_record->>'status' situacao,a.new_record->>'row_version' versao
  from public.audit_events a where a.table_name='pendencies'
), anterior as materialized (
  -- Localizar a última versão por ID antes de filtrar mês, escola ou situação.
  select distinct on (v.record_id) v.* from eventos v cross join entrada e
  where v.occurred_at<=e.corte
  order by v.record_id,v.occurred_at desc,v.id desc
), ultimo as materialized (
  select distinct on (v.record_id) v.* from eventos v
  order by v.record_id,v.occurred_at desc,v.id desc
), pares as (
  select coalesce(a.record_id,p.id) id,a.escola escola_antes,a.mes mes_antes,
    a.situacao antes,a.versao v_antes,a.id evento_antes,a.action acao_antes,
    p.school_id escola_hoje,p.competence_origin mes_hoje,p.status hoje,p.row_version::text v_hoje,
    u.id evento_atual,u.occurred_at atualizado_em,
    case when p.id is null then u.action='DELETE'
         else (u.escola,u.mes,u.situacao,u.versao) is not distinct from
              (p.school_id,p.competence_origin,p.status,p.row_version::text) end confere
  from anterior a full join public.pendencies p on a.record_id=p.id
  left join ultimo u on u.record_id=coalesce(a.record_id,p.id)
), vinculos as (
  select s.escola,p.*,(p.escola_antes=s.escola and p.mes_antes=e.mes) is true era,
    (p.escola_hoje=s.escola and p.mes_hoje=e.mes) is true pertence
  from escolas s cross join entrada e join pares p on
    (p.escola_antes,p.mes_antes)=(s.escola,e.mes) or (p.escola_hoje,p.mes_hoje)=(s.escola,e.mes)
), variacoes as (
  select v.*,case
    when confere is not true then 'conferir_trilha'
    when not pertence and hoje is null then 'exclusao'
    when not pertence then 'saiu_do_recorte'
    when not era and acao_antes='DELETE' then 'reinclusao'
    when not era and antes is not null then 'entrou_no_recorte'
    when not era then 'incluida_apos_corte'
    when antes is distinct from hoje then case
      when hoje='Resolvida' then 'resolvida'
      when hoje='Cancelada' then 'cancelada'
      when hoje='Aguardando reanálise' then 'em_reanalise'
      when hoje='Aberta' and antes='Aguardando reanálise' then 'devolvida_apos_reanalise'
      when hoje='Aberta' then 'reaberta' else 'mudou_situacao' end
    when v_antes is distinct from v_hoje or evento_antes is distinct from evento_atual then 'nova_versao'
    end mudanca
  from vinculos v
), resumo as (
  select escola,count(*) filter(where era) anteriores,
    count(*) filter(where era and antes='Aberta') abertas_antes,
    count(*) filter(where pertence and hoje='Aberta') abertas_agora,
    count(*) filter(where pertence and hoje='Aguardando reanálise') em_reanalise_agora,
    count(*) filter(where pertence and hoje='Resolvida') resolvidas_agora,
    count(*) filter(where pertence and hoje='Cancelada') canceladas_agora,
    bool_and(confere is true) confere,
    jsonb_agg(jsonb_build_object('id',id,'mudanca',mudanca,'evento_antes',evento_antes,
      'evento_atual',evento_atual,'atualizado_em',atualizado_em,
      'mes_antes',mes_antes,'mes_atual',mes_hoje,'antes',antes,'agora',hoje,
      'versao_antes',v_antes,'versao_atual',v_hoje,
      'impacto_abertas',case when confere then
         (case when pertence and hoje='Aberta' then 1 else 0 end)
        -(case when era and antes='Aberta' then 1 else 0 end) end)
      order by atualizado_em,id) filter(where mudanca is not null) detalhes
  from variacoes group by escola
), resultado as (
  select e.mes,e.corte,s.escola,r.abertas_antes,r.abertas_agora,r.em_reanalise_agora,
    r.resolvidas_agora,r.canceladas_agora,r.detalhes,
    case when e.corte is null or e.corte>statement_timestamp() then 'corte_invalido'
         when not exists(select from public.competences k where k.id=e.mes)
           or not exists(select from public.schools k where k.id=s.escola) then 'verificar_escopo_ou_acesso'
         when r.confere is false then 'conferir_trilha'
         when coalesce(r.anteriores,0)=0 then 'sem_evidencia_no_corte'
         else 'comparacao_por_id' end controle
  from entrada e cross join escolas s left join resumo r on s.escola=r.escola
)
select mes,corte,statement_timestamp() consultado_em,escola,controle,
  case when controle='comparacao_por_id' then abertas_antes end abertas_no_corte,
  case when controle in ('comparacao_por_id','sem_evidencia_no_corte') then abertas_agora end abertas_agora,
  case when controle='comparacao_por_id' then abertas_agora-abertas_antes end variacao_abertas,
  case when controle in ('comparacao_por_id','sem_evidencia_no_corte') then em_reanalise_agora end em_reanalise_agora,
  case when controle in ('comparacao_por_id','sem_evidencia_no_corte') then resolvidas_agora end resolvidas_agora,
  case when controle in ('comparacao_por_id','sem_evidencia_no_corte') then canceladas_agora end canceladas_agora,
  case when controle not in ('corte_invalido','verificar_escopo_ou_acesso') then coalesce(detalhes,'[]'::jsonb) end mudancas
from resultado order by escola;
