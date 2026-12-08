-- A memória documenta uma observação, preservando as versões anteriores.
create table radar_private.pdde_financial_memory (
  school_id text not null references public.schools (id),
  memory_key text not null check (memory_key ~ '^[a-z0-9][a-z0-9-]{0,79}$'),
  revision integer not null check (revision > 0),
  period_start date not null,
  period_end date not null check (period_end >= period_start),
  observed_on date not null,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  snapshot jsonb not null check (
    jsonb_typeof(snapshot) = 'object'
    and (snapshot #>> '{contexto,unidade,id}') is not distinct from school_id
    and octet_length(snapshot::text) <= 524288
  ),
  revision_note text not null check (char_length(btrim(revision_note)) between 1 and 1000),
  recorded_by uuid,
  recorded_at timestamptz not null default now(),
  primary key (school_id, memory_key, revision)
);

alter table radar_private.pdde_financial_memory enable row level security;
revoke all on table radar_private.pdde_financial_memory from public, anon, authenticated;

create function radar_private.can_access_pdde_financial_memory(
  p_school_id text,
  p_write boolean
) returns boolean
language sql
stable
security definer
set search_path = pg_catalog, radar_private
as $$
  select auth.uid() is not null
    and coalesce(radar_private.current_app_role() in ('technical_admin', 'federal_assistant', 'controller'), false)
    and case when p_write then radar_private.can_write_school(p_school_id)
             else radar_private.can_access_school(p_school_id) end
$$;

revoke all on function radar_private.can_access_pdde_financial_memory(text, boolean)
  from public, anon, authenticated;

create function public.list_pdde_financial_memory(p_school_id text) returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, radar_private
as $$
begin
  if not radar_private.can_access_pdde_financial_memory(p_school_id, false) then
    raise exception using errcode = '42501', message = 'AUTHORIZATION_DENIED';
  end if;
  return jsonb_build_object(
    'can_write', radar_private.can_access_pdde_financial_memory(p_school_id, true),
    'records', coalesce((
      select jsonb_agg(to_jsonb(entry) order by entry.period_end desc, entry.memory_key, entry.revision desc)
      from (
        select m.memory_key, m.revision, m.period_start, m.period_end, m.observed_on,
               m.recorded_at, m.title, m.revision_note
        from radar_private.pdde_financial_memory m
        where m.school_id = p_school_id
      ) entry
    ), '[]'::jsonb)
  );
end;
$$;

create function public.read_pdde_financial_memory(
  p_school_id text, p_memory_key text, p_revision integer default null
) returns jsonb
language plpgsql
stable
security definer
set search_path = pg_catalog, radar_private
as $$
declare
  result jsonb;
begin
  if not radar_private.can_access_pdde_financial_memory(p_school_id, false) then
    raise exception using errcode = '42501', message = 'AUTHORIZATION_DENIED';
  end if;
  select to_jsonb(m) into result
  from radar_private.pdde_financial_memory m
  where m.school_id = p_school_id and m.memory_key = p_memory_key
    and (p_revision is null or m.revision = p_revision)
  order by m.revision desc limit 1;
  return result;
end;
$$;

create function public.save_pdde_financial_memory(
  p_school_id text, p_memory_key text, p_expected_revision integer,
  p_period_start date, p_period_end date, p_observed_on date,
  p_title text, p_snapshot jsonb, p_revision_note text
) returns jsonb
language plpgsql
security definer
set search_path = pg_catalog, radar_private
as $$
declare
  previous radar_private.pdde_financial_memory%rowtype;
  saved radar_private.pdde_financial_memory%rowtype;
begin
  if not radar_private.can_access_pdde_financial_memory(p_school_id, true) then
    raise exception using errcode = '42501', message = 'AUTHORIZATION_DENIED';
  end if;
  if p_memory_key is null or p_memory_key !~ '^[a-z0-9][a-z0-9-]{0,79}$'
     or p_expected_revision is null or p_expected_revision < 0
     or p_period_start is null or p_period_end is null or p_period_end < p_period_start
     or p_observed_on is null or nullif(btrim(p_title), '') is null or char_length(btrim(p_title)) > 160
     or nullif(btrim(p_revision_note), '') is null or char_length(btrim(p_revision_note)) > 1000
     or jsonb_typeof(p_snapshot) is distinct from 'object'
     or (p_snapshot #>> '{contexto,unidade,id}') is distinct from p_school_id
     or octet_length(p_snapshot::text) > 524288 then
    raise exception using errcode = '22023', message = 'VALIDATION_ERROR';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_school_id || ':' || p_memory_key, 0));
  select m.* into previous
  from radar_private.pdde_financial_memory m
  where m.school_id = p_school_id and m.memory_key = p_memory_key
  order by m.revision desc limit 1;
  if previous.revision = p_expected_revision + 1
     and previous.recorded_by = auth.uid()
     and (previous.period_start, previous.period_end, previous.observed_on,
          previous.title, previous.snapshot, previous.revision_note)
         is not distinct from (p_period_start, p_period_end, p_observed_on,
                               btrim(p_title), p_snapshot, btrim(p_revision_note)) then
    return to_jsonb(previous);
  end if;
  if coalesce(previous.revision, 0) <> p_expected_revision then
    raise exception using errcode = '40001', message = 'OPTIMISTIC_CONFLICT';
  end if;
  insert into radar_private.pdde_financial_memory
     (school_id,memory_key,revision,period_start,period_end,observed_on,title,snapshot,revision_note,recorded_by)
  values (p_school_id, p_memory_key, p_expected_revision + 1, p_period_start, p_period_end,
          p_observed_on, btrim(p_title), p_snapshot, btrim(p_revision_note), auth.uid())
  returning * into saved;
  return to_jsonb(saved);
end;
$$;

revoke all on function public.list_pdde_financial_memory(text) from public, anon, authenticated;
revoke all on function public.read_pdde_financial_memory(text, text, integer) from public, anon, authenticated;
revoke all on function public.save_pdde_financial_memory(text, text, integer, date, date, date, text, jsonb, text)
  from public, anon, authenticated;
grant execute on function public.list_pdde_financial_memory(text) to authenticated;
grant execute on function public.read_pdde_financial_memory(text, text, integer) to authenticated;
grant execute on function public.save_pdde_financial_memory(text, text, integer, date, date, date, text, jsonb, text)
  to authenticated;
