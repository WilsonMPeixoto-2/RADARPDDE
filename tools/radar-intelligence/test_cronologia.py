import unittest
import consulta


class TestCronologia(unittest.TestCase):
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
