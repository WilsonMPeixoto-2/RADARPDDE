"""Emit synthetic SQL fixtures and expected results for a disposable PostgreSQL.
Never run against institutional data. Usage: python3 -B .../retomada_recortes.py.
Outputs JSON; runner must create an empty database, execute each step and compare.
"""
import copy,json,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from test_retomada import RetomadaTest
from retomar import prepare_record,prepare

root=Path(__file__).resolve().parents[3]
base=RetomadaTest().checkpoint()
steps=[]
def register(ident,prev=None,prog='BASIC',task='analise_tecnica',expected='gravado',school=None):
    v=copy.deepcopy(base)
    v.update(rodada=ident,anterior=prev,programa=prog,tarefa=task,proximo_ato=ident)
    if school: v['escola']=school
    sql=prepare_record(v,'docs/auditoria-operacional/handoffs/teste.md','b'*40,'c'*40)['sql']
    steps.append({'sql':sql,'expected':expected})
    return sql
steps.append({'setup':"create table public.programs(id text primary key,name text);insert into public.programs values('BASIC','PDDE Básico'),('PROEC','PROEC');create table public.schools(id text primary key,designation text);insert into public.schools values('04.99.987','04.99.987');"})
steps.append({'setup':"create role anon;create role authenticated;create role service_role;\n"+(root/'supabase/migrations/20261203193122_pdde_operational_evidence.sql').read_text()})
steps.append({"setup":'create table radar_private.pdde_financial_sources(school_id text,source_key text,evidence_run_id text,recorded_at timestamptz,batch_id text);\n create table radar_private.pdde_financial_statement_revisions(school_id text,source_key text,period_start date,period_end date,recorded_at timestamptz,batch_id text);\n create table radar_private.pdde_financial_movement_revisions(school_id text,source_key text,effective_on date,competence_id text,recorded_at timestamptz,batch_id text);'})
register('analise-1')
register('bonus-1',task='bonificacao')
register('qualidade-1',prog='QUALITY')
register('analise-2','analise-1')
register('analise-2','analise-1',expected='ja_registrado_identico')
register('errado-programa','qualidade-1',expected='antecessor_ausente_incompativel_ou_superado')
register('errado-modalidade','bonus-1',expected='antecessor_ausente_incompativel_ou_superado')
register('errado-escola','analise-2',school='04.99.988',expected='antecessor_ausente_incompativel_ou_superado')
register('errado-superado','analise-1',expected='antecessor_ausente_incompativel_ou_superado')
register('errado-raiz',expected='antecessor_ausente_incompativel_ou_superado')
steps.append({'setup':"""insert into radar_private.pdde_evidence_runs values('importacao-antiga','radar_pendencias','2026-11-01','2026-11-01','2026-11-30','Relatório recuperado',repeat('a',64),'[{"role":"memoria_reconstruida_v1","fichas":{"04.99.987":{"texto":"origem antiga"}}}]','2030-01-01');"""})
steps.append({'setup':"""insert into radar_private.pdde_evidence_runs values('registro-amplo','radar_pendencias','2026-12-19','2026-10-01','2026-11-30','Dados sintéticos',repeat('c',64),'[{"role":"despesas","dados":[{"school_id":"04.99.987","competence_id":"2026-11","id":"correto"},{"school_id":"04.99.987","competence_id":"2026-10","id":"outro-mes"},{"school_id":"04.99.988","competence_id":"2026-11","id":"outra-escola"}]}]','2030-01-01');"""})
q=prepare('2026-11','04.99.987','analise_tecnica','BASIC')['consultas']['1_memoria_anteriores']
steps.append({'sql':q,'point':{'programa':'BASIC','tarefa':'analise_tecnica','rodada':'analise-2','estado':'retomada_unica'},'historical':'importacao-antiga','ids':['correto']})
q2=prepare('2026-11','04.99.987','bonificacao','BASIC')['consultas']['1_memoria_anteriores']
steps.append({'sql':q2,'point':{'programa':'BASIC','tarefa':'bonificacao','rodada':'bonus-1','estado':'retomada_unica'}})
# A duplicated head caused by concurrent writers (simulate externally, not via importer)
steps.append({'setup':"""insert into radar_private.pdde_evidence_runs select 'concorrente',kind,observed_on,scope_start,scope_end,title,repeat('b',64),jsonb_set(source_refs,'{0,rodada}','"concorrente"'),now() from radar_private.pdde_evidence_runs where run_id='analise-2';"""})
steps.append({'sql':q,'point':{'programa':'BASIC','tarefa':'analise_tecnica','rodada':'analise-2','estado':'concorrencia_a_conciliar'}})
print(json.dumps(steps,ensure_ascii=False))
