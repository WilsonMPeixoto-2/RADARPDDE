-- Arquivo de uma rodada para uma competência, inclusive com ações não classificadas.
-- Compara por ID, sem tratar alterações posteriores como erros. Não é insumo para envio.
with entrada as (
  select '2026-10'::text as mes, array['04.31.011']::text[] as escolas,
         '2026-12-19-radar-retificacao-tecnica-38-01'::text as rodada
)
select e.rodada,r.observed_on,r.recorded_at,e.mes,b.school_code escola,b.pendency_id,
  b.program_id acao,b.document_key documento,b.status situacao_no_corte,b.source_version versao_no_corte,
  p.competence_origin mes_atual,p.status situacao_atual,p.row_version versao_atual,
  case when r.run_id is null then 'rodada_nao_localizada'
       when r.source_refs->0->>'role'='rodada_documental_v1' then 'somente_documental_consultar_cronologia'
       when b.pendency_id is null then 'sem_ocorrencias_visiveis_no_recorte'
       when p.id is null then 'verificar_exclusao_ou_acesso'
       when (b.source_version,b.source_updated_at) is distinct from (p.row_version,p.updated_at) then 'versao_diferente'
       when (b.status,b.competence_origin,b.program_id,b.document_key,b.next_actor)
         is distinct from (p.status,p.competence_origin,p.program_id,p.document_key,p.next_actor) then 'conferir_campos'
       else 'mesma_versao' end comparacao
from entrada e left join radar_private.pdde_evidence_runs r on r.run_id=e.rodada
left join radar_private.pdde_pendency_snapshots b on b.run_id=r.run_id
 and (e.escolas is null or b.school_code=any(e.escolas)) and b.competence_origin=e.mes
left join public.pendencies p on p.id=b.pendency_id order by escola,acao,documento,b.pendency_id;
