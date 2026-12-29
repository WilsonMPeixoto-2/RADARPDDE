-- Leitura dirigida da memória de alterações recentes já indexadas.
-- A presença de texto ou de uma referência não prova critério aplicado nem
-- reanálise documental. Não modifica a trilha ou cria uma passagem formal.
with entrada as (
 select '2026-11'::text as mes,array['04.00.000']::text[] as escolas,
        null::timestamptz as corte
), refs as materialized (
 select r.run_id,r.recorded_at,j.ref
 from radar_private.pdde_evidence_runs r cross join entrada e
 cross join lateral jsonb_array_elements(r.source_refs) j(ref)
 where (e.corte is null or (e.corte<=statement_timestamp() and r.recorded_at<=e.corte))
 and j.ref->>'role'='memoria_eventos_recentes_v1'
), eventos as materialized (
 select r.run_id,r.recorded_at,x.item,x.item->>'event_id' as evento
 from refs r
 cross join lateral jsonb_array_elements(case when jsonb_typeof(r.ref->'itens')='array'
 then r.ref->'itens' else '[]'::jsonb end) x(item)
 where x.item->>'tipo'='evento_auditoria_recente' and x.item->>'event_id' ~ '^[0-9]+$'

), alvo as (
 select distinct v.evento from eventos v cross join entrada e
 where v.item->>'competencia'=e.mes and (e.escolas is null or v.item->>'escola'=any(e.escolas))
), grupos as (
 select evento,count(distinct item) as variantes,count(*) as referencias,
        jsonb_agg(distinct jsonb_build_object('rodada',run_id,'gravado_em',recorded_at)) as rodadas,
        jsonb_agg(distinct item) as itens
 from eventos join alvo using(evento) group by evento
), unico as (
 select g.*,case when variantes=1 then itens->0 end item from grupos g
), textos as (
 select u.*,coalesce(t.dados,'{}'::jsonb) as textos_registrados,
   (exists(select 1 from jsonb_array_elements(case when jsonb_typeof(u.item->'origens_catalogo')='array'
         then u.item->'origens_catalogo' else '[]'::jsonb end) o
       where nullif(btrim(o->>'run_id'),'') is not null and nullif(btrim(o->>'proof'),'') is not null)
    or (jsonb_typeof(u.item->'envio_verificado')='object'
        and nullif(btrim(u.item->'envio_verificado'->>'run_id'),'') is not null
        and nullif(btrim(u.item->'envio_verificado'->>'sent_at'),'') is not null
        and nullif(btrim(u.item->'envio_verificado'->>'subject'),'') is not null)
   ) as referencia_registrada
 from unico u
 left join lateral (
   select jsonb_object_agg(k.campo,k.conteudo) dados
   from (
     select 'detalhes.'||x.key campo,x.value conteudo
     from jsonb_each(case when jsonb_typeof(u.item->'detalhes_registrados')='object'
          then u.item->'detalhes_registrados' else '{}'::jsonb end) x
     where x.key in ('observacao','motivo','observacaoAnalise','analiseDocumentoFiscal',
                    'errosAtuais','errosEncontrados','observacaoConferencia','analiseConsultaAssessoria')
     union all
     select 'mudancas.'||x.key,x.value
     from jsonb_each(case when jsonb_typeof(u.item->'mudancas_registradas')='object'
          then u.item->'mudancas_registradas' else '{}'::jsonb end) x
     where x.key in ('notes','reason','observation','description','errors')
   ) k
   where exists(select 1 from (values (k.conteudo->'antes'),(k.conteudo->'depois')) s(v)
          where (jsonb_typeof(s.v)='string' and nullif(btrim(s.v#>>'{}'),'') is not null)
             or exists(select 1 from jsonb_array_elements(case when jsonb_typeof(s.v)='array' then s.v else '[]'::jsonb end) a
                        where jsonb_typeof(a)='string' and nullif(btrim(a#>>'{}'),'') is not null))
 ) t on true
)
select evento,item->>'escola' escola,item->>'competencia' competencia,item->>'programa' programa,
 item->>'table_name' tabela,item->>'record_id' registro,item->>'action' acao,
 item->>'occurred_at' ocorrido_em,item->>'versao_anterior' versao_anterior,
 item->>'versao_posterior' versao_posterior,rodadas,referencias,
 case when variantes<>1 then 'variantes_em_conflito'
      when item->>'classificacao' is distinct from 'alteracao_registrada' then 'somente_metadados_ou_classificacao_nao_comprovada'
      when textos_registrados<>'{}'::jsonb and
           referencia_registrada then 'texto_e_referencia_registrados'
      when textos_registrados<>'{}'::jsonb then 'texto_registrado_sem_referencia_individual'
      when referencia_registrada then 'referencia_sem_texto_direto'
      else 'sem_texto_ou_referencia_individual' end estado_documental,
 textos_registrados,
 case when variantes=1 then item->'origens_catalogo' end origens_catalogo,
 case when variantes=1 then item->'envio_verificado' end envio_verificado,
 case when variantes<>1 then itens end variantes_em_conflito,
 'Não inferir o critério aplicado. Texto e referências são pistas da decisão. Conferir a fonte e vigência antes de concluir.' limite
from textos order by evento::numeric;
