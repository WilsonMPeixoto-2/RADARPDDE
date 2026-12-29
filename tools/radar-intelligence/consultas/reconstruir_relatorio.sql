-- Reconstrução de memória anterior, exclusivamente leitura. O corte do estado
-- no banco é independente da data observada do relatório. Não inferir associação
-- documento/pendência somente por valor, texto ou mês.
with entrada as (
 select '2026-12-17-relatorio-conferencia-novembro-v3'::text rodada,
 '2026-11'::text mes,'2026-12-17T23:59:59.999999-03:00'::timestamptz corte,
 array['04.00.000']::text[] escolas
), relatorio as (
 select r.run_id,r.observed_on,r.recorded_at,r.scope_start,r.scope_end,
 r.source_refs->0->>'sha256' sha256,r.source_refs->0->>'name' arquivo,
 f.key escola,f.value ficha,e.mes,e.corte
 from radar_private.pdde_evidence_runs r join entrada e on r.run_id=e.rodada
 cross join lateral jsonb_each(case when r.source_refs->0->>'role'='relatorio_por_escola_v1' and jsonb_typeof(r.source_refs->0->'fichas')='object' then r.source_refs->0->'fichas' else '{}'::jsonb end) f
 where (e.escolas is null or f.key=any(e.escolas))
 and to_date(e.mes||'-01','YYYY-MM-DD') between r.scope_start and r.scope_end
 and e.corte<=statement_timestamp()
), eventos as materialized (
 select distinct on(a.table_name,a.record_id) a.table_name,a.record_id,a.id,a.action,a.occurred_at,a.new_record
 from public.audit_events a cross join entrada e
 where a.table_name in ('pendencies','verifications','registered_invoices','assets','pendency_attempts','pendency_contacts')
 and a.occurred_at<=e.corte
 order by a.table_name,a.record_id,a.occurred_at desc,a.id desc
), anterior_base as (
 select r.escola,a.table_name,a.record_id,a.id evento,a.occurred_at,
 a.new_record-array['created_by','updated_by','actor_user_id','drive_url'] dados
 from relatorio r join eventos a on a.new_record->>'school_id'=r.escola
 where a.action<>'DELETE' and a.table_name in ('pendencies','verifications','registered_invoices','assets')
 and (case when a.table_name='pendencies' then a.new_record->>'competence_origin' else a.new_record->>'competence_id' end)=r.mes
), anterior as (
 select * from anterior_base
 union all
 select b.escola,e.table_name,e.record_id,e.id,e.occurred_at,e.new_record-array['created_by','updated_by','actor_user_id','drive_url']
 from anterior_base b join eventos e on e.new_record->>'pendency_id'=b.record_id
 where b.table_name='pendencies' and e.table_name in ('pendency_attempts','pendency_contacts') and e.action<>'DELETE'
), vigente_base as (
 select r.escola,'pendencies'::text table_name,p.id record_id,to_jsonb(p)-array['created_by','updated_by','actor_user_id','drive_url'] dados from relatorio r join public.pendencies p on (r.escola,r.mes)=(p.school_id,p.competence_origin)
 union all select r.escola,'verifications',p.id,to_jsonb(p)-array['created_by','updated_by','actor_user_id','drive_url'] from relatorio r join public.verifications p on (r.escola,r.mes)=(p.school_id,p.competence_id)
 union all select r.escola,'registered_invoices',p.id,to_jsonb(p)-array['created_by','updated_by','actor_user_id','drive_url'] from relatorio r join public.registered_invoices p on (r.escola,r.mes)=(p.school_id,p.competence_id)
 union all select r.escola,'assets',p.id,to_jsonb(p)-array['created_by','updated_by','actor_user_id','drive_url'] from relatorio r join public.assets p on (r.escola,r.mes)=(p.school_id,p.competence_id)
 union all select r.escola,'quality_provisional_movements',p.id::text,to_jsonb(p)-array['created_by','updated_by','actor_user_id','drive_url'] from relatorio r join public.quality_provisional_movements p on (r.escola,r.mes)=(p.school_id,p.competence_id)
), vigente as (
 select * from vigente_base
 union all select b.escola,'pendency_attempts',p.id,to_jsonb(p)-array['created_by','updated_by','actor_user_id','drive_url'] from vigente_base b join public.pendency_attempts p on p.pendency_id=b.record_id where b.table_name='pendencies'
 union all select b.escola,'pendency_contacts',p.id,to_jsonb(p)-array['created_by','updated_by','actor_user_id','drive_url'] from vigente_base b join public.pendency_contacts p on p.pendency_id=b.record_id where b.table_name='pendencies'
), mudancas as (
 select coalesce(v.escola,a.escola) escola,coalesce(v.record_id,a.record_id) id,
 case when a.record_id is null then 'novo_desde_corte'
      when v.record_id is null then 'fora_do_recorte_atual'
      when a.dados->>'status' is distinct from v.dados->>'status' then 'status_alterado'
      when a.dados is distinct from v.dados then 'revisado_mesmo_status'
      else 'inalterado' end alteracao,
 a.dados->>'status' status_anterior,v.dados->>'status' status_atual,
 a.dados->>'row_version' versao_anterior,v.dados->>'row_version' versao_atual,
 a.evento evento_anterior
 from (select * from anterior where table_name='pendencies') a
 full join (select * from vigente where table_name='pendencies') v using(escola,record_id)
), financeiro as (
 select r.escola,m.memory_key,m.revision,m.observed_on,m.recorded_at,m.revision_note,p.key programa,p.value->'meses'->r.mes dados
 from relatorio r join radar_private.pdde_financial_memory m on m.school_id=r.escola
 cross join lateral jsonb_each(case when jsonb_typeof(m.snapshot->'programas')='object' then m.snapshot->'programas' else '{}'::jsonb end) p
 where (p.value->'meses') ? r.mes
), comunicacoes as (
 select r.escola,m.run_id,e.observed_on,e.recorded_at,e.scope_start,e.scope_end,
 m.draft_subject,m.draft_file,m.draft_sha256,m.draft_checklist,m.status,m.sent_subject,m.sent_at,m.sent_evidence
 from relatorio r join radar_private.pdde_mail_dispatches m on m.school_code=r.escola
 join radar_private.pdde_evidence_runs e on e.run_id=m.run_id
 where e.scope_start<to_date(r.mes||'-01','YYYY-MM-DD')+interval '1 month' and e.scope_end>=to_date(r.mes||'-01','YYYY-MM-DD')
), fotos as (
 select r.escola,b.run_id,e.recorded_at,e.observed_on,count(*) quantidade,
 count(*) filter(where b.status='Aberta') abertas,count(*) filter(where b.status='Resolvida') resolvidas,
 count(*) filter(where b.status='Cancelada') canceladas,count(*) filter(where b.status='Aguardando reanálise') aguardando
 from relatorio r join radar_private.pdde_pendency_snapshots b on (b.school_code,b.competence_origin)=(r.escola,r.mes)
 join radar_private.pdde_evidence_runs e on e.run_id=b.run_id
 group by 1,2,3,4
)
select r.escola,r.mes,r.corte corte_independente_banco,statement_timestamp() observado_agora,
 jsonb_build_object('rodada',r.run_id,'arquivo',r.arquivo,'sha256',r.sha256,'observado_em',r.observed_on,'gravado_em',r.recorded_at,'ficha',r.ficha) relatorio_anterior,
 coalesce((select jsonb_agg(to_jsonb(a)-'escola' order by a.table_name,a.record_id) from anterior a where a.escola=r.escola),'[]'::jsonb) registros_no_corte,
 coalesce((select jsonb_agg(to_jsonb(a)-'escola' order by a.table_name,a.record_id) from vigente a where a.escola=r.escola),'[]'::jsonb) registros_vigentes,
 coalesce((select jsonb_agg(to_jsonb(m)-'escola' order by m.id) from mudancas m where m.escola=r.escola),'[]'::jsonb) mudancas_pendencias,
 coalesce((select jsonb_agg(to_jsonb(f)-'escola' order by f.recorded_at,f.run_id) from fotos f where f.escola=r.escola),'[]'::jsonb) retratos_pendencias,
 coalesce((select jsonb_agg(to_jsonb(f)-'escola' order by f.memory_key,f.programa,f.revision) from financeiro f where f.escola=r.escola),'[]'::jsonb) revisoes_financeiras,
 coalesce((select jsonb_agg(to_jsonb(c)-'escola' order by c.recorded_at,c.run_id) from comunicacoes c where c.escola=r.escola),'[]'::jsonb) comunicacoes,
 jsonb_build_object('historico_provisorio','não disponível na tabela audit_events para este corte anterior; não inferir zero',
 'relatorio','interpretação registrada na data observada, não fotografias do banco ao mesmo instante',
 'mudanca','fora do recorte não significa exclusão; verificar ID e sua trajetória',
 'comunicacao','minuta não prova envio nem texto efetivamente enviado; período da rodada pode ser mais amplo',
 'financeiro','revisões registradas, não exclui outras contas e movimentos',
 'originais','não reabertos nesta reconstrução') limites
from relatorio r order by r.escola;
