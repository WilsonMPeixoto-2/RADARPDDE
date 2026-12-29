import unittest
import consulta

class MemoriaIntegral(unittest.TestCase):
    def test_atual(self):
        sql=consulta.render('memoria_integral',mes='2026-11',escolas=['04.31.001'])
        self.assertIn("array['04.31.001']::text[] as escolas",sql)
        self.assertIn('null::timestamptz as corte',sql)
        self.assertIn('radar_private.pdde_provisional_memory_history',sql)
    def test_financeiro_legado_preservado(self):
        sql=consulta.render('memoria_integral',mes='2026-11',escolas=['04.00.001'])
        for key in ['memoria_financeira_legado','fatos_da_competencia','contexto_da_revisao','itens_sem_competencia','snapshot_sha256','data_debito','data_credito','caso_comparativo']:
            self.assertIn(key,sql)
    def test_proveniencia_comunicacoes(self):
        sql=consulta.render('memoria_integral',mes='2026-11',escolas=['04.00.001'])
        for key in ['draft_sha256','draft_file','evidencia_envio_datado','envio_com_evidencia','correspondencias_de_arquivo','checklist_igual','xr.recorded_at<=a.instante','situacao_atual']:
            self.assertIn(key,sql)
    def test_historico(self):
        sql=consulta.render('memoria_integral',mes='2026-11',escolas=['04.31.001'],corte='2026-12-28T23:15:00-03:00')
        self.assertIn("'2026-12-28T23:15:00-03:00'::timestamptz as corte",sql)
        self.assertIn('_memoria_origem',sql)
    def test_all_schools(self):
        sql=consulta.render('memoria_integral',mes='2026-11',todas=True)
        self.assertIn('null::text[] as escolas',sql)
    def test_invalid(self):
        for params in [{'escolas':['04.31.001','04.31.001']},{'escolas':["04.31.001'"]},{'escolas':['04.31.001'],'corte':'2026-12-28'}]:
            with self.assertRaises(ValueError):
                consulta.render('memoria_integral',mes='2026-11',**params)
if __name__=='__main__': unittest.main()
