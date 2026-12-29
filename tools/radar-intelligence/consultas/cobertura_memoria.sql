-- Aggregate coverage only: do not materialize JSON payload for every school/month.
-- Each historical reference is unpacked once; scope is applied after extraction.
with entrada as (
 select '2026-01'::text as inicio,'2026-12'::text as fim,null::text[] as escolas
), meses as (
 select to_char(m,'YYYY-MM') mes,m::date inicio
 from entrada e cross join lateral generate_series(to_date(e.inicio||'-01','YYYY-MM-DD'),
 to_date(e.fim||'-01','YYYY-MM-DD'),interval '1 month') m
), escolas as (
 select s.id escola,s.designation codigo from public.schools s cross join entrada e
 where e.escolas is null or s.id=any(e.escolas)
), rodadas as (
 select run_id,scope_start,scope_end,source_refs from radar_private.pdde_evidence_runs
 where source_refs->0->>'role' is distinct from 'marco_continuidade_v1'
 and scope_start<(select max(inicio)+interval '1 month' from meses)
 and scope_end>=(select min(inicio) from meses)
), rodadas_mes as (
 select r.run_id,m.mes,m.inicio,r.scope_start,r.scope_end from rodadas r join meses m
 on r.scope_start<m.inicio+interval '1 month' and r.scope_end>=m.inicio
), refs as (
 select r.run_id,j.ref from rodadas r cross join lateral jsonb_array_elements(r.source_refs) j(ref)
 where jsonb_typeof(j.ref)='object'
), itens_brutos as (
 select x.run_id,x.ref->>'role' papel,k.chave,
 coalesce(i.valor->>'mes',i.valor->>'competencia',i.valor->>'competence_id',i.valor->>'competence_origin') competencia,
 coalesce(i.valor->>'escola',i.valor->>'school_code',i.valor->>'school_id',i.valor->>'codigo') unidade,
 i.valor->>'id' registro
 from refs x cross join lateral (values('itens'),('lacunas'),('lancamentos'),('revisoes'),
 ('dados'),('achados'),('provas'),('minutas'),('escolas'),('posicoes')) k(chave)
 cross join lateral jsonb_array_elements(case when jsonb_typeof(x.ref->k.chave)='array'
 then x.ref->k.chave else '[]'::jsonb end) i(valor)
 where jsonb_typeof(i.valor)='object'
 and (k.chave in ('itens','lacunas','lancamentos','revisoes') or
 (k.chave='dados' and x.ref->>'role' in ('bens','despesas','despesas_em_outubro_com_pagamento_em_novembro','posicao_das_fichas','textos_operacionais')) or
 (k.chave in ('achados','provas') and x.ref->>'role'='conferencia_minutas_novembro') or
 (k.chave='minutas' and x.ref->>'role'='minutas_versionadas_2026_12_22') or
 (k.chave='escolas' and x.ref->>'role'='refinamento_editorial_minutas') or
 (k.chave='posicoes' and x.ref->>'role'='inventario_parcial_v1'))
), itens as (
 select s.escola,m.mes,b.run_id,b.papel,b.chave,
 case when b.competencia=m.mes then 'competencia_confirmada_no_item'
 when b.papel='despesas_em_outubro_com_pagamento_em_novembro' and m.mes='2026-11' then 'pagamento_novembro_origem_outubro'
 else 'mes_nao_identificado_no_item' end escopo
 from itens_brutos b join escolas s on s.escola=b.unidade
 join rodadas_mes m on m.run_id=b.run_id and (b.competencia is null or b.competencia=m.mes
 or (b.papel='despesas_em_outubro_com_pagamento_em_novembro' and m.mes='2026-11' and b.competencia='2026-10'))
 union all
 select s.escola,m.mes,b.run_id,b.papel,b.chave,
 case when b.competencia=m.mes then 'competencia_confirmada_no_item'
 when b.papel='despesas_em_outubro_com_pagamento_em_novembro' and m.mes='2026-11' then 'pagamento_novembro_origem_outubro'
 else 'mes_nao_identificado_no_item' end escopo
 from itens_brutos b join rodadas_mes m on m.run_id=b.run_id and (b.competencia is null or b.competencia=m.mes)
 join radar_private.pdde_pendency_snapshots p on p.run_id=b.run_id and p.pendency_id=b.registro and p.competence_origin=m.mes
 join escolas s on s.escola=p.school_code
 where b.unidade is null and b.papel='textos_operacionais' and b.chave='dados'
 union all
 select s.escola,m.mes,x.run_id,x.ref->>'role','registro_individual','periodo_declarado_na_rodada'
 from refs x join escolas s on s.escola=x.ref->>'escola' join rodadas_mes m on m.run_id=x.run_id
 where x.ref->>'role'='minuta_revisao_documental'
 union all
 select s.escola,m.mes,x.run_id,x.ref->>'role','ficha',
 case when c.competencia=m.mes then 'competencia_confirmada_no_item'
 when c.total>0 then 'competencia_ambigua_no_item' else 'periodo_declarado_na_rodada' end
 from refs x cross join lateral jsonb_each(case when jsonb_typeof(x.ref->'fichas')='object'
 then x.ref->'fichas' else '{}'::jsonb end) k(unidade,valor)
 -- Mesmo contrato de retomada.sql; não materializa o payload no agregado.
 cross join lateral (
   select count(*) total, case when count(distinct btrim(v))=1
     and bool_and(btrim(v) ~ '^[0-9]{4}-(0[1-9]|1[0-2])$') then min(btrim(v)) end competencia
   from (values(k.valor->>'mes'),(k.valor->>'competencia'),(k.valor->>'competence_id'),(k.valor->>'competence_origin')) a(v)
   where nullif(btrim(v),'') is not null
 ) c
 join escolas s on s.escola=k.unidade join rodadas_mes m on m.run_id=x.run_id
 and (c.competencia is null or c.competencia=m.mes
      or c.competencia not between to_char(m.scope_start,'YYYY-MM') and to_char(m.scope_end,'YYYY-MM'))
 union all
 select s.escola,m.mes,x.run_id,x.ref->>'role','passagem','competencia_confirmada_no_item'
 from refs x join escolas s on s.escola=x.ref->>'escola'
 join rodadas_mes m on m.run_id=x.run_id and m.mes=x.ref->>'competencia'
 where x.ref->>'role'='memoria_analise_v1'
), financeiros as (
 select s.escola,m.mes,f.evidence_run_id run_id,'posicao_financeira_periodo_fonte'::text tipo,count(*) total
 from radar_private.pdde_financial_sources f join escolas s on s.escola=f.school_id
 join radar_private.pdde_financial_statement_revisions p on (p.school_id,p.source_key)=(f.school_id,f.source_key)
 join rodadas_mes m on m.run_id=f.evidence_run_id and p.period_start<m.inicio+interval '1 month' and p.period_end>=m.inicio
 where to_jsonb(f)->>'batch_id' is null and to_jsonb(p)->>'batch_id' is null group by 1,2,3
 union all
 select s.escola,m.mes,f.evidence_run_id,'movimento_financeiro_data_bancaria',count(*)
 from radar_private.pdde_financial_sources f join escolas s on s.escola=f.school_id
 join radar_private.pdde_financial_movement_revisions v on (v.school_id,v.source_key)=(f.school_id,f.source_key)
 join rodadas_mes m on m.run_id=f.evidence_run_id and v.effective_on>=m.inicio and v.effective_on<m.inicio+interval '1 month'
 where to_jsonb(f)->>'batch_id' is null and to_jsonb(v)->>'batch_id' is null group by 1,2,3
 union all
 select s.escola,m.mes,f.evidence_run_id,'movimento_financeiro_competencia_declarada',count(*)
 from radar_private.pdde_financial_sources f join escolas s on s.escola=f.school_id
 join radar_private.pdde_financial_movement_revisions v on (v.school_id,v.source_key)=(f.school_id,f.source_key)
 join rodadas_mes m on m.run_id=f.evidence_run_id and v.competence_id=m.mes
 where to_jsonb(f)->>'batch_id' is null and to_jsonb(v)->>'batch_id' is null group by 1,2,3
), agregados_financeiros as (
 select mes,count(distinct escola) escolas_com_memoria_financeira,
   coalesce(sum(total) filter(where tipo='posicao_financeira_periodo_fonte'),0) versoes_posicao_financeira,
   coalesce(sum(total) filter(where tipo='movimento_financeiro_data_bancaria'),0) versoes_movimento_data_bancaria,
   coalesce(sum(total) filter(where tipo='movimento_financeiro_competencia_declarada'),0) versoes_movimento_competencia
 from financeiros group by mes
), vinculos as (
 select escola,mes,run_id from financeiros
 union select s.escola,m.mes,p.run_id from radar_private.pdde_pendency_snapshots p
 join escolas s on s.codigo=p.school_code join rodadas_mes m on m.run_id=p.run_id and m.mes=p.competence_origin
 union select s.escola,m.mes,p.run_id from radar_private.pdde_mail_dispatches p
 join escolas s on s.codigo=p.school_code join rodadas_mes m on m.run_id=p.run_id
 union select s.escola,m.mes,p.run_id from radar_private.pdde_quality_sources p
 join escolas s on s.codigo=p.school_code join rodadas_mes m on m.run_id=p.run_id
), identificadas as (
 select escola,mes,run_id from itens union select escola,mes,run_id from vinculos
), agregados as (
 select mes,count(distinct escola) escolas_com_conteudo,count(*) referencias,
 count(*) filter(where escopo='competencia_confirmada_no_item') referencias_mes_confirmado,
 count(distinct escola) filter(where escopo='competencia_confirmada_no_item') escolas_mes_confirmado,
 count(*) filter(where escopo='pagamento_novembro_origem_outubro') referencias_pagamento_novembro,
 count(*) filter(where escopo in ('mes_nao_identificado_no_item','periodo_declarado_na_rodada','competencia_ambigua_no_item')) referencias_periodo_sem_mes_item,
 count(*) filter(where chave='passagem') passagens,count(distinct escola) filter(where chave='passagem') escolas_com_passagem
 from itens group by mes
), ligadas as (
 select mes,count(distinct escola) escolas_vinculadas,count(*) pares_escola_rodada from identificadas group by mes
)
select m.mes,(select count(*) from escolas) escolas,
 coalesce(l.escolas_vinculadas,0) escolas_vinculadas,coalesce(a.escolas_com_conteudo,0) escolas_com_conteudo,
 coalesce(l.pares_escola_rodada,0) pares_escola_rodada,coalesce(a.referencias,0) referencias,
 coalesce(a.referencias_mes_confirmado,0) referencias_mes_confirmado,
 coalesce(a.escolas_mes_confirmado,0) escolas_mes_confirmado,
 coalesce(a.referencias_pagamento_novembro,0) referencias_pagamento_novembro,
 coalesce(a.referencias_periodo_sem_mes_item,0) referencias_periodo_sem_mes_item,
 coalesce(a.passagens,0) passagens,coalesce(a.escolas_com_passagem,0) escolas_com_passagem,
 coalesce(f.escolas_com_memoria_financeira,0) escolas_com_memoria_financeira,
 coalesce(f.versoes_posicao_financeira,0) versoes_posicao_financeira,
 coalesce(f.versoes_movimento_data_bancaria,0) versoes_movimento_data_bancaria,
 coalesce(f.versoes_movimento_competencia,0) versoes_movimento_competencia,
 'Vínculos e referências (inclusive versões); não equivalem a análises completas, documentos únicos ou fatos financeiros distintos. Período amplo sem mês individual não comprova cobertura. Referências financeiras por período e competência não são aditivas e não atestam extratos completos.' limite
from meses m left join agregados a using(mes) left join ligadas l using(mes)
left join agregados_financeiros f using(mes) order by m.mes;
