-- RADAR Intelligence: memória operacional por escola e competência, somente leitura.
-- Para estado atual, corte = NULL. Para estado histórico, informe timestamp com fuso.
-- As tabelas de análise são canônicas. Não consulta o SharePoint, não cria recibos,
-- não executa lançamentos e não torna uma fonte documental dispensável para novos fatos.
with recursive entrada as (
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
), conhecidas as (
  select m.*,a.mes,a.instante,
    encode(sha256(convert_to(m.snapshot::text,'UTF8')),'hex') snapshot_sha256,
    max(m.revision) over(partition by m.school_id,m.memory_key) ultima
  from radar_private.pdde_financial_memory m join alvo a on a.escola=m.school_id
  where m.recorded_at<=a.instante
), revisoes as (
  select * from conhecidas where revision=ultima
), indices_financeiros as materialized (
  -- Apenas o índice reconstruído. O rótulo da análise antiga não identifica uma rodada.
  select r.run_id,r.recorded_at,r.scope_start,r.scope_end,f.ref
  from radar_private.pdde_evidence_runs r
  cross join lateral jsonb_array_elements(r.source_refs) f(ref)
  where r.source_refs->0->>'role' is distinct from 'marco_continuidade_v1'
    and f.ref->>'role'='memoria_financeira_legado_v1'
    and f.ref->>'origem'='radar_private.pdde_financial_memory'
), versoes as (
  -- As revisões anteriores são referências, nunca novos valores a somar.
  select c.school_id escola,c.memory_key,c.revision,c.revision=c.ultima vigente_no_corte,
    c.period_start,c.period_end,c.observed_on,c.recorded_at,c.revision_note,c.snapshot_sha256,
    c.snapshot->>'rodada_documental' rodada_declarada,
    coalesce((select jsonb_agg(jsonb_build_object('run_id',r.run_id,'recorded_at',r.recorded_at)
              order by r.recorded_at,r.run_id)
      from indices_financeiros r
      where r.recorded_at between c.recorded_at and c.instante
        and r.scope_start<=c.period_start and r.scope_end>=c.period_end
        and r.ref->>'rotulo_rodada_original'=c.snapshot->>'rodada_documental'
        and r.ref->'fichas'->c.school_id->'referencias' @> jsonb_build_array(jsonb_build_object(
          'school_id',c.school_id,'memory_key',c.memory_key,'revision',c.revision,
          'period_start',c.period_start,'period_end',c.period_end,'observed_on',c.observed_on,
          'declared_run',c.snapshot->>'rodada_documental','snapshot_sha256',c.snapshot_sha256,
          -- Mesmo formato UTC do índice de origem, sem interpretar datas externas.
          'recorded_at',rtrim(rtrim(to_char(c.recorded_at at time zone 'UTC',
            'YYYY-MM-DD HH24:MI:SS.US'),'0'),'.')||'+00'
        ))),'[]'::jsonb) indices_conferidos
  from conhecidas c
  where c.period_start<to_date(c.mes||'-01','YYYY-MM-DD')+interval '1 month'
    and c.period_end>=to_date(c.mes||'-01','YYYY-MM-DD')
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
    r.snapshot_sha256,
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
          and pg_input_is_valid(j->>k.data_key,'date')
        else coalesce(j->>k.data_key,'') ~ '^[0-9]{4}-(0[1-9]|1[0-2])$' end valida) d
    ) x
  ) m
  where r.period_start<to_date(r.mes||'-01','YYYY-MM-DD')+interval '1 month'
    and r.period_end>=to_date(r.mes||'-01','YYYY-MM-DD')
    and r.snapshot ?| array['saldos_mensais','pagamentos','creditos_externos','transferencias_internas','caso_comparativo']
), itens_legado as (
  -- O mês e a revisão já foram selecionados. Não cruzar fontes de revisões diferentes.
  select l.escola,l.memory_key,l.revision,l.recorded_at,a.instante,
    l.contexto_da_revisao->'fontes' fontes,k.grupo,k.papeis,t.item,t.ord
  from financeiro_legado l join alvo a using(escola)
  cross join (values
    ('pagamentos',array['debito_bancario']),
    ('creditos_externos',array['credito_no_extrato']),
    ('transferencias_internas',array['lado_conta_corrente','lado_aplicacao']),
    ('saldos_mensais',array['extrato_conta_corrente_integral','extrato_aplicacao_integral'])
  ) k(grupo,papeis)
  cross join lateral jsonb_array_elements(l.fatos_da_competencia->k.grupo) with ordinality t(item,ord)
), fontes_por_item as (
  -- Localizador da versão lida, sem certificar a versão hoje no acervo.
  -- Requer uma única fonte por ID e todas as páginas dentro do documento.
  select i.*,b.origens_bancarias,b.papeis_localizados @> i.papeis fontes_bancarias_localizadas
  from itens_legado i
  cross join lateral (
    select coalesce(jsonb_agg(jsonb_build_object(
        'papel',e->>'papel','fonte',e->>'fonte','paginas',e->'paginas',
        'sha256_versao_lida',s.fonte->>'sha256_versao_lida') order by pos),'[]'::jsonb) origens_bancarias,
      coalesce(array_agg(e->>'papel'),'{}'::text[]) papeis_localizados
    from jsonb_array_elements(case when jsonb_typeof(i.item->'evidencias')='array'
      then i.item->'evidencias' else '[]'::jsonb end) with ordinality evid(e,pos)
    cross join lateral (
      select jsonb_agg(f)->0 fonte
      from jsonb_array_elements(case when jsonb_typeof(i.fontes)='array'
        then i.fontes else '[]'::jsonb end) f
      where f->>'id'=e->>'fonte' and nullif(btrim(e->>'fonte'),'') is not null
      having count(*)=1
    ) s
    where e->>'papel'=any(i.papeis)
      and s.fonte->>'sha256_versao_lida' ~ '^[a-f0-9]{64}$'
      and jsonb_typeof(s.fonte->'paginas')='number'
      and s.fonte->>'paginas' ~ '^[1-9][0-9]*$'
      and (select bool_and(jsonb_typeof(p)='number' and p::text ~ '^[1-9][0-9]*$'
                           and p<=s.fonte->'paginas')
           from jsonb_array_elements(case when jsonb_typeof(e->'paginas')='array'
             then e->'paginas' else '[]'::jsonb end) p)
  ) b
), rastreio as (
  select i.escola,i.memory_key,i.revision,
    jsonb_agg(jsonb_build_object(
      'grupo',i.grupo,'ordem',i.ord,'id',i.item->>'id',
      'origens_bancarias',i.origens_bancarias,
      'fontes_bancarias_localizadas',i.fontes_bancarias_localizadas,
      'estado_despesa',case
        when i.grupo<>'pagamentos' then 'nao_se_aplica'
        when n.id is not null then 'versao_localizada'
        when i.item->>'despesa_id' is null and i.item->'movimento_provisorio'->>'status'='open'
          then 'provisorio_na_memoria'
        else 'vinculo_nao_confirmado' end,
      'despesa',case when n.id is not null then jsonb_build_object(
        'id',n.record_id,'evento',n.id,'versao',n.reg->'row_version','em',n.occurred_at,
        'competencia',n.reg->>'competence_id','programa',n.reg->>'program_id',
        'analise_fiscal',n.reg->'payload'->'analiseDocumentoFiscal') end,
      'ficha_na_gravacao',case when v.action<>'DELETE' and v.record_id=v.reg->>'id'
        and (v.reg->>'school_id',v.reg->>'competence_id',v.reg->>'program_id')=
            (i.escola,n.reg->>'competence_id',n.reg->>'program_id')
        then jsonb_build_object('id',v.record_id,'evento',v.id,'versao',v.reg->'row_version',
             'em',v.occurred_at,'resultado_bonificacao',v.reg->'bonus_result',
             'bonificacao',v.reg->'bonification','analise_tecnica',v.reg->'analysis',
             'observacoes_tecnicas',v.reg->'payload'->'technicalReviewNotes') end,
      'despesa_no_corte',case when d.action<>'DELETE' and d.reg->>'school_id'=i.escola
        and d.reg->>'id'=n.record_id
        then jsonb_build_object('evento',d.id,'versao',d.reg->'row_version','em',d.occurred_at,
             'competencia',d.reg->>'competence_id','programa',d.reg->>'program_id',
             'analise_fiscal',d.reg->'payload'->'analiseDocumentoFiscal',
             'analise_fiscal_alterada',(d.reg->'payload'->'analiseDocumentoFiscal')
                 is distinct from (n.reg->'payload'->'analiseDocumentoFiscal')) end
    ) order by i.grupo,i.ord) rastreio_por_item
  from fontes_por_item i
  -- O valor cadastrado pode diferir do débito. Não procurar nota por valor, data ou nome.
  left join lateral (
    select z.* from (
      select e.id,e.record_id,e.occurred_at,e.new_record reg,count(*) over() candidatos
      from public.audit_events e
      where i.grupo='pagamentos' and e.table_name='registered_invoices'
        and e.record_id=nullif(i.item->>'despesa_id','')
        and e.action in ('INSERT','UPDATE') and e.occurred_at<=i.recorded_at
        and e.new_record->>'row_version'=i.item->>'versao_despesa_ao_consultar'
    ) z
    where z.candidatos=1 and z.record_id=z.reg->>'id' and z.reg->>'school_id'=i.escola
      and z.reg->>'competence_id'=i.item->>'competencia_no_radar'
      and z.reg->>'program_id'=i.item->>'acao_no_demonstrativo'
      and case when jsonb_typeof(z.reg->'amount')='number' then
        to_jsonb((z.reg->>'amount')::numeric*100)=i.item->'valor_cadastrado_centavos' else false end
  ) n on true
  -- Referência da ficha disponível na gravação. Não atribui autoria nem regra histórica.
  left join lateral (
    select e.id,e.record_id,e.occurred_at,e.action,e.new_record reg
    from public.audit_events e where e.table_name='verifications'
      and e.record_id=n.reg->>'verification_id' and e.occurred_at<=i.recorded_at
    order by e.occurred_at desc,e.id desc limit 1
  ) v on true
  -- O último evento vem antes do filtro de escola. Uma exclusão não ressuscita a nota.
  left join lateral (
    select e.id,e.occurred_at,e.action,e.new_record reg
    from public.audit_events e where e.table_name='registered_invoices'
      and e.record_id=n.record_id and e.occurred_at<=i.instante
    order by e.occurred_at desc,e.id desc limit 1
  ) d on true
  group by i.escola,i.memory_key,i.revision
), financeiro_rastreado as (
  select l.*,coalesce(t.rastreio_por_item,'[]'::jsonb) rastreio_por_item
  from financeiro_legado l left join rastreio t using(escola,memory_key,revision)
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
), valores_anuais_base as (
  -- As linhas são observações anuais, não movimentos de cada mês. Preservar revisões.
  select a.escola,r.run_id,r.scope_start,r.scope_end,r.recorded_at,q.action,q.field_no,q.category,
    q.reference_cents,q.demonstrative_cents,q.delta_cents,q.status,q.notes,
    q.reference_cell,q.demonstrative_cell,q.demonstrative_formula,q.demonstrative_tab_state,
    max(r.recorded_at) over(partition by a.escola,q.action,q.field_no,q.category) ultima_gravacao
  from alvo a join radar_private.pdde_quality_amounts q on q.school_code=a.escola
  join radar_private.pdde_evidence_runs r using(run_id)
  where r.recorded_at<=a.instante and r.scope_start<to_date(a.mes||'-01','YYYY-MM-DD')+interval '1 month'
    and r.scope_end>=to_date(a.mes||'-01','YYYY-MM-DD')
), rodadas_demonstrativos as (
  select distinct run_id,recorded_at,scope_start,scope_end from valores_anuais_base
), comparacoes_anuais as (
  -- Quando gravadas no mesmo instante, a ordem só vem do vínculo explícito,
  -- nunca da ordenação alfabética do identificador. Não comparar janelas distintas.
  select distinct r.run_id posterior,p.run_id anterior
  from rodadas_demonstrativos r join radar_private.pdde_evidence_runs e using(run_id)
  cross join lateral jsonb_array_elements(e.source_refs) ref
  join rodadas_demonstrativos p on p.run_id=ref->>'run_id'
    and (p.recorded_at,p.scope_start,p.scope_end)=(r.recorded_at,r.scope_start,r.scope_end)
  where ref->>'role'='comparacao_com' and r.run_id<>p.run_id
), precedencias_anuais(posterior,anterior) as (
  select posterior,anterior from comparacoes_anuais
  union
  select p.posterior,c.anterior from precedencias_anuais p join comparacoes_anuais c on c.posterior=p.anterior
), precedencias_validas_anuais as (
  select p.* from precedencias_anuais p
  where not exists(select 1 from precedencias_anuais i where i.posterior=p.anterior and i.anterior=p.posterior)
), supersedidos_anuais as (
  -- Comparar somente campos que coexistem em rodadas ligadas; evita busca par a par.
  select distinct v.escola,v.run_id,v.action,v.field_no,v.category
  from precedencias_validas_anuais p join valores_anuais_base v on v.run_id=p.anterior
  join valores_anuais_base w on w.run_id=p.posterior
    and (w.escola,w.action,w.field_no,w.category,w.recorded_at)=
        (v.escola,v.action,v.field_no,v.category,v.recorded_at)
  where v.recorded_at=v.ultima_gravacao
), candidatos_anuais as (
  select v.*,v.recorded_at=v.ultima_gravacao and s.run_id is null candidato
  from valores_anuais_base v left join supersedidos_anuais s using(escola,run_id,action,field_no,category)
), classificados_anuais as (
  select v.*,count(*) filter(where candidato) over(partition by escola,action,field_no,category) candidatos
  from candidatos_anuais v
), valores_anuais_observados as (
  select escola,run_id,scope_start,scope_end,recorded_at,action,field_no,category,
    reference_cents,demonstrative_cents,delta_cents,status,notes,
    reference_cell,demonstrative_cell,demonstrative_formula,demonstrative_tab_state,
    case when not candidato then false when candidatos=1 then true else null end vigente_no_corte
  from classificados_anuais
), valores_anuais as (
  -- Somente a observação vigente provada; empates sem ordem ficam no histórico.
  select escola,run_id,scope_start,scope_end,recorded_at,action,field_no,category,
    reference_cents,demonstrative_cents,delta_cents,status,notes
  from valores_anuais_observados where vigente_no_corte
), campos_por_rodada as (
  select escola,run_id,scope_start,scope_end,recorded_at,
    jsonb_agg(to_jsonb(v)-array['escola','run_id','scope_start','scope_end','recorded_at']
      order by action,field_no,category) campos
  from valores_anuais_observados v group by escola,run_id,scope_start,scope_end,recorded_at
), historico_demonstrativos as (
  -- A FK (run_id,school_code) identifica a fonte do demonstrativo daquela leitura.
  -- reference_cell vem da referência registrada, não prova que sua planilha é a mesma.
  select c.*,coalesce((select jsonb_agg(p.anterior order by p.anterior)
    from precedencias_validas_anuais p where p.posterior=c.run_id),'[]'::jsonb) antecessores_mesma_gravacao,
    case when s.run_id is not null then jsonb_build_object(
    'document_name',s.document_name,'document_uri',s.document_uri,
    'document_version_at',s.document_version_at,'document_sha256',s.document_sha256) end fonte,
    case when s.run_id is null then 'sem_fonte'
      when s.document_sha256 is null then 'fonte_sem_hash'
      when s.document_version_at is null then 'hash_sem_data_da_versao'
      else 'hash_e_data_da_versao' end estado_fonte
  from campos_por_rodada c left join radar_private.pdde_quality_sources s
    on (s.run_id,s.school_code)=(c.run_id,c.escola)
), agrupado as (
  select escola,tabela,count(*) quantidade,
    jsonb_agg(registro-array['created_by','updated_by','actor_user_id','drive_url'] order by id) registros
  from todos group by escola,tabela
)
select a.escola,a.mes,a.instante,
  case when a.corte is null then 'estado_atual' else 'reconstrucao_por_eventos' end modalidade,
  coalesce((select jsonb_object_agg(g.tabela,jsonb_build_object('quantidade',g.quantidade,'dados',g.registros)) from agrupado g where g.escola=a.escola),'{}'::jsonb) operacional,
  coalesce((select jsonb_agg(to_jsonb(v)-'escola' order by v.recorded_at,v.memory_key,v.revision)
    from versoes v where v.escola=a.escola),'[]'::jsonb) versoes_financeiras,
  coalesce((select jsonb_agg(to_jsonb(f)-'escola' order by f.memory_key,f.programa) from financeiro f where f.escola=a.escola),'[]'::jsonb) memoria_financeira,
  coalesce((select jsonb_agg(to_jsonb(f)-'escola' order by f.memory_key) from financeiro_rastreado f where f.escola=a.escola),'[]'::jsonb) memoria_financeira_legado,
  coalesce((select jsonb_agg(to_jsonb(m)-'escola' order by m.recorded_at,m.run_id) from mensagens m where m.escola=a.escola),'[]'::jsonb) comunicacoes,
  coalesce((select jsonb_agg(g.registro order by g.registro->>'contact_date',g.registro->>'id') from gerais g where g.escola=a.escola),'[]'::jsonb) contatos_gerais_sem_competencia,
  coalesce((select jsonb_agg(to_jsonb(v)-'escola' order by v.action,v.field_no,v.category) from valores_anuais v where v.escola=a.escola),'[]'::jsonb) valores_demonstrativos_por_periodo,
  coalesce((select jsonb_agg(to_jsonb(h)-'escola' order by h.recorded_at,jsonb_array_length(h.antecessores_mesma_gravacao),h.run_id) from historico_demonstrativos h where h.escola=a.escola),'[]'::jsonb) historico_demonstrativos_por_periodo,
  jsonb_build_object('provisorios',case when a.corte is null then 'registro_atual'
    else 'historico a partir da observacao inicial ou evento real, ausencia anterior nao prova zero' end,
    'provisorios_marco', (select min(observed_at) from radar_private.pdde_provisional_memory_baseline),
    'financeiro','revisoes registradas ate o corte, nao prova cobertura de todos os movimentos. Legado separado por data do item e contexto da fonte',
    'rastreio','Versões e páginas guardadas na memória. A ficha retrata a gravação da revisão. Não comprova nova leitura, autoria, conta ou quitação. Índices reconstruídos não são as rodadas originais.',
    'comunicacoes',case when a.corte is null then 'metadados, hash de minuta, checklist e evidencia de envio datado quando existentes. Nao e corpo integral'
    else 'somente envios datados com rodada conhecida antes do corte, historico integral de mensagens nao comprovado' end,
    'contatos','contatos gerais nao sao atribuiveis automaticamente a competencia',
    'valores_demonstrativos','periodo da fonte, totais anuais nao sao movimento mensal nem saldo bancario. Historico por rodada, vigente_no_corte nulo indica empate sem ordem comprovada. Nao somar revisoes nem TOTAL com suas parcelas. URI da fonte e hash nao certificam a versao atual. reference_cell nao prova arquivo da referencia',
    'originais','nao consultados, estado registrado nao prova inexistencia de novas entregas') limites
from alvo a order by a.escola;
