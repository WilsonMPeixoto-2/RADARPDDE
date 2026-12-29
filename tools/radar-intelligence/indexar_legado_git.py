"""Recupera trechos históricos inequívocos de relatórios versionados.
Não transforma uma menção, uma atribuição ou um nome aproximado em análise.
"""
import argparse,collections,hashlib,json,re,unicodedata
from pathlib import Path
CODE=re.compile(r'(?<!\d)\d{2}\.\d{2}\.\d{3}(?!\d)')
HEAD=re.compile(r'^(#{1,6})\s+(.+?)\s*$')
BOLD=re.compile(r'^(?:[-*]\s+)?\*\*(.+?)\*\*')
EXCLUSION=re.compile(r'(fora do escopo|exclu[ií]d|não integra|não integram|fora da atribui)',re.I)
LEARNING=re.compile(r'(aprendizado|metodolog|decis[aã]o|crit[eé]rio|padr[aã]o|o que funcionou|impedimento|orientaç|diretriz)',re.I)
PREFIX=re.compile(r'^(?:(?:escola municipal|e m|em|colegio municipal|c m|cm|ciep|edi|espaco de desenvolvimento infantil|creche municipal)\s+)+')
def normalize(s):
    s=''.join(c for c in unicodedata.normalize('NFKD',s) if not unicodedata.combining(c)).casefold()
    s=re.sub(r'[^\w]+',' ',s).strip()
    return PREFIX.sub('',s).strip()
def name_key(s):
    # Remove somente anotação explícita de posição. Não usa similaridade.
    s=re.sub(r'\s*[,—-]\s*posi[cç][aã]o\s+\d+\s*\.?$','',s,flags=re.I)
    return normalize(s)
def index_docs(docs,roster):
    names=collections.defaultdict(set)
    schools={r['id'] for r in roster}
    for r in roster:names[normalize(r['denomination'])].add(r['id'])
    results=[];knowledge=[]
    for d in docs:
        content=d['content'];b=content.encode('utf-8')
        if hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()!=d['blob']:raise ValueError('Blob não corresponde ao catálogo')
        lines=content.splitlines()
        heads=[(i,len(m.group(1)),m.group(2)) for i,l in enumerate(lines) if (m:=HEAD.match(l))]
        seen=set()
        provenance={k:d[k] for k in ('run_id','commit','caminho','blob','periodo')}
        def school_of(s):
            codes=set(CODE.findall(s))
            if len(codes)==1 and codes<=schools:return next(iter(codes)),'codigo_explicito'
            if codes:return None,None
            candidates=names.get(name_key(s),set())
            return (next(iter(candidates)),'nome_exato_unico_cadastro_atual') if len(candidates)==1 else (None,None)
        def other_identities(begin,end,code):
            # Numeric IDs alone do not catch explicit nominal subheadings.
            # Only examine structural labels, never infer a school from prose.
            found=set(CODE.findall('\n'.join(lines[begin:end]))) - {code}
            for l in lines[begin:end]:
                labels=[]
                if (m:=HEAD.match(l)): labels.append(m.group(2))
                if (m:=BOLD.match(l)): labels.append(m.group(1))
                if l.startswith('|'):labels.extend(c.strip() for c in l.strip('|').split('|')[:2])
                for label in labels:
                    other,_=school_of(label)
                    if other and other!=code: found.add(other)
            return found
        def add(code,begin,end,kind,identity,context=None):
            key=(code,begin,end,kind)
            if key in seen:return
            seen.add(key);body='\n'.join(lines[begin:end])
            if EXCLUSION.search(body):kind='escopo_ou_exclusao_revisar'
            results.append({**provenance,'escola':code,'inicio_linha':begin+1,'fim_linha':end,'tipo':kind,'identidade':identity,'contexto':context,
              'trecho':body,'sha256_trecho':hashlib.sha256(body.encode()).hexdigest(),
              'limite':'Referência histórica, não comprovação atual nem vínculo de despesa por inferência.'})
        # Para uma seção com título de uma escola: conservar o bloco e não
        # atribuir como individual quando contiver outro código escolar.
        for hi,(i,level,heading) in enumerate(heads):
            end=next((j for j,l,_ in heads[hi+1:] if l<=level),len(lines))
            code,identity=school_of(heading)
            if code:
                body='\n'.join(lines[i:end])
                other=other_identities(i,end,code)
                add(code,i,end,'secao_mista_revisar' if other else 'secao_individual',identity,heading)
            if LEARNING.search(heading):
                # Conserva orientação histórica, nunca a torna regra vigente automaticamente.
                knowledge.append({**provenance,'inicio_linha':i+1,'fim_linha':end,'topico':heading,
                  'trecho':'\n'.join(lines[i:end]),'limite':'Lição histórica; verificar decisão posterior e aplicabilidade.'})
        last_header=None
        for i,line in enumerate(lines):
            if line.startswith('|'):
                cells=[c.strip() for c in line.strip('|').split('|')]
                if i+1<len(lines) and re.match(r'^\s*\|?\s*:?-{3,}',lines[i+1]):last_header=line
                candidates=[]
                for cell in cells[:2]:
                    code,identity=school_of(cell)
                    if code:candidates.append((code,identity))
                if len({c[0] for c in candidates})==1:
                    code,identity=candidates[0]
                    # Linha com códigos de terceiros é referência mista.
                    other=other_identities(i,i+1,code)
                    kind='linha_tabela_mista_revisar' if other else 'linha_tabela_individual'
                    add(code,i,i+1,kind,identity,last_header)
            else:
                last_header=None
                if (m:=BOLD.match(line)):
                    code,identity=school_of(m.group(1))
                    if code:
                        other=other_identities(i,i+1,code)
                        add(code,i,i+1,'paragrafo_misto_revisar' if other else 'paragrafo_individual',identity)
        # Atribuição exclusiva declarada no relatório Graciliano Ramos.
        # Não transfere códigos das duas creches explicitamente excluídas.
        if 'Designação expressa do proprietário' in content and 'exclusivamente 04.31.502' in content and 'fora do escopo desta atribuição' in content:
            for hi,(i,level,h) in enumerate(heads):
                if h.startswith(('Ficha documental individual','Registros efetivamente gravados')):
                    end=next((j for j,l,_ in heads[hi+1:] if l<=level),len(lines))
                    add('04.31.502',i,end,'secao_individual','escopo_exclusivo_explicito',h)
    return {'fontes':[dict((k,d[k]) for k in ('run_id','commit','caminho','blob','periodo')) for d in docs],
      'trechos_individualizados':results,'aprendizados_historicos':knowledge,
      'limite':'Correspondência por código explícito ou nome exato único no cadastro atual. Cada trecho conserva contexto e origem; sem inferir que uma menção comprova cobertura ou regularidade.'}
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('fontes',type=Path);p.add_argument('cadastro',type=Path);p.add_argument('saida',type=Path)
    a=p.parse_args();v=index_docs(json.loads(a.fontes.read_text()),json.loads(a.cadastro.read_text()));a.saida.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
if __name__=='__main__':main()
