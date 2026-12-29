"""Compara uma cópia local com a referência privada de 'consulta.py fontes'."""
import argparse
import json
from pathlib import Path
import sys

from consulta import valid
from retroativo import exigir, sha


TIPOS = ("bloco_2", "relatorio_historico", "comunicacao", "memoria_financeira")


def conferir(linhas, arquivo, *, escola, mes, referencia, tipo, programa=None, revisao=None):
    valid(escola, r"[0-9]{2}[.][0-9]{2}[.][0-9]{3}")
    valid(mes, r"[0-9]{4}-(0[1-9]|1[0-2])")
    exigir(tipo in TIPOS and isinstance(referencia, str) and referencia.strip(),
           "Informe o tipo e a referência da rodada ou memória")
    exigir(isinstance(linhas, list) and all(isinstance(l, dict) for l in linhas),
           "Use a lista de resultados da consulta fontes")
    tipos = {tipo}
    if tipo == "memoria_financeira":
        exigir(programa and type(revisao) is int and revisao > 0, "Informe o programa e a revisão")
        tipos.add("memoria_financeira_anterior")
    else:
        exigir(programa is None and revisao is None, "Programa e revisão são da memória financeira")
    achados = [l for l in linhas if l.get("escola") == escola and l.get("mes") == mes
               and l.get("tipo") in tipos and l.get("referencia") == referencia
               and (revisao is None or l["info"].get("revisao") == revisao)]
    exigir(len(achados) == 1, "Referência ausente ou ambígua para este recorte")
    info = achados[0]["info"]
    if tipo == "memoria_financeira":
        info = (info.get("programas") or {}).get(programa)
    exigir(isinstance(info, dict) and info.get("sha256"), "Falta a versão de conteúdo da fonte")
    esperado = valid(info["sha256"], r"[0-9a-f]{64}")
    exigir(arquivo.is_file() and arquivo.stat().st_size, "Arquivo ausente ou vazio")
    exigir(sha(arquivo) == esperado, "Conteúdo divergente. Procure outra versão no acervo.")
    return dict(escola=escola, mes=mes, referencia=referencia, tipo=achados[0]["tipo"],
                programa=programa, revisao=revisao, conteudo_confere=True)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("arquivo", type=Path)
    cli.add_argument("--escola", required=True)
    cli.add_argument("--mes", required=True)
    cli.add_argument("--referencia", required=True)
    cli.add_argument("--tipo", required=True, choices=TIPOS)
    cli.add_argument("--programa")
    cli.add_argument("--revisao", type=int)
    args = cli.parse_args()
    try:
        print(json.dumps(conferir(json.load(sys.stdin), **vars(args)), ensure_ascii=False))
    except (ValueError, TypeError, KeyError, AttributeError, OSError) as erro:
        cli.error(str(erro) if isinstance(erro, ValueError) else "Confira o arquivo e os dados de origem")
