"""Entrada única dos agentes: fontes vigentes, recorte e passagem estruturada.
Não abre rede, não acessa credenciais e não grava no RADAR ou no Supabase.
"""
import argparse
import base64
import calendar
import hashlib
import json
import datetime as dt
from zoneinfo import ZoneInfo
from pathlib import Path
from consulta import ROOT, SQL, render, valid
from continuity_catalog import build_snapshot, require_current, DEFAULT_MANIFEST, DEFAULT_INDEX
from criterios import resolve_binding

BASE = 'docs/auditoria-operacional/'
COMMON = [BASE+'DECISION_LOG.md',BASE+'PROMPT_MESTRE.md']
TASKS = {
    'consulta':[BASE+'runbooks/CONSULTAS_ANALITICAS.md'],
    'analise_tecnica':[BASE+'METODOLOGIA.md',BASE+'PROMPT_MESTRE_INTEGRAL.md',BASE+'runbooks/SHAREPOINT.md',BASE+'runbooks/RADAR.md'],
    'bonificacao':[BASE+'METODOLOGIA.md',BASE+'PROMPT_MESTRE_INTEGRAL.md',BASE+'runbooks/RADAR.md'],
    'reanálise':[BASE+'METODOLOGIA.md',BASE+'runbooks/SHAREPOINT.md',BASE+'aprendizados/REVISAO_DE_PENDENCIAS_E_EMAIL.md',BASE+'runbooks/RADAR.md'],
    'comunicacao':[BASE+'aprendizados/REVISAO_DE_PENDENCIAS_E_EMAIL.md',BASE+'runbooks/OUTLOOK_DRIVE_E_MEMORIA.md'],
    'comparacao':[BASE+'runbooks/CONSULTAS_ANALITICAS.md',BASE+'runbooks/OUTLOOK_DRIVE_E_MEMORIA.md'],
}

def prepare(mes,escola,tarefa,programa=None,corte=None):
    valid(mes,r'[0-9]{4}-(0[1-9]|1[0-2])')
    valid(escola,r'[0-9]{2}[.][0-9]{2}[.][0-9]{3}')
    if tarefa not in TASKS: raise ValueError('Indique a modalidade')
    if programa is not None: valid(programa,r'[A-Za-z0-9_.-]{1,80}')
    if corte is not None: corte=knowledge_cut(corte)
    snapshot,_=build_snapshot(ROOT,DEFAULT_MANIFEST)
    require_current(ROOT/DEFAULT_INDEX,snapshot)
    # Leitura obrigatória é materializada no pacote: não confiar em resumo de chat.
    sources=[]
    for path in COMMON+TASKS[tarefa]:
        b=(ROOT/path).read_bytes()
        item={'caminho':path,'sha256':hashlib.sha256(b).hexdigest()}
        if path in COMMON:
            item['texto_vigente']=b.decode('utf-8')
        else:
            item['ler_secoes_aplicaveis_na_fonte']=True
        sources.append(item)
    sql=(SQL/'retomada.sql').read_text(encoding='utf-8')
    sql=sql.replace("'2026-11'::text as mes","'"+mes+"'::text as mes",1).replace("array['04.00.000']","array['"+escola+"']",1)
    sql=sql.replace('null::text as tarefa', "'"+tarefa+"'::text as tarefa",1)
    if programa is not None: sql=sql.replace('null::text as programa', "'"+programa+"'::text as programa",1)
    if corte is not None:
        sql=sql.replace('null::timestamptz as corte', "'" + corte + "'::timestamptz as corte",1)
        return {
            'esquema':'radar-retomada-historica-v1',
            'escopo':{'escola':escola,'competencia':mes,'tarefa':tarefa,'programa':programa,'corte_conhecimento':corte},
            'consultas':{'1_retrato_historico_leitura':historical_bundle(escola,mes,corte,sql)},
            'regras_atuais_apenas_referencia':sources,
            'orientacao':'Pacote histórico de somente leitura, com um único comando e corte de conhecimento. Não emite ficha ou comprovante, não consulta fila ou situação atual. As regras atuais não são certificadas no passado. A comunicação datada vem da memória integral; não se contam despachos mutáveis na retomada histórica. Em corte indeterminado, não utilizar valores parciais. Para decidir ou alterar registros concretos, gere novo pacote operacional atual e aplique a autorização existente.',
            'limite':'Reconstrução por registros e eventos até o corte, não prova do estado transacional exato nem da cobertura integral das fontes. Não confundir mês de origem com instante de conhecimento.'
        }
    result={'esquema':'radar-retomada-v2','escopo':{'escola':escola,'competencia':mes,'tarefa':tarefa,'programa':programa},
      'regras':sources,
      'consultas':{'1_memoria_anteriores':sql,'2_fontes':render('fontes',mes=mes,escolas=[escola]),
        '3_posicao_atual_resumo':render('atual',mes=mes,escolas=[escola],modo='resumo'),
        '4_memoria_integral_leitura':render('memoria_integral',mes=mes,escolas=[escola]),
        '5_fila_memoria_leitura':memory_queue(escola,mes,programa),
        '6_memoria_financeira_normalizada':financial_memory(escola,mes),
        '7_ficha_com_comprovante_privado':render('atual',mes=mes,escolas=[escola],modo='ficha')},
      'contrato_fechamento':2,
      'criterios_com_proveniencia':{'catalogo':'docs/radar-intelligence/criterios-sources.json',
        'consulta':'python3 -B tools/radar-intelligence/criterios.py buscar "PERGUNTA"',
        'orientacao':'Use criterio_id e criterio_versao quando houver correspondência comprovada; para outro critério, vincule documento e seção com hash exato. Não reatribuia regras vigentes a conclusões históricas.'},
      'orientacao':'Consultar as etapas 1, 2, 4 e 5 antes de abrir o acervo; a etapa 3 é leitura resumida conforme contrato de pdde_consultar. Use pontos_de_retomada para a modalidade e programa, não o último relatório histórico. Sem programa explícito, examine os programas separadamente; cabeças concorrentes exigem conciliação. A consulta financeira 6 separa contas, movimentos e saldos comprovados; ausência de conta ou extrato não significa zero. A ficha em 7 emite comprovante privado; necessária para ação, relatório comprovado e minuta. A memória integral em 4 recupera os dados registrados. A fila em 5 marca eventos posteriores ao marco sem passagem comprovada (não prova atuação de IA nem erro); investigue somente os relevantes. Se total_na_pagina_ou_restante exceder 200, prossiga com fila --antes-evento ULTIMO_ID. Não repetir leitura por troca de agente. Verificar apenas novas versões, lacunas materiais ou regra/dependência alterada. Ausência de evidência não significa falta da escola.',
      'fechamento':'Registrar nova passagem com contrato=2, conclusão ligada a fonte/regra versionada e cada intervenção confirmada ao evento de auditoria exato (tabela, registro, ação, versões antes/depois, releitura). Não considerar encerrada antes da persistência e confirmação no destino; nunca confundir memória de consulta com nova análise.'}
    return result

def memory_queue(escola, mes, programa=None, antes_evento=None):
    """Eventos recentes para conferir no recorte, sem recuperar payload individual."""
    valid(escola,r'[0-9]{2}[.][0-9]{2}[.][0-9]{3}')
    valid(mes,r'[0-9]{4}-(0[1-9]|1[0-2])')
    if programa is not None: valid(programa,r'[A-Za-z0-9_.-]{1,80}')
    if antes_evento is not None: need(type(antes_evento) is int and antes_evento>0,'Cursor de evento inválido')
    scope=" and (programa='"+programa+"' or programa is null)" if programa and programa!='SEM_PROGRAMA' else (" and programa is null" if programa=='SEM_PROGRAMA' else '')
    return ("select event_id,table_name,record_id,action,occurred_at,escola,competencia,programa,"
            "versao_anterior,versao_posterior,estado_memoria,inicio_observacao,count(*) over() as total_na_pagina_ou_restante "
            "from radar_private.pdde_analysis_memory_queue where escola='"+escola+
            "' and competencia='"+mes+"'"+scope+
            (" and event_id<"+str(antes_evento) if antes_evento is not None else "")+" order by event_id desc limit 200;")

def knowledge_cut(corte):
    valid(corte,r'[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:]{5,8}([.][0-9]{1,6})?([+-][0-9]{2}:[0-9]{2}|Z)')
    return dt.datetime.fromisoformat(corte.replace('Z','+00:00')).isoformat()


def atomic_batch_guard(escola):
    """CTEs: conservatively identify cuts inside a declared normalization batch.

    Source identity is not a general transaction identifier. Only explicitly
    designated normalization runs are grouped. If a source is reused, this
    can conservatively block a wider interval. Never assert a commit timestamp.
    """
    return f"""
lotes_relevantes as materialized (
 select distinct f.evidence_run_id run_id
 from radar_private.pdde_financial_sources f join radar_private.pdde_evidence_runs r
 on r.run_id=f.evidence_run_id
 where f.school_id='{escola}' and to_jsonb(f)->>'batch_id' is null and exists (
  select 1 from jsonb_array_elements(r.source_refs) x(ref)
  where x.ref->>'role'='normalizacao_financeira_v1'
 )
), fontes_lote as materialized (
 select f.school_id,f.source_key,f.evidence_run_id run_id,f.recorded_at
 from radar_private.pdde_financial_sources f join lotes_relevantes l on l.run_id=f.evidence_run_id
 where to_jsonb(f)->>'batch_id' is null
), carimbos_lote as (
 select r.run_id,r.recorded_at from radar_private.pdde_evidence_runs r join lotes_relevantes l using(run_id)
 union all select run_id,recorded_at from fontes_lote
 union all select f.run_id,a.recorded_at from fontes_lote f join radar_private.pdde_financial_accounts a using(school_id,source_key) where to_jsonb(a)->>'batch_id' is null
 union all select f.run_id,s.recorded_at from fontes_lote f join radar_private.pdde_financial_statement_revisions s using(school_id,source_key) where to_jsonb(s)->>'batch_id' is null
 union all select f.run_id,m.recorded_at from fontes_lote f join radar_private.pdde_financial_movement_revisions m using(school_id,source_key) where to_jsonb(m)->>'batch_id' is null
 union all select f.run_id,m.recorded_at from fontes_lote f join radar_private.pdde_financial_invoice_allocations a using(school_id,source_key)
 join radar_private.pdde_financial_movement_revisions m on (m.school_id,m.account_key,m.movement_key,m.revision)= (a.school_id,a.account_key,a.movement_key,a.movement_revision)
 where to_jsonb(m)->>'batch_id' is null
), janelas_lote as (
 select run_id,min(recorded_at) primeiro,max(recorded_at) ultimo from carimbos_lote group by run_id
), cortes_indeterminados as (
 select j.* from janelas_lote j cross join entrada e where e.corte>=j.primeiro and e.corte<j.ultimo
)"""


def historical_bundle(escola,mes,corte,retomada_sql):
    # Uma única instrução SELECT: as três leituras observam a mesma fotografia
    # MVCC. A janela dentro do lote não é um estado confirmado.
    integral=render('memoria_integral',mes=mes,escolas=[escola],corte=corte)
    financeiro=financial_memory(escola,mes,corte=corte)
    queries={'retomada':retomada_sql,'memoria_integral':integral,
             'memoria_financeira_normalizada':financeiro}
    escola_existe=f"exists(select 1 from public.schools where id='{escola}')"
    payload=",".join(
        f"case when e.corte<=statement_timestamp() and {escola_existe} and not exists(select 1 from cortes_indeterminados) "
        f"then (select coalesce(jsonb_agg(to_jsonb(t)),'[]'::jsonb) from ({q.strip().rstrip(';')}) t) end as {name}"
        for name,q in queries.items())
    return f"""with entrada as (select '{corte}'::timestamptz as corte),
{atomic_batch_guard(escola)}
select e.corte,case when e.corte>statement_timestamp() then 'corte_futuro'
  when not {escola_existe} then 'escola_nao_identificada'
  when exists(select 1 from cortes_indeterminados) then 'corte_em_lote_indeterminado'
  else 'retrato_por_carimbos_registrados' end estado,
 coalesce((select jsonb_agg(to_jsonb(j) order by j.run_id) from cortes_indeterminados j),'[]'::jsonb) janelas_indeterminadas,
 {payload},
 'Corte por carimbos registrados, não comprovação do instante de commit. Uma janela indeterminada não é ausência de dados.' limite
from entrada e;"""


def financial_memory(escola, mes, nota=None, corte=None):
    """Consulta normalizada por conta/mês e corte de conhecimento, sem somar notas e extratos."""
    valid(escola,r'[0-9]{2}[.][0-9]{2}[.][0-9]{3}')
    valid(mes,r'[0-9]{4}-(0[1-9]|1[0-2])')
    start=dt.date.fromisoformat(mes+'-01')
    end=start.replace(day=calendar.monthrange(start.year,start.month)[1])
    instant='statement_timestamp()'
    if corte is not None:
        instant="'"+knowledge_cut(corte)+"'::timestamptz"
    entrada=f"with entrada as (select {instant} as corte)"
    if corte is not None: entrada += "," + atomic_batch_guard(escola)
    ok="e.corte<=statement_timestamp()" + (" and not exists(select 1 from cortes_indeterminados)" if corte is not None else "")
    uncertain="when exists(select 1 from cortes_indeterminados) then 'corte_em_lote_indeterminado' " if corte is not None else ""
    accounts_guard="case when exists(select 1 from cortes_indeterminados) then null else " if corte is not None else ""
    accounts_end=" end" if corte is not None else ""
    if nota is not None:
        valid(nota,r'[A-Za-z0-9_:./-]{1,240}')
        return f"""{entrada}
select e.corte,case when e.corte>statement_timestamp() then 'corte_futuro' {uncertain}else 'consulta_por_nota' end estado,
 case when {ok} then radar_private.pdde_financial_invoice_links('{escola}','{nota}',e.corte) end as vinculos
from entrada e;"""
    return f"""{entrada}, contas as (
 select account_key,account_kind from radar_private.pdde_financial_accounts cross join entrada e
 where school_id='{escola}' and recorded_at<=e.corte and {ok}
), resultados as materialized (
 select c.*,radar_private.pdde_financial_period('{escola}',c.account_key,'{start}'::date,'{end}'::date,e.corte) memoria
 from contas c cross join entrada e
), visiveis as (
 select * from resultados where memoria is not null
)
select '{escola}' escola,'{mes}' competencia,e.corte,
 case when e.corte>statement_timestamp() then 'corte_futuro'
      {uncertain}when exists(select 1 from visiveis) then 'contas_identificadas' else 'sem_conta_identificada' end estado,
 {accounts_guard}coalesce((select jsonb_agg(jsonb_build_object('tipo',account_kind,'memoria',memoria)
 order by account_key) from visiveis),'[]'::jsonb){accounts_end} contas,
 'Ausência de conta ou extrato não prova valor zero. Janela indeterminada não é ausência de dados. Não some notas e movimentos.' limite
from entrada e;
"""

def coverage(inicio,fim,escolas=None):
    """Gera cobertura agregada sem carregar conteúdo integral de cada registro."""
    valid(inicio,r'[0-9]{4}-(0[1-9]|1[0-2])')
    valid(fim,r'[0-9]{4}-(0[1-9]|1[0-2])')
    first,last=[dt.date.fromisoformat(x+'-01') for x in (inicio,fim)]
    if first>last or (last.year-first.year)*12+last.month-first.month>11:
        raise ValueError('Informe intervalo de até 12 competências consecutivas')
    if escolas is not None and (not escolas or len(set(escolas))!=len(escolas)):
        raise ValueError('Informe escolas distintas ou omita para todas')
    ids=["'"+valid(x,r'[0-9]{2}[.][0-9]{2}[.][0-9]{3}')+"'" for x in escolas or []]
    sql=(SQL/'cobertura_memoria.sql').read_text(encoding='utf-8')
    return sql.replace("'2026-01'::text as inicio","'"+inicio+"'::text as inicio",1).replace(
        "'2026-12'::text as fim","'"+fim+"'::text as fim",1).replace(
        'null::text[] as escolas',('array['+','.join(ids)+']' if ids else 'null')+'::text[] as escolas',1)

def need(condition,message):
    if not condition: raise ValueError(message)
def nonblank(x):return isinstance(x,str) and bool(x.strip())

def verified_rule(c, v):
    """Verifica a referência exata; não certifica o mérito nem inventa vigência."""
    has_id=nonblank(c.get('criterio_id'))
    has_version=nonblank(c.get('criterio_versao'))
    need(has_id==has_version,'Informe ID e versão do critério conjuntamente')
    day=dt.datetime.fromisoformat(v['analisado_em'].replace('Z','+00:00')).astimezone(ZoneInfo('America/Sao_Paulo')).date()
    today=dt.datetime.now(ZoneInfo('America/Sao_Paulo')).date()
    if has_id:
        binding=resolve_binding(c['criterio_id'],c['criterio_versao'],task=v['tarefa'],program=v['programa'],
            as_of=day.isoformat() if day<today else None,repo=ROOT)
        need(c['regra_sha256']==binding['version_sha256'] or any(f.get('source_sha256')==c['regra_sha256'] for f in binding['sources']),
             'Digest da regra não corresponde à versão vinculada')
        return {'conclusao':c['id'],'tipo':'criterio_versionado','vinculo':binding}
    # A primeira versão do catálogo cobre somente critérios comprovados.
    # Um critério não catalogado demanda fonte atual e seção verificável, não aproximação.
    f=c.get('regra_fonte')
    need(isinstance(f,dict) and nonblank(f.get('secao')),'Vincule critério ou documento/seção da regra')
    path=valid(f.get('caminho'),r'docs/[-_./a-zA-Z0-9]+[.]md')
    target=(ROOT/path).resolve()
    need('..' not in Path(path).parts and target.is_relative_to(ROOT/'docs') and target.is_file(),'Fonte da regra fora do repositório')
    b=target.read_bytes()
    need(hashlib.sha256(b).hexdigest()==c['regra_sha256'],'A versão da fonte da regra mudou')
    need(f['secao'] in b.decode('utf-8'),'Seção da regra ausente na fonte')
    need(day==today,'Passagem anterior exige critério com vigência comprovada, não fonte atual')
    return {'conclusao':c['id'],'tipo':'fonte_regra_atual','caminho':path,'secao':f['secao'],
            'sha256':c['regra_sha256'],'limite':'Referência verificada, validade contextual depende do analista.'}

def validate_checkpoint(v):
    """Contrato mínimo para novas análises, sem fabricar memória de rodadas antigas."""
    need(isinstance(v,dict),'Passagem deve ser objeto')
    need(v.get('role')=='memoria_analise_v1','Tipo de passagem inválido')
    need('contrato' not in v or v['contrato'] in (1,2),'Contrato desconhecido')
    strict=v.get('contrato')==2
    valid(v.get('escola'),r'[0-9]{2}[.][0-9]{2}[.][0-9]{3}')
    valid(v.get('competencia'),r'[0-9]{4}-(0[1-9]|1[0-2])')
    need(v.get('tarefa') in TASKS and nonblank(v.get('executor')),'Identifique tarefa e executor')
    valid(v.get('programa'),r'[A-Za-z0-9_.-]{1,80}')
    valid(v.get('rodada'),r'[a-z0-9-]{1,120}')
    if v.get('anterior') is not None:
        valid(v.get('anterior'),r'[a-z0-9-]{1,120}')
        need(v['anterior']!=v['rodada'],'Revisão não pode apontar para si')
    datadas=[]
    for key in ('observado_em','analisado_em'):
        try: hour=dt.datetime.fromisoformat(v[key].replace('Z','+00:00'))
        except (KeyError,ValueError,AttributeError): raise ValueError('Data inválida: '+key) from None
        need(hour.tzinfo is not None and hour<=dt.datetime.now(dt.timezone.utc),'Informe hora com fuso, sem data futura')
        datadas.append(hour)
    need(datadas[0]<=datadas[1],'A análise não pode anteceder a observação')
    for key in ('fontes','conclusoes','operacoes','aprendizados','lacunas'):
        need(isinstance(v.get(key),list), 'Lista obrigatória: '+key)
    need(nonblank(v.get('proximo_ato')) and v.get('estado') in ('parcial','concluida','aguardando_evidencia'),'Informe estado e próximo ato')
    refs={}
    for f in v['fontes']:
        need(isinstance(f,dict) and nonblank(f.get('id')) and f['id'] not in refs,'Fonte sem identidade ou duplicada')
        need(f.get('estado') in ('reutilizada','nova','alterada','nao_conferida','inacessivel','nao_aplicavel'),'Classifique leitura de fonte')
        if f['estado'] in ('reutilizada','nova','alterada'):
            need(nonblank(f.get('versao')) and nonblank(f.get('localizacao')),'Fonte examinada exige versão e localização')
            need(nonblank(f.get('observacao')),'Preserve o dado/observação extraído')
        refs[f['id']]=f
    ids=set();bindings=[]
    for c in v['conclusoes']:
        need(isinstance(c,dict) and nonblank(c.get('id')) and c['id'] not in ids,'Conclusão sem identidade ou duplicada')
        ids.add(c['id'])
        need(nonblank(c.get('analise')) and nonblank(c.get('decisao')),'Preserve o raciocínio e a decisão')
        need(isinstance(c.get('fontes'),list) and all(x in refs for x in c['fontes']),'Vínculo de evidência ausente')
        need(c.get('estado') in ('comprovada','parcial','sem_prova','nao_aplicavel'),'Classifique a conclusão')
        if c['estado']=='comprovada':
            need(bool(c['fontes']) and all(refs[x]['estado'] in ('reutilizada','nova','alterada') for x in c['fontes']),'Conclusão comprovada exige evidência examinada')
            need(nonblank(c.get('regra')),'Conclusão comprovada exige regra aplicável')
            valid(c.get('regra_sha256'),r'[a-f0-9]{64}')
            if strict: bindings.append(verified_rule(c,v))
    need(v['estado']!='concluida' or v['conclusoes'],'Não conclua uma análise sem conclusão registrada')
    for o in v['operacoes']:
        need(isinstance(o,dict) and o.get('conclusao') in ids and nonblank(o.get('registro')),'Operação sem vínculo')
        need(o.get('estado') in ('nao_executada','confirmada','impedida'),'Classifique a operação')
        if o['estado']=='confirmada':
            need(nonblank(o.get('releitura')),'Gravação precisa de releitura')
            if strict:
                need(o.get('tabela') in ('pendencies','verifications','registered_invoices','assets',
                    'pendency_attempts','pendency_contacts','quality_provisional_movements'),'Tabela auditada obrigatória')
                need(type(o.get('evento_auditoria')) is int and 0<int(o['evento_auditoria'])<10**18,'Evento de auditoria obrigatório')
                need(o.get('acao_auditoria') in ('INSERT','UPDATE','DELETE'),'Ação auditada obrigatória')
                need('antes' in o and 'depois' in o,'Informe ambas versões, nula apenas em inclusão/exclusão')
                for k in ('antes','depois'):
                    n=o[k]; need(n is None or (type(n) is int and n>0),'Versão inválida')
                action=o['acao_auditoria']
                need((o['antes'] is None)==(action=='INSERT') and (o['depois'] is None)==(action=='DELETE'),'Versões não correspondem ao tipo de evento')
            else:
                need(o.get('depois') is not None,'Gravação precisa de versão posterior')
        if v['estado']=='concluida': need(o['estado']!='impedida','Não conclua com operação impedida')
    need(v['estado']!='concluida' or all(c['estado'] in ('comprovada','nao_aplicavel') for c in v['conclusoes']),'Não conclua com análise parcial ou sem prova')
    for l in v['lacunas']:
        need(isinstance(l,dict) and nonblank(l.get('descricao')) and type(l.get('material')) is bool,'Classifique se a lacuna é material')
    need(v['estado']!='concluida' or not any(l['material'] for l in v['lacunas']),'Não conclua com lacuna material')
    if strict:
        ids_eventos=[o['evento_auditoria'] for o in v['operacoes'] if o['estado']=='confirmada']
        need(len(ids_eventos)==len(set(ids_eventos)),'Não duplique evento no fechamento')
    if not v['aprendizados']: need(nonblank(v.get('sem_novo_aprendizado')),'Explique ausência de aprendizado novo')
    for a in v['aprendizados']:
        need(all(nonblank(a.get(k)) for k in ('problema','tentativa','solucao','prova','limite')),'Aprendizado precisa ser reutilizável e comprovado')
    return {'status':'estrutura_validada','fingerprint_sha256':hashlib.sha256(json.dumps(v,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()).hexdigest(),
        'source_ref':v,'criterios_verificados':bindings,'limite':'Estrutura e vínculos validados, não o mérito. Persistir na rodada privada autorizada, indexar na main e reler antes de declarar conclusão.'}

def prepare_record(v, path, commit, blob):
    """Prepara registro imutável e entrada do índice, não executa gravação."""
    validation=validate_checkpoint(v)
    need(v.get('contrato')==2,'Novas passagens devem usar contrato de fechamento v2')
    valid(path,r'docs/[-_./a-zA-Z0-9]+[.]md')
    need('..' not in Path(path).parts, 'Caminho inválido')
    valid(commit,r'[a-f0-9]{40}');valid(blob,r'[a-f0-9]{40}')
    ref=dict(v,git=path,commit=commit,blob=blob,criterios_verificados=validation['criterios_verificados'])
    fingerprint=hashlib.sha256(json.dumps(ref,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False).encode()).hexdigest()
    month=v['competencia'];year,mon=map(int,month.split('-'))
    start=month+'-01';end=month+'-'+str(calendar.monthrange(year,mon)[1])
    day=dt.datetime.fromisoformat(v["observado_em"].replace("Z","+00:00")).astimezone(ZoneInfo('America/Sao_Paulo')).date().isoformat()
    encoded=base64.b64encode(json.dumps([ref],ensure_ascii=False,allow_nan=False).encode()).decode()
    ident=v['rodada']
    prev=v.get('anterior')
    # Só passagens operacionais do mesmo recorte podem ser predecessoras.
    # Os relatórios antigos reconstruídos são evidência, não checkpoints ativos.
    scope_sql="""select r.run_id, j.ref
 from radar_private.pdde_evidence_runs r cross join lateral jsonb_array_elements(r.source_refs) j(ref)
 cross join proposta p
 where j.ref->>'role'='memoria_analise_v1'
 and j.ref->>'escola'=p.ref->>'escola'
 and j.ref->>'competencia'=p.ref->>'competencia'
 and j.ref->>'tarefa'=p.ref->>'tarefa'
 and j.ref->>'programa'=p.ref->>'programa'"""
    predecessor=(f"not exists(select 1 from escopo where run_id<>'{ident}')" if prev is None else
       f"""exists(select 1 from escopo e cross join proposta p where e.run_id='{prev}'
         and (e.ref->>'analisado_em')::timestamptz <= (p.ref->>'analisado_em')::timestamptz)
       and not exists(select 1 from escopo where ref->>'anterior'='{prev}' and run_id<>'{ident}')""")
    sql=f"""-- Gravação privada a executar APENAS com autorização e prova da referência na main.
with proposta as (select (convert_from(decode('{encoded}','base64'),'UTF8')::jsonb)->0 ref),
escopo as ({scope_sql}),
novo as (
 insert into radar_private.pdde_evidence_runs(run_id,kind,observed_on,scope_start,scope_end,title,fingerprint_sha256,source_refs)
 select '{ident}','radar_pendencias','{day}'::date,'{start}'::date,'{end}'::date,
         'Passagem estruturada de análise RADAR Intelligence','{fingerprint}',
         convert_from(decode('{encoded}','base64'),'UTF8')::jsonb
 where {predecessor}
 on conflict do nothing returning run_id
)
select case when exists(select 1 from novo) then 'gravado'
 when exists(select 1 from radar_private.pdde_evidence_runs where run_id='{ident}' and fingerprint_sha256='{fingerprint}') then 'ja_registrado_identico'
 when not ({predecessor}) then 'antecessor_ausente_incompativel_ou_superado'
 else 'conflito_ou_releitura_necessaria' end resultado;"""
    verify=f"""with proposta as (select convert_from(decode('{encoded}','base64'),'UTF8')::jsonb refs)
select run_id,fingerprint_sha256,recorded_at,source_refs=p.refs as conteudo_igual,
 scope_start='{start}'::date and scope_end='{end}'::date as periodo_igual,
 observed_on='{day}'::date as observacao_igual
from radar_private.pdde_evidence_runs cross join proposta p
where run_id='{ident}';"""
    return {'sql':sql,'sql_verificacao':verify,'entrada_indice':{'id':ident,'tipo':'retomada_analise','data':day,'periodo':[start,end],
         'caminho':path,'mes_principal':month,'commit':commit,'blob':blob},
         'fingerprint_sha256':fingerprint,
         'orientacao':'Confirme o caminho e o blob em main antes de executar. Registre a entrada no índice e releia a linha no Supabase. Não publique source_ref ou o SQL com conteúdo privado no GitHub. Conflito requer releitura; nunca sobrescrever uma rodada.'}

def confirm_record(prepared, rows):
    """Verifica a releitura exata da proposta; o índice/marco ainda é outra etapa."""
    need(isinstance(prepared,dict) and isinstance(rows,list) and len(rows)==1,'Releitura exige uma única passagem')
    r=rows[0]; idx=prepared['entrada_indice']
    need(r.get('run_id')==idx['id'] and r.get('fingerprint_sha256')==prepared['fingerprint_sha256'],
         'ID ou fingerprint da passagem diverge')
    need(all(r.get(k) is True for k in ('conteudo_igual','periodo_igual','observacao_igual')),
         'Conteúdo ou datas da gravação divergem')
    need(nonblank(r.get('recorded_at')),'Instante de registro ausente')
    stamp=dt.datetime.fromisoformat(r['recorded_at'].replace('Z','+00:00'))
    need(stamp.tzinfo is not None,'Instante sem fuso')
    return {'status':'registro_privado_confirmado','rodada':idx['id'],'fingerprint_sha256':r['fingerprint_sha256'],
      'recorded_at':r['recorded_at'],'entrada_indice':idx,
      'limite':'Confirma a passagem gravada, não certifica mérito nem fechamento do índice/marco. Valide o controle após publicar.'}

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    subs=cli.add_subparsers(dest='cmd',required=True)
    p=subs.add_parser('preparar');p.add_argument('--mes',required=True);p.add_argument('--escola',required=True);p.add_argument('--tarefa',choices=TASKS,required=True);p.add_argument('--programa');p.add_argument('--corte')
    f=subs.add_parser('fila');f.add_argument('--mes',required=True);f.add_argument('--escola',required=True);f.add_argument('--programa');f.add_argument('--antes-evento',type=int)
    m=subs.add_parser('financeiro');m.add_argument('--mes',required=True);m.add_argument('--escola',required=True);m.add_argument('--nota');m.add_argument('--corte')
    c=subs.add_parser('confirmar-registro');c.add_argument('proposta',type=Path);c.add_argument('releitura',type=Path)

    c=subs.add_parser('cobertura');c.add_argument('--inicio',required=True);c.add_argument('--fim',required=True);c.add_argument('--escola',action='append')
    v=subs.add_parser('validar-passagem');v.add_argument('json',type=Path)
    r=subs.add_parser('preparar-registro');r.add_argument('json',type=Path)
    for arg in ('caminho','commit','blob'):r.add_argument('--'+arg,required=True)
    a=cli.parse_args()
    try:
        if a.cmd=='preparar': result=prepare(a.mes,a.escola,a.tarefa,a.programa,a.corte)
        elif a.cmd=='fila':
            print(memory_queue(a.escola,a.mes,a.programa,a.antes_evento));return
        elif a.cmd=='financeiro':
            print(financial_memory(a.escola,a.mes,a.nota,a.corte));return
        elif a.cmd=='confirmar-registro':
            result=confirm_record(json.loads(a.proposta.read_text(encoding='utf-8')),json.loads(a.releitura.read_text(encoding='utf-8')))

        elif a.cmd=='cobertura':
            print(coverage(a.inicio,a.fim,a.escola));return
        else:
            data=json.loads(a.json.read_text(encoding='utf-8'))
            result=validate_checkpoint(data) if a.cmd=='validar-passagem' else prepare_record(data,a.caminho,a.commit,a.blob)
        print(json.dumps(result,ensure_ascii=False,indent=2,allow_nan=False))
    except (ValueError,OSError,KeyError,TypeError) as e: cli.error(str(e))
if __name__=='__main__': main()
