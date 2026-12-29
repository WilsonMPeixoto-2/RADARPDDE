-- Protege o fechamento de uma passagem agêntica, sem bloquear edições humanas.
-- Nenhum fato/justificativa é inferido do audit log. A fila é uma visão privada.
begin;

create table radar_private.pdde_analysis_memory_start (
  singleton boolean primary key default true check (singleton),
  observed_at timestamptz not null,
  audit_id bigint not null check (audit_id >= 0)
);
insert into radar_private.pdde_analysis_memory_start(observed_at,audit_id)
select clock_timestamp(),coalesce(max(id),0) from public.audit_events;
alter table radar_private.pdde_analysis_memory_start enable row level security;
revoke all on radar_private.pdde_analysis_memory_start from public,anon,authenticated,service_role;

-- Identidade do recorte vem do registro auditado, não da coincidência de texto.
-- Para tentativas/contatos, recuperar a pendência no instante do evento.
-- Sem versão histórica vinculada, manter competência/programa desconhecidos.
create view radar_private.pdde_analysis_audit_scope with (security_invoker=true) as
select a.id event_id,a.table_name,a.record_id,a.action,a.occurred_at,
 case when a.table_name in ('pendency_attempts','pendency_contacts') then
   case when parent.action is distinct from 'DELETE'
      and (j.r->>'school_id' is null or j.r->>'school_id'=parent.new_record->>'school_id')
     then coalesce(parent.new_record->>'school_id',j.r->>'school_id')
     else j.r->>'school_id' end
   else j.r->>'school_id' end escola,
 case when a.table_name in ('pendency_attempts','pendency_contacts') then
   case when parent.action is distinct from 'DELETE'
      and (j.r->>'school_id' is null or j.r->>'school_id'=parent.new_record->>'school_id')
     then parent.new_record->>'competence_origin' end
   else coalesce(j.r->>'competence_origin',j.r->>'competence_id') end competencia,
 case when a.table_name in ('pendency_attempts','pendency_contacts') then
   case when parent.action is distinct from 'DELETE'
      and (j.r->>'school_id' is null or j.r->>'school_id'=parent.new_record->>'school_id')
     then parent.new_record->>'program_id' end
   else j.r->>'program_id' end programa,
 a.old_record->>'row_version' versao_anterior,
 a.new_record->>'row_version' versao_posterior
from public.audit_events a
cross join lateral (select coalesce(a.new_record,a.old_record) r) j
left join lateral (
  select p.action,p.new_record from public.audit_events p
  where a.table_name in ('pendency_attempts','pendency_contacts')
    and p.table_name='pendencies' and p.record_id=j.r->>'pendency_id'
    and (p.occurred_at,p.id)<=(a.occurred_at,a.id)
  order by p.occurred_at desc,p.id desc limit 1
) parent on true
where a.table_name in ('pendencies','verifications','registered_invoices','assets',
 'pendency_attempts','pendency_contacts','quality_provisional_movements');
revoke all on radar_private.pdde_analysis_audit_scope from public,anon,authenticated,service_role;

-- Uma raiz e um único sucessor por recorte/predecessor, inclusive concorrência.
-- As passagens legadas preservam suas referências; demais rodadas não são cadeias.
create unique index pdde_memory_passage_chain_unique
on radar_private.pdde_evidence_runs (
 (source_refs->0->>'escola'),(source_refs->0->>'competencia'),
 (source_refs->0->>'tarefa'),(source_refs->0->>'programa'),
 (coalesce(source_refs->0->>'anterior',''))
)
where source_refs->0->>'role'='memoria_analise_v1';

-- A associação é atômica com a passagem do catálogo, sem nova cópia de payload.
-- Uma operação auditada pode sustentar mais de uma conclusão, mas sua presença
-- em passage v2 é validada com identidade/versão real, nunca apenas texto.
create function radar_private.pdde_validate_analysis_passage()
returns trigger language plpgsql security definer set search_path=pg_catalog,radar_private,public
as $$
declare
  ref jsonb;
  op jsonb;
  c jsonb;
  ev radar_private.pdde_analysis_audit_scope%rowtype;
begin
  if tg_op in ('UPDATE','DELETE') then
    if old.source_refs->0->>'role'='memoria_analise_v1' then
      raise exception 'Passagem de memória é imutável; registre uma sucessora' using errcode='23514';
    end if;
    if tg_op='DELETE' then return old; end if;
  end if;
  ref:=new.source_refs->0;
  if ref->>'role' is distinct from 'memoria_analise_v1' then return new; end if;
  if tg_op<>'INSERT' then
    raise exception 'Passagem exige nova identidade de rodada' using errcode='23514';
  end if;
  if jsonb_array_length(new.source_refs)<>1
    or nullif(ref->>'escola','') is null or nullif(ref->>'competencia','') is null
    or nullif(ref->>'programa','') is null or nullif(ref->>'tarefa','') is null
    or ref->>'rodada' is distinct from new.run_id then
    raise exception 'Identidade ou recorte da passagem inválido' using errcode='23514';
  end if;
  if ref->>'contrato' is distinct from '2' then
    raise exception 'Nova passagem exige contrato de fechamento v2' using errcode='23514';
  end if;
  if nullif(ref->>'analisado_em','') is null then
    raise exception 'Data de análise obrigatória' using errcode='23514';
  end if;
  if nullif(ref->>'anterior','') is not null and not exists (
    select 1 from radar_private.pdde_evidence_runs p
    where p.run_id=ref->>'anterior' and p.source_refs->0->>'role'='memoria_analise_v1'
      and (p.source_refs->0->>'escola',p.source_refs->0->>'competencia',p.source_refs->0->>'programa',p.source_refs->0->>'tarefa')
       = (ref->>'escola',ref->>'competencia',ref->>'programa',ref->>'tarefa')
      and (p.source_refs->0->>'analisado_em')::timestamptz<=(ref->>'analisado_em')::timestamptz
  ) then
    raise exception 'Antecessor ausente, posterior ou de outro recorte' using errcode='23514';
  end if;
  -- Entradas históricas existentes não são retrocertificadas.
  -- Novas passagens verificam cada operação confirmada com evento real.
  if ref->>'contrato'='2' then
    if jsonb_typeof(ref->'operacoes') is distinct from 'array'
      or jsonb_typeof(ref->'fontes') is distinct from 'array'
      or jsonb_typeof(ref->'conclusoes') is distinct from 'array'
      or jsonb_typeof(ref->'lacunas') is distinct from 'array'
      or jsonb_typeof(ref->'aprendizados') is distinct from 'array'
      or jsonb_typeof(ref->'criterios_verificados') is distinct from 'array'
      or coalesce(ref->>'estado','') not in ('parcial','concluida','aguardando_evidencia')
      or nullif(btrim(ref->>'proximo_ato'),'') is null
      or nullif(btrim(ref->>'executor'),'') is null then
      raise exception 'Passagem exige estrutura, autor, estado e próximo ato' using errcode='23514';
    end if;
    for c in select value from jsonb_array_elements(ref->'conclusoes') loop
      if nullif(btrim(c->>'id'),'') is null or nullif(btrim(c->>'analise'),'') is null
        or nullif(btrim(c->>'decisao'),'') is null
        or jsonb_typeof(c->'fontes') is distinct from 'array'
        or coalesce(c->>'estado','') not in ('comprovada','parcial','sem_prova','nao_aplicavel') then
        raise exception 'Conclusão estruturalmente incompleta' using errcode='23514';
      end if;
      if exists(select 1 from jsonb_array_elements_text(c->'fontes') f(id)
         where not exists(select 1 from jsonb_array_elements(ref->'fontes') j where j->>'id'=f.id)) then
        raise exception 'Conclusão tem referência de fonte ausente' using errcode='23514';
      end if;
      if c->>'estado'='comprovada' and (
        jsonb_array_length(c->'fontes')=0 or nullif(btrim(c->>'regra'),'') is null
        or coalesce(c->>'regra_sha256','') !~ '^[0-9a-f]{64}$'
        or (select count(*) from jsonb_array_elements(ref->'criterios_verificados') b
             where b->>'conclusao'=c->>'id' and b->>'tipo' in ('criterio_versionado','fonte_regra_atual'))<>1
        or exists(select 1 from jsonb_array_elements_text(c->'fontes') f(id)
          where not exists(select 1 from jsonb_array_elements(ref->'fontes') j where j->>'id'=f.id
             and j->>'estado' in ('reutilizada','nova','alterada')
             and nullif(btrim(j->>'versao'),'') is not null
             and nullif(btrim(j->>'localizacao'),'') is not null
             and nullif(btrim(j->>'observacao'),'') is not null))
      ) then raise exception 'Conclusão comprovada exige fonte examinada e regra versionada' using errcode='23514';
      end if;
    end loop;
    if ref->>'estado'='concluida' and (
      jsonb_array_length(ref->'conclusoes')=0
      or exists(select 1 from jsonb_array_elements(ref->'lacunas') j where j->'material'='true'::jsonb)
      or exists(select 1 from jsonb_array_elements(ref->'conclusoes') j where j->>'estado' not in ('comprovada','nao_aplicavel'))
      or exists(select 1 from jsonb_array_elements(ref->'operacoes') j where j->>'estado'='impedida')
    ) then raise exception 'Não concluir análise com lacuna ou operação impedida' using errcode='23514'; end if;
    for op in select value from jsonb_array_elements(ref->'operacoes') loop
      if op->>'estado'='confirmada' then
        if coalesce(op->>'evento_auditoria','') !~ '^[1-9][0-9]{0,17}$'
          or nullif(op->>'registro','') is null or nullif(op->>'tabela','') is null
          or nullif(op->>'releitura','') is null or nullif(op->>'conclusao','') is null
          or not exists(select 1 from jsonb_array_elements(coalesce(ref->'conclusoes','[]'::jsonb)) item(value)
                        where item.value->>'id'=op->>'conclusao') then
          raise exception 'Operação confirmada exige evento, registro e conclusão' using errcode='23514';
        end if;
        select * into ev from radar_private.pdde_analysis_audit_scope
          where event_id=(op->>'evento_auditoria')::bigint;
        if not found or ev.table_name is distinct from op->>'tabela'
          or ev.record_id is distinct from op->>'registro'
          or ev.action is distinct from op->>'acao_auditoria'
          or ev.escola is distinct from ref->>'escola'
          or ev.competencia is distinct from ref->>'competencia'
          or coalesce(ev.programa,'SEM_PROGRAMA') is distinct from ref->>'programa'
          or ev.versao_anterior is distinct from op->>'antes'
          or ev.versao_posterior is distinct from op->>'depois' then
          raise exception 'Evento/versão/recorte não correspondem à operação confirmada' using errcode='23514';
        end if;
        if ev.occurred_at>(ref->>'analisado_em')::timestamptz then
          raise exception 'Operação posterior à análise declarada' using errcode='23514';
        end if;
      end if;
    end loop;
  end if;
  return new;
end;
$$;
revoke all on function radar_private.pdde_validate_analysis_passage() from public,anon,authenticated,service_role;
create trigger pdde_analysis_passage_integrity
before insert or update or delete on radar_private.pdde_evidence_runs
for each row execute function radar_private.pdde_validate_analysis_passage();

-- Escopo mínimo de observação após a instalação, não histórico fabricado.
-- Não significa que uma alteração sem passagem tenha sido feita por IA.
create view radar_private.pdde_analysis_memory_queue with (security_invoker=true) as
with linked as (
 select distinct (o->>'evento_auditoria')::bigint event_id
 from radar_private.pdde_evidence_runs r
 cross join lateral jsonb_array_elements(case when jsonb_typeof(r.source_refs->0->'operacoes')='array'
 then r.source_refs->0->'operacoes' else '[]'::jsonb end) o
 where r.source_refs->0->>'role'='memoria_analise_v1' and r.source_refs->0->>'contrato'='2'
 and o->>'estado'='confirmada' and coalesce(o->>'evento_auditoria','') ~ '^[1-9][0-9]{0,17}$'
)
select e.*, s.observed_at inicio_observacao,
 case when l.event_id is not null then 'passagem_vinculada'
      when e.escola is null or e.competencia is null then 'recorte_nao_identificado'
      else 'sem_passagem_vinculada' end estado_memoria
from radar_private.pdde_analysis_audit_scope e
cross join radar_private.pdde_analysis_memory_start s
left join linked l on l.event_id=e.event_id
where e.event_id>s.audit_id or e.occurred_at>=s.observed_at;
revoke all on radar_private.pdde_analysis_memory_queue from public,anon,authenticated,service_role;
commit;
