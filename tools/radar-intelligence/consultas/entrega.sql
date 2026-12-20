-- Conferência final. Informe o escopo solicitado, a finalidade pretendida, os dois
-- UUIDs e a revisão do uso. Sem documento ou dados de ficha no retorno.
with entrada as (
  select '2026-11'::text as mes, array['04.31.001']::text[] as escolas,
         null::text as finalidade, null::uuid as comprovante, null::uuid as origem,
         null::text as revisao_esperada, null::text as desafio
), alvo as (
  select e.*, array(select x from unnest(e.escolas) x order by x) as escopo
  from entrada e
), vinculo as (
  select a.*,
    case
      when a.finalidade is null or a.finalidade not in ('minuta','relatorio','preparar_alteracao')
        then 'finalidade_invalida'
      when a.mes is null or a.mes !~ '^[0-9]{4}-(0[1-9]|1[0-2])$'
        or cardinality(a.escopo)=0 or array_ndims(a.escolas) is distinct from 1
        or cardinality(a.escopo)<>(select count(distinct x) from unnest(a.escopo) x)
        then 'escopo_invalido'
      when u.id is null or f.id is null or u.resultado<>'ok' or f.resultado<>'ok'
        or f.modalidade<>'ficha' or f.origem is not null or u.origem<>f.id
        or u.mes<>a.mes or f.mes<>a.mes or u.escolas<>a.escopo or f.escolas<>a.escopo
        then 'comprovante_incompativel'
      when u.modalidade<>a.finalidade then 'finalidade_incompativel'
      when u.revisao is distinct from a.revisao_esperada or f.revisao<>u.revisao
        or f.versao_roteiro<>u.versao_roteiro then 'revisao_incompativel'
      else 'ok' end as situacao
  from alvo a
  left join radar_private.pdde_consulta_recibos u on u.id=a.comprovante
  left join radar_private.pdde_consulta_recibos f on f.id=a.origem
), leitura as materialized (
  select q.escola,q.controle,q.emitido_em,q.cobertura,
         (q.mes,q.modo,q.origem,q.comprovante,q.revisao) is not distinct from
         (v.mes,v.finalidade,v.origem,v.comprovante,v.revisao_esperada) as confere
  from (select * from vinculo where situacao='ok') v
  cross join lateral radar_private.pdde_consultar(
    v.mes,v.escopo,'conferir',v.comprovante,v.revisao_esperada
  ) q
), lote as (
  select array_agg(escola order by escola) escolas_lidas, min(emitido_em) emitido_em,
    bool_or(controle='desatualizada') mudou,
    bool_and(controle is not distinct from 'ok' and confere and emitido_em is not null
      and cobertura->>'total' is not null and cobertura->>'grupos_candidatos' is not null) valido,
    jsonb_agg(jsonb_build_object('escola',escola,'total',cobertura->'total',
      'candidatas',cobertura->'candidatas','grupos',cobertura->'grupos_candidatos')
      order by escola) as cobertura,
    coalesce(array_agg(escola order by escola)
      filter(where (cobertura->>'grupos_candidatos')::integer>0),array[]::text[]) com_pedidos
  from leitura
), resultado as (
  select v.*,l.*,case
    when v.situacao<>'ok' then v.situacao
    when l.mudou then 'desatualizada'
    when l.escolas_lidas is distinct from v.escopo or l.valido is not true then 'leitura_incompleta'
    when v.finalidade='minuta' and cardinality(l.com_pedidos)=0 then 'sem_pedidos'
    else 'ok' end as controle
  from vinculo v cross join lote l
)
select controle,statement_timestamp() as consultado_em,desafio,
  case when controle='ok' then jsonb_build_object(
    'mes',mes,'escolas',escopo,'modo',finalidade,'comprovante',comprovante,
    'origem',origem,'revisao',revisao_esperada,'emitido_em',emitido_em,
    'cobertura',cobertura,'escolas_com_pedidos',case when finalidade='minuta' then com_pedidos end
  ) end as verificacao
from resultado;
