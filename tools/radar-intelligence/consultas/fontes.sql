-- Por escola e competência, com a data de observação de cada fonte. Em uma série anual,
-- o período coberto não prova uma entrega em cada mês. Nunca derive pendência deste arquivo.
with entrada as (
  select '2026-11'::text as mes, array['04.31.001']::text[] as escolas
), alvo as (
  select s.id,s.designation,e.mes,to_date(e.mes||'-01','YYYY-MM-DD') inicio
  from entrada e join public.schools s on e.escolas is null or s.id=any(e.escolas)
  where e.mes ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'
), ultimas as (
  select distinct on (m.school_id,m.memory_key) m.school_id,m.memory_key,m.revision,a.mes,a.inicio
  from radar_private.pdde_financial_memory m join alvo a on a.id=m.school_id
  order by m.school_id,m.memory_key,m.revision desc
), memoria as (
  -- Classifique antes do filtro mensal. Uma revisão antiga nunca volta a ser a vigente.
  select m.*,u.mes,u.revision ultima_revisao
  from ultimas u join radar_private.pdde_financial_memory m using(school_id,memory_key)
  where period_start<u.inicio+interval '1 month' and period_end>=u.inicio
), fontes as (
  select a.id escola,'corte'::text tipo,r.run_id referencia,r.observed_on,r.recorded_at,
    jsonb_build_object('ocorrencias',count(*),'versoes_diferentes',
      count(*) filter(where p.row_version is distinct from b.source_version or p.updated_at is distinct from b.source_updated_at),
      'fora_da_base_atual',count(*) filter(where p.id is null),
      'abertas_na_epoca',count(*) filter(where b.status='Aberta')) info
  from alvo a join radar_private.pdde_pendency_snapshots b on (a.designation,a.mes)=(b.school_code,b.competence_origin)
  join radar_private.pdde_evidence_runs r using(run_id) left join public.pendencies p on p.id=b.pendency_id
  group by a.id,r.run_id,r.observed_on,r.recorded_at
  union all
  select a.id,'mencao_documental',r.run_id,(f->>'data')::date,r.recorded_at,
    jsonb_build_object('arquivo',f->>'caminho','blob',f->>'blob','commit',r.source_refs->0->>'commit',
      'periodo',f->'periodo','recorte',f->>'descricao',
      'limite','Código mencionado em texto. Conferir a seção da escola e a data antes de atribuir um fato.')
  from alvo a join radar_private.pdde_evidence_runs r on r.source_refs->0->>'role'='rodada_documental_v1'
  cross join lateral jsonb_array_elements(case when r.source_refs->0->>'role'='rodada_documental_v1'
    then r.source_refs->0->'fontes' else '[]'::jsonb end) f
  where (f->'codigos') ? a.designation and a.inicio between (f->'periodo'->>0)::date and (f->'periodo'->>1)::date
  union all
  select a.id,'relatorio_historico',r.run_id,r.observed_on,r.recorded_at,
    jsonb_build_object('arquivo',r.source_refs->0->>'name','sha256',r.source_refs->0->>'sha256',
      'pagina',r.source_refs->0->'fichas'->a.id->'pagina','guia',r.source_refs->0->>'git',
      'limite',r.source_refs->0->>'orientacao')
  from alvo a join radar_private.pdde_evidence_runs r
    on r.source_refs->0->>'role'='relatorio_por_escola_v1'
    and (r.source_refs->0->'fichas') ? a.id
    and r.scope_start<a.inicio+interval '1 month' and r.scope_end>=a.inicio
  union all
  select a.id,'memoria_reconstruida',r.run_id,r.observed_on,r.recorded_at,
    jsonb_build_object('origem',ref->>'origem','guia',ref->>'git','commit',ref->>'commit','blob',ref->>'blob',
      'periodo',jsonb_build_array(r.scope_start,r.scope_end),
      'escopo','referência histórica por escola, período da rodada não comprova competência individual',
      'limite',ref->>'limite')
  from alvo a join radar_private.pdde_evidence_runs r
    on r.scope_start<a.inicio+interval '1 month' and r.scope_end>=a.inicio
  cross join lateral jsonb_array_elements(r.source_refs) ref
  where ref->>'role'='memoria_reconstruida_v1' and (ref->'fichas') ? a.id
  union all
  select a.id,'passagem_operacional',r.run_id,r.observed_on,r.recorded_at,
    jsonb_build_object('programa',ref->>'programa','tarefa',ref->>'tarefa','estado',ref->>'estado',
      'contrato',ref->'contrato','anterior',ref->>'anterior','guia',ref->>'git','commit',ref->>'commit','blob',ref->>'blob',
      'limite','passagem do recorte indicado, consultar a cabeça da cadeia, não a data mais recente')
  from alvo a join radar_private.pdde_evidence_runs r
    on r.scope_start<a.inicio+interval '1 month' and r.scope_end>=a.inicio
  cross join lateral jsonb_array_elements(r.source_refs) ref
  where ref->>'role'='memoria_analise_v1' and ref->>'escola'=a.id and ref->>'competencia'=a.mes
  union all
  -- O mês filtra as provas e as lacunas. Um arquivo da busca ainda não tem competência comprovada.
  select a.id,'inventario_parcial',r.run_id,r.observed_on,r.recorded_at,
    jsonb_build_object('escopo',ref->>'escopo','completa',false,'limite',ref->>'limite',
      'filtro',ref->>'filtro','itens_sem_atribuicao_de_mes',coalesce(i.itens,'[]'::jsonb),
      'lacunas_no_corte',coalesce(l.lacunas,'[]'::jsonb),'lancamentos',coalesce(b.lancamentos,'[]'::jsonb),'revisoes',coalesce(v.revisoes,'[]'::jsonb))
  from alvo a join radar_private.pdde_evidence_runs r
    on r.source_refs->0->>'role'='inventario_parcial_v1'
    and r.scope_start<a.inicio+interval '1 month' and r.scope_end>=a.inicio
  cross join lateral (select r.source_refs->0 as ref) origem
  cross join lateral (select jsonb_agg(j order by j->>'caminho') itens
    from jsonb_array_elements(case when ref->>'role'='inventario_parcial_v1' then ref->'itens' else '[]'::jsonb end) j where j->>'escola'=a.id) i
  cross join lateral (select jsonb_agg(j) lacunas
    from jsonb_array_elements(case when ref->>'role'='inventario_parcial_v1' then ref->'lacunas' else '[]'::jsonb end) j where j->>'escola'=a.id and j->>'mes'=a.mes) l
  cross join lateral (select jsonb_agg(j) lancamentos
    from jsonb_array_elements(case when ref->>'role'='inventario_parcial_v1' then ref->'lancamentos' else '[]'::jsonb end) j where j->>'escola'=a.id and j->>'mes'=a.mes) b
  cross join lateral (select jsonb_agg(j) revisoes
    from jsonb_array_elements(case when ref->>'role'='inventario_parcial_v1' then ref->'revisoes' else '[]'::jsonb end) j where j->>'escola'=a.id and j->>'mes'=a.mes) v
  where coalesce(i.itens,l.lacunas,b.lancamentos,v.revisoes) is not null
  union all
  select a.id,'comunicacao',r.run_id,r.observed_on,r.recorded_at,
    jsonb_build_object('periodo',jsonb_build_array(r.scope_start,r.scope_end),'arquivo',m.draft_file,'sha256',m.draft_sha256,
      'situacao',m.status,'envio_comprovado_em',m.sent_at,'assunto_minuta',m.draft_subject)
  from alvo a join radar_private.pdde_mail_dispatches m on m.school_code=a.designation
  join radar_private.pdde_evidence_runs r using(run_id)
  where r.scope_start<a.inicio+interval '1 month' and r.scope_end>=a.inicio
  union all
  select a.id,'bloco_2',r.run_id,r.observed_on,r.recorded_at,
    jsonb_build_object('documento',q.document_name,'versao',q.document_version_at,'sha256',q.document_sha256,
      'periodo',jsonb_build_array(r.scope_start,r.scope_end))
  from alvo a join radar_private.pdde_quality_sources q on q.school_code=a.designation
  join radar_private.pdde_evidence_runs r using(run_id)
  where r.scope_start<a.inicio+interval '1 month' and r.scope_end>=a.inicio
  union all
  select m.school_id,case when m.revision=m.ultima_revisao then 'memoria_financeira'
                         else 'memoria_financeira_anterior' end,m.memory_key,m.observed_on,m.recorded_at,
    jsonb_build_object('revisao',m.revision,'ultima_revisao',m.ultima_revisao,'titulo',m.title,'nota',m.revision_note,
      'programas',(select jsonb_object_agg(p.key,jsonb_build_object(
        'arquivo',p.value->>'arquivo','aba',p.value->>'aba','sha256',p.value->>'sha256_copia_relida',
        'mes',p.value->'meses'->m.mes))
        from jsonb_each(case when jsonb_typeof(m.snapshot->'programas')='object' then m.snapshot->'programas' else '{}'::jsonb end) p
        where (p.value->'meses') ? m.mes))
  from memoria m
)
select a.id escola,a.mes,f.tipo,f.referencia,f.observed_on,f.recorded_at,f.info
from alvo a left join fontes f on a.id=f.escola
order by a.id,f.recorded_at desc,f.referencia,(f.info->>'revisao')::int desc;
