with r as (select * from radar_private.pdde_evidence_runs where run_id not like '%continuidade-pdde-%'), ref as (select r.run_id,j from r cross join lateral jsonb_array_elements(source_refs) j), links as (
select run_id,school_code,'pendencia' tipo from radar_private.pdde_pendency_snapshots union select run_id,school_code,'comunicacao' from radar_private.pdde_mail_dispatches union select run_id,school_code,'demonstrativo' from radar_private.pdde_quality_sources union select run_id,k,'ficha_relatorio' from ref cross join lateral jsonb_object_keys(case when jsonb_typeof(j->'fichas')='object' then j->'fichas' else '{}'::jsonb end) k union select run_id,i->>'escola','item' from ref cross join lateral jsonb_array_elements(case when jsonb_typeof(j->'itens')='array' then j->'itens' else '[]'::jsonb end) i where i->>'escola' is not null
) select r.run_id,r.kind,r.observed_on,r.recorded_at,r.scope_start,r.scope_end,
 (select count(distinct school_code) from links where links.run_id=r.run_id) escolas_vinculadas,
 (select count(*) from radar_private.pdde_pendency_snapshots s where s.run_id=r.run_id) posicoes_pendencias,
 (select count(*) from radar_private.pdde_mail_dispatches m where m.run_id=r.run_id) comunicacoes,
 (select count(*) from radar_private.pdde_quality_sources q where q.run_id=r.run_id) demonstrativos,
 (select coalesce(sum(case when jsonb_typeof(j->'fichas')='object' then (select count(*) from jsonb_object_keys(j->'fichas')) else 0 end),0) from ref where ref.run_id=r.run_id) fichas,
 (select jsonb_agg(distinct j->>'role') from ref where ref.run_id=r.run_id) papeis,
 (select jsonb_agg(distinct j->>'git') filter(where j ? 'git') from ref where ref.run_id=r.run_id) git_refs,
 (select bool_or(j ? 'metodo_sha256') from ref where ref.run_id=r.run_id) metodo_identificado,
 (select bool_or(j ? 'proximo_ato') from ref where ref.run_id=r.run_id) proximo_ato_identificado
 from r order by observed_on,recorded_at,run_id;
