"""Conciliação assistida. Recebe metadados de coletas autorizadas e provas já conferidas."""
import calendar
from copy import copy
import datetime as dt
import hashlib
import os
import re
import tempfile
import zipfile
from decimal import Decimal, InvalidOperation
from pathlib import Path
from xml.etree import ElementTree as ET
from xml.parsers import expat

MESES = "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split()
ABAS = {"Básico": "MemóriaB", "Qualidade": "MemóriaQ"}
NS = "{http://schemas.openxmlformats.org/spreadsheetml/2006/main}"


def exigir(teste, mensagem):
    if not teste:
        raise ValueError(mensagem)


def sha(caminho):
    h = hashlib.sha256()
    with Path(caminho).open("rb") as arquivo:
        for bloco in iter(lambda: arquivo.read(1024 * 1024), b""):
            h.update(bloco)
    return h.hexdigest()


def _texto(valor):
    return isinstance(valor, str) and bool(valor.strip())


def _hash(valor):
    return _texto(valor) and re.fullmatch(r"[a-f0-9]{64}", valor) is not None


def _versao(valor):
    return _texto(valor) or (type(valor) is int and valor > 0)


def _completa(coleta, drive):
    # Quando um drive está incompleto, uma omissão nesse drive não prova ausência.
    valor = coleta.get("completa")
    return (valor.get(drive) if isinstance(valor, dict) else valor) is True


def inventario(coleta):
    saida = {}
    for item in coleta["itens"]:
        chave = (item["drive"], item["id"])
        exigir(all(map(_texto, chave)) and chave not in saida and
               (_texto(item.get("caminho")) or item.get("excluido") is True),
               "Identidade ausente ou duplicada")
        saida[chave] = item
    return saida


def alteracoes(antes, agora):
    """Uma ausência isolada não é exclusão. Eventos explícitos também precisam de escopo."""
    exigir(antes["escopo"] and antes["escopo"] == agora["escopo"], "Escopos incompatíveis")
    a, b = inventario(antes), inventario(agora)
    eventos = []
    for k in sorted(a.keys() | b.keys()):
        x, y = a.get(k), b.get(k)
        if x and x.get("excluido") is True:
            if not y or y.get("excluido") is True:
                continue
            tipo = "reapareceu"
        elif not y:
            tipo = "ausente_conferir" if _completa(agora, k[0]) else "sem_cobertura"
        elif y.get("excluido") is True:
            tipo = "exclusao_reportada"
        elif not x:
            tipo = "novo" if _completa(antes, k[0]) else "primeira_observacao"
        else:
            campo = "sha256" if x.get("sha256") and y.get("sha256") else "versao"
            valido = _hash if campo == "sha256" else _versao
            if not all(valido(v.get(campo)) for v in (x, y)):
                tipo = "conferir_versao"
            elif x[campo] != y[campo]:
                tipo = "alterado"
            elif x["caminho"] != y["caminho"]:
                tipo = "movido_ou_renomeado"
            else:
                continue
        eventos.append(dict(tipo=tipo, anterior=x, atual=y, bloquear_cobranca=True))
    return eventos


def tarefas(prova):
    """Mesmo ID e mês de origem. Só os pedidos ainda exigíveis sobrevivem à releitura."""
    exigir(_texto(prova.get("escola")) and _texto(prova.get("programa"))
           and _texto(prova.get("mes")) and re.fullmatch(r"[0-9]{4}-(0[1-9]|1[0-2])", prova["mes"])
           and not prova["mes"].startswith("0000"), "Falta identificar a competência")
    if prova.get("estado") == "ausente_confirmado":
        return ["localizar_ocorrencia_ou_registrar_ausencia", "manter_valor_desconhecido"]
    if (prova.get("estado") != "validado" or not _texto(prova.get("tipo"))
            or not _texto(prova.get("fonte"))
            or not _versao(prova.get("versao")) or prova.get("excluido") is True):
        return ["conferir_original", "suspender_pedido"]
    if prova.get("tipo") == "investimento" and not _hash(prova.get("versao")):
        return ["conferir_original", "suspender_pedido"]
    fila = ["conciliar_envios_e_ocorrencias"]
    if prova["tipo"] == "investimento":
        valor = prova.get("centavos")
        if type(valor) is not int or (valor == 0 and prova.get("zero_comprovado") is not True):
            return ["conferir_liquido", "suspender_pedido"]
        try:
            _validar_dados(prova)
        except ValueError:
            return ["conferir_original", "suspender_pedido"]
        fila += ["lancar_ou_conferir_memoria", "reler_planilha_e_versionar"]
    return fila + ["reanalisar_ocorrencias_equivalentes", "reler_radar", "revisar_minuta"]


def linguagem(texto):
    erros = []
    if not texto or not texto.strip():
        return ["sem pedido"]
    if re.search(r"\b[A-Z]{1,3}\$?[1-9][0-9]*\b", texto) and not re.search(
            r"\b(aba|coluna|campo|formulário|demonstrativo|planilha)\b", texto, re.I):
        erros.append("identifique o documento e o campo em palavras")
    if re.search(r"\b(rever|regularizar|providenciar|verificar)\s*[.!]?\s*$", texto, re.I):
        erros.append("explicite o que corrigir e como")
    if re.search(r"\b(pend-[0-9a-f-]{20,}|row_version|payload|extINV|extCC)\b", texto):
        erros.append("retire o código interno")
    return erros


def _validar_dados(p):
    mes = dt.date.fromisoformat(p["mes"] + "-01")
    exigir(p.get("inicio") == str(mes) and p.get("fim") == str(mes.replace(
        day=calendar.monthrange(mes.year, mes.month)[1])), "Período incompleto")
    exigir(p.get("conta_confere") is True and p.get("unidade_confere") is True,
           "Conta ou escola divergente")
    if p.get("sem_movimento") is True:
        exigir(all(type(p.get(k, 0)) is int and p.get(k, 0) == 0
                   for k in ("aplicacoes", "resgates", "bruto", "ir", "iof"))
               and p.get("anterior") == p.get("saldo"), "Movimentos contrariam a declaração")
        exigir(p["centavos"] == 0, "Sem movimento exige zero comprovado")
    else:
        campos = ("anterior", "aplicacoes", "resgates", "bruto", "ir", "iof", "saldo")
        exigir(all(type(p.get(k)) is int for k in campos), "Use centavos inteiros")
        exigir(p["bruto"] - p["ir"] - p["iof"] == p["centavos"] and
               p["anterior"] + p["aplicacoes"] - p["resgates"] + p["centavos"] == p["saldo"],
               "Resumo não fecha")


def validar_resumo(p):
    exigir("lancar_ou_conferir_memoria" in tarefas(p),
           "Confira o vínculo do extrato, o período e o resumo bancário")


def _conferir_fontes(origem, versao, provas):
    exigir(sha(origem) == versao, "Versão da planilha alterada")
    for p in provas:
        pdf = origem.parent / p["fonte"]
        exigir(pdf.is_file() and pdf.stat().st_size > 0 and sha(pdf) == p["versao"],
               "Extrato ausente ou versão diferente da conferida")


def _celulas(xml):
    raiz = ET.fromstring(xml)
    cel = {}
    for linha in raiz.findall(f"{NS}sheetData/{NS}row"):
        for c in linha.findall(NS+"c"):
            ref = c.get("r", "")
            exigir(ref not in cel and re.fullmatch("[A-Z]+[1-9][0-9]*", ref)
                   and ref.lstrip("ABCDEFGHIJKLMNOPQRSTUVWXYZ") == linha.get("r"),
                   "Referência de célula repetida ou linha incompatível")
            cel[ref] = c
    return raiz, cel


def _texto_excel(no):
    # Um rótulo pode estar dividido em trechos com estilos diferentes.
    return "".join(t.text or "" for filho in no
                   for t in ([filho] if filho.tag == NS+"t" else
                             filho.findall(NS+"t") if filho.tag == NS+"r" else []))


def _destinos(cel, strings):
    """Encontra o par de títulos e a série de meses da mesma tabela."""
    rotulos = {}
    for chave, c in cel.items():
        if c.find(NS+"f") is not None:
            continue
        if c.get("t") == "s":
            pos = c.findtext(NS+"v", "")
            exigir(pos.isdecimal() and int(pos) < len(strings), "Rótulo inválido")
            texto = strings[int(pos)]
        elif c.get("t") == "inlineStr" and c.find(NS+"is") is not None:
            texto = _texto_excel(c.find(NS+"is"))
        else:
            continue
        rotulos[chave] = " ".join(texto.casefold().split())

    def anterior(coluna):
        # B -> A, AA -> Z, AB -> AA.
        base = coluna.rstrip("A")
        sufixo = "Z" * (len(coluna) - len(base))
        return base[:-1]+chr(ord(base[-1])-1)+sufixo if base else sufixo[1:]

    pares = []
    for chave, rotulo in rotulos.items():
        if rotulo == "rendimento 1":
            col, linha = re.fullmatch(r"([A-Z]+)([0-9]+)", chave).groups()
            if rotulos.get(anterior(col)+linha) == "mês":
                pares.append((anterior(col), col, int(linha)))
    exigir(len(pares) == 1, "Identifique uma única coluna Rendimento 1 ao lado de Mês")
    origem, destino, cabecalho = pares[0]
    linhas = sorted(int(k[len(origem):]) for k in cel
                    if k.startswith(origem) and k[len(origem):].isdigit())
    meses = {}
    for i in linhas:
        if i <= cabecalho:
            continue
        k = origem+str(i)
        nome = rotulos.get(k)
        if nome in MESES:
            exigir(nome not in meses and nome == MESES[len(meses)], "Mês repetido ou fora de ordem")
            meses[nome] = destino+str(i)
        elif len(cel[k]) and nome != "":
            # Não atravesse um subtítulo, outra tabela ou uma fórmula.
            exigir(not any(rotulos.get(origem+str(j)) in MESES for j in linhas if j > i),
                   "Tabela de meses ambígua")
            break
    return meses


def _preencher_vazias(xml, cel, mudancas):
    """Usa posições do XML original para preservar os bytes fora de cada valor."""
    if not mudancas:
        return xml
    parser = expat.ParserCreate(namespace_separator="}")
    caminho = tuple(NS[1:]+n for n in ("worksheet", "sheetData", "row", "c"))
    pilha, trechos = [], {}
    ref = None

    def abrir(tag, atributos):
        nonlocal ref
        pilha.append((tag, parser.CurrentByteIndex))
        if len(pilha) == 4 and tuple(t for t, _ in pilha) == caminho:
            ref = atributos.get("r")

    def fechar(tag):
        nonlocal ref
        _, inicio = pilha.pop()
        if ref in mudancas and len(pilha) == (4 if len(cel[ref]) else 3):
            fim = parser.CurrentByteIndex
            trecho = xml[inicio:fim]
            nome = re.match(rb"<([^\s/>]+)", trecho)
            exigir(nome and ref not in trechos, "Célula não localizada de forma inequívoca")
            nome = nome[1]
            valor = str(mudancas[ref]).encode()
            if len(pilha) == 3:
                v = nome[:-1]+b"v"
                valor = b"<"+v+b">"+valor+b"</"+v+b">"
            # O fim de <c/> vem após a barra. Em <c></c> aponta para o início de </c>.
            pos = fim
            if trecho.endswith(b"/>"):
                pos -= 2
                valor = b">"+valor+b"</"+nome+b">"
            trechos[ref] = (pos, fim, valor)
        if len(pilha) == 3:
            ref = None

    parser.StartElementHandler, parser.EndElementHandler = abrir, fechar
    parser.Parse(xml, True)
    exigir(trechos.keys() == mudancas.keys(), "Não foi possível localizar todas as células")
    for pos, fim, valor in sorted(trechos.values(), reverse=True):
        xml = xml[:pos]+valor+xml[fim:]
    return xml


def _editar(xml, strings, estilos, provas):
    raiz, cel = _celulas(xml)
    protecao = raiz.findall(NS+"sheetProtection")
    exigir(len(protecao) <= 1, "Proteção ambígua")
    sem_senha = not any(
        k.lower().endswith(("password", "hashvalue", "algorithmname", "saltvalue", "spincount"))
        for pr in raiz.iter() if pr.tag.endswith(("}sheetProtection", "}protectedRange"))
        for k in pr.attrib
    )

    destinos = _destinos(cel, strings)
    vistos, mudancas = set(), {}
    for p in provas:
        c = p.get("celula")
        mes = int(p["mes"][-2:])
        exigir(_texto(c) and c not in vistos and c in cel,
               "Destino repetido, ausente ou fora de Rendimento 1")
        vistos.add(c)
        exigir(c == destinos.get(MESES[mes-1]),
               "Linha de outro mês")
        v = cel[c]
        estilo = v.get("s", "0")
        exigir(estilos is not None and estilo.isdecimal() and int(estilo) < len(estilos),
               "Estilo não identificado")
        pr = estilos[int(estilo)].find(NS+"protection")
        livre = pr is not None and pr.get("locked") in ("0", "false")
        exigir(v.find(NS+"f") is None and v.get("t", "n") == "n",
               "Célula de fórmula ou texto")
        exigir(not (v.text or "").strip() and (not len(v) or
               (len(v) == 1 and v[0].tag == NS+"v" and not len(v[0]) and
                not (v[0].tail or "").strip())), "Conteúdo de célula ambíguo")
        valor = Decimal(p["centavos"])/100
        if v.findtext(NS+"v"):
            try:
                existente = Decimal(v.findtext(NS+"v"))
                exigir(existente.is_finite() and existente == valor, "Valor anterior divergente")
            except InvalidOperation as exc:
                raise ValueError("Valor anterior inválido") from exc
            continue
        exigir(livre or (p.get("edicao_sem_senha_autorizada") is True and sem_senha),
               "Célula bloqueada sem autorização aplicável")
        mudancas[c] = valor
    xml = _preencher_vazias(xml, cel, mudancas)
    _, releitura = _celulas(xml)
    exigir(all(releitura[k].findtext(NS+"v") == str(v) for k, v in mudancas.items()),
           "Não foi possível confirmar as células gravadas")
    return xml, mudancas


def preparar_memoria(origem, destino, versao, provas):
    """Gera uma cópia local após validar extratos e versão. Sem diferenças, nada é criado.

    Cada fonte é um arquivo local junto da planilha ou indicado por caminho absoluto.
    Os dados bancários e o vínculo da escola devem ter sido conferidos no original.
    A publicação e a releitura na pasta institucional são etapas distintas.
    """
    origem, destino = Path(origem), Path(destino)
    exigir(provas and _hash(versao) and origem.suffix.lower() == ".xlsx",
           "Informe a planilha, a versão e o lote")
    for prova in provas:
        validar_resumo(prova)
    exigir(len({(p["escola"], p["programa"], p["mes"][:4]) for p in provas}) == 1,
           "Mistura de arquivos")
    aba = ABAS.get(provas[0]["programa"])
    exigir(aba and all(p.get("aba") == aba and p.get("arquivo") == origem.name for p in provas),
           "Confirme a planilha e a aba")
    codigos = set(re.findall(r"(?<![0-9])[0-9]{2}[.][0-9]{2}[.][0-9]{3}(?![0-9])", origem.name))
    exigir(not codigos or codigos == {provas[0]["escola"]}, "Arquivo de outra escola")
    _conferir_fontes(origem, versao, provas)
    with zipfile.ZipFile(origem) as z:
        exigir(not any("signature" in n.lower() for n in z.namelist()) and
               len(z.namelist()) == len(set(z.namelist())), "Assinatura ou parte duplicada")
        wb = ET.fromstring(z.read("xl/workbook.xml"))
        folha, = [s for s in wb.iter(NS+"sheet") if s.get("name") == aba]
        rid = folha.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]
        rel, = [r for r in ET.fromstring(z.read("xl/_rels/workbook.xml.rels")) if r.get("Id") == rid]
        exigir(rel.get("TargetMode", "Internal") == "Internal", "Relação externa")
        nome = rel.get("Target")
        nome = nome.lstrip("/") if nome.startswith("/") else "xl/"+nome
        exigir(re.fullmatch(r"xl/worksheets/sheet[0-9]+\.xml", nome), "Parte inesperada")
        strings = []
        if "xl/sharedStrings.xml" in z.namelist():
            tabela = ET.fromstring(z.read("xl/sharedStrings.xml"))
            strings = [_texto_excel(x) for x in tabela.findall(NS+"si")]
        estilos = ET.fromstring(z.read("xl/styles.xml")).find(NS+"cellXfs")
        xml, mudancas = _editar(z.read(nome), strings, estilos, provas)
        if mudancas:
            # A cópia só aparece no destino após a releitura, sem sobrescrever nenhum arquivo.
            with tempfile.TemporaryDirectory(dir=destino.parent) as temp:
                copia = Path(temp)/"memoria.xlsx"
                with zipfile.ZipFile(copia, "x") as out:
                    out.comment = z.comment
                    for item in z.infolist():
                        out.writestr(copy(item), xml if item.filename == nome else z.read(item))
                with zipfile.ZipFile(copia) as out:
                    exigir(out.testzip() is None and out.read(nome) == xml, "Releitura falhou")
                    exigir(all(out.read(n) == z.read(n) for n in z.namelist() if n != nome),
                           "Parte indevida alterada")
                _conferir_fontes(origem, versao, provas)
                os.link(copia, destino)
    return mudancas


def processar_extratos(origem, destino, versao, provas):
    """Lote de uma memória. Uma entrega válida aciona a preparação sem outro pedido."""
    exigir(isinstance(provas, list) and provas, "Lote de extratos vazio")
    fila, validas, meses = [], [], set()
    for p in provas:
        exigir(p.get("tipo") == "investimento", "Separe os extratos de investimento")
        acoes = tarefas(p)
        exigir(p["mes"] not in meses, "Concilie as aplicações do mês antes de lançar")
        meses.add(p["mes"])
        if "lancar_ou_conferir_memoria" in acoes:
            validas.append(p)
        fila.append(dict(escola=p["escola"], programa=p["programa"], mes=p["mes"],
                         acoes=acoes, memoria="sem_lancamento", baixa_automatica=False))
    exigir(len({(p["escola"], p["programa"], p["mes"][:4]) for p in provas}) == 1,
           "Separe por escola, programa e ano")
    edicoes = preparar_memoria(origem, destino, versao, validas) if validas else {}
    for p, item in zip(provas, fila):
        if "lancar_ou_conferir_memoria" in item["acoes"]:
            item["memoria"] = ("publicar_e_reler" if p["celula"] in edicoes
                               else "ja_confere_na_copia")
    return dict(fila=fila, copia_sha256=sha(destino) if edicoes else None,
                celulas_alteradas=sorted(edicoes))


if __name__ == "__main__":
    import argparse
    import json
    import sys

    parser = argparse.ArgumentParser(description="Preparar memória e fila de reanálise de extratos conferidos.")
    parser.add_argument("origem", type=Path)
    parser.add_argument("destino", type=Path)
    parser.add_argument("--sha256", required=True)
    args = parser.parse_args()
    resultado = processar_extratos(args.origem, args.destino, args.sha256, json.load(sys.stdin))
    print(json.dumps(resultado, ensure_ascii=False, indent=2))
