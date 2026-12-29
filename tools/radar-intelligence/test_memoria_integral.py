import unittest
import consulta

class MemoriaIntegral(unittest.TestCase):
    def test_atual(self):
        sql=consulta.render('memoria_integral',mes='2026-11',escolas=['04.31.001'])
        self.assertIn("array['04.31.001']::text[] as escolas",sql)
        self.assertIn('null::timestamptz as corte',sql)
        self.assertIn('radar_private.pdde_provisional_memory_history',sql)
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
