-- Memória de análises anteriores: seleção por identidade, não por semelhança textual.
-- Não conclui que uma rodada anual cobriu o mês nem que um arquivo mudou.
with entrada as (
 select '2026-11'::text as mes,array['04.00.000']::text[] as escolas
), alvo as (
 select s.id escola,s.designation codigo,e.mes,to_date(e.mes||'-01','YYYY-MM-DD') inicio
 from public.schools s cross join entrada e where s.id=any(e.escolas)
), rodadas as (
 select a.*,r.run_id,r.kind,r.observed_on,r.recorded_at,r.scope_start,r.scope_end,r.source_refs
 from alvo a join radar_private.pdde_evidence_runs r
 on r.scope_start<a.inicio+interval '1 month' and r.scope_end>=a.inicio
 where r.source_refs->0->>'role' is distinct from 'marco_continuidade_v1'
), vinculos as (
 select r.escola,r.mes,r.run_id,'retrato_pendencias'::text tipo,count(*) total
 from rodadas r join radar_private.pdde_pendency_snapshots p on (p.run_id,p.school_code,p.competence_origin)=(r.run_id,r.codigo,r.mes)
 group by 1,2,3
 union all select r.escola,r.mes,r.run_id,'comunicacao',count(*)
 from rodadas r join radar_private.pdde_mail_dispatches m on (m.run_id,m.school_code)=(r.run_id,r.codigo) group by 1,2,3
 union all select r.escola,r.mes,r.run_id,'demonstrativo_periodo_fonte',count(*)
 from rodadas r join radar_private.pdde_quality_sources s on (s.run_id,s.school_code)=(r.run_id,r.codigo) group by 1,2,3
), refs as (
 select r.escola,r.mes,r.run_id,j.ref
 from rodadas r cross join lateral jsonb_array_elements(r.source_refs) j(ref)
 where jsonb_typeof(j.ref)='object'
), itens as (
 select x.escola,x.mes,x.run_id,x.ref->>'role' papel,k.chave,i.valor,
 case when coalesce(i.valor->>'mes',i.valor->>'competencia')=x.mes then 'competencia_confirmada_no_item' else 'mes_nao_identificado_no_item' end escopo
 from refs x cross join lateral (values('itens'),('lacunas'),('lancamentos'),('revisoes')) k(chave)
 cross join lateral jsonb_array_elements(case when jsonb_typeof(x.ref->k.chave)='array' then x.ref->k.chave else '[]'::jsonb end) i(valor)
 where coalesce(i.valor->>'escola',i.valor->>'school_code')=x.escola
 and (coalesce(i.valor->>'mes',i.valor->>'competencia') is null or coalesce(i.valor->>'mes',i.valor->>'competencia')=x.mes)
 union all
 select x.escola,x.mes,x.run_id,x.ref->>'role','ficha',x.ref->'fichas'->x.escola,'periodo_declarado_na_rodada'
 from refs x where jsonb_typeof(x.ref->'fichas')='object' and (x.ref->'fichas') ? x.escola
 union all
 select x.escola,x.mes,x.run_id,x.ref->>'role','passagem',x.ref,'competencia_confirmada_no_item'
 from refs x where x.ref->>'role'='memoria_analise_v1' and x.ref->>'escola'=x.escola and x.ref->>'competencia'=x.mes
), identificadas as (
 select escola,mes,run_id from vinculos union select escola,mes,run_id from itens
), pacote as (
 select r.escola,r.mes,r.run_id,r.observed_on,r.recorded_at,r.scope_start,r.scope_end,
 coalesce((select jsonb_agg(jsonb_build_object('tipo',v.tipo,'quantidade',v.total) order by v.tipo) from vinculos v where (v.escola,v.mes,v.run_id)=(r.escola,r.mes,r.run_id)),'[]'::jsonb) vinculos,
 coalesce((select jsonb_agg(jsonb_build_object('papel',v.papel,'tipo',v.chave,'escopo',v.escopo,'dados',v.valor) order by v.papel,v.chave) from itens v where (v.escola,v.mes,v.run_id)=(r.escola,r.mes,r.run_id)),'[]'::jsonb) memoria,
 coalesce((select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('papel',x.ref->'role','git',x.ref->'git','commit',coalesce(x.ref->'commit',x.ref->'github'),'metodo_sha256',x.ref->'metodo_sha256','proximo_ato',x.ref->'proximo_ato','limite',x.ref->'limite')) order by x.ref->>'role') from refs x where (x.escola,x.mes,x.run_id)=(r.escola,r.mes,r.run_id)),'[]'::jsonb) referencias_da_rodada
 from rodadas r join identificadas i using(escola,mes,run_id)
)
select a.escola,a.mes,statement_timestamp() consultado_em,
 coalesce((select jsonb_agg(to_jsonb(p)-array['escola','mes'] order by p.recorded_at desc,p.run_id) from pacote p where (p.escola,p.mes)=(a.escola,a.mes)),'[]'::jsonb) rodadas_identificadas,
 (select count(*) from rodadas r where r.escola=a.escola and r.mes=a.mes and not exists(select 1 from identificadas i where (i.escola,i.mes,i.run_id)=(r.escola,r.mes,r.run_id))) rodadas_periodo_sem_vinculo_individual,
 'Somente referências e conteúdo ligados à unidade. Associação por período não comprova cobertura. Leia as regras vigentes, a ficha atual e as fontes antes de decidir.' limite
from alvo a order by a.escola;
