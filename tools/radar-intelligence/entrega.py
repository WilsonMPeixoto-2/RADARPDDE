"""Vincula um arquivo interno à consulta de uso. O conector executa a leitura final.

A conferência protege contra troca acidental de arquivo e de consulta. O JSON
privado não é uma assinatura. Use exclusivamente retornos do conector autorizado.
"""
import argparse
from datetime import datetime
import hashlib
import json
import os
from pathlib import Path
import secrets
import sys

import consulta


def exigir(condicao, motivo):
    if not condicao:
        raise ValueError(motivo)


def resumo_arquivo(caminho):
    exigir(caminho.is_file() and caminho.stat().st_size > 0, "Arquivo ausente ou vazio")
    h = hashlib.sha256()
    with caminho.open("rb") as stream:
        for bloco in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(bloco)
    return h.hexdigest()


def conferir_linhas(linhas, escopo):
    """Consome o resultado integral de 'atual'. Retém somente metadados."""
    exigir(isinstance(linhas, list) and len(linhas) == len(escopo["escolas"]),
           "Retorno incompleto. Consulte o lote novamente")
    comum = None
    cobertura = []
    for linha in linhas:
        exigir(linha["controle"] == "ok" and linha["mes"] == escopo["mes"]
               and linha["modo"] == escopo["modo"], "Consulta bloqueada ou de outra finalidade")
        vinculo = {k: linha[k] for k in ("origem", "comprovante", "revisao")}
        exigir(comum is None or comum == vinculo, "Resultados de consultas diferentes")
        comum = vinculo
        c, itens = linha["cobertura"], linha["ocorrencias"]
        resumo = dict(escola=linha["escola"], total=c["total"], grupos=c["grupos_candidatos"],
                      candidatas=c["candidatas"])
        exigir(all(type(n) is int for n in (resumo["total"], resumo["grupos"], resumo["candidatas"]))
               and 0 <= resumo["grupos"] <= resumo["candidatas"] <= resumo["total"],
               "Contagens incompatíveis")
        minuta = escopo["modo"] == "minuta"
        quantidade = resumo["candidatas"] if minuta else resumo["total"]
        exigir(isinstance(itens, list) and len(itens) == quantidade and
               len({i["id"] for i in itens if i["id"] and i["versao"] is not None}) == quantidade,
               "Ocorrências ausentes, repetidas ou sem versão")
        if minuta:
            exigir(c["revisar"] == 0 and len({i["grupo"] for i in itens}) == resumo["grupos"]
                   and all(i["triagem"] == "candidata" and i["status"] == "Aberta"
                           and i["proximo"] == i["area"] == "Escola" and i["grupo"]
                           and isinstance(i["pedido"], str) and i["pedido"].strip() for i in itens),
                   "Há item indevido, sem providência ou com revisão pendente")
        else:
            exigir(isinstance(linha["contexto"], dict) and "fichas" in linha["contexto"],
                   "Falta o contexto da ficha")
        cobertura.append(resumo)
    cobertura.sort(key=lambda c: c["escola"])
    exigir([r["escola"] for r in cobertura] == escopo["escolas"], "Escolas diferentes da solicitação")
    return dict(comum, cobertura=cobertura)


def solicitar(arquivo, escopo, *, linhas=None, recibo=None):
    exigir((linhas is None) != (recibo is None), "Informe o uso ou o comprovante anterior")
    exigir(escopo["escolas"] and escopo["escolas"] == sorted(set(escopo["escolas"])),
           "Lote ausente ou repetido")
    digest = resumo_arquivo(arquivo)
    if recibo is None:
        dados = conferir_linhas(linhas, escopo)
    else:
        exigir(recibo["formato"] == "radar-entrega-v1" and recibo["escopo"] == escopo,
               "Confira a competência, a finalidade e a unidade de destino")
        exigir(recibo["sha256"] == digest, "O arquivo mudou. Refaça a revisão da versão final")
        dados = {k: recibo[k] for k in ("comprovante", "origem", "revisao", "cobertura")}
    destino = escopo["destino"]
    if escopo["modo"] == "minuta":
        exigir(destino in escopo["escolas"] and any(
            c["escola"] == destino and c["grupos"] > 0 for c in dados["cobertura"]),
            "Destino sem pedido ou fora da consulta. Não preparar cobrança")
    else:
        exigir(destino is None, "Destino só se aplica a minuta")
    desafio = secrets.token_hex(16)
    pedido = dict(dados, escopo=escopo, sha256=digest, desafio=desafio, formato="radar-pendente-v1")
    sql = consulta.render("entrega", mes=escopo["mes"], modo=escopo["modo"], escolas=escopo["escolas"],
                          origem=dados["origem"], comprovante=dados["comprovante"],
                          revisao=dados["revisao"], desafio=desafio)
    return pedido, sql


def finalizar(arquivo, pedido, resposta):
    exigir(pedido["formato"] == "radar-pendente-v1", "Inicie uma nova conferência")
    exigir(isinstance(resposta, list) and len(resposta) == 1, "Retorno final ausente ou incompleto")
    r = resposta[0]
    exigir(r["controle"] == "ok", "O banco não confirmou a entrega. Confira o controle e releia a ficha")
    exigir(r["desafio"] == consulta.valid(pedido["desafio"], r'[0-9a-f]{32}'),
           "Retorno de outra conferência")
    v, escopo = r["verificacao"], pedido["escopo"]
    exigir(all(v[k] == escopo[k] for k in ("modo", "mes", "escolas"))
           and all(v[k] == pedido[k] for k in ("origem", "comprovante", "revisao", "cobertura")),
           "A conferência não corresponde ao lote preparado")
    if escopo["modo"] == "minuta":
        destinos = [c["escola"] for c in v["cobertura"] if c["grupos"] > 0]
        exigir(destinos == v["escolas_com_pedidos"] and escopo["destino"] in destinos,
               "Não há pedido para esta escola")
    uso, agora = [datetime.fromisoformat(s.replace("Z", "+00:00"))
                  for s in (v["emitido_em"], r["consultado_em"])]
    exigir(uso.tzinfo and agora.tzinfo and uso <= agora, "Datas de emissão e conferência incompatíveis")
    exigir(resumo_arquivo(arquivo) == pedido["sha256"], "Arquivo alterado durante a conferência")
    return {**{k: pedido[k] for k in ("escopo", "origem", "comprovante", "revisao", "cobertura", "sha256")},
            "formato": "radar-entrega-v1", "emitido_em": v["emitido_em"], "conferido_em": r["consultado_em"]}


def gravar(caminho, dados):
    # Sem substituir documentos, recibos ou links existentes.
    exigir(not caminho.resolve().is_relative_to(consulta.ROOT),
           "Guarde os comprovantes em pasta privada fora do repositório")
    with open(caminho, "x", encoding="utf-8", opener=lambda p, flags: os.open(p, flags, 0o600)) as f:
        json.dump(dados, f, indent=2, ensure_ascii=False)
        f.write("\n")


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    comandos = cli.add_subparsers(dest="acao", required=True)
    for acao in ("iniciar", "revalidar", "concluir"):
        cmd = comandos.add_parser(acao)
        cmd.add_argument("--arquivo", type=Path, required=True)
        cmd.add_argument("--pendente", type=Path, required=True)
        if acao != "iniciar":
            cmd.add_argument("--recibo", type=Path, required=True)
        if acao != "concluir":
            cmd.add_argument("--escola", action="append", required=True)
            cmd.add_argument("--mes", required=True)
            cmd.add_argument("--modo", choices=consulta.USOS, required=True)
            cmd.add_argument("--destino")
    args = cli.parse_args()
    try:
        if args.acao == "concluir":
            pedido = json.loads(args.pendente.read_text(encoding="utf-8"))
            recibo = finalizar(args.arquivo, pedido, json.load(sys.stdin))
            exigir(not args.recibo.exists() and not args.recibo.resolve().is_relative_to(consulta.ROOT),
                   "Indique um novo recibo em pasta privada fora do repositório")
            gravar(args.pendente.with_name(args.pendente.name + ".usado"),
                   {"conferido_em": recibo["conferido_em"]})
            gravar(args.recibo, recibo)
            print("Versão conferida em", recibo["conferido_em"], "Sem envio ou alteração de ficha.")
        else:
            destino = args.destino
            if args.modo == "minuta" and not destino and len(args.escola) == 1:
                destino = args.escola[0]
            escopo = dict(escolas=sorted(args.escola), modo=args.modo, mes=args.mes, destino=destino)
            fonte = (dict(linhas=json.load(sys.stdin)) if args.acao == "iniciar"
                     else dict(recibo=json.loads(args.recibo.read_text(encoding="utf-8"))))
            pedido, sql = solicitar(args.arquivo, escopo, **fonte)
            gravar(args.pendente, pedido)
            print(sql)
    except (OSError, TypeError, KeyError, AttributeError, ValueError) as erro:
        if isinstance(erro, FileExistsError):
            cli.error("Destino existente. Use outro nome para preservar o histórico")
        if type(erro) is ValueError:
            cli.error(str(erro))
        cli.error("Arquivo, parâmetro ou retorno incompleto. Nenhuma entrega validada")


if __name__ == "__main__":
    main()
