-- A observação inicial não é uma inserção histórica. Captura o estado na
-- instalação, bloqueando somente escritas concorrentes durante a transição.
begin;
lock table public.quality_provisional_movements in share row exclusive mode;

create table radar_private.pdde_provisional_memory_baseline (
  record_id uuid primary key,
  observed_at timestamptz not null,
  record jsonb not null check (
    jsonb_typeof(record) = 'object'
    and record->>'id' is not distinct from record_id::text
  )
);
alter table radar_private.pdde_provisional_memory_baseline enable row level security;
revoke all on radar_private.pdde_provisional_memory_baseline from public, anon, authenticated, service_role;

-- Uma hora real para todas as observações; sem alterar linha, versão ou autoria.
with marco as materialized (select clock_timestamp() instante)
insert into radar_private.pdde_provisional_memory_baseline(record_id,observed_at,record)
select q.id,m.instante,to_jsonb(q)
from public.quality_provisional_movements q cross join marco m
where not exists (
  select 1 from public.audit_events a where a.table_name='quality_provisional_movements'
    and a.record_id=q.id::text
);

-- Espelha o contrato da auditoria canônica. Usa o instante efetivo da captura
-- (não o início da transação, que pode anteceder a instalação).
create function radar_private.capture_audit_event_quality_provisional()
returns trigger language plpgsql security definer set search_path = pg_catalog, public
as $$
declare
  old_row jsonb;
  new_row jsonb;
  fields text[] := '{}';
  headers jsonb;
begin
  if tg_op <> 'INSERT' then old_row := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then new_row := to_jsonb(new); end if;
  if tg_op = 'UPDATE' then
    select coalesce(array_agg(key order by key), '{}') into fields
    from jsonb_each(new_row) v where old_row->v.key is distinct from v.value;
  end if;
  headers := nullif(current_setting('request.headers', true), '')::jsonb;
  insert into public.audit_events (
    table_name,record_id,action,old_record,new_record,changed_fields,actor_user_id,request_id,occurred_at
  ) values (
    tg_table_name,coalesce(new_row->>'id',old_row->>'id'),tg_op,old_row,new_row,fields,
    auth.uid(),headers->>'x-request-id',clock_timestamp()
  );
  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function radar_private.capture_audit_event_quality_provisional() from public, anon, authenticated, service_role;
create trigger quality_provisional_movements_capture_audit
after insert or update or delete on public.quality_provisional_movements
for each row execute function radar_private.capture_audit_event_quality_provisional();

-- Só os agentes com acesso privado ao banco podem ler o marco. A observação
-- não integra audit_events e não simula a data original de criação.
create view radar_private.pdde_provisional_memory_history with (security_invoker=true) as
select 'quality_provisional_movements'::text table_name,b.record_id::text record_id,
       null::bigint id,'OBSERVACAO_INICIAL'::text action,b.observed_at occurred_at,
       null::jsonb old_record,b.record new_record
from radar_private.pdde_provisional_memory_baseline b
union all
select a.table_name,a.record_id,a.id,a.action,a.occurred_at,a.old_record,a.new_record
from public.audit_events a where a.table_name='quality_provisional_movements';
revoke all on radar_private.pdde_provisional_memory_history from public, anon, authenticated, service_role;
commit;
