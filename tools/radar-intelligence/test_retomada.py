import unittest
import datetime as dt
from retomar import prepare,validate_checkpoint,prepare_record,coverage

class RetomadaTest(unittest.TestCase):
    def checkpoint(self):
        t=(dt.datetime.now(dt.timezone.utc)-dt.timedelta(minutes=1)).isoformat()
        return {'role':'memoria_analise_v1','escola':'04.99.987','competencia':'2026-11','tarefa':'analise_tecnica','programa':'BASIC','executor':'agente-sintetico','rodada':'teste-2026-11-analise-01','anterior':None,'observado_em':t,'analisado_em':t,'estado':'concluida','proximo_ato':'Aguardar documento posterior','fontes':[{'id':'f1','versao':'v1','localizacao':'página 1','observacao':'Valor sintético conferido','estado':'reutilizada'}],'conclusoes':[{'id':'c1','fontes':['f1'],'analise':'comparação sintética','decisao':'regular','estado':'comprovada','regra':'critério sintético','regra_sha256':'a'*64}],'operacoes':[{'conclusao':'c1','registro':'sintetico','estado':'confirmada','depois':2,'releitura':'versão 2 confirmada'}],'aprendizados':[],'sem_novo_aprendizado':'rotina conhecida','lacunas':[]}
    def test_pacote(self):
        p=prepare('2026-11','04.99.987','consulta')
        self.assertIn('04.99.987',p['consultas']['1_memoria_anteriores'])
        self.assertTrue(p['regras'][0]['texto_vigente'])
        self.assertIn('sha256',p['regras'][1])
        self.assertEqual(len(p['consultas']),4)
    def test_cobertura_agregada(self):
        sql=coverage('2026-01','2026-12')
        self.assertIn('null::text[] as escolas',sql)
        self.assertIn('referencias_mes_confirmado',sql)
        self.assertIn('referencias_periodo_sem_mes_item',sql)
        self.assertNotIn('jsonb_agg',sql)
        self.assertNotIn('insert into',sql.lower())
        for inicio,fim,escolas in [('2026-12','2026-01',None),('2026-01','2027-01',None),
                                   ('0000-01','0000-12',None),('2026-01','2026-12',[]),
                                   ('2026-01','2026-12',['04.99.987','04.99.987']),
                                   ('2026-01','2026-12',["x'; drop table x"])]:
            with self.assertRaises(ValueError):coverage(inicio,fim,escolas)
        scoped=coverage('2026-10','2026-11',['04.99.987','04.99.988'])
        self.assertIn("'2026-10'::text as inicio",scoped)
        self.assertIn("array['04.99.987','04.99.988']::text[] as escolas",scoped)

    def test_recorte_operacional(self):
        p=prepare('2026-11','04.99.987','analise_tecnica','BASIC')
        self.assertEqual(p['escopo']['programa'],'BASIC')
        sql=p['consultas']['1_memoria_anteriores']
        self.assertIn("'analise_tecnica'::text as tarefa",sql)
        self.assertIn("'BASIC'::text as programa",sql)
        self.assertIn('pontos_de_retomada',sql)
        self.assertIn('concorrencia_a_conciliar',sql)
        self.assertIn('rodadas_identificadas',sql)
        self.assertIsNone(prepare('2026-11','04.99.987','bonificacao')['escopo']['programa'])
        with self.assertRaises(ValueError):prepare('2026-11','04.99.987','bonificacao',"x'; drop table x")
    def test_antecessor_mesmo_recorte(self):
        v=self.checkpoint();v['anterior']='teste-anterior'
        p=prepare_record(v,'docs/auditoria-operacional/handoffs/teste.md','b'*40,'c'*40)
        sql=p['sql']
        for k in ('escola','competencia','tarefa','programa'):
            self.assertIn("j.ref->>'"+k+"'=p.ref->>'"+k+"'",sql)
        self.assertIn("e.run_id='teste-anterior'",sql)
        self.assertIn("ref->>'anterior'='teste-anterior'",sql)
        self.assertIn('antecessor_ausente_incompativel_ou_superado',sql)
    def test_passagem(self):
        v=self.checkpoint();self.assertEqual(validate_checkpoint(v)['status'],'estrutura_validada')
        self.assertEqual(validate_checkpoint(v)['fingerprint_sha256'],validate_checkpoint(dict(v))['fingerprint_sha256'])
    def test_sem_prova(self):
        for campo in ('versao','observacao'):
            v=self.checkpoint();del v['fontes'][0][campo]
            with self.assertRaises(ValueError):validate_checkpoint(v)
        v=self.checkpoint();v['conclusoes'][0]['fontes']=['inexistente']
        with self.assertRaises(ValueError):validate_checkpoint(v)
    def test_gravacao_sem_releitura(self):
        v=self.checkpoint();del v['operacoes'][0]['releitura']
        with self.assertRaises(ValueError):validate_checkpoint(v)
    def test_parcial_nao_encerrada(self):
        v=self.checkpoint();v['conclusoes'][0]['estado']='parcial'
        with self.assertRaises(ValueError):validate_checkpoint(v)
        v['estado']='parcial';self.assertEqual(validate_checkpoint(v)['status'],'estrutura_validada')
    def test_lacuna_material(self):
        v=self.checkpoint();v['lacunas']=[{'descricao':'extrato indisponível','material':True}]
        with self.assertRaises(ValueError):validate_checkpoint(v)
        v['estado']='aguardando_evidencia';validate_checkpoint(v)
    def test_registro_imutavel(self):
        v=self.checkpoint()
        p=prepare_record(v,'docs/auditoria-operacional/handoffs/teste.md','b'*40,'c'*40)
        self.assertIn('on conflict(run_id) do nothing',p['sql'])
        self.assertNotIn('Valor sintético conferido',p['sql'])
        self.assertEqual(p['entrada_indice']['id'],v['rodada'])
        self.assertEqual(p['entrada_indice']['periodo'],['2026-11-01','2026-11-30'])
if __name__=='__main__': unittest.main()
