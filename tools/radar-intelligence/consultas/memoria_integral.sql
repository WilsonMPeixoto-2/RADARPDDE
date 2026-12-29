-- RADAR Intelligence: memória operacional por escola e competência, somente leitura.
-- Para estado atual, corte = NULL. Para estado histórico, informe timestamp com fuso.
-- As tabelas de análise são canônicas. Não consulta o SharePoint, não cria recibos,
-- não executa lançamentos e não torna uma fonte documental dispensável para novos fatos.
with entrada as (
  select '2026-11'::text as mes,
    array['04.00.000']::text[] as escolas,
    null::timestamptz as corte
), alvo as (
  select s.id escola,e.mes,e.corte,coalesce(e.corte,statement_timestamp()) instante
  from entrada e join public.schools s on (e.escolas is null or s.id=any(e.escolas))
  where e.mes ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'
    and (e.corte is null or e.corte<=statement_timestamp())
), atual as (
  select 'verifications' tabela,v.id,v.school_id escola,v.competence_id mes,to_jsonb(v) registro
  from public.verifications v join alvo a on (a.escola,a.mes)=(v.school_id,v.competence_id) where a.corte is null
  union all
  select 'registered_invoices',i.id,i.school_id,i.competence_id,to_jsonb(i)
  from public.registered_invoices i join alvo a on (a.escola,a.mes)=(i.school_id,i.competence_id) where a.corte is null
  union all
  select 'pendencies',p.id,p.school_id,p.competence_origin,to_jsonb(p)
  from public.pendencies p join alvo a on (a.escola,a.mes)=(p.school_id,p.competence_origin) where a.corte is null
  union all
  select 'assets',b.id,b.school_id,b.competence_id,to_jsonb(b)
  from public.assets b join alvo a on (a.escola,a.mes)=(b.school_id,b.competence_id) where a.corte is null
  union all
  select 'quality_provisional_movements',q.id::text,q.school_id,q.competence_id,to_jsonb(q)
  from public.quality_provisional_movements q join alvo a on (a.escola,a.mes)=(q.school_id,q.competence_id) where a.corte is null
), fontes_eventos as (
  select table_name,record_id,id,action,new_record,occurred_at from public.audit_events
  where table_name in ('verifications','registered_invoices','pendencies','assets','pendency_attempts','pendency_contacts')
  union all
  select table_name,record_id,id,action,new_record,occurred_at
  from radar_private.pdde_provisional_memory_history
), eventos as materialized (
  select distinct on (a.table_name,a.record_id) a.table_name tabela,a.record_id id,a.action,a.new_record registro,a.occurred_at
  from fontes_eventos a cross join entrada e
  where e.corte is not null and e.corte<=statement_timestamp() and a.occurred_at<=e.corte
  order by a.table_name,a.record_id,a.occurred_at desc,a.id desc nulls last
), historico as (
  select v.tabela,v.id,a.escola,a.mes,
    case when v.tabela='quality_provisional_movements' then v.registro ||
      jsonb_build_object('_memoria_origem',v.action,'_memoria_observada_em',v.occurred_at)
      else v.registro end
  from eventos v join alvo a on v.registro->>'school_id'=a.escola
  and (case when v.tabela='pendencies' then v.registro->>'competence_origin' else v.registro->>'competence_id' end)=a.mes
  where v.action<>'DELETE' and v.tabela in ('verifications','registered_invoices','pendencies','assets','quality_provisional_movements')
), base as (
  select * from atual union all select * from historico
), vinculados as (
  select 'pendency_attempts' tabela,t.id,b.escola,b.mes,to_jsonb(t) registro
  from public.pendency_attempts t join base b on b.tabela='pendencies' and b.id=t.pendency_id cross join entrada e where e.corte is null
  union all
  select 'pendency_contacts',t.id,b.escola,b.mes,to_jsonb(t)
  from public.pendency_contacts t join base b on b.tabela='pendencies' and b.id=t.pendency_id cross join entrada e where e.corte is null
  union all
  select v.tabela,v.id,b.escola,b.mes,v.registro
  from eventos v join base b on b.tabela='pendencies' and b.id=v.registro->>'pendency_id'
  where v.action<>'DELETE' and v.tabela in ('pendency_attempts','pendency_contacts')
), todos as (
  select * from base union all select * from vinculados
), revisoes as (
  select distinct on (m.school_id,m.memory_key) m.*,a.mes
  from radar_private.pdde_financial_memory m join alvo a on a.escola=m.school_id
  where m.recorded_at<=a.instante
  order by m.school_id,m.memory_key,m.revision desc
), financeiro as (
  select r.school_id escola,r.memory_key,r.revision,r.observed_on,r.recorded_at,r.revision_note,p.key programa,p.value->'meses'->r.mes dados
  from revisoes r cross join lateral jsonb_each(case when jsonb_typeof(r.snapshot->'programas')='object' then r.snapshot->'programas' else '{}'::jsonb end) p
  where r.period_start<to_date(r.mes||'-01','YYYY-MM-DD')+interval '1 month'
    and r.period_end>=to_date(r.mes||'-01','YYYY-MM-DD') and (p.value->'meses') ? r.mes
), financeiro_legado as (
  -- Memórias documentais de saldo/fluxo preexistentes não usam programas.meses.
  -- Ler a mesma revisão vigente no corte; o mês vem do item, não só do intervalo.
  select r.school_id escola,r.memory_key,r.revision,r.period_start,r.period_end,
    r.observed_on,r.recorded_at,r.revision_note,
    encode(sha256(convert_to(r.snapshot::text,'UTF8')),'hex') snapshot_sha256,
    r.snapshot->>'rodada_documental' rodada_declarada,
    m.fatos || jsonb_build_object('caso_comparativo',
      case when r.snapshot->'caso_comparativo'->>'competencia'=r.mes
        then r.snapshot->'caso_comparativo' end) fatos_da_competencia,
    m.sem_data || jsonb_build_object('caso_comparativo',
      case when r.snapshot ? 'caso_comparativo' and
        coalesce(r.snapshot->'caso_comparativo'->>'competencia','') !~ '^[0-9]{4}-(0[1-9]|1[0-2])$'
        then 1 else 0 end) itens_sem_competencia,
    jsonb_strip_nulls(jsonb_build_object(
      'contexto',r.snapshot->'contexto','fontes',r.snapshot->'fontes',
      'cobertura_medida',r.snapshot->'cobertura_medida',
      'mudancas',r.snapshot->'mudancas','consultas_de_controle',r.snapshot->'consultas_de_controle'
    )) contexto_da_revisao,
    'Memoria anterior reaproveitada. Fontes e totais do contexto cobrem a revisao, nao necessariamente o mes. Ausencia de item nao prova valor zero.' limite
  from revisoes r
  cross join lateral (
    select jsonb_object_agg(k.campo,coalesce(x.confirmados,'[]'::jsonb)) fatos,
      jsonb_object_agg(k.campo,x.sem_data) sem_data
    from (values
      ('saldos_mensais','competencia',false),
      ('pagamentos','data_debito',true),
      ('creditos_externos','data_credito',true),
      ('transferencias_internas','data',true)
    ) k(campo,data_key,tem_dia)
    cross join lateral (
      select jsonb_agg(j order by ord) filter(where
        d.valida and left(j->>k.data_key,7)=r.mes) confirmados,
        count(*) filter(where not d.valida) sem_data
      from jsonb_array_elements(case when jsonb_typeof(r.snapshot->k.campo)='array'
        then r.snapshot->k.campo else '[]'::jsonb end) with ordinality item(j,ord)
      cross join lateral (select case when k.tem_dia
        then coalesce(j->>k.data_key,'') ~ '^[0-9]{4}-(0[1-9]|1[0-2])-(0[1-9]|[12][0-9]|3[01])$'
        else coalesce(j->>k.data_key,'') ~ '^[0-9]{4}-(0[1-9]|1[0-2])$' end valida) d
    ) x
  ) m
  where r.period_start<to_date(r.mes||'-01','YYYY-MM-DD')+interval '1 month'
    and r.period_end>=to_date(r.mes||'-01','YYYY-MM-DD')
    and r.snapshot ?| array['saldos_mensais','pagamentos','creditos_externos','transferencias_internas','caso_comparativo']
), mensagens as (
  select a.escola,d.run_id,r.recorded_at,r.scope_start,r.scope_end,d.sent_at,d.sent_subject,
    case when a.corte is null then d.status end situacao_atual,
    case when a.corte is null then d.draft_checklist end checklist_atual,
    d.draft_subject,d.draft_file,d.draft_sha256,
    case when a.corte is null then d.planned_to end destinatario_planejado_atual,
    case when a.corte is null then d.planned_cc end copia_planejada_atual,
    case when d.sent_at<=a.instante and d.status in ('enviado_rodada','enviado_anterior')
      then d.sent_evidence end evidencia_envio_datado,
    r.source_refs->0->>'precision' precisao_da_rodada,
    (d.sent_at<=a.instante and d.status in ('enviado_rodada','enviado_anterior')
      and nullif(btrim(d.sent_evidence),'') is not null) is true envio_com_evidencia,
    coalesce(c.correspondencias,'[]'::jsonb) correspondencias_de_arquivo,
    'Metadados da linha atual associados a rodada e comprovante registrados. Nao e historico integral do corpo, destinatarios ou status. Correspondencia de arquivo nao confirma um segundo envio.' limite
  from alvo a join radar_private.pdde_mail_dispatches d on d.school_code=a.escola
  join radar_private.pdde_evidence_runs r using(run_id)
  left join lateral (
    -- Correlacao conservadora: mesmo arquivo, escola, assunto e periodo. Nao muda status.
    select jsonb_agg(jsonb_build_object('run_id',x.run_id,'sent_at',x.sent_at,
      'sent_evidence',x.sent_evidence,'sent_subject',x.sent_subject,
      'checklist_igual',x.draft_checklist=d.draft_checklist,
      'destinatario_planejado_igual',x.planned_to=d.planned_to,
      'copia_planejada_igual',x.planned_cc=d.planned_cc,
      'limite','Mesmo hash, assunto e periodo. Nao comprova corpo enviado identico ou envio desta linha.')
      order by x.sent_at,x.run_id) correspondencias
    from radar_private.pdde_mail_dispatches x join radar_private.pdde_evidence_runs xr on xr.run_id=x.run_id
    where d.status='envio_nao_apurado' and x.run_id<>d.run_id and x.school_code=d.school_code
      and d.draft_sha256 ~ '^[0-9a-f]{64}$' and x.draft_sha256=d.draft_sha256
      and nullif(btrim(d.draft_subject),'') is not null and x.draft_subject=d.draft_subject
      and (xr.scope_start,xr.scope_end)=(r.scope_start,r.scope_end)
      and xr.recorded_at<=a.instante and x.sent_at<=a.instante
      and x.status in ('enviado_rodada','enviado_anterior') and nullif(btrim(x.sent_evidence),'') is not null
  ) c on true
  where r.recorded_at<=a.instante and r.scope_start<to_date(a.mes||'-01','YYYY-MM-DD')+interval '1 month'
    and r.scope_end>=to_date(a.mes||'-01','YYYY-MM-DD')
    and (a.corte is null or d.sent_at<=a.corte)
), gerais as (
  select a.escola,to_jsonb(c)-array['created_by','updated_by'] registro
  from alvo a join public.pendency_contacts c on c.school_id=a.escola
  where a.corte is null and c.pendency_id is null
  union all
  select a.escola,v.registro-array['created_by','updated_by','actor_user_id']
  from alvo a join eventos v on v.registro->>'school_id'=a.escola
  where v.tabela='pendency_contacts' and v.action<>'DELETE' and v.registro->>'pendency_id' is null
), valores_anuais as (
  select distinct on (a.escola,q.action,q.field_no,q.category)
    a.escola,r.run_id,r.scope_start,r.scope_end,r.recorded_at,q.action,q.field_no,q.category,
    q.reference_cents,q.demonstrative_cents,q.delta_cents,q.status,q.notes
  from alvo a join radar_private.pdde_quality_amounts q on q.school_code=a.escola
  join radar_private.pdde_evidence_runs r using(run_id)
  where r.recorded_at<=a.instante and r.scope_start<to_date(a.mes||'-01','YYYY-MM-DD')+interval '1 month'
    and r.scope_end>=to_date(a.mes||'-01','YYYY-MM-DD')
  order by a.escola,q.action,q.field_no,q.category,r.recorded_at desc,r.run_id desc
), agrupado as (
  select escola,tabela,count(*) quantidade,
    jsonb_agg(registro-array['created_by','updated_by','actor_user_id','drive_url'] order by id) registros
  from todos group by escola,tabela
)
select a.escola,a.mes,a.instante,
  case when a.corte is null then 'estado_atual' else 'reconstrucao_por_eventos' end modalidade,
  coalesce((select jsonb_object_agg(g.tabela,jsonb_build_object('quantidade',g.quantidade,'dados',g.registros)) from agrupado g where g.escola=a.escola),'{}'::jsonb) operacional,
  coalesce((select jsonb_agg(to_jsonb(f)-'escola' order by f.memory_key,f.programa) from financeiro f where f.escola=a.escola),'[]'::jsonb) memoria_financeira,
  coalesce((select jsonb_agg(to_jsonb(f)-'escola' order by f.memory_key) from financeiro_legado f where f.escola=a.escola),'[]'::jsonb) memoria_financeira_legado,
  coalesce((select jsonb_agg(to_jsonb(m)-'escola' order by m.recorded_at,m.run_id) from mensagens m where m.escola=a.escola),'[]'::jsonb) comunicacoes,
  coalesce((select jsonb_agg(g.registro order by g.registro->>'contact_date',g.registro->>'id') from gerais g where g.escola=a.escola),'[]'::jsonb) contatos_gerais_sem_competencia,
  coalesce((select jsonb_agg(to_jsonb(v)-'escola' order by v.action,v.field_no,v.category) from valores_anuais v where v.escola=a.escola),'[]'::jsonb) valores_demonstrativos_por_periodo,
  jsonb_build_object('provisorios',case when a.corte is null then 'registro_atual'
    else 'historico a partir da observacao inicial ou evento real, ausencia anterior nao prova zero' end,
    'provisorios_marco', (select min(observed_at) from radar_private.pdde_provisional_memory_baseline),
    'financeiro','revisoes registradas ate o corte, nao prova cobertura de todos os movimentos. Legado separado por data do item e contexto da fonte',
    'comunicacoes',case when a.corte is null then 'metadados, hash de minuta, checklist e evidencia de envio datado quando existentes. Nao e corpo integral'
    else 'somente envios datados com rodada conhecida antes do corte, historico integral de mensagens nao comprovado' end,
    'contatos','contatos gerais nao sao atribuiveis automaticamente a competencia',
    'valores_demonstrativos','periodo da fonte, totais anuais nao sao movimento mensal nem saldo bancario',
    'originais','nao consultados, estado registrado nao prova inexistencia de novas entregas') limites
from alvo a order by a.escola;
