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

), catalogo_unico as materialized (
 -- Mesmo recorte e versão textual única; referências repetidas não criam outro evento.
 select evento,jsonb_agg(distinct item)->0 item,min(recorded_at) primeira_indexacao
 from eventos
 group by evento having count(distinct item)=1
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

), registros_alvo as materialized (
 select distinct item->>'table_name' tabela,item->>'record_id' registro
 from textos where variantes=1 and item->>'table_name' is not null and item->>'record_id' is not null
), trilha_adjacente as materialized (
 -- Calcule adjacência em uma única leitura dos registros alvo, em vez de
 -- repetir buscas e ordenações sobre a trilha para cada evento indexado.
 select a.id,lead(a.id) over(partition by a.table_name,a.record_id order by a.occurred_at,a.id) sucessor
 from public.audit_events a join registros_alvo r
 on (a.table_name,a.record_id)=(r.tabela,r.registro)
), pares as materialized (
 -- Primeiro vincule apenas IDs já indexados. Materialização evita que a
 -- estimativa baixa de cardinalidade reexecute a trilha por cada linha final.
 select t.evento,t.item item_anterior,c.item item_posterior,c.primeira_indexacao,
        adj.id,adj.sucessor
 from textos t join trilha_adjacente adj
 on adj.id=case when t.evento ~ '^[0-9]{1,18}$' then t.evento::bigint end
 join catalogo_unico c on c.evento=adj.sucessor::text
 where t.variantes=1
 and c.item->>'table_name'=t.item->>'table_name'
 and c.item->>'record_id'=t.item->>'record_id'
 and c.item->>'old_sha'=t.item->>'new_sha'
 and c.item->>'versao_anterior'=t.item->>'versao_posterior'
 and c.item->>'escola'=t.item->>'escola'
 and c.item->>'competencia'=t.item->>'competencia'
 and c.item->>'programa' is not distinct from t.item->>'programa'
), sequencia as materialized (
 -- Eventos adjacentes do MESMO registro na trilha canônica, com igualdade
 -- exata da versão intermediária. Um evento posterior não fundamenta
 -- retroativamente o primeiro nem certifica a decisão documental.
 select p.evento,s.id sucessor_id,s.occurred_at sucessor_ocorrido_em,
        p.primeira_indexacao sucessor_indexado_em,
        extract(epoch from (s.occurred_at-a.occurred_at))*1000 intervalo_ms,
        p.item_posterior->>'versao_posterior' sucessor_versao,
        case when nullif(btrim(p.item_posterior->'detalhes_registrados'->'observacaoAnalise'->>'depois'),'') is not null
             and s.new_record->'payload'->>'observacaoAnalise' =
                 p.item_posterior->'detalhes_registrados'->'observacaoAnalise'->>'depois'
             then p.item_posterior->'detalhes_registrados'->'observacaoAnalise'->>'depois' end
             texto_reanalise_posterior,
        case when a.table_name='pendency_attempts' then coalesce(s.new_record->>'result',s.new_record->'payload'->>'resultado') end
             resultado_reanalise_posterior,
        case when a.table_name='pendency_attempts' then coalesce(s.new_record->>'analyzed_at',s.new_record->'payload'->>'dataAnalise') end
             data_reanalise_posterior
 from pares p cross join entrada e
 join public.audit_events a on a.id=p.id
  and a.table_name=p.item_anterior->>'table_name' and a.record_id=p.item_anterior->>'record_id'
  and a.action=p.item_anterior->>'action'
  and a.new_record is not null
  and encode(sha256(convert_to(a.new_record::text,'UTF8')),'hex')=p.item_anterior->>'new_sha'
  and a.new_record->>'row_version'=p.item_anterior->>'versao_posterior'
 join public.audit_events s on s.id=p.sucessor and s.old_record=a.new_record and s.new_record is not null
  and p.item_posterior->>'action'=s.action
  and p.item_posterior->>'new_sha'=encode(sha256(convert_to(s.new_record::text,'UTF8')),'hex')
  and p.item_posterior->>'versao_posterior'=s.new_record->>'row_version'
 where e.corte is null or (a.occurred_at<=e.corte and s.occurred_at<=e.corte)
)
select t.evento,item->>'escola' escola,item->>'competencia' competencia,item->>'programa' programa,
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
 case when s.sucessor_id is not null then jsonb_strip_nulls(jsonb_build_object(
   'estado','sucessor_exato_indexado','evento',s.sucessor_id,'ocorrido_em',s.sucessor_ocorrido_em,
   'indexado_em',s.sucessor_indexado_em,'intervalo_ms',s.intervalo_ms,
   'versao_posterior',s.sucessor_versao,'texto_reanalise_posterior',s.texto_reanalise_posterior,
   'resultado_reanalise_posterior',s.resultado_reanalise_posterior,'data_reanalise_posterior',s.data_reanalise_posterior,
   'limite','Vínculo cronológico por igualdade do estado intermediário. Não é prova do motivo original, de uma mesma transação ou de regularidade documental.'))
 end sucessor_auditoria,
 'Não inferir o critério aplicado. Texto e referências são pistas da decisão. Conferir a fonte e vigência antes de concluir.' limite
from textos t left join sequencia s using(evento) order by t.evento::numeric;
