"""Gera SQL para o conector autorizado. Não abre uma conexão, não lê credenciais e não envia e-mails."""
import argparse
import datetime as dt
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SQL = Path(__file__).resolve().parent / 'consultas'
INDEX = ROOT / 'docs/radar-intelligence/rodadas.json'
TABLES = ('pendencies', 'verifications', 'registered_invoices', 'assets',
          'pendency_attempts', 'pendency_contacts')
MODES = ('resumo','ficha','minuta','relatorio','preparar_alteracao','conferir')
USOS = ('minuta', 'relatorio', 'preparar_alteracao')
UUID = r'[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}'
# O SQL de 'atual' chama uma função que também emite comprovantes privados.
READS = ('recibos', 'alteracoes', 'historico', 'corte', 'fontes', 'trajetoria', 'controle', 'auditoria', 'entrega', 'memoria_integral', 'fundamentacao_recente')


def valid(value, expr):
    if not isinstance(value, str) or not re.fullmatch(expr, value, flags=re.ASCII):
        raise ValueError('Parâmetro ausente ou inválido')
    return value


def read_map(filename=INDEX, root=ROOT):
    data = json.loads(filename.read_text(encoding='utf-8'))
    if data['esquema'] != 1 or not data['rodadas']:
        raise ValueError('Catálogo ausente ou incompatível')
    valid(data['revisao'], r'[0-9a-f]{64}')
    ids = set()
    for entry in [*data['rodadas'], {'id': data['marco'], 'caminho': data['referencia']}]:
        ident = valid(entry['id'], r'[a-z0-9-]{1,120}')
        p = valid(entry['caminho'], r'docs/[-_./a-zA-Z0-9]+[.]md')
        target = (root / p).resolve()
        if ident in ids or '..' in Path(p).parts or not target.is_relative_to(root) or not target.is_file():
            raise ValueError('Caminho inválido ou ID repetido em ' + ident)
        ids.add(ident)
        if 'periodo' in entry:
            a, b = map(dt.date.fromisoformat, entry['periodo'])
            dt.date.fromisoformat(entry['data'])
            if a > b:
                raise ValueError('Período invertido')
        if entry.get('tipo') == 'documental':
            valid(entry['commit'], r'[a-f0-9]{40}')
            if not entry['fontes']:
                raise ValueError('Missão sem fonte')
            paths = set()
            for f in entry['fontes']:
                path = valid(f['caminho'], r'docs/[-_./a-zA-Z0-9]+[.]md')
                valid(f['blob'], r'[a-f0-9]{40}')
                dt.date.fromisoformat(f['data'])
                ini, fim = map(dt.date.fromisoformat, f['periodo'])
                if ('..' in Path(path).parts or path in paths or not a <= ini <= fim <= b):
                    raise ValueError('Fonte inválida ou repetida')
                paths.add(path)
        elif 'commit' in entry or 'blob' in entry:
            valid(entry.get('commit'), r'[a-f0-9]{40}')
            valid(entry.get('blob'), r'[a-f0-9]{40}')
    return data


def cronologia(indice, mes=None):
    """Índice de fontes históricas. A competência só seleciona as parcelas correspondentes."""
    if mes is not None:
        valid(mes, r'[0-9]{4}-(0[1-9]|1[0-2])')
    linhas = []
    for r in indice['rodadas']:
        for f in r.get('fontes', [r]):
            a, b = f['periodo']
            if mes is not None and not a[:7] <= mes <= b[:7]:
                continue
            linhas.append(dict(rodada=r['id'], tipo=r['tipo'], registrado_no_documento=f['data'],
                               periodo=[a,b], caminho=f['caminho'], commit=r.get('commit'),
                               blob=f.get('blob'), recorte=f.get('descricao'), programa=r.get('programa'),
                               referencia='roteiro_consultar_rodada_no_supabase'
                               if f['caminho'] == indice['referencia'] else 'documento'))
    return sorted(linhas, key=lambda r: (r['registrado_no_documento'], r['periodo'][0], r['rodada'], r['caminho']))


def sql_file(name):
    if name not in (*READS, 'atual'):
        raise ValueError('Consulta desconhecida')
    return (SQL / (name + '.sql')).read_text(encoding='utf-8')


def change(text, old, new):
    if text.count(old) != 1:
        raise ValueError('Modelo SQL incompatível com o gerador')
    return text.replace(old, new)


def da_ficha(linhas, *, mes, escolas, modo):
    """Exige a resposta completa da etapa anterior antes de gerar o uso."""
    if (modo not in USOS or not escolas or len(escolas) != len(set(escolas))
            or not isinstance(linhas, list) or len(linhas) != len(escolas)):
        raise ValueError("Informe a finalidade e a ficha do lote exato")
    recebidas, vinculos = [], set()
    for r in linhas:
        if (r["mes"] != mes or r["controle"] != "ok" or r["modo"] != "ficha"
                or r["origem"] is not None or not isinstance(r["ocorrencias"], list)
                or not isinstance(r["contexto"], dict)):
            raise ValueError("A ficha está bloqueada ou é de outro escopo")
        c, ctx, itens = r["cobertura"], r["contexto"], r["ocorrencias"]
        if (len(itens) != c["total"] or len({x["id"] for x in itens}) != c["total"]
                or any(x["versao"] is None for x in itens)
                or len(ctx["fichas"] or []) != c["fichas"]
                or len(ctx["contatos_sem_vinculo"]) != c["contatos_sem_vinculo"]):
            raise ValueError("Ficha incompleta. Reduza o lote e consulte novamente")
        if modo == "minuta" and c["revisar"] != 0:
            raise ValueError("Há ocorrências a revisar antes de preparar a minuta")
        recebidas.append(r["escola"])
        vinculos.add((valid(r["comprovante"], UUID), valid(r["revisao"], r"[a-f0-9]{64}")))
    if sorted(recebidas) != sorted(escolas) or len(vinculos) != 1:
        raise ValueError("Não misture escolas, fichas ou revisões de consultas diferentes")
    return vinculos.pop()


def render(kind, *, mes=None, escolas=None, todas=False, modo='resumo',
           revisao=None, comprovante=None, corte=None, rodada=None, tabela=None, registro=None,
           origem=None, desafio=None):
    if kind != 'entrega' and (origem is not None or desafio is not None):
        raise ValueError('Origem e desafio são exclusivos da conferência final')
    if kind not in ('atual', 'entrega') and (comprovante is not None or revisao is not None):
        raise ValueError('Comprovante e revisão só se aplicam à situação atual')
    if kind == 'cronologia':
        return json.dumps(cronologia(read_map(), mes), ensure_ascii=False, indent=2)
    if kind == 'ligacoes':
        return links_sql(read_map())
    s = sql_file(kind)
    if kind in ('auditoria', 'controle'):
        return s
    if kind == 'trajetoria':
        if tabela not in TABLES:
            raise ValueError('Tabela não auditada por este roteiro')
        s = change(s, "'pendencies'::text as tabela", "'" + tabela + "'::text as tabela")
        return change(s, 'SUBSTITUIR_ID', valid(registro, r'[A-Za-z0-9_:./-]{1,240}'))
    valid(mes, r'[0-9]{4}-(0[1-9]|1[0-2])')
    if bool(escolas) == todas or (escolas and len(set(escolas)) != len(escolas)):
        raise ValueError('Indique escolas distintas ou --todas')
    ids = ['\'' + valid(code, r'[0-9]{2}[.][0-9]{2}[.][0-9]{3}') + '\'' for code in escolas or []]
    s = re.sub(r"'[0-9]{4}-[0-9]{2}'::text as mes", "'" + mes + "'::text as mes", s, count=1)
    s = re.sub(r"array\['[0-9.]+'\]::text\[\] as escolas",
               ('null' if todas else 'array[' + ','.join(ids) + ']') + '::text[] as escolas', s, count=1)
    if not ("'" + mes + "'::text as mes" in s and (ids[0] if ids else 'null::text[] as escolas') in s):
        raise ValueError('Escopo não aplicado')
    if kind == 'entrega':
        if todas or comprovante == origem or any(x is not None for x in (corte, rodada, tabela, registro)):
            raise ValueError('Indique o lote exato, a ficha e o comprovante de uso distintos')
        for name, cast, value, pattern in (
            ('finalidade', 'text', modo, '|'.join(USOS)),
            ('comprovante', 'uuid', comprovante, UUID),
            ('origem', 'uuid', origem, UUID),
            ('revisao_esperada', 'text', revisao, r'[0-9a-f]{64}'),
            ('desafio', 'text', desafio, r'[0-9a-f]{32}'),
        ):
            if name == 'desafio' and value is None:
                continue
            suffix = f'::{cast} as {name}'
            s = change(s, 'null' + suffix, "'" + valid(value, pattern) + "'" + suffix)
        return s
    if kind in ('atual', 'historico'):
        valid(modo, '|'.join(MODES) if kind == 'atual' else 'resumo|ficha')
        s = change(s, "'resumo'::text as modo", "'" + modo + "'::text as modo")
    elif modo != 'resumo':
        raise ValueError('Modo incompatível')
    if kind == 'atual':
        if modo in ('resumo','ficha'):
            if comprovante is not None or revisao is not None:
                raise ValueError('Comece sem comprovante nem revisão anterior')
        else:
            token = valid(comprovante, UUID)
            s = change(s, 'null::uuid as comprovante', "'" + token + "'::uuid as comprovante")
        if revisao is not None:
            s = change(s, 'null::text as revisao_esperada',
                       "'" + valid(revisao, '[a-f0-9]{64}') + "'::text as revisao_esperada")
    if kind in ('historico','alteracoes'):
        valid(corte, r'[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:]{5,8}([.][0-9]{1,6})?([+-][0-9]{2}:[0-9]{2}|Z)')
        instant = dt.datetime.fromisoformat(corte.replace('Z','+00:00'))
        s = change(s, '2026-12-19T23:59:59-03:00', instant.isoformat())
    if kind in ('memoria_integral','fundamentacao_recente') and corte is not None:
        valid(corte, r'[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9:]{5,8}([.][0-9]{1,6})?([+-][0-9]{2}:[0-9]{2}|Z)')
        instant = dt.datetime.fromisoformat(corte.replace('Z','+00:00'))
        s = change(s, 'null::timestamptz as corte', "'" + instant.isoformat() + "'::timestamptz as corte")
    if kind == 'corte':
        s = change(s, '2026-12-19-radar-retificacao-tecnica-38-01', valid(rodada, '[a-z0-9-]{1,120}'))
    return s


def links_sql(data):
    rows = ',\n'.join("('%s','%s','%s'::date,'%s'::date,'%s'::date,'%s')" %
                     (r['id'],r['caminho'],r['data'],*r['periodo'],r.get('commit','')) for r in data['rodadas'])
    return f"""with mapa(id,caminho,dia,inicio,fim,versao) as (values {rows}),
banco as (
 select run_id,observed_on,scope_start,scope_end,
        array(select distinct f->>'git' from jsonb_array_elements(source_refs) f where f ? 'git') refs,
        array(select distinct v from jsonb_array_elements(source_refs) f
              cross join lateral (values(f->>'commit'),(f->>'github')) as versoes(v)
              where v ~ '^[0-9a-f]{{40}}$') commits
 from radar_private.pdde_evidence_runs where source_refs->0->>'role' is distinct from 'marco_continuidade_v1'
)
select coalesce(m.id,b.run_id) rodada,m.caminho,b.refs,
 case when m.id is null then 'sem_publicacao'
      when b.run_id is null then 'sem_registro_visivel'
      when (b.observed_on,b.scope_start,b.scope_end) is distinct from (m.dia,m.inicio,m.fim) then 'conferir_periodo'
      when exists(select from unnest(b.refs) x where x is distinct from m.caminho) then 'conferir_caminho'
      when exists(select from unnest(b.commits) x where x is distinct from m.versao) then 'conferir_versao'
      else 'mapeada' end controle
from mapa m full join banco b on b.run_id=m.id order by 1;"""


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('kind', choices=(*READS, 'atual', 'ligacoes', 'cronologia'))
    cli.add_argument('--mes')
    cli.add_argument('--escola', action='append', dest='escolas')
    cli.add_argument('--todas', action='store_true')
    cli.add_argument('--modo', default='resumo', choices=MODES)
    cli.add_argument('--da-ficha', action='store_true', help='Lê a ficha integral em JSON pela entrada padrão')
    for arg in ('comprovante','revisao','origem','corte','rodada','tabela','registro'):
        cli.add_argument('--'+arg)
    try:
        args = vars(cli.parse_args())
        kind = args['kind']
        if args.pop('da_ficha'):
            if kind != 'atual' or args['todas'] or args['comprovante'] is not None or args['revisao'] is not None:
                raise ValueError('Use --da-ficha na consulta atual com escolas explícitas e sem UUID manual')
            args['comprovante'], args['revisao'] = da_ficha(
                json.load(sys.stdin), mes=args['mes'], escolas=args['escolas'], modo=args['modo'])
        allowed = {'kind','modo'}
        if kind == 'cronologia':
            allowed.add('mes')
        if kind in ('atual','historico','alteracoes','corte','fontes','recibos','entrega','memoria_integral','fundamentacao_recente'):
            allowed.update(('mes','escolas','todas'))
        allowed.update({'atual':['revisao','comprovante'],'entrega':['revisao','comprovante','origem'],
                        'alteracoes':['corte'],'historico':['corte'],'memoria_integral':['corte'],'fundamentacao_recente':['corte'],'corte':['rodada'],
                        'trajetoria':['tabela','registro']}.get(kind, []))
        if any(v and k not in allowed for k,v in args.items()) or (
                args['modo'] != 'resumo' and kind not in ('atual','historico','entrega')):
            raise ValueError('Parâmetro fora do escopo da consulta')
        print(render(**args))
    except (KeyError, TypeError, AttributeError, json.JSONDecodeError):
        cli.error("Formato incompleto ou inválido. Releia o lote na fonte autorizada")
    except (ValueError, OSError) as err:
        cli.error(str(err))


if __name__ == '__main__':
    main()
