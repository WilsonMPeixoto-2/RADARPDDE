"""Somente documentos e dados sintéticos, sem rede ou conta institucional."""
import tempfile
import unittest
from decimal import Decimal
from itertools import product
from pathlib import Path
from unittest.mock import patch
from xml.etree import ElementTree as ET
from zipfile import ZipFile

import retroativo as ri


def coleta(*itens, completa=True):
    return dict(escopo="lote-sintetico", itens=itens, completa=completa)


class InventarioTest(unittest.TestCase):
    item = dict(drive="A", id="abc", caminho="pasta/extrato", versao="v1")

    def test_cobertura_independente_por_origem(self):
        a = self.item
        b = dict(a, drive="B")
        antes = coleta(a, b)
        agora = coleta(completa={"A": True})
        self.assertEqual([e["tipo"] for e in ri.alteracoes(antes, agora)],
                         ["ausente_conferir", "sem_cobertura"])
        self.assertEqual([e["tipo"] for e in ri.alteracoes(agora, antes)],
                         ["novo", "primeira_observacao"])

    def test_mudancas_pedem_conferencia(self):
        a = self.item
        self.assertEqual(ri.alteracoes(coleta(a), coleta(a)), [])
        for item, tipo in [
            (dict(a, caminho="outra pasta/extrato"), "movido_ou_renomeado"),
            (dict(a, versao="v2"), "alterado"),
            (dict(a, versao=None), "conferir_versao"),
            (dict(drive="A", id="abc", excluido=True), "exclusao_reportada"),
        ]:
            with self.subTest(tipo=tipo):
                evento, = ri.alteracoes(coleta(a), coleta(item))
                self.assertEqual(evento["tipo"], tipo)
                self.assertTrue(evento["bloquear_cobranca"])
                self.assertEqual((evento["anterior"], evento["atual"]), (a, item))
        self.assertEqual(ri.alteracoes(coleta(item), coleta(item)), [])
        self.assertEqual(ri.alteracoes(coleta(item), coleta(a))[0]["tipo"], "reapareceu")

    def test_hash_do_conteudo_prevalece_sobre_metadados(self):
        a = dict(self.item, sha256="a"*64)
        self.assertEqual(ri.alteracoes(coleta(a), coleta(dict(a, versao="v2"))), [])
        self.assertEqual(ri.alteracoes(coleta(a), coleta(dict(a, sha256="b"*64)))[0]["tipo"],
                         "alterado")

    def test_identidade_incompleta_duplicada_ou_outro_escopo(self):
        for entrada in [coleta(self.item, self.item), coleta(dict(self.item, id=" ")),
                        dict(coleta(), escopo="outro")]:
            with self.assertRaises(ValueError):
                ri.alteracoes(coleta(), entrada)

    def test_linguagem(self):
        for frase in ["", "Alterar G20.", "Rever.", "Enviar o extINV."]:
            self.assertTrue(ri.linguagem(frase))
        self.assertFalse(ri.linguagem("Na aba Pesquisa de preços, corrigir o CNPJ do fornecedor."))


PARTE = "xl/worksheets/sheet3.xml"
URI = ri.NS[1:-1]
REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"


class VariacoesDePlanilha(unittest.TestCase):
    def test_320_variacoes_com_releitura_e_repeticao(self):
        """5 pares de colunas × 2 aspas × 2 prefixos × 2 ordens × 2 rótulos × 4 vazios."""
        rotulos = ["Mês", "Rendimento 1", "janeiro", "fevereiro"]
        estilos = ET.fromstring(f'<cellXfs xmlns="{URI}"><xf/><xf>'
                                    '<protection locked="false"/></xf></cellXfs>')
        pares = [("A", "B"), ("Z", "AA"), ("AA", "AB"), ("AZ", "BA"), ("ZZ", "AAA")]
        variantes = product(pares, ["'", '"'], ["", "s:"], [True, False],
                            ["inline", "tabela"], ["v1", "v2", "c1", "c2"])
        executadas = 0
        for (a, b), aspas, ns, inverter, modo, forma in variantes:
            with self.subTest(col=b, aspas=aspas, ns=ns, inverter=inverter, modo=modo, forma=forma):
                def rotulo(chave, i):
                    if modo == "inline":
                        return (f'<{ns}c t="inlineStr" r="{chave}"><{ns}is><{ns}t>{rotulos[i]}'
                                f'</{ns}t></{ns}is></{ns}c>')
                    return f'<{ns}c t="s" r="{chave}"><{ns}v>{i}</{ns}v></{ns}c>'

                destino = b+"32"
                atributos = [f'r={aspas}{destino}{aspas}', f's={aspas}1{aspas}', f't={aspas}n{aspas}']
                inicio = f'<{ns}c ' + "  \n".join(atributos[::-1] if inverter else atributos)
                fim = f'</{ns}c>'
                vazia = inicio + {"v1": f'><{ns}v/>'+fim, "v2": f'><{ns}v></{ns}v>'+fim,
                                  "c1": "/>", "c2": ">"+fim}[forma]
                esperado = inicio+f'><{ns}v>1.21</{ns}v>'+fim
                xmlns = 'xmlns:s' if ns else 'xmlns'
                xml = (f'<{ns}worksheet {xmlns}="{URI}"><{ns}sheetData><{ns}row r="27">'
                       + rotulo(a+"27", 0) + rotulo(b+"27", 1)
                       + f'</{ns}row><{ns}row r="29">' + rotulo(a+"29", 2)
                       + f'</{ns}row><{ns}row r="32">' + rotulo(a+"32", 3)
                       + f'<!-- <c r="{destino}" s="1"/> -->' + vazia
                       + f'</{ns}row></{ns}sheetData></{ns}worksheet>').encode()
                provas = [dict(celula=destino, centavos=121, mes="2028-02")]
                tabela = rotulos if modo == "tabela" else []
                novo, mudancas = ri._editar(xml, tabela, estilos, provas)
                self.assertEqual(mudancas, {destino: Decimal("1.21")})
                self.assertEqual(novo, xml.replace(vazia.encode(), esperado.encode()))
                self.assertEqual(ri._editar(novo, tabela, estilos, provas), (novo, {}))
                executadas += 1
        self.assertEqual(executadas, 320)


class MemoriaTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.pasta = Path(tmp.name)
        self.origem = self.pasta/"Demo 88.88.888.xlsx"
        self.destino = self.pasta/"conferido.xlsx"
        self.pdf = self.pasta/"extrato.pdf"
        self.pdf.write_bytes(b"%PDF-1.4\nExemplo sintetico\n%%EOF")
        self.p = dict(escola="88.88.888", programa="Qualidade", mes="2028-02",
                      fonte=self.pdf.name, versao=ri.sha(self.pdf), estado="validado",
                      tipo="investimento", centavos=-10, inicio="2028-02-01", fim="2028-02-29",
                      conta_confere=True, unidade_confere=True, anterior=10000, aplicacoes=200,
                      resgates=100, bruto=15, ir=23, iof=2, saldo=10090, arquivo=self.origem.name,
                      aba="MemóriaQ", celula="B10")
        self.criar()

    def criar(self, programa="Qualidade", livre=True, protecao='password="AAAA"',
              conteudo=None, titulo="Rendimento 1", mes="fevereiro", assinado=False):
        """Reproduz apenas a estrutura de partes do Excel usada pela conciliação."""
        aba = ri.ABAS[programa]
        linha = 8 if programa == "Qualidade" else 9
        alvo = f"B{linha+2}"
        self.p.update(aba=aba, programa=programa, celula=alvo)
        c = f'<c r="{alvo}" s="1"' + ('/>' if conteudo is None else f'>{conteudo}</c>')
        xml = (f'<worksheet xmlns="{URI}"><sheetData>'
               f'<row r="{linha}"><c r="A{linha}" t="s"><v>0</v></c>'
               f'<c r="B{linha}" t="s"><v>1</v></c></row>'
               f'<row r="{linha+1}"><c r="A{linha+1}" t="s"><v>2</v></c>'
               f'<c r="B{linha+1}" s="1"/></row>'
               f'<row r="{linha+2}"><c r="A{linha+2}" t="s"><v>3</v></c>{c}'
               f'<c r="C{linha+2}"><f>SUM({alvo})</f><v>0</v></c></row>'
               f'</sheetData><sheetProtection sheet="1" {protecao}/></worksheet>')
        pr = '<protection locked="0"/>' if livre else ""
        with ZipFile(self.origem, "w") as z:
            z.writestr("xl/workbook.xml",
                       f'<workbook xmlns="{URI}" xmlns:r="{REL}"><sheets>'
                       f'<sheet name="{aba}" state="hidden" r:id="rId5"/></sheets></workbook>')
            z.writestr("xl/_rels/workbook.xml.rels",
                       '<Relationships><Relationship Id="rId5" Target="worksheets/sheet3.xml"/></Relationships>')
            z.writestr("xl/sharedStrings.xml", f'<sst xmlns="{URI}">' +
                       "".join(f"<si><t>{v}</t></si>" for v in ("Mês", titulo, "janeiro", mes)) + "</sst>")
            z.writestr("xl/styles.xml", f'<styleSheet xmlns="{URI}"><cellXfs>'
                       f'<xf/><xf>{pr}</xf></cellXfs></styleSheet>')
            z.writestr(PARTE, xml)
            z.writestr("xl/worksheets/sheet1.xml", b"<worksheet/>")
            if assinado:
                z.writestr("_xmlsignatures/sig1.xml", b"<Signature/>")
        self.versao = ri.sha(self.origem)

    def preparar(self, *provas):
        return ri.preparar_memoria(self.origem, self.destino, self.versao, provas or [self.p])

    def rejeitar(self, *provas):
        with self.assertRaises(ValueError):
            self.preparar(*provas)
        self.assertFalse(self.destino.exists())

    def variante(self, alterar, sem_tabela=False):
        with ZipFile(self.origem) as z:
            partes = {k: z.read(k) for k in z.namelist()}
        if sem_tabela:
            partes.pop("xl/sharedStrings.xml")
        partes[PARTE] = alterar(partes[PARTE].decode()).encode()
        with ZipFile(self.origem, "w") as z:
            for nome, dados in partes.items():
                z.writestr(nome, dados)
        self.versao = ri.sha(self.origem)
        return partes[PARTE]

    def test_escritas_equivalentes_preservam_os_demais_bytes(self):
        for alvo, esperado in [
            ("<c s='1' r='B10' />", "<c s='1' r='B10' ><v>-0.1</v></c>"),
            ('<c s="1" r="B10"> </c>', '<c s="1" r="B10"> <v>-0.1</v></c>'),
            ('<c r="B10" s="1"><v/></c>', '<c r="B10" s="1"><v>-0.1</v></c>'),
            ('<c r="B10" s="1"><v></v></c>', '<c r="B10" s="1"><v>-0.1</v></c>'),
            (f'<x:c xmlns:x="{URI}" s="1" r="B10"/>',
             f'<x:c xmlns:x="{URI}" s="1" r="B10"><x:v>-0.1</x:v></x:c>'),
        ]:
            with self.subTest(alvo=alvo):
                self.criar()
                original = '<c r="B10" s="1"/>'
                xml = self.variante(lambda s: s.replace(original, f'<!--{original}-->{alvo}'))
                self.assertEqual(self.preparar(), {"B10": Decimal("-0.1")})
                with ZipFile(self.destino) as z:
                    self.assertEqual(z.read(PARTE), xml.replace(alvo.encode(), esperado.encode()))
                self.assertEqual(ri.sha(self.origem), self.versao)
                self.destino.unlink()

    def test_rotulos_na_propria_celula_cabecalho_deslocado_e_linha_em_branco(self):
        def alterar(xml):
            for i, valor in enumerate(["Mês", "Rendimento 1", "janeiro", "fevereiro"]):
                texto = f"<t>{valor}</t>" if i != 1 else "<r><t> RENDIMENTO </t></r><r><t>1</t></r>"
                xml = xml.replace(f't="s"><v>{i}</v>', f't="inlineStr"><is>{texto}</is>')
            return (xml.replace('r="A', 'r="D').replace('r="B', 'r="E')
                    .replace('r="10"', 'r="11"').replace('10"', '11"').replace('SUM(B10)', 'SUM(E11)'))
        self.variante(alterar, sem_tabela=True)
        self.rejeitar()
        self.p["celula"] = "E11"
        self.assertEqual(self.preparar(), {"E11": Decimal("-0.1")})
        with ZipFile(self.destino) as z:
            self.assertIn(b'<c r="E11" s="1"><v>-0.1</v></c>', z.read(PARTE))

    def test_mes_repetido_cabecalho_duplicado_e_valor_ambiguo(self):
        for linha in ['<row r="11"><c r="A11" t="s"><v>3</v></c></row>',
                      '<row r="12"><c r="D12" t="s"><v>0</v></c><c r="E12" t="s"><v>1</v></c></row>']:
            self.criar()
            self.variante(lambda xml: xml.replace("</sheetData>", linha+"</sheetData>"))
            self.rejeitar()
        for conteudo in ["<v>-0.1</v><v>99</v>", "<v/><v/>", "<is><t>10</t></is>", "123"]:
            self.criar(conteudo=conteudo)
            self.rejeitar()

    def test_aba_oculta_formula_protecao_e_demais_partes_preservadas(self):
        self.assertEqual(self.preparar(), {"B10": Decimal("-0.10")})
        self.assertEqual(ri.sha(self.origem), self.versao)
        with ZipFile(self.origem) as a, ZipFile(self.destino) as b:
            self.assertEqual(a.namelist(), b.namelist())
            self.assertEqual([k for k in a.namelist() if a.read(k) != b.read(k)], [PARTE])
            self.assertEqual(b.read(PARTE), a.read(PARTE).replace(
                b'<c r="B10" s="1"/>', b'<c r="B10" s="1"><v>-0.1</v></c>'))

    def test_chegada_aciona_memoria_e_reanalise_do_mes_original(self):
        ausente = dict(self.p, mes="2028-01", estado="ausente_confirmado")
        r = ri.processar_extratos(self.origem, self.destino, self.versao, [ausente, self.p])
        self.assertEqual(r["copia_sha256"], ri.sha(self.destino))
        self.assertEqual(r["celulas_alteradas"], ["B10"])
        a, b = r["fila"]
        self.assertEqual(a["memoria"], "sem_lancamento")
        self.assertIn("localizar_ocorrencia_ou_registrar_ausencia", a["acoes"])
        self.assertIn("reanalisar_ocorrencias_equivalentes", b["acoes"])
        self.assertEqual(b["memoria"], "publicar_e_reler")
        self.assertFalse(b["baixa_automatica"])

    def test_lote_repetido_ou_incompleto(self):
        def executar(*ps):
            return ri.processar_extratos(self.origem, self.destino, self.versao, list(ps))
        with self.assertRaises(ValueError):
            executar(self.p, self.p)
        with self.assertRaises(ValueError):
            executar(self.p, dict(self.p, escola="88.88.887", mes="2028-01"))
        r = executar(dict(self.p, fim="2028-02-27"))
        self.assertIn("suspender_pedido", r["fila"][0]["acoes"])
        self.assertIsNone(r["copia_sha256"])
        self.criar(conteudo="<v>-0.10</v>")
        r = executar(self.p)
        self.assertEqual(r["fila"][0]["memoria"], "ja_confere_na_copia")
        self.assertFalse(self.destino.exists())

    def test_idempotente_sem_sobrescrever(self):
        self.criar(conteudo="<v>-0.100</v>")
        self.assertEqual(self.preparar(), {})
        self.assertFalse(self.destino.exists())
        self.criar(conteudo="<v>0</v>")
        self.rejeitar()

    def test_multiplos_meses(self):
        jan = dict(self.p, mes="2028-01", inicio="2028-01-01", fim="2028-01-31", celula="B9",
                   anterior=9900, saldo=10000, centavos=100, bruto=100, ir=0, iof=0, aplicacoes=100)
        self.assertEqual(self.preparar(self.p, jan), {"B9": Decimal(1), "B10": Decimal("-0.1")})

    def test_sem_movimento_exige_zero_comprovado(self):
        self.criar(programa="Básico", livre=False, protecao="")
        p = {k: v for k, v in self.p.items()
             if k not in ("anterior", "aplicacoes", "resgates", "bruto", "ir", "iof", "saldo")}
        p.update(sem_movimento=True, edicao_sem_senha_autorizada=True, centavos=0)
        self.rejeitar(p)
        p["zero_comprovado"] = True
        self.rejeitar(dict(p, aplicacoes=1))
        self.assertEqual(self.preparar(p), {"B11": Decimal(0)})

    def test_bloqueio_sem_senha_exige_autorizacao_explicita(self):
        self.criar(livre=False, protecao="")
        self.rejeitar()
        self.rejeitar(dict(self.p, edicao_sem_senha_autorizada=1))
        self.assertIn("B10", self.preparar(dict(self.p, edicao_sem_senha_autorizada=True)))

    def test_autorizacao_sem_senha_nao_sobrepoe_senha_ou_formula(self):
        for protecao in ['password="AAAA"', 'hashValue="AA=="', 'algorithmName="SHA-512"']:
            self.criar(livre=False, protecao=protecao)
            self.rejeitar(dict(self.p, edicao_sem_senha_autorizada=True))
        self.criar(protecao="", conteudo="<f>SUM(B3:B4)</f><v>-0.1</v>")
        self.rejeitar(dict(self.p, edicao_sem_senha_autorizada=True))

    def test_mes_ano_conta_vinculo_e_centavos(self):
        for campo, valor in [
            ("mes", "2028-13"), ("fim", "2028-02-28"), ("inicio", "2028-02-02"),
            ("escola", "88.88.887"), ("arquivo", "outro.xlsx"), ("aba", "MemóriaB"),
            ("conta_confere", False), ("unidade_confere", False), ("celula", "B9"),
            ("celula", "C10"), ("saldo", 10089), ("ir", 24), ("centavos", -10.0),
            ("centavos", True), ("estado", "alerta"), ("excluido", True),
            ("versao", None), ("versao", "v1"), ("versao", "a"*64), ("fonte", "outro.pdf")
        ]:
            with self.subTest(campo=campo):
                self.rejeitar(dict(self.p, **{campo: valor}))

    def test_coluna_mes_e_assinatura(self):
        for opcoes in [dict(titulo="Rendimento 10"), dict(mes="março"), dict(assinado=True)]:
            self.criar(**opcoes)
            self.rejeitar()

    def test_uma_falha_ou_destino_repetido_rejeita_todo_o_lote(self):
        self.rejeitar(self.p, self.p)
        self.rejeitar(self.p, dict(self.p, escola="88.88.887"))
        self.rejeitar(self.p, dict(self.p, saldo=0))

    def test_alerta_ausencia_e_fila_de_reanalise(self):
        for p in [dict(self.p, estado="alerta"), dict(self.p, versao=None),
                  dict(self.p, centavos=0), dict(self.p, centavos=None)]:
            self.assertIn("suspender_pedido", ri.tarefas(p))
            self.assertNotIn("reanalisar_ocorrencias_equivalentes", ri.tarefas(p))
        self.assertEqual(ri.tarefas(dict(self.p, estado="ausente_confirmado")),
                         ["localizar_ocorrencia_ou_registrar_ausencia", "manter_valor_desconhecido"])
        fila = ri.tarefas(self.p)
        self.assertLess(fila.index("reler_planilha_e_versionar"), fila.index("reanalisar_ocorrencias_equivalentes"))
        self.assertEqual(fila[-2:], ["reler_radar", "revisar_minuta"])

    def test_dados_incompletos_nao_liberam_fila(self):
        for prova in [dict(self.p, conta_confere=False), dict(self.p, saldo=1),
                      dict(self.p, inicio="2028-02-02"), dict(self.p, unidade_confere=None)]:
            self.assertEqual(ri.tarefas(prova), ["conferir_original", "suspender_pedido"])

    def test_resumo_liquido_zero_por_tributos_nao_e_ausencia(self):
        prova = dict(self.p, centavos=0, bruto=25, saldo=10100)
        self.rejeitar(prova)
        self.assertEqual(self.preparar(dict(prova, zero_comprovado=True)), {"B10": Decimal(0)})

    def test_documento_nao_financeiro_nao_edita_memoria(self):
        comprovante = dict(self.p, tipo="declaracao")
        self.assertNotIn("lancar_ou_conferir_memoria", ri.tarefas(comprovante))
        self.rejeitar(comprovante)

    def test_releitura_falha_nao_publica(self):
        arquivos = set(self.pasta.iterdir())
        with patch.object(ZipFile, "testzip", return_value=PARTE):
            self.rejeitar()
        self.assertEqual(set(self.pasta.iterdir()), arquivos)

    def test_arquivo_preexistente_ou_versao_alterada(self):
        self.destino.write_bytes(b"Preexistente")
        with self.assertRaises(FileExistsError):
            self.preparar()
        self.assertEqual(self.destino.read_bytes(), b"Preexistente")
        self.destino.unlink()
        self.versao = "a"*64
        self.rejeitar()

    def test_extrato_alterado_durante_a_gravacao(self):
        def trocar():
            self.pdf.write_bytes(b"Outra versao")
        with patch.object(ZipFile, "testzip", side_effect=trocar):
            self.rejeitar()


if __name__ == "__main__":
    unittest.main()
