-- Memória de análises anteriores: seleção por identidade, não por semelhança textual.
-- Não conclui que uma rodada anual cobriu o mês nem que um arquivo mudou.
with entrada as (
 select '2026-11'::text as mes,array['04.00.000']::text[] as escolas,
        null::text as tarefa,null::text as programa,null::timestamptz as corte
), alvo as (
 select s.id escola,s.designation codigo,e.mes,e.tarefa,e.programa,to_date(e.mes||'-01','YYYY-MM-DD') inicio
 from public.schools s cross join entrada e where s.id=any(e.escolas)
 and (e.corte is null or e.corte<=statement_timestamp())
), rodadas_selecionadas as materialized (
 select r.run_id,r.kind,r.observed_on,r.recorded_at,r.scope_start,r.scope_end,r.source_refs
 from radar_private.pdde_evidence_runs r cross join entrada e
 where r.scope_start<to_date(e.mes||'-01','YYYY-MM-DD')+interval '1 month'
 and r.scope_end>=to_date(e.mes||'-01','YYYY-MM-DD')
 and (e.corte is null or r.recorded_at<=e.corte)
 and r.source_refs->0->>'role' is distinct from 'marco_continuidade_v1'
), rodadas as (
 -- Apenas metadados por escola. Não multiplicar o JSON bruto da rodada.
 select a.*,r.run_id,r.kind,r.observed_on,r.recorded_at,r.scope_start,r.scope_end
 from alvo a cross join rodadas_selecionadas r
), financeiros as (
 -- Vínculo pelo ID estável da fonte e da escola, jamais pela coincidência de valor.
 -- Essas contagens são revisões/referências e não valores nem movimentos únicos.
 -- A data bancária e a competência institucional são eixos não aditivos.
 select r.escola,r.mes,r.run_id,'posicao_financeira_periodo_fonte'::text tipo,count(*) total
 from rodadas r join radar_private.pdde_financial_sources f
 on (f.school_id,f.evidence_run_id)=(r.escola,r.run_id)
 join radar_private.pdde_financial_statement_revisions s on (s.school_id,s.source_key)=(f.school_id,f.source_key)
 cross join entrada e
 where s.period_start<r.inicio+interval '1 month' and s.period_end>=r.inicio
 and (e.corte is null or (f.recorded_at<=e.corte and s.recorded_at<=e.corte))
 -- Lotes V2 ainda não fazem parte do schema publicado; não revelar linha
 -- futuramente estagiada. A integração V2 substituirá esta guarda.
 and to_jsonb(f)->>'batch_id' is null and to_jsonb(s)->>'batch_id' is null group by 1,2,3
 union all
 select r.escola,r.mes,r.run_id,'movimento_financeiro_data_bancaria',count(*)
 from rodadas r join radar_private.pdde_financial_sources f
 on (f.school_id,f.evidence_run_id)=(r.escola,r.run_id)
 join radar_private.pdde_financial_movement_revisions m on (m.school_id,m.source_key)=(f.school_id,f.source_key)
 cross join entrada e
 where m.effective_on>=r.inicio and m.effective_on<r.inicio+interval '1 month'
 and (e.corte is null or (f.recorded_at<=e.corte and m.recorded_at<=e.corte))
 and to_jsonb(f)->>'batch_id' is null and to_jsonb(m)->>'batch_id' is null group by 1,2,3
 union all
 select r.escola,r.mes,r.run_id,'movimento_financeiro_competencia_declarada',count(*)
 from rodadas r join radar_private.pdde_financial_sources f
 on (f.school_id,f.evidence_run_id)=(r.escola,r.run_id)
 join radar_private.pdde_financial_movement_revisions m on (m.school_id,m.source_key)=(f.school_id,f.source_key)
 cross join entrada e
 where m.competence_id=r.mes
 and (e.corte is null or (f.recorded_at<=e.corte and m.recorded_at<=e.corte))
 and to_jsonb(f)->>'batch_id' is null and to_jsonb(m)->>'batch_id' is null group by 1,2,3
), vinculos as (
 select * from financeiros
 union all select r.escola,r.mes,r.run_id,'retrato_pendencias'::text tipo,count(*) total
 from rodadas r join radar_private.pdde_pendency_snapshots p on (p.run_id,p.school_code,p.competence_origin)=(r.run_id,r.codigo,r.mes)
 group by 1,2,3
 union all select r.escola,r.mes,r.run_id,'comunicacao',count(*)
 from rodadas r join radar_private.pdde_mail_dispatches m on (m.run_id,m.school_code)=(r.run_id,r.codigo)
 cross join entrada e where e.corte is null
 group by 1,2,3
 union all select r.escola,r.mes,r.run_id,'demonstrativo_periodo_fonte',count(*)
 from rodadas r join radar_private.pdde_quality_sources s on (s.run_id,s.school_code)=(r.run_id,r.codigo) group by 1,2,3
), refs as materialized (
 select r.run_id,j.ref
 from rodadas_selecionadas r cross join lateral jsonb_array_elements(r.source_refs) j(ref)
 where jsonb_typeof(j.ref)='object'
), itens_brutos as materialized (
 -- Desempacotar cada referência somente uma vez, antes do vínculo com as unidades.
 select x.run_id,x.ref->>'role' papel,k.chave,i.valor,
 coalesce(i.valor->>'mes',i.valor->>'competencia',i.valor->>'competence_id',i.valor->>'competence_origin') competencia,
 coalesce(i.valor->>'escola',i.valor->>'school_code',i.valor->>'school_id',i.valor->>'codigo') unidade
 from refs x cross join lateral (values('itens'),('lacunas'),('lancamentos'),('revisoes'),
 ('dados'),('achados'),('provas'),('minutas'),('escolas'),('posicoes')) k(chave)
 cross join lateral jsonb_array_elements(case when jsonb_typeof(x.ref->k.chave)='array' then x.ref->k.chave else '[]'::jsonb end) i(valor)
 where jsonb_typeof(i.valor)='object'
 and (k.chave in ('itens','lacunas','lancamentos','revisoes') or
 (k.chave='dados' and x.ref->>'role' in ('bens','despesas','despesas_em_outubro_com_pagamento_em_novembro','posicao_das_fichas','textos_operacionais')) or
 (k.chave in ('achados','provas') and x.ref->>'role'='conferencia_minutas_novembro') or
 (k.chave='minutas' and x.ref->>'role'='minutas_versionadas_2026_12_22') or
 (k.chave='escolas' and x.ref->>'role'='refinamento_editorial_minutas') or
 (k.chave='posicoes' and x.ref->>'role'='inventario_parcial_v1'))
), itens as (
 select r.escola,r.mes,x.run_id,x.papel,x.chave,x.valor,
 case when x.competencia=r.mes then 'competencia_confirmada_no_item'
 when x.papel='despesas_em_outubro_com_pagamento_em_novembro' and r.mes='2026-11' then 'pagamento_novembro_origem_outubro'
 else 'mes_nao_identificado_no_item' end escopo
 from itens_brutos x join rodadas r on r.run_id=x.run_id and x.unidade=r.escola
 where (x.competencia is null or x.competencia=r.mes
 or (x.papel='despesas_em_outubro_com_pagamento_em_novembro' and r.mes='2026-11' and x.competencia='2026-10'))
 union all
 select r.escola,r.mes,x.run_id,x.papel,x.chave,x.valor,
 case when x.competencia=r.mes then 'competencia_confirmada_no_item' else 'mes_nao_identificado_no_item' end
 from itens_brutos x join rodadas r on r.run_id=x.run_id and (x.competencia is null or x.competencia=r.mes)
 where x.unidade is null and x.papel='textos_operacionais' and x.chave='dados'
 -- EXISTS mantém um único vínculo mesmo que a mesma pendência tenha vários retratos.
 and exists(select 1 from radar_private.pdde_pendency_snapshots p where p.run_id=x.run_id
 and p.pendency_id=x.valor->>'id' and p.school_code=r.escola and p.competence_origin=r.mes)
 union all
 select r.escola,r.mes,x.run_id,x.ref->>'role','registro_individual',x.ref,'periodo_declarado_na_rodada'
 from refs x join rodadas r on (r.run_id,r.escola)=(x.run_id,x.ref->>'escola')
 where x.ref->>'role'='minuta_revisao_documental'
 union all
 select r.escola,r.mes,x.run_id,x.ref->>'role','ficha',f.valor,
 case when c.competencia=r.mes then 'competencia_confirmada_no_item'
 when c.total>0 then 'competencia_ambigua_no_item' else 'periodo_declarado_na_rodada' end
 from refs x cross join lateral jsonb_each(case when jsonb_typeof(x.ref->'fichas')='object'
 then x.ref->'fichas' else '{}'::jsonb end) f(unidade,valor)
 -- Só restringir uma ficha a um mês quando todos os campos fornecidos
 -- forem válidos e concordarem. Conflito/invalidez permanece consultável.
 cross join lateral (
   select count(*) total, case when count(distinct btrim(v))=1
     and bool_and(btrim(v) ~ '^[0-9]{4}-(0[1-9]|1[0-2])$') then min(btrim(v)) end competencia
   from (values(f.valor->>'mes'),(f.valor->>'competencia'),(f.valor->>'competence_id'),(f.valor->>'competence_origin')) a(v)
   where nullif(btrim(v),'') is not null
 ) c
 join rodadas r on (r.run_id,r.escola)=(x.run_id,f.unidade)
 and (c.competencia is null or c.competencia=r.mes
      or c.competencia not between to_char(r.scope_start,'YYYY-MM') and to_char(r.scope_end,'YYYY-MM'))
 union all
 select r.escola,r.mes,x.run_id,x.ref->>'role','passagem',x.ref,'competencia_confirmada_no_item'
 from refs x join rodadas r on (r.run_id,r.escola,r.mes)=(x.run_id,x.ref->>'escola',x.ref->>'competencia')
 where x.ref->>'role'='memoria_analise_v1'
), passagens as (
 select escola,mes,run_id,valor->>'tarefa' tarefa,valor->>'programa' programa,valor ref
 from itens where chave='passagem'
 and nullif(valor->>'tarefa','') is not null and nullif(valor->>'programa','') is not null
), cabecas as (
 select p.* from passagens p where not exists (
 select 1 from passagens s where (s.escola,s.mes,s.tarefa,s.programa)=(p.escola,p.mes,p.tarefa,p.programa)
 and s.ref->>'anterior'=p.run_id)
), recortes as (
 select p.escola,p.mes,p.tarefa,p.programa,count(*) total,
 count(*) filter(where nullif(p.ref->>'anterior','') is null) raizes,
 count(*) filter(where nullif(p.ref->>'anterior','') is not null and not exists (
 select 1 from passagens a where (a.escola,a.mes,a.tarefa,a.programa)=(p.escola,p.mes,p.tarefa,p.programa)
 and a.run_id=p.ref->>'anterior')) vinculos_invalidos
 from passagens p group by 1,2,3,4
), pontos as (
 select r.escola,r.mes,r.tarefa,r.programa,r.total,count(c.run_id) cabecas,
 case when r.vinculos_invalidos>0 or r.raizes=0 or count(c.run_id)=0 then 'cadeia_inconsistente'
 when count(c.run_id)>1 or r.raizes>1 then 'concorrencia_a_conciliar'
 else 'retomada_unica' end estado,
 coalesce(jsonb_agg(jsonb_build_object('rodada',c.run_id,'passagem',c.ref) order by c.run_id)
 filter (where c.run_id is not null),'[]'::jsonb) candidatos
 from recortes r left join cabecas c using(escola,mes,tarefa,programa) group by 1,2,3,4,5,r.raizes,r.vinculos_invalidos
), identificadas as (
 select escola,mes,run_id from vinculos union select escola,mes,run_id from itens
), referencias_por_rodada as (
 select x.run_id,jsonb_agg(jsonb_strip_nulls(jsonb_build_object('papel',x.ref->'role','git',x.ref->'git','commit',coalesce(x.ref->'commit',x.ref->'github'),'metodo_sha256',x.ref->'metodo_sha256','proximo_ato',x.ref->'proximo_ato','limite',x.ref->'limite')) order by x.ref->>'role') referencias
 from refs x group by x.run_id
), programa_aliases as materialized (
 -- O catálogo canônico define códigos e nomes. Apenas o rótulo histórico
 -- inequívoco Básico é adicional; Qualidade é conta agregada, não ação.
 select alias,min(id) id from (
  select lower(btrim(id)) alias,id from public.programs
  union all select lower(btrim(name)),id from public.programs
  union all select 'básico',id from public.programs where id='BASIC'
 ) p where nullif(alias,'') is not null
 group by alias having count(distinct id)=1
), memoria_por_rodada as (
 select v.escola,v.mes,v.run_id,jsonb_agg(jsonb_build_object('papel',v.papel,'tipo',v.chave,'escopo',v.escopo,
 'programa_item',coalesce(v.valor->>'program_id',v.valor->>'programa',v.valor->>'programaId'),
 'programa_item_canonico',c.id,
 'escopo_programa',case when a.programa is null then 'consulta_ampla'
 when c.id is not null and c.id=solicitado.id then 'programa_confirmado_no_item'
 when c.id is not null and solicitado.id is not null then 'outro_programa'
 else 'programa_nao_confirmado_no_item' end,'dados',v.valor) order by v.papel,v.chave) memoria
 from itens v join alvo a using(escola,mes)
 left join programa_aliases solicitado on solicitado.alias=lower(btrim(a.programa))
 -- Nomes divergentes ou não reconhecidos são lacuna, não escolha arbitrária
 -- pelo primeiro campo encontrado. Conserve o campo bruto e o conteúdo.
 cross join lateral (
  select case when count(distinct p.id)=1 and bool_and(p.id is not null)
         then min(p.id) end id
  from (values(v.valor->>'program_id'),(v.valor->>'programa'),(v.valor->>'programaId')) x(alias)
  left join programa_aliases p on p.alias=lower(btrim(x.alias))
  where nullif(btrim(x.alias),'') is not null
 ) c
 group by v.escola,v.mes,v.run_id
), vinculos_por_rodada as (
 select escola,mes,run_id,jsonb_agg(jsonb_build_object('tipo',tipo,'quantidade',total) order by tipo) vinculos
 from vinculos group by escola,mes,run_id
), pacote as (
 select r.escola,r.mes,r.run_id,r.observed_on,r.recorded_at,r.scope_start,r.scope_end,
 coalesce(v.vinculos,'[]'::jsonb) vinculos,
 coalesce(m.memoria,'[]'::jsonb) memoria,
 coalesce(f.referencias,'[]'::jsonb) referencias_da_rodada
 from rodadas r join identificadas i using(escola,mes,run_id)
 left join vinculos_por_rodada v using(escola,mes,run_id)
 left join memoria_por_rodada m using(escola,mes,run_id)
 left join referencias_por_rodada f using(run_id)
)
select a.escola,a.mes,a.tarefa tarefa_solicitada,a.programa programa_solicitado,statement_timestamp() consultado_em,
 case when not exists(select 1 from pontos p where (p.escola,p.mes)=(a.escola,a.mes)
  and (a.tarefa is null or a.tarefa=p.tarefa) and (a.programa is null or a.programa=p.programa))
   then 'sem_passagem_formal_no_recorte'
  when exists(select 1 from pontos p where (p.escola,p.mes)=(a.escola,a.mes)
    and (a.tarefa is null or a.tarefa=p.tarefa) and (a.programa is null or a.programa=p.programa) and p.estado<>'retomada_unica')
   then 'retomada_exige_conciliacao'
  else 'retomada_formal_disponivel' end estado_retomada,
 coalesce((select jsonb_agg(to_jsonb(p)-array['escola','mes'] order by p.tarefa,p.programa) from pontos p
 where (p.escola,p.mes)=(a.escola,a.mes) and (a.tarefa is null or a.tarefa=p.tarefa)
 and (a.programa is null or a.programa=p.programa)),'[]'::jsonb) pontos_de_retomada,

 coalesce((select jsonb_agg(to_jsonb(p)-array['escola','mes'] order by p.recorded_at desc,p.run_id) from pacote p where (p.escola,p.mes)=(a.escola,a.mes)),'[]'::jsonb) rodadas_identificadas,
 (select count(*) from rodadas r where r.escola=a.escola and r.mes=a.mes and not exists(select 1 from identificadas i where (i.escola,i.mes,i.run_id)=(r.escola,r.mes,r.run_id))) rodadas_periodo_sem_vinculo_individual,
 'Somente referências e conteúdo ligados à unidade. Associação por período não comprova cobertura. Vínculos financeiros contam referências de versões, data bancária e competência declarada não se somam nem confirmam programa ou extrato completo. Leia as regras vigentes, a ficha atual e as fontes antes de decidir.' limite
from alvo a order by a.escola;
