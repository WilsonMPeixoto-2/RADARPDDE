-- Conexão institucional autorizada. Resumo e conferir não emitem recibo.
-- Use ficha primeiro. Minuta, relatorio e preparar_alteracao exigem o UUID dessa ficha.
-- Para contagens sem detalhes, use resumo. NULL::text[] inclui todas as escolas.
-- O recibo privado registra metadados. A consulta não modifica fichas nem envia mensagens.
with entrada as (
  select '2026-11'::text as mes, array['04.31.001']::text[] as escolas,
         'resumo'::text as modo, null::uuid as comprovante, null::text as revisao_esperada
)
select q.* from entrada e cross join lateral radar_private.pdde_consultar(
  e.mes,e.escolas,e.modo,e.comprovante,e.revisao_esperada
) q order by q.escola;
