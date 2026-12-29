-- Memória analítica privada, sem backfill presumido e sem alterar o RADAR.
-- A primeira observação só existe após registro autorizado de evidência.
begin;

create table radar_private.pdde_financial_sources (
  school_id text not null references public.schools(id),
  source_key text not null check (source_key ~ '^[a-zA-Z0-9._:/-]{1,180}$'),
  document_key text not null check (char_length(btrim(document_key)) between 1 and 300),
  version_key text not null check (char_length(btrim(version_key)) between 1 and 180),
  document_sha256 text check (document_sha256 ~ '^[0-9a-f]{64}$'),
  kind text not null check (kind in ('extrato_bancario','comprovante_pagamento','documento_fiscal',
    'demonstrativo','relatorio_memoria','outra_evidencia')),
  location text not null check (char_length(btrim(location)) between 1 and 1000),
  evidence_run_id text not null references radar_private.pdde_evidence_runs(run_id),
  observed_on date not null,
  recorded_at timestamptz not null default clock_timestamp(),
  primary key (school_id,source_key),
  unique (school_id,document_key,version_key)
);

create table radar_private.pdde_financial_accounts (
  school_id text not null references public.schools(id),
  account_key text not null check (account_key ~ '^[a-zA-Z0-9._-]{1,100}$'),
  label text not null check (char_length(btrim(label)) between 1 and 160),
  account_kind text not null check (account_kind in ('corrente','investimento','outra')),
  source_key text not null,
  source_locator text not null check (char_length(btrim(source_locator)) between 1 and 500),
  recorded_at timestamptz not null default clock_timestamp(),
  primary key (school_id,account_key),
  foreign key (school_id,source_key) references radar_private.pdde_financial_sources(school_id,source_key)
);

-- Uma posição de extrato por conta e intervalo exatos. Revisões não somam.
create table radar_private.pdde_financial_statement_revisions (
  school_id text not null,
  account_key text not null,
  period_start date not null,
  period_end date not null check (period_end >= period_start),
  revision integer not null check (revision > 0),
  source_key text not null,
  source_locator text not null check (char_length(btrim(source_locator)) between 1 and 500),
  observed_on date not null,
  opening_cents bigint,
  closing_cents bigint,
  reported_movement_count integer check (reported_movement_count >= 0),
  coverage text not null check (coverage in ('integral','parcial','nao_apurada')),
  revision_note text not null check (char_length(btrim(revision_note)) between 1 and 1000),
  recorded_at timestamptz not null default clock_timestamp(),
  primary key (school_id,account_key,period_start,period_end,revision),
  foreign key (school_id,account_key) references radar_private.pdde_financial_accounts(school_id,account_key),
  foreign key (school_id,source_key) references radar_private.pdde_financial_sources(school_id,source_key),
  check (coverage <> 'integral' or reported_movement_count is not null)
);

-- movement_key identifica uma linha/fato bancário, nunca apenas o valor/data.
-- Revogar uma interpretação equivocada exige nova revisão retirada, não DELETE.
create table radar_private.pdde_financial_movement_revisions (
  school_id text not null,
  account_key text not null,
  movement_key text not null check (movement_key ~ '^[a-zA-Z0-9._:/-]{1,180}$'),
  revision integer not null check (revision > 0),
  state text not null check (state in ('observado','retirado')),
  effective_on date not null,
  competence_id text references public.competences(id),
  program_id text references public.programs(id),
  kind text check (kind in ('repasse','rendimento','juros_credito','juros_debito','deposito',
    'ressarcimento','pagamento','tarifa','devolucao','transferencia_interna','aplicacao','resgate',
    'estorno','outro','nao_identificado')),
  amount_cents bigint,
  source_key text not null,
  source_locator text not null check (char_length(btrim(source_locator)) between 1 and 500),
  observed_on date not null,
  allocation_count integer not null check (allocation_count >= 0),
  revision_note text not null check (char_length(btrim(revision_note)) between 1 and 1000),
  recorded_at timestamptz not null default clock_timestamp(),
  primary key (school_id,account_key,movement_key,revision),
  foreign key (school_id,account_key) references radar_private.pdde_financial_accounts(school_id,account_key),
  foreign key (school_id,source_key) references radar_private.pdde_financial_sources(school_id,source_key),
  check ((state='retirado' and amount_cents is null and kind is null and allocation_count=0)
    or (state='observado' and amount_cents is not null and amount_cents<>0 and kind is not null)),
  check (kind not in ('repasse','rendimento','juros_credito','deposito','ressarcimento','resgate') or amount_cents>0),
  check (kind not in ('pagamento','tarifa','devolucao','juros_debito','aplicacao') or amount_cents<0),
  check (allocation_count=0 or kind in ('pagamento','ressarcimento','estorno'))
);

-- Associação N:N à versão auditada da despesa, não uma segunda NF.
-- O audit_event antigo continua válido mesmo se a NF for excluída do cadastro.
create table radar_private.pdde_financial_invoice_allocations (
  school_id text not null,
  account_key text not null,
  movement_key text not null,
  movement_revision integer not null,
  invoice_id text not null,
  invoice_revision integer not null check (invoice_revision > 0),
  invoice_audit_event_id bigint not null references public.audit_events(id),
  allocated_cents bigint not null check (allocated_cents > 0),
  source_key text not null,
  source_locator text not null check (char_length(btrim(source_locator)) between 1 and 500),
  primary key (school_id,account_key,movement_key,movement_revision,invoice_id),
  foreign key (school_id,account_key,movement_key,movement_revision)
    references radar_private.pdde_financial_movement_revisions(school_id,account_key,movement_key,revision),
  foreign key (school_id,source_key) references radar_private.pdde_financial_sources(school_id,source_key)
);

create index pdde_financial_movement_by_account_cut on radar_private.pdde_financial_movement_revisions
  (school_id,account_key,movement_key,revision desc,recorded_at);
create index pdde_financial_movement_by_source_line on radar_private.pdde_financial_movement_revisions
  (school_id,account_key,source_key,source_locator);
create index pdde_financial_allocations_by_invoice on radar_private.pdde_financial_invoice_allocations
  (school_id,invoice_id,invoice_revision);

-- Carimbo sempre do momento de gravação; data anterior só pertence a observed_on/effective_on.
create function radar_private.pdde_financial_capture_timestamp() returns trigger
language plpgsql set search_path=pg_catalog as $$
begin
  new.recorded_at := clock_timestamp();
  return new;
end; $$;

create function radar_private.pdde_financial_reject_mutation() returns trigger
language plpgsql set search_path=pg_catalog as $$
begin
  raise exception using errcode='55000', message='FINANCIAL_MEMORY_APPEND_ONLY';
end; $$;

-- Protege a série contra lacunas e concorrência. Uma fonte integral requer extrato.
create function radar_private.pdde_financial_next_statement() returns trigger
language plpgsql set search_path=pg_catalog,radar_private as $$
declare previous_revision integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('pdde.statement:'||new.school_id||':'||new.account_key||':'||new.period_start||':'||new.period_end,0));
  select max(revision) into previous_revision from radar_private.pdde_financial_statement_revisions
    where (school_id,account_key,period_start,period_end)=(new.school_id,new.account_key,new.period_start,new.period_end);
  if new.revision<>coalesce(previous_revision,0)+1 then
    raise exception using errcode='40001', message='FINANCIAL_MEMORY_REVISION_CONFLICT';
  end if;
  if new.coverage='integral' and not exists(select 1 from radar_private.pdde_financial_sources
      where (school_id,source_key)=(new.school_id,new.source_key) and kind='extrato_bancario') then
    raise exception using errcode='23514', message='FINANCIAL_COVERAGE_REQUIRES_STATEMENT';
  end if;
  new.recorded_at:=clock_timestamp();
  return new;
end; $$;

create function radar_private.pdde_financial_next_movement() returns trigger
language plpgsql set search_path=pg_catalog,radar_private as $$
declare previous_revision integer;
begin
  perform pg_advisory_xact_lock(hashtextextended('pdde.movement:'||new.school_id||':'||new.account_key||':'||new.movement_key,0));
  select max(revision) into previous_revision from radar_private.pdde_financial_movement_revisions
    where (school_id,account_key,movement_key)=(new.school_id,new.account_key,new.movement_key);
  if new.revision<>coalesce(previous_revision,0)+1 then
    raise exception using errcode='40001', message='FINANCIAL_MEMORY_REVISION_CONFLICT';
  end if;
  if previous_revision is null and new.state='retirado' then
    raise exception using errcode='23514', message='FINANCIAL_WITHDRAWAL_WITHOUT_PREVIOUS_OBSERVATION';
  end if;
  -- Não introduzir outro ID para uma linha já observada na MESMA versão documental.
  -- Duas fontes diferentes exigem cotejo da identidade estável antes da gravação.
  perform pg_advisory_xact_lock(hashtextextended('pdde.source-line:'||new.school_id||':'||new.account_key||':'||new.source_key||':'||new.source_locator,0));
  if exists(select 1 from radar_private.pdde_financial_movement_revisions r
      where (school_id,account_key,source_key,source_locator)=(new.school_id,new.account_key,new.source_key,new.source_locator)
        and r.movement_key<>new.movement_key) then
    raise exception using errcode='23505', message='FINANCIAL_SOURCE_LINE_ALREADY_LINKED';
  end if;
  new.recorded_at:=clock_timestamp();
  return new;
end; $$;

create function radar_private.pdde_financial_validate_allocation() returns trigger
language plpgsql set search_path=pg_catalog,radar_private as $$
declare m radar_private.pdde_financial_movement_revisions%rowtype;
declare n integer; total numeric;
begin
  select * into strict m from radar_private.pdde_financial_movement_revisions
    where (school_id,account_key,movement_key,revision)=(new.school_id,new.account_key,new.movement_key,new.movement_revision)
    for update;
  if not exists(select 1 from public.audit_events a where a.id=new.invoice_audit_event_id
     and a.table_name='registered_invoices' and a.record_id=new.invoice_id
     and a.action in ('INSERT','UPDATE') and a.new_record->>'id'=new.invoice_id
     and a.new_record->>'school_id'=new.school_id and a.new_record->>'row_version'=new.invoice_revision::text
     and a.occurred_at<=m.recorded_at
     and (m.program_id is null or a.new_record->>'program_id'=m.program_id)) then
    raise exception using errcode='23514', message='FINANCIAL_INVOICE_VERSION_NOT_PROVEN';
  end if;
  if not exists(select 1 from radar_private.pdde_financial_sources s
    where (s.school_id,s.source_key)=(new.school_id,new.source_key) and s.recorded_at<=m.recorded_at) then
    raise exception using errcode='23514', message='FINANCIAL_ALLOCATION_SOURCE_NOT_OBSERVED';
  end if;
  select count(*),sum(allocated_cents) into n,total from radar_private.pdde_financial_invoice_allocations a
    where (a.school_id,a.account_key,a.movement_key,a.movement_revision)=(new.school_id,new.account_key,new.movement_key,new.movement_revision);
  if n>=m.allocation_count or coalesce(total,0)+new.allocated_cents>abs(m.amount_cents::numeric) then
    raise exception using errcode='23514', message='FINANCIAL_MOVEMENT_OVERALLOCATED';
  end if;
  return new;
end; $$;

-- Cada revisão é um conjunto atômico e imutável de alocações.
-- Nem inserções tardias nem omissão silenciosa de um vínculo são permitidas.
create function radar_private.pdde_financial_assert_allocation_set() returns trigger
language plpgsql set search_path=pg_catalog,radar_private as $$
begin
  if new.allocation_count<>(select count(*) from radar_private.pdde_financial_invoice_allocations a
    where (a.school_id,a.account_key,a.movement_key,a.movement_revision)=(new.school_id,new.account_key,new.movement_key,new.revision)) then
    raise exception using errcode='23514', message='FINANCIAL_ALLOCATION_SET_INCOMPLETE';
  end if;
  return new;
end; $$;

create trigger financial_sources_timestamp before insert on radar_private.pdde_financial_sources
  for each row execute function radar_private.pdde_financial_capture_timestamp();
create trigger financial_accounts_timestamp before insert on radar_private.pdde_financial_accounts
  for each row execute function radar_private.pdde_financial_capture_timestamp();
create trigger financial_statements_next before insert on radar_private.pdde_financial_statement_revisions
  for each row execute function radar_private.pdde_financial_next_statement();
create trigger financial_movements_next before insert on radar_private.pdde_financial_movement_revisions
  for each row execute function radar_private.pdde_financial_next_movement();
create trigger financial_allocations_check before insert on radar_private.pdde_financial_invoice_allocations
  for each row execute function radar_private.pdde_financial_validate_allocation();
create constraint trigger financial_movements_complete_allocations after insert on radar_private.pdde_financial_movement_revisions
  deferrable initially deferred for each row execute function radar_private.pdde_financial_assert_allocation_set();

do $$
declare t text;
begin
  foreach t in array array['pdde_financial_sources','pdde_financial_accounts','pdde_financial_statement_revisions',
      'pdde_financial_movement_revisions','pdde_financial_invoice_allocations'] loop
    execute format('alter table radar_private.%I enable row level security',t);
    execute format('revoke all on radar_private.%I from public, anon, authenticated, service_role',t);
    execute format('create trigger financial_append_only before update or delete on radar_private.%I for each row execute function radar_private.pdde_financial_reject_mutation()',t);
    execute format('create trigger financial_no_truncate before truncate on radar_private.%I for each statement execute function radar_private.pdde_financial_reject_mutation()',t);
  end loop;
end $$;

-- Corte por data de conhecimento, NÃO por data bancária. Somente depois de
-- escolher a última revisão de cada movimento aplicamos o intervalo efetivo.
-- Senão, uma correção retroativa de competência poderia duplicar o movimento.
create function radar_private.pdde_financial_period(
  p_school_id text, p_account_key text, p_start date, p_end date, p_cut timestamptz
) returns jsonb language sql stable security invoker set search_path=pg_catalog,radar_private as $$
with account as (
  select a.account_key from radar_private.pdde_financial_accounts a
    where (a.school_id,a.account_key)=(p_school_id,p_account_key) and a.recorded_at<=p_cut
      and p_end>=p_start and p_cut is not null
), statement as (
  select s.* from radar_private.pdde_financial_statement_revisions s
  join account a on a.account_key=s.account_key
  where (s.school_id,s.period_start,s.period_end)=(p_school_id,p_start,p_end) and s.recorded_at<=p_cut
  order by s.revision desc limit 1
), latest as (
  select distinct on(m.movement_key) m.*
  from radar_private.pdde_financial_movement_revisions m join account a on a.account_key=m.account_key
  where m.school_id=p_school_id and m.recorded_at<=p_cut
  order by m.movement_key,m.revision desc
), movements as (
  select * from latest where state='observado' and effective_on between p_start and p_end
), amounts as (
  select count(*) n, sum(amount_cents) net,
    count(*) filter(where kind in ('nao_identificado','outro')) unknowns
  from movements
), assessed as (
  select a.*,s.revision statement_revision,s.source_key,s.source_locator,s.observed_on,s.recorded_at,
    s.opening_cents,s.closing_cents,s.reported_movement_count,s.coverage,
    case
      when s.revision is null then 'sem_extrato_periodo_exato'
      when s.coverage<>'integral' then 'cobertura_parcial'
      when s.reported_movement_count<>a.n then 'quantidade_divergente'
      when s.opening_cents is null or s.closing_cents is null then 'saldo_sem_prova'
      when s.opening_cents::numeric+coalesce(a.net,0)<>s.closing_cents::numeric then 'saldo_divergente'
      else 'aritmetica_confere'
    end reconciliation
  from amounts a left join statement s on true
), by_kind as (
  select k.kind,sum(m.amount_cents) total_observed
  from unnest(array['repasse','rendimento','juros_credito','juros_debito','deposito','ressarcimento',
     'pagamento','tarifa','devolucao','transferencia_interna','aplicacao','resgate','estorno','outro','nao_identificado']) k(kind)
  left join movements m on m.kind=k.kind
  group by k.kind
)
select case when not exists(select 1 from account) then null else jsonb_build_object(
  'school_id',p_school_id,'account_key',p_account_key,'period_start',p_start,'period_end',p_end,'cut',p_cut,
  'statement',(select (to_jsonb(s)-'school_id'-'account_key')||jsonb_build_object('source',to_jsonb(f)-'school_id')
    from statement s join radar_private.pdde_financial_sources f
    on (f.school_id,f.source_key)=(s.school_id,s.source_key)),
  'reconciliation',a.reconciliation,'observed_movements',a.n,'unclassified_movements',a.unknowns,
  'observed_net_cents',a.net,
  'reconciled_net_cents',case when a.reconciliation='aritmetica_confere' then coalesce(a.net,0) end,
  'balance_delta_cents',case when a.reconciliation in ('aritmetica_confere','saldo_divergente')
    then a.closing_cents::numeric-a.opening_cents::numeric-coalesce(a.net,0) end,
  'observed_totals_by_kind_cents',(select jsonb_object_agg(kind,total_observed) from by_kind),
  'reconciled_totals_by_kind_cents',case when a.reconciliation='aritmetica_confere' and a.unknowns=0 then
    (select jsonb_object_agg(kind,coalesce(total_observed,0)) from by_kind) end,
  'movement_revisions',coalesce((select jsonb_agg(jsonb_build_object(
    'movement_key',m.movement_key,'revision',m.revision,'effective_on',m.effective_on,
    'competence_id',m.competence_id,'program_id',m.program_id,'kind',m.kind,'amount_cents',m.amount_cents,
    'source_key',m.source_key,'source_locator',m.source_locator,'observed_on',m.observed_on,'recorded_at',m.recorded_at,
    'source',(select to_jsonb(f)-'school_id' from radar_private.pdde_financial_sources f
      where (f.school_id,f.source_key)=(m.school_id,m.source_key)),
    'allocation_count',m.allocation_count,
    'invoice_links',coalesce((select jsonb_agg((to_jsonb(l)-'school_id'-'account_key'-'movement_key'-'movement_revision')
      ||jsonb_build_object('source',to_jsonb(f)-'school_id','invoice_face_value_cents',(a.new_record->>'amount')::numeric*100,
        'invoice_audit_at',a.occurred_at)
        order by l.invoice_id) from radar_private.pdde_financial_invoice_allocations l
      join radar_private.pdde_financial_sources f on (f.school_id,f.source_key)=(l.school_id,l.source_key)
      join public.audit_events a on a.id=l.invoice_audit_event_id
      where (l.school_id,l.account_key,l.movement_key,l.movement_revision)=(m.school_id,m.account_key,m.movement_key,m.revision)),
      '[]'::jsonb))
    order by m.effective_on,m.movement_key) from movements m),'[]'::jsonb)
) end from assessed a
$$;


-- Percorrer em sentido inverso: uma NF pode ter várias alocações de
-- movimentos em diferentes competências/contas. Não certificar quitação a
-- partir da soma parcial: o valor documental e os pagamentos são distintos.
create function radar_private.pdde_financial_invoice_links(
  p_school_id text,p_invoice_id text,p_cut timestamptz
) returns jsonb language sql stable security invoker set search_path=pg_catalog,radar_private as $$
with latest as (
  select distinct on (m.account_key,m.movement_key) m.*
  from radar_private.pdde_financial_movement_revisions m
  where m.school_id=p_school_id and m.recorded_at<=p_cut
  order by m.account_key,m.movement_key,m.revision desc
), links as (
  select l.invoice_revision,l.invoice_audit_event_id,a.occurred_at invoice_audit_at,
    (a.new_record->>'amount')::numeric*100 invoice_face_value_cents,
    m.account_key,m.movement_key,m.revision movement_revision,m.effective_on,m.competence_id,m.kind,
    m.recorded_at,m.amount_cents movement_cents,l.allocated_cents,
    case when m.amount_cents<0 then -l.allocated_cents else l.allocated_cents end signed_allocation_cents,
    l.source_locator,to_jsonb(f)-'school_id' source
  from latest m join radar_private.pdde_financial_invoice_allocations l
    on (l.school_id,l.account_key,l.movement_key,l.movement_revision)=(m.school_id,m.account_key,m.movement_key,m.revision)
  join radar_private.pdde_financial_sources f on (f.school_id,f.source_key)=(l.school_id,l.source_key)
  join public.audit_events a on a.id=l.invoice_audit_event_id
  where m.state='observado' and l.invoice_id=p_invoice_id
)
select jsonb_build_object('school_id',p_school_id,'invoice_id',p_invoice_id,'cut',p_cut,
  'observed_links',count(*),
  'observed_debits_allocated_cents',sum(allocated_cents) filter(where signed_allocation_cents<0),
  'observed_credits_allocated_cents',sum(allocated_cents) filter(where signed_allocation_cents>0),
  'observed_net_allocated_cents',sum(signed_allocation_cents),
  'links',coalesce(jsonb_agg(to_jsonb(links) order by effective_on,account_key,movement_key),'[]'::jsonb),
  'limite','Valores observados, não comprovam quitação nem cobertura integral. NULL não representa zero.')
from links
$$;

revoke all on function radar_private.pdde_financial_capture_timestamp(),
 radar_private.pdde_financial_reject_mutation(),radar_private.pdde_financial_next_statement(),
 radar_private.pdde_financial_next_movement(),radar_private.pdde_financial_validate_allocation(),
 radar_private.pdde_financial_assert_allocation_set(),radar_private.pdde_financial_period(text,text,date,date,timestamptz),
 radar_private.pdde_financial_invoice_links(text,text,timestamptz)
 from public,anon,authenticated,service_role;

comment on function radar_private.pdde_financial_period(text,text,date,date,timestamptz) is
 'Leitura privada. Aritmética confere não certifica identidade ou mérito da análise; sem extrato integral/contagem/saldo comprovados, totais conciliados permanecem nulos. Pagamentos não equivalem a valores fiscais. Transferências internas e investimentos não compõem repasses/despesas.';
commit;
