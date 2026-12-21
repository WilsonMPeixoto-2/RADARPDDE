-- Uma revisão de cada registro por origem. Nenhuma cópia de saldo ou texto no Git.
-- A revisão geral compara o banco com o último marco, não com o Drive.
with versoes as (
  select 'pendencies' origem,id,row_version::text v from public.pendencies
  union all select 'verifications',id,row_version::text from public.verifications
  union all select 'registered_invoices',id,row_version::text from public.registered_invoices
  union all select 'assets',id,row_version::text from public.assets
  union all select 'pendency_contacts',id,row_version::text from public.pendency_contacts
  union all select 'pendency_attempts',id,row_version::text from public.pendency_attempts
  union all select 'quality_provisional_movements',id::text,row_version::text from public.quality_provisional_movements
  union all select 'schools',id,row_version::text from public.schools
  union all select 'school_programs',id,row_version::text from public.school_programs
  union all select 'programs',id,row_version::text from public.programs
  union all select 'pdde_financial_memory',school_id||'/'||memory_key,revision::text
    from (select school_id,memory_key,max(revision) revision from radar_private.pdde_financial_memory group by 1,2) m
  union all select 'pdde_evidence_runs',run_id,fingerprint_sha256
    from radar_private.pdde_evidence_runs where source_refs->0->>'role' is distinct from 'marco_continuidade_v1'
  union all select 'pdde_mail_dispatches',run_id||'/'||school_code,
    encode(sha256(convert_to(((to_jsonb(m)-'sent_at')||jsonb_build_object('sent_epoch',extract(epoch from m.sent_at)))::text,'UTF8')),'hex') from radar_private.pdde_mail_dispatches m
), por_origem as (
  select origem,count(*) n,jsonb_object_agg(id,v) itens from versoes group by 1
), inventario as (
  select jsonb_object_agg(origem,n) totais,jsonb_object_agg(origem,itens) itens from por_origem
), medicao as (
  select *,encode(sha256(convert_to(itens::text,'UTF8')),'hex') revisao from inventario
), ultimo as (
  select run_id,recorded_at,fingerprint_sha256,source_refs->0 ref
  from radar_private.pdde_evidence_runs
  where kind='radar_pendencias' and source_refs->0->>'role'='marco_continuidade_v1'
  order by recorded_at desc,run_id desc limit 1
)
-- RESULTADO DE LEITURA
select statement_timestamp() consultado_em,m.revisao,m.totais,u.run_id marco,u.recorded_at gravado_em,
  u.ref->>'commit' commit_conferido,u.ref->>'git' caminho,u.ref->>'blob' arquivo_conferido,
  case when u.run_id is null then 'sem_marco'
       when u.fingerprint_sha256<>encode(sha256(convert_to((u.ref->'versoes')::text,'UTF8')),'hex')
         or u.ref->'versoes' is null then 'verificar_integridade_marco'
       when u.fingerprint_sha256<>m.revisao then 'mudancas_desde_marco'
       else 'versoes_coincidem' end controle,
  (select coalesce(jsonb_object_agg(origem,n),'{}'::jsonb)
   from (select coalesce(a.origem,b.origem) origem,count(*) n
         from versoes a full join
           (select t.key origem,k.key id,k.value v from jsonb_each(u.ref->'versoes') t,
             jsonb_each_text(t.value) k) b using(origem,id)
         where a.v is distinct from b.v group by 1) diferencas) mudancas_por_origem
from medicao m left join ultimo u on true;
