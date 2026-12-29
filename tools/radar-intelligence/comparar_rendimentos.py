"""Compara tabela de rendimentos CSV/XLSX com consulta financeira do RADAR, sem gravar."""
import argparse
import csv
import json
import io
import re
import unicodedata
import zipfile
from collections import defaultdict
from decimal import Decimal, InvalidOperation
from pathlib import Path, PurePosixPath
from xml.etree import ElementTree as ET
from retroativo import NS, _texto_excel, sha

COLUNAS = {
    'escola': {'escola','codigo escola','codigo','designacao','unidade'},
    'competencia': {'competencia','mes','mes competencia'},
    'programa': {'programa','pdde','verba'},
    'valor': {'valor','rendimento','rendimentos','rendimento 1','valor rendimento'},
}
PROGRAMAS = {'basico':'Básico','pdde basico':'Básico','qualidade':'Qualidade','pdde qualidade':'Qualidade','equidade':'Equidade','pdde equidade':'Equidade'}

def norma(valor):
    return ' '.join(''.join(c for c in unicodedata.normalize('NFKD',str(valor or '')) if not unicodedata.combining(c)).casefold().split())

def tabela_csv(path):
    conteudo=path.read_text(encoding='utf-8-sig')
    candidatos=[]
    for delimitador in (';',',','\t'):
        linhas=list(csv.reader(io.StringIO(conteudo),delimiter=delimitador))
        if any(all(any(norma(v) in aliases for v in row) for aliases in COLUNAS.values()) for row in linhas):
            candidatos.append(linhas)
    if len(candidatos)!=1: raise ValueError('Separador CSV não determinado pelo cabeçalho')
    return candidatos[0]

def tabela_xlsx(path, aba):
    # Não extrai arquivos nem executa fórmulas/macros. Limita expandido e leitura.
    with zipfile.ZipFile(path) as z:
        if sum(x.file_size for x in z.infolist())>100_000_000:
            raise ValueError('Planilha expandida excede limite')
        w=ET.fromstring(z.read('xl/workbook.xml'))
        rel=ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))
        planilhas={x.get('name'):x.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id') for x in w.findall(f'{NS}sheets/{NS}sheet')}
        if aba is None and len(planilhas)==1: aba=next(iter(planilhas))
        if aba not in planilhas: raise ValueError('Indique a aba exata: '+', '.join(planilhas))
        item=[x for x in rel if x.get('Id')==planilhas[aba]]
        if len(item)!=1 or item[0].get('TargetMode')=='External': raise ValueError('Referência de aba inválida')
        target=item[0].get('Target','')
        loc=target.lstrip('/') if target.startswith('/') else 'xl/'+target
        if not loc.startswith('xl/') or '..' in PurePosixPath(loc).parts: raise ValueError('Caminho de aba inválido')
        strings=[]
        if 'xl/sharedStrings.xml' in z.namelist():
            strings=[_texto_excel(x) for x in ET.fromstring(z.read('xl/sharedStrings.xml')).findall(NS+'si')]
        rows=[]
        root=ET.fromstring(z.read(loc))
        for row in root.findall(f'{NS}sheetData/{NS}row'):
            numero=int(row.get('r','0'))
            if not len(rows)<numero<=100000: raise ValueError('Linha excessiva ou fora de ordem')
            rows.extend([[] for _ in range(numero-len(rows)-1)])
            cols={}
            for cell in row.findall(NS+'c'):
                match=re.fullmatch(r'([A-Z]{1,3})([1-9][0-9]*)',cell.get('r',''))
                if not match or int(match.group(2))!=numero: raise ValueError('Célula inválida')
                i=0
                for ch in match.group(1): i=i*26+ord(ch)-64
                if i in cols or i>500: raise ValueError('Colunas excessivas ou duplicadas')
                t=cell.get('t','n');v=cell.findtext(NS+'v')
                if cell.find(NS+'f') is not None: value={'formula_nao_validada':True}
                elif t=='s': value=strings[int(v)]
                elif t=='inlineStr': value=_texto_excel(cell.find(NS+'is'))
                elif t=='n' and v is not None: value=Decimal(v)
                elif t in ('b','e'): value={'celula_invalida':True}
                else: value=v
                cols[i]=value
            rows.append([cols.get(i) for i in range(1,max(cols)+1)] if cols else [])
    return rows

def centavos(valor):
    if valor is None or str(valor).strip()=='' : return None
    if isinstance(valor,dict) or isinstance(valor,bool): raise ValueError('Fórmula/célula não validada')
    if isinstance(valor,(float,Decimal,int)): s=str(valor)
    else:
        s=str(valor).strip().replace('R$','').strip()
        if ',' in s:
            if not re.fullmatch(r'[-+]?\d{1,3}(?:\.\d{3})*,\d{1,2}|[-+]?\d+,\d{1,2}',s): raise ValueError('Valor ambíguo')
            s=s.replace('.','').replace(',','.')
        elif re.fullmatch(r'[-+]?\d{1,3}\.\d{3}',s):
            raise ValueError('Valor ambíguo: use centavos explícitos')
        elif not re.fullmatch(r'[-+]?\d+(?:\.\d{1,2})?',s): raise ValueError('Valor inválido')
    try: n=Decimal(s)*100
    except InvalidOperation: raise ValueError('Valor inválido') from None
    if not n.is_finite() or n!=n.to_integral_value(): raise ValueError('Mais de dois decimais')
    return int(n)

def chave(escola,mes,programa):
    escola=str(escola).strip();mes=str(mes).strip()
    if not re.fullmatch(r'\d{2}\.\d{2}\.\d{3}',escola) or not re.fullmatch(r'\d{4}-(?:0[1-9]|1[0-2])',mes) or norma(programa) not in PROGRAMAS:
        raise ValueError('Escola, competência ou programa inválido')
    return escola,mes,PROGRAMAS[norma(programa)]

def comparar(rows, memoria, campo):
    if campo not in ('banco_centavos','lancado_centavos'): raise ValueError('Campo inválido')
    cab=[]
    for i,row in enumerate(rows):
        indices={k:[j for j,v in enumerate(row) if norma(v) in aliases] for k,aliases in COLUNAS.items()}
        if all(indices.values()):
            if any(len(v)!=1 for v in indices.values()): raise ValueError('Cabeçalho ambíguo')
            cab.append((i,{k:v[0] for k,v in indices.items()}))
    if len(cab)!=1: raise ValueError('Esperado um cabeçalho inequívoco com escola, competência, programa e valor')
    pos,col=cab[0]
    fonte=defaultdict(list)
    for m in memoria: fonte[chave(m['escola'],m['competencia'],m['programa'])].append(m)
    linhas=defaultdict(list);saida=[]
    for i,r in enumerate(rows[pos+1:],pos+2):
        if not any(v is not None and str(v).strip() for v in r): continue
        try:
            get=lambda k:r[col[k]] if col[k]<len(r) else None
            k=chave(get('escola'),get('competencia'),get('programa'))
            n=centavos(get('valor'));linhas[k].append((i,n))
        except ValueError as exc: saida.append({'linha':i,'status':'revisar_linha','motivo':str(exc)})
    for k,rs in linhas.items():
        for i,n in rs:
            dado={'linha':i,'escola':k[0],'competencia':k[1],'programa':k[2],'planilha_centavos':n}
            ms=fonte[k]
            if len(rs)>1: dado['status']='duplicado_planilha'
            elif len(ms)>1: dado['status']='ambiguidade_memoria'
            elif not ms: dado['status']='sem_registro_na_memoria'
            else:
                m=ms[0];b=m.get(campo)
                dado.update(memoria_centavos=b,revisao=m['revision'],chave_memoria=m['memory_key'],registrado_em=m['recorded_at'],situacao=m['situacao'])
                if b is None or n is None: dado['status']='sem_valor_comprovado'
                elif type(b) is not int: dado['status']='valor_memoria_invalido'
                else:
                    dado['delta_centavos']=n-b;dado['status']='confere' if n==b else 'divergente'
            saida.append(dado)
    return sorted(saida,key=lambda r:r['linha'])

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('planilha',type=Path);p.add_argument('memoria',type=Path)
    p.add_argument('--aba');p.add_argument('--campo',required=True,choices=('banco_centavos','lancado_centavos'))
    args=p.parse_args();f=args.planilha
    try:
        if f.stat().st_size>20_000_000: raise ValueError('Arquivo excede limite')
        if f.suffix.casefold()=='.csv': rows=tabela_csv(f)
        elif f.suffix.casefold()=='.xlsx': rows=tabela_xlsx(f,args.aba)
        else: raise ValueError('Formato deve ser CSV ou XLSX')
        m=json.loads(args.memoria.read_text(encoding='utf-8'))
        result=comparar(rows,m,args.campo)
        print(json.dumps({'sha256_planilha':sha(f),'sha256_memoria':sha(args.memoria),'campo':args.campo,
            'resultado':result,'limite':'Somente linhas enviadas comparadas; ausência não comprova zero nem falta de movimento.'},ensure_ascii=False,indent=2))
    except (OSError,ValueError,KeyError,IndexError,TypeError,InvalidOperation,ET.ParseError,zipfile.BadZipFile,csv.Error) as exc: p.error(str(exc))
if __name__=='__main__': main()
