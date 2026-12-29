import unittest,hashlib
from reconstruir_legado import sections,links
from indexar_legado_git import index_docs

class Reconstrucao(unittest.TestCase):
    def test_estrutura_original(self):
        t='04.99.987 Unidade\nDOCUMENTOS E ACHADO\nDado anterior\nCONFERÊNCIA DA CRE\nInterpretação\nCOMUNICAÇÃO À DIREÇÃO\nMinuta proposta'
        a=sections(t);self.assertEqual(a['status'],'segmentado');self.assertEqual(a['sha256_texto'],hashlib.sha256(t.encode()).hexdigest())
        self.assertEqual(a['secoes'][-1]['titulo'],'COMUNICAÇÃO À DIREÇÃO')
    def test_nao_inventar(self):
        t='análise sem títulos';a=sections(t);self.assertEqual(a['status'],'revisar_segmentacao');self.assertEqual(a['texto'],t)
    def test_links_preserva_evento(self):
        r={'table_name':'pendencies','record_id':'a','evento':123,'occurred_at':'2026-12-17','dados':{'row_version':2,'updated_at':'2026-12-17','status':'Aberta'}}
        self.assertEqual(links([r],True)[0]['evento'],123)
    def fixture(self,t):
        b=t.encode();return {'content':t,'run_id':'teste','commit':'a'*40,'caminho':'docs/teste.md','blob':hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest(),'periodo':['2026-11-01','2026-11-30']}
    def test_codigo_e_nome_exato(self):
        t='# Relatório\n| Escola | Registro |\n| --- | --- |\n| 04.99.987 | Valor comprovado |\n- **Escola Exemplo:** análise histórica.\n- **Escola Ex:** não identificar por aproximação.'
        out=index_docs([self.fixture(t)],[{'id':'04.99.987','denomination':'Escola Municipal Escola Exemplo'}])
        self.assertEqual(len(out['trechos_individualizados']),2)
        self.assertEqual({v['identidade'] for v in out['trechos_individualizados']},{'nome_exato_unico_cadastro_atual','codigo_explicito'})
    def test_subsecao_nominal_mista(self):
        t='# Escola Alfa\nTexto de Alfa\n## Escola Beta\nTexto de Beta'
        roster=[{'id':'04.99.987','denomination':'Escola Alfa'},{'id':'04.99.988','denomination':'Escola Beta'}]
        out=index_docs([self.fixture(t)],roster)['trechos_individualizados']
        self.assertEqual(out[0]['tipo'],'secao_mista_revisar')
        self.assertEqual(out[1]['tipo'],'secao_individual')
    def test_blob_nao_correspondente(self):
        d=self.fixture('# História');d['blob']='0'*40
        with self.assertRaises(ValueError):index_docs([d],[])
    def test_nome_ambiguo_nao_atribui(self):
        t='- **Escola Exemplo:** histórico.'
        self.assertEqual(index_docs([self.fixture(t)],[{'id':'04.99.987','denomination':'Escola Municipal Exemplo'},{'id':'04.99.988','denomination':'Escola Municipal Exemplo'}])['trechos_individualizados'],[])
if __name__=='__main__':unittest.main()
