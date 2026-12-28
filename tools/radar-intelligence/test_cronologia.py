import json
from pathlib import Path
import tempfile
import unittest
import consulta
from conferir_fonte import conferir
from retroativo import sha


class TestCronologia(unittest.TestCase):
    def test_referencias_diretas_e_roteiros(self):
        indice = consulta.read_map()
        linhas = consulta.cronologia(indice)
        for linha in linhas:
            if linha["caminho"] == indice["referencia"]:
                self.assertEqual(linha["referencia"], "roteiro_consultar_rodada_no_supabase")
            else:
                self.assertTrue(linha["commit"] and linha["blob"])
        sql = consulta.links_sql(indice)
        self.assertIn("conferir_versao", sql)
        self.assertIn("f->>'github'", sql)
        self.assertIn("f->>'commit'", sql)
        r = next(x for x in indice["rodadas"] if "blob" in x)
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / "mapa.json"
            for campo in ("commit", "blob"):
                original = r.pop(campo)
                path.write_text(json.dumps(indice), encoding="utf-8")
                with self.assertRaises(ValueError):
                    consulta.read_map(path)
                r[campo] = original

    def test_versao_antiga_separada_da_atual(self):
        sql = consulta.render("fontes", mes="2028-02", escolas=["88.88.888"])
        self.assertIn("m.revision=m.ultima_revisao", sql)
        self.assertIn("else 'memoria_financeira_anterior'", sql)
        self.assertIn("using(school_id,memory_key)", sql)
        self.assertIn("period_end>=u.inicio", sql)

    def test_separa_escopos(self):
        indice = consulta.read_map()
        linhas = consulta.cronologia(indice)
        self.assertEqual(len(indice['rodadas']), len({l['rodada'] for l in linhas}))
        self.assertEqual([l['registrado_no_documento'] for l in linhas],
                         sorted(l['registrado_no_documento'] for l in linhas))
        antigas = [l for l in linhas if l['tipo']=='documental']
        self.assertGreaterEqual(len({l['rodada'] for l in antigas}),7)
        self.assertGreaterEqual(len(antigas),18)
        chave = 'qualidade-2026-11-business-01'
        def partes(mes):
            return [l['recorte'] for l in consulta.cronologia(indice, mes) if l['rodada']==chave]
        self.assertEqual(partes('2026-08'),['Complemento fiscal'])
        self.assertEqual(partes('2026-09'),[])
        self.assertEqual(partes('2026-10'),[])
        self.assertNotIn('Complemento fiscal',partes('2026-11'))
        with self.assertRaises(ValueError):
            consulta.cronologia(indice,'2026-13')


class TestConteudo(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.arquivo = Path(temp.name) / "copia.bin"
        self.arquivo.write_bytes(b"versao original")
        self.param = dict(escola="88.88.888", mes="2028-02", referencia="rodada-a", tipo="bloco_2")
        self.linha = dict(self.param, info=dict(sha256=sha(self.arquivo), documento="outro-nome.bin"))

    def test_mesmo_nome_ou_data_nao_bastam(self):
        self.assertTrue(conferir([self.linha], self.arquivo, **self.param)["conteudo_confere"])
        self.arquivo.write_bytes(b"nova versao")
        with self.assertRaisesRegex(ValueError, "divergente"):
            conferir([self.linha], self.arquivo, **self.param)

    def test_fonte_ausente_ambigua_ou_sem_identificador(self):
        for linhas in ([], [self.linha, self.linha], [dict(self.linha, escola="88.88.887")],
                       [dict(self.linha, mes="2028-03")], [dict(self.linha, referencia="rodada-b")],
                       [dict(self.linha, info={})], [dict(self.linha, info={"sha256": "abc"})]):
            with self.assertRaises(ValueError):
                conferir(linhas, self.arquivo, **self.param)

    def test_memoria_exige_revisao_e_programa_exatos(self):
        args = dict(self.param, tipo="memoria_financeira", programa="Básico", revisao=1)
        linhas = [dict(self.linha, tipo=tipo, info=dict(revisao=i, programas={"Básico": {"sha256": valor}}))
                  for tipo, i, valor in [("memoria_financeira", 2, "b"*64),
                                         ("memoria_financeira_anterior", 1, sha(self.arquivo))]]
        self.assertEqual(conferir(linhas, self.arquivo, **args)["tipo"], "memoria_financeira_anterior")
        for diff in (dict(revisao=None), dict(revisao=2), dict(programa="Qualidade")):
            with self.assertRaises(ValueError):
                conferir(linhas, self.arquivo, **dict(args, **diff))
