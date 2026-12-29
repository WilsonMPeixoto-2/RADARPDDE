import unittest
import datetime as dt
import hashlib
from pathlib import Path
from retomar import prepare,validate_checkpoint,prepare_record,memory_queue,financial_memory,confirm_record,coverage

class RetomadaTest(unittest.TestCase):
    def checkpoint(self):
        t=dt.datetime.now(dt.timezone.utc).isoformat()
        rule='docs/radar-intelligence/CONTRATO_MEMORIA_COLETIVA.md'
        digest=hashlib.sha256((Path(__file__).resolve().parents[2]/rule).read_bytes()).hexdigest()
        return {'role':'memoria_analise_v1','contrato':2,'escola':'04.99.987','competencia':'2026-11','tarefa':'analise_tecnica','programa':'BASIC','executor':'agente-sintetico','rodada':'teste-2026-11-analise-01','anterior':None,'observado_em':t,'analisado_em':t,'estado':'concluida','proximo_ato':'Aguardar documento posterior','fontes':[{'id':'f1','versao':'v1','localizacao':'página 1','observacao':'Valor sintético conferido','estado':'reutilizada'}],'conclusoes':[{'id':'c1','fontes':['f1'],'analise':'comparação sintética','decisao':'regular','estado':'comprovada','regra':'critério de teste com fonte real','regra_sha256':digest,'regra_fonte':{'caminho':rule,'secao':'## 1. Finalidade'}}],'operacoes':[{'conclusao':'c1','registro':'sintetico','estado':'confirmada','tabela':'pendencies','evento_auditoria':1,'acao_auditoria':'UPDATE','antes':1,'depois':2,'releitura':'versão 2 confirmada'}],'aprendizados':[],'sem_novo_aprendizado':'rotina conhecida','lacunas':[]}
    def test_pacote(self):
        p=prepare('2026-11','04.99.987','consulta')
        self.assertIn('04.99.987',p['consultas']['1_memoria_anteriores'])
        self.assertTrue(p['regras'][0]['texto_vigente'])
        self.assertIn('criterios_com_proveniencia',p)
        self.assertIn('sha256',p['regras'][1])
        self.assertEqual(len(p['consultas']),8)
        self.assertIn('memoria_financeira',p['consultas']['4_memoria_integral_leitura'])
        self.assertIn('pdde_analysis_memory_queue',p['consultas']['5_fila_memoria_leitura'])
        self.assertIn('pdde_financial_period',p['consultas']['6_memoria_financeira_normalizada'])
        self.assertIn('memoria_eventos_recentes_v1',p['consultas']['8_fundamentacao_recente_leitura'])
    def test_pacote_historico_explicito(self):
        cut='2026-12-05T01:37:57.083022Z'
        p=prepare('2026-11','04.99.987','consulta','BASIC',corte=cut)
        self.assertEqual(p['escopo']['corte_conhecimento'],'2026-12-05T01:37:57.083022+00:00')
        self.assertEqual(set(p['consultas']),{'1_retrato_historico_leitura'})
        sql=p['consultas']['1_retrato_historico_leitura']
        self.assertIn('corte_em_lote_indeterminado',sql)
        self.assertIn('memoria_integral',sql)
        self.assertIn('memoria_financeira_normalizada',sql)
        self.assertIn('fundamentacao_recente',sql)
        self.assertIn('r.recorded_at<=e.corte',sql)
        self.assertNotIn('pdde_consultar(',sql)
        self.assertNotIn('pdde_analysis_memory_queue',sql)
        self.assertIn('somente leitura',p['orientacao'].lower())
        for invalid in ['2026-12-05','2026-02-31T00:00:00Z',"2026-12-05T01:37:57Z'; DROP TABLE t"]:
            with self.assertRaises(ValueError):prepare('2026-11','04.99.987','consulta',corte=invalid)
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
    def test_fechamento_v2(self):
        for key in ('evento_auditoria','tabela','acao_auditoria','antes','depois'):
            v=self.checkpoint();del v['operacoes'][0][key]
            with self.assertRaises(ValueError):validate_checkpoint(v)
        v=self.checkpoint();v['operacoes'][0]['acao_auditoria']='INSERT'
        with self.assertRaises(ValueError):validate_checkpoint(v)
        v=self.checkpoint();v['operacoes'].append(dict(v['operacoes'][0]))
        with self.assertRaises(ValueError):validate_checkpoint(v)
        v=self.checkpoint();del v['conclusoes'][0]['regra_fonte']
        with self.assertRaises(ValueError):validate_checkpoint(v)
        v=self.checkpoint();del v['contrato']
        self.assertEqual(validate_checkpoint(v)['status'],'estrutura_validada')
        with self.assertRaises(ValueError):prepare_record(v,'docs/test.md','b'*40,'c'*40)
        q=memory_queue('04.99.987','2026-11','BASIC',200)
        self.assertIn('event_id<200',q)
        self.assertIn("programa='BASIC' or programa is null",q)
        self.assertIn('total_na_pagina_ou_restante',q)
        with self.assertRaises(ValueError):memory_queue('04.99.987','2026-11','BASIC',-1)

    def test_criterio_versionado(self):
        from criterios import load_catalog
        r=next(x for x in load_catalog() if x['id']=='pdde.financeiro.pagamentos-multiplos')
        v=self.checkpoint();c=v['conclusoes'][0]
        del c['regra_fonte'];c.update(criterio_id=r['id'],criterio_versao=r['version_sha256'],regra_sha256=r['version_sha256'])
        out=validate_checkpoint(v)
        self.assertEqual(out['criterios_verificados'][0]['tipo'],'criterio_versionado')
        c['criterio_versao']='0'*64
        with self.assertRaises(ValueError):validate_checkpoint(v)
    def test_releitura_e_financeiro(self):
        p=prepare_record(self.checkpoint(),'docs/test.md','b'*40,'c'*40)
        row={'run_id':p['entrada_indice']['id'],'fingerprint_sha256':p['fingerprint_sha256'],
             'recorded_at':'2026-12-29T00:00:00Z','conteudo_igual':True,'periodo_igual':True,'observacao_igual':True}
        self.assertEqual(confirm_record(p,[row])['status'],'registro_privado_confirmado')
        with self.assertRaises(ValueError):confirm_record(p,[dict(row,conteudo_igual=False)])
        with self.assertRaises(ValueError):confirm_record(p,[])
        q=financial_memory('04.99.987','2026-11')
        self.assertIn('sem_conta_identificada',q)
        self.assertIn("'2026-11-30'::date",q)
        self.assertIn('pdde_financial_invoice_links',financial_memory('04.99.987','2026-11','id:nota'))
        with self.assertRaises(ValueError):financial_memory('04.99.987','2026-11',"x'; drop table t")
    def test_financeiro_corte_de_conhecimento(self):
        cut='2026-12-05T01:37:57.083022Z'
        q=financial_memory('04.99.987','2026-11',corte=cut)
        self.assertIn("'2026-12-05T01:37:57.083022+00:00'::timestamptz",q)
        self.assertIn('recorded_at<=e.corte',q)
        self.assertIn('e.corte<=statement_timestamp()',q)
        self.assertIn("'2026-11-01'::date,'2026-11-30'::date,e.corte",q)
        reverse=financial_memory('04.99.987','2026-11','id:nota',corte=cut)
        self.assertIn("'id:nota',e.corte",reverse)
        self.assertIn('corte_futuro',reverse)
        for invalid in ['2026-12-05','2026-12-05T01:37:57','2026-02-31T01:37:57Z',"2026-12-05T01:37:57Z'; DROP TABLE t"]:
            with self.assertRaises(ValueError):financial_memory('04.99.987','2026-11',corte=invalid)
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
        self.assertIn('on conflict do nothing',p['sql'])
        self.assertNotIn('Valor sintético conferido',p['sql'])
        self.assertEqual(p['entrada_indice']['id'],v['rodada'])
        self.assertEqual(p['entrada_indice']['periodo'],['2026-11-01','2026-11-30'])
if __name__=='__main__': unittest.main()
