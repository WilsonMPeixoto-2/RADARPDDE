"""Organiza fichas históricas recuperadas sem inferir fatos não documentados.
Não acessa rede nem grava no sistema. Preserva texto, página, origem e IDs.
"""
import argparse
import collections
import hashlib
import json
import re
from decimal import Decimal
from pathlib import Path

HEADINGS=re.compile(r'(?m)^(DOCUMENTOS E ACHADO|CONFERÊNCIA DA CRE|COMUNICAÇÃO À DIREÇÃO|DECISÃO)[ \t]*$')
def digest(t):return hashlib.sha256(t.encode('utf-8')).hexdigest()
def sections(text):
    found=list(HEADINGS.finditer(text))
    if len(found)!=3 or [m.group(1) for m in found[:2]]!=['DOCUMENTOS E ACHADO','CONFERÊNCIA DA CRE'] or found[2].group(1) not in ('COMUNICAÇÃO À DIREÇÃO','DECISÃO'):
        return {'status':'revisar_segmentacao','texto':text,'sha256_texto':digest(text)}
    segments=[]
    for i,m in enumerate(found):
        end=found[i+1].start() if i+1<len(found) else len(text)
        segments.append({'titulo':m.group(1),'inicio':m.start(),'fim':end,'cabecalho_original':text[m.start():m.end()],'texto':text[m.end():end]})
    # Nenhum fragmento do relatório é descartado.
    assert text[:found[0].start()]+''.join(x['cabecalho_original']+x['texto'] for x in segments)==text
    return {'status':'segmentado','prefixo':text[:found[0].start()],'secoes':segments,'sha256_texto':digest(text)}
def links(rows,history=False):
    output=[]
    for r in rows:
        d=r['dados'];item={'tabela':r['table_name'],'id':r['record_id'],'versao':d.get('row_version'),'data_versao':d.get('updated_at')}
        if history:item.update(evento=r['evento'],data_evento=r['occurred_at'])
        if 'status'in d:item['status']=d['status']
        output.append(item)
    return output
def reconstruct(x):
    f=x['relatorio_anterior'];text=f['ficha']['texto'];escola=x['escola']
    if not text.startswith(escola):raise ValueError('Ficha de outra unidade: '+escola)
    report=sections(text)
    return {
        'escola':escola,'competencia':x['mes'],
        'origem_relatorio':{**{k:f[k] for k in ('rodada','arquivo','sha256','observado_em','gravado_em')},'pagina':f['ficha']['pagina']},
        'analise_historica':report,'corte_banco_independente':x['corte_independente_banco'],'consulta_atual':x['observado_agora'],
        'registros_no_corte':links(x['registros_no_corte'],True),'registros_vigentes':links(x['registros_vigentes']),
        'mudancas_pendencias':x['mudancas_pendencias'],'retratos_pendencias':x['retratos_pendencias'],
        'revisoes_financeiras':[{k:m[k] for k in ('memory_key','revision','observed_on','recorded_at','programa')} for m in x['revisoes_financeiras']],
        'comunicacoes':[{k:m[k] for k in ('run_id','recorded_at','status','sent_at','draft_sha256')} for m in x['comunicacoes']],
        'limites':{**x['limites'],'raciocinio':'Seções transcritas da ficha original, sem novo parecer.',
         'vinculo_individual':'Relatório ligado por escola/competência. Nenhuma associação entre trecho e ID de pendência inferida.',
         'regra':'A regra contemporânea exata de cada achado não consta necessariamente na ficha; não atribuir hash de regra atual a análise anterior.'}
    }
def main():
    cli=argparse.ArgumentParser(description=__doc__);cli.add_argument('entrada',type=Path);cli.add_argument('saida',type=Path);args=cli.parse_args()
    source=[json.loads(f.read_text(encoding='utf-8')) for f in sorted(args.entrada.glob('*.json')) if re.fullmatch(r'[0-9]{2}[.][0-9]{2}[.][0-9]{3}[.]json',f.name)]
    if not source:raise ValueError('Nenhuma ficha')
    keys=[(x['escola'],x['mes']) for x in source]
    if len(set(keys))!=len(keys):raise ValueError('Escopo duplicado')
    if len({x['mes'] for x in source})!=1 or len({x['relatorio_anterior']['rodada'] for x in source})!=1:raise ValueError('Mistura de rodadas/competências')
    fichas={x['escola']:reconstruct(x) for x in source}
    record={'role':'memoria_reconstruida_v1','origem':source[0]['relatorio_anterior']['rodada'],
      'competencia':source[0]['mes'],'cobertura':'Fichas do relatório escolhido, não universo de todas as análises.',
      'fichas':fichas,'limite':'Reconstrução realizada agora, não criação de fatos ou timestamps históricos.'}
    args.saida.write_text(json.dumps(record,ensure_ascii=False,indent=2,allow_nan=False)+'\n',encoding='utf-8')
if __name__=='__main__':main()
