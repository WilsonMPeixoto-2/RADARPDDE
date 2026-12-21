-- Histórico de consultas institucionais. Localizar um recibo não comprova que ele ainda vale.
-- Liste o lote completo somente se autorizado. Uma escola pode fazer parte de vários lotes.
with entrada as (
  select '2026-11'::text as mes, array['04.31.001']::text[] as escolas
)
select r.mes,r.emitido_em,r.modalidade,r.id comprovante,r.origem,r.resultado resultado_na_emissao,
  cardinality(r.escolas) tamanho_lote,r.versao_roteiro,
  case when e.escolas is null or
       (r.escolas @> e.escolas and r.escolas <@ e.escolas and cardinality(r.escolas)=cardinality(e.escolas))
    then r.escolas end escopo_completo
from radar_private.pdde_consulta_recibos r join entrada e on r.mes=e.mes
where e.escolas is null or (cardinality(e.escolas)>0 and r.escolas @> e.escolas)
order by r.emitido_em desc,r.id desc;
