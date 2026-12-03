alter table radar_private.pdde_pendency_snapshots
  alter column program_id drop not null;

comment on column radar_private.pdde_pendency_snapshots.program_id is
  'Canonical program_id, including NULL when there is no action identified on the source row.';
