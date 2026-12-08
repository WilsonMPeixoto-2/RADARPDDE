-- Historical evidence for authorized operational queries. It is outside the application API.
create schema if not exists radar_private;

create table radar_private.pdde_evidence_runs (
  run_id text primary key,
  kind text not null check (kind in ('outlook_pendencias', 'qualidade_bloco_2', 'radar_pendencias')),
  observed_on date not null,
  scope_start date not null,
  scope_end date not null check (scope_end >= scope_start),
  title text not null,
  fingerprint_sha256 text not null check (fingerprint_sha256 ~ '^[0-9a-f]{64}$'),
  source_refs jsonb not null check (jsonb_typeof(source_refs) = 'array'),
  recorded_at timestamptz not null default now()
);

create table radar_private.pdde_quality_sources (
  run_id text not null references radar_private.pdde_evidence_runs (run_id),
  school_code text not null check (school_code ~ '^[0-9]{2}[.][0-9]{2}[.][0-9]{3}$'),
  school_name text not null,
  batch smallint not null check (batch > 0),
  document_name text,
  document_uri text,
  document_version_at timestamptz,
  document_sha256 text check (document_sha256 ~ '^[0-9a-f]{64}$'),
  primary key (run_id, school_code)
);

create index pdde_quality_sources_by_school
  on radar_private.pdde_quality_sources (school_code, run_id);

create table radar_private.pdde_quality_amounts (
  run_id text not null,
  school_code text not null,
  action text not null check (btrim(action) <> ''),
  field_no smallint not null check (field_no in (8, 9)),
  category text not null check (category in ('Custeio', 'Capital')),
  reference_cents bigint,
  reference_cell text,
  demonstrative_cents bigint,
  demonstrative_cell text,
  demonstrative_formula text,
  demonstrative_tab_state text,
  delta_cents bigint,
  status text not null check (status in ('coincide', 'vazio_zero', 'diverge', 'nao_conferido')),
  notes text,
  primary key (run_id, school_code, action, field_no, category),
  foreign key (run_id, school_code)
    references radar_private.pdde_quality_sources (run_id, school_code),
  check ((status = 'nao_conferido') = (delta_cents is null)),
  check (delta_cents is null or delta_cents = coalesce(demonstrative_cents, 0) - coalesce(reference_cents, 0)),
  check (status = 'nao_conferido' or status = case
    when delta_cents <> 0 then 'diverge'
    when reference_cents is distinct from demonstrative_cents then 'vazio_zero'
    else 'coincide'
  end),
  check (status = 'nao_conferido' or reference_cell is not null),
  check (status = 'nao_conferido' or action = 'TOTAL' or demonstrative_cell is not null)
);

create table radar_private.pdde_mail_dispatches (
  run_id text not null references radar_private.pdde_evidence_runs (run_id),
  school_code text not null check (school_code ~ '^[0-9]{2}[.][0-9]{2}[.][0-9]{3}$'),
  school_name text not null,
  batch smallint not null check (batch > 0),
  planned_to text,
  planned_cc text,
  draft_subject text not null,
  draft_file text not null,
  draft_sha256 text not null check (draft_sha256 ~ '^[0-9a-f]{64}$'),
  draft_checklist jsonb not null check (jsonb_typeof(draft_checklist) = 'array'),
  status text not null check (status in ('enviado_rodada', 'enviado_anterior', 'envio_nao_apurado')),
  sent_subject text,
  sent_at timestamptz,
  sent_evidence text,
  primary key (run_id, school_code),
  check ((sent_at is not null and sent_subject is not null and sent_evidence is not null)
    or (sent_at is null and sent_subject is null and sent_evidence is null)),
  check ((status = 'envio_nao_apurado') = (sent_at is null))
);

create index pdde_mail_dispatches_by_school
  on radar_private.pdde_mail_dispatches (school_code, sent_at desc);

create table radar_private.pdde_pendency_snapshots (
  run_id text not null references radar_private.pdde_evidence_runs (run_id),
  pendency_id text not null,
  school_code text not null check (school_code ~ '^[0-9]{2}[.][0-9]{2}[.][0-9]{3}$'),
  competence_origin text not null,
  program_id text not null,
  document_key text not null,
  status text not null,
  next_actor text,
  reason text,
  source_version integer not null,
  source_updated_at timestamptz not null,
  primary key (run_id, pendency_id)
);

create index pdde_pendency_snapshots_by_school
  on radar_private.pdde_pendency_snapshots (school_code, run_id);

alter table radar_private.pdde_evidence_runs enable row level security;
alter table radar_private.pdde_quality_sources enable row level security;
alter table radar_private.pdde_quality_amounts enable row level security;
alter table radar_private.pdde_mail_dispatches enable row level security;
alter table radar_private.pdde_pendency_snapshots enable row level security;

revoke all privileges on table
  radar_private.pdde_evidence_runs,
  radar_private.pdde_quality_sources,
  radar_private.pdde_quality_amounts,
  radar_private.pdde_mail_dispatches,
  radar_private.pdde_pendency_snapshots
from public, anon, authenticated, service_role;

comment on table radar_private.pdde_evidence_runs is
  'Versioned, historical PDDE evidence. Keep current institutional status in the canonical RADAR tables.';
comment on table radar_private.pdde_quality_amounts is
  'Comparison of recorded Block 2 values in BRL cents. NULL preserves blank cells. TOTAL rows are school totals; exclude them from action summaries.';
comment on table radar_private.pdde_mail_dispatches is
  'Draft evidence and Outlook Sent Items confirmation. Planned addresses and draft text preserve the prepared material; neither asserts current pending status or recipient delivery.';
comment on table radar_private.pdde_pendency_snapshots is
  'Dated snapshots of canonical pendency rows, for comparison by pendency ID and source version.';
