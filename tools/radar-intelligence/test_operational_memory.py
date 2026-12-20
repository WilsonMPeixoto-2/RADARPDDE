"""Check routing against published guides. Never open a school file or an account."""
import json
import copy
import re
import tempfile
import unittest
from pathlib import Path

import continuity_catalog as catalog
import consulta
import entrega
import preparar_marco


ROOT = Path(__file__).resolve().parents[2]

# Each query must reach a useful source, not just return a non-empty list.
ROUTES = {
    "posição vigente": "current-queries",
    "conferência final": "current-queries",
    "validar arquivo": "current-queries",
    "comprovante de consulta": "current-queries",
    "correção retroativa": "current-queries",
    "retificação técnica": "technical-amendment",
    "minutas": "current-queries",
    "SharePoint": "source-reading",
    "prévia em branco": "source-reading",
    "atesto": "full-protocol",
    "carimbo": "full-protocol",
    "autenticidade": "full-protocol",
    "confere com o original": "operational-entry",
    "dois pagamentos de mesmo valor": "case-lessons",
    "bonificação": "radar-operations",
    "transferência de rodada": "agent-handoff",
    "Outlook": "outlook-drive-memory",
    "Itens Enviados": "outlook-drive-memory",
    "destinatário": "outlook-drive-memory",
    "pendências": "pendency-review",
    "aprendizados": "case-lessons",
    "originais": "source-reading",
    "recomposição": "case-lessons",
    "cota": "agent-handoff",
    "carimbos": "full-protocol",
    "OCR": "source-reading",
    "auditoria operacional": "operational-entry",
    "comunicação": "outlook-drive-memory",
    "e-mail": "pendency-review",
    "falha de sessão": "execution-quality",
    "missão": "operational-stage",
    "Prompt Mestre": "master-prompt",
    "inventário de PDFs": "operational-entry",
    "acesso ao Drive": "operational-entry",
    "caminhos das pastas": "operational-entry",
    "documentos mal escaneados": "operational-entry",
    "visibilidade ruim": "operational-entry",
    "ilegível": "operational-entry",
    "baixa legibilidade": "operational-entry",
    "atestação": "full-protocol",
    "confirmação de autenticidade": "full-protocol",
    "erros recorrentes": "operational-entry",
    "erros dos diretores": "operational-entry",
    "análises cruzadas": "operational-entry",
    "lançamentos no site": "radar-operations",
    "texto do e-mail": "pendency-review",
    "e-mails das escolas": "operational-entry",
    "memória coletiva": "operational-entry",
    "criar pendência": "full-protocol",
    "matriz de outubro": "audit-resumption-map",
    "A- SISTEMÁTICA": "audit-resumption-map",
    "2.111 páginas": "audit-resumption-map",
    "23 envios confirmados": "audit-resumption-map",
    "basico-2026-11-plus-02": "audit-resumption-map",
    "analise os documentos de dezembro": "operational-entry",
    "nova competência": "operational-entry",
    "pasta compartilhada primeiro": "source-reading",
    "(COMPARTILHADO)": "source-reading",
    "pastas que não deve analisar": "source-reading",
    "2 - QUALIDADE": "source-reading",
    "comprovantes de despesas por ação": "source-reading",
    "o que posso corrigir": "radar-operations",
    "lançar bonificação": "radar-operations",
    "análise técnica sem entrega": "radar-operations",
    "Registrar novo envio": "radar-operations",
    "pendência já cancelada": "radar-operations",
    "prazo da bonificação": "radar-operations",
    "checklist para a direção": "pendency-review",
    "tarefas canônicas": "operational-entry",
    "apenas bonificação": "radar-operations",
    "apenas análise técnica": "radar-operations",
    "outros caminhos": "source-reading",
    "BB Ágil comum": "source-reading",
    "assinatura à caneta": "operational-methodology",
    "ausência de assinatura": "operational-methodology",
    "erro interno": "operational-decisions",
    "erro misto": "operational-decisions",
    "entrega parcial": "radar-operations",
    "revisão de erros anteriores": "operational-entry",
    "nota paga em outro mês": "operational-methodology",
}


class OperationalMemoryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.passages = {}
        cls.snapshot, _ = catalog.build_snapshot(
            ROOT, catalog.DEFAULT_MANIFEST, passages=cls.passages)
        catalog.require_current(ROOT / catalog.DEFAULT_INDEX, cls.snapshot)

    def lookup(self, query):
        return catalog.search(self.snapshot, query, 3, passages=self.passages)

    def test_queries_reach_the_expected_guide(self):
        for query, expected in ROUTES.items():
            with self.subTest(query=query):
                result = self.lookup(query)
                self.assertIn(expected, [item["id"] for item in result["matches"]])
                self.assertIn("operational-decisions",
                              [item["id"] for item in result["authority_context"]])

    def test_no_invented_answer_or_silent_fallback(self):
        # An unknown qualifier changes the question. Do not drop it to force a hit.
        for query in ("bonificação tolerância automática de 83 dias",
                      "atesto facultativo para a escola fictícia ZZ999",
                      "dispensa irrestrita por arquivo invisível"):
            with self.subTest(query=query):
                response = self.lookup(query)
                self.assertEqual(response["matches"], [])
                self.assertIn("operational-decisions",
                              [s["id"] for s in response["authority_context"]])

    def test_current_decision_reachable_even_for_old_or_conflicting_terms(self):
        for query in ("área interna", "bonificação encerrada", "assinatura à caneta",
                      "comprovante de encaminhamento", "despesa a identificar"):
            with self.subTest(query=query):
                response = self.lookup(query)
                self.assertTrue(response["matches"])
                decisions = next(s for s in response["authority_context"]
                                 if s["id"] == "operational-decisions")
                section = next(d for d in decisions["declared_dates"]
                               if d["date"] == "2026-12-13")
                self.assertIn("13/12/2026", dict(self.passages[decisions["id"]])[section["line"]])

    def test_decision_guards_in_the_retrieved_passages(self):
        # Check the evidence line, not just the presence of a document in the list.
        examples = (
            ("outros caminhos", "source-reading", "instrução expressa"),
            ("BB Ágil comum", "source-reading", "todos os programas"),
            ("apenas bonificação", "radar-operations", "sem análise técnica"),
            ("apenas análise técnica", "radar-operations", "preserve integralmente"),
            ("entrega parcial", "radar-operations", "pergunte a Wilson"),
            ("erro misto", "operational-decisions", "somente a parte"),
            ("assinatura à caneta", "operational-methodology", "gov.br"),
            ("ausência de assinatura", "operational-methodology", "ilegível"),
        )
        for query, expected, evidence in examples:
            with self.subTest(query=query):
                result = self.lookup(query)
                hits = [s for s in result["matches"] if s["id"] == expected]
                self.assertTrue(hits)
                lines = dict(self.passages[expected])
                self.assertTrue(any(evidence.casefold() in lines[i].casefold()
                                    for i in hits[0]["matched_lines"]), result["query"])

    def test_exceptions_are_scoped_to_the_reason(self):
        # Distinguish a local decision from an exemption for the whole stage.
        for query, source, decision in (
            ("NFS-e 222", "operational-decisions", "não criar pendência por esses achados"),
            ("comprovante de encaminhamento", "pendency-review", "retire o pedido nesta etapa"),
            ("SOBRAS", "source-reading", "fora do percurso atual"),
        ):
            with self.subTest(query=query):
                hits = [item for item in self.lookup(query)["matches"] if item["id"] == source]
                self.assertTrue(hits)
                lines = dict(self.passages[source])
                self.assertTrue(any(decision in lines[i].casefold()
                                    for i in hits[0]["matched_lines"]))

    def test_superseded_default_is_not_an_instruction(self):
        for source in ("operational-entry", "master-prompt", "full-protocol",
                       "operational-methodology", "source-reading", "operational-lessons",
                       "execution-quality", "audit-resumption-map", "original-memory"):
            with self.subTest(source=source):
                body = " ".join(line for _, line in self.passages[source]).casefold()
                for stale in ("confira a área interna", "consulte a área interna",
                              "confira as áreas compartilhada e interna",
                              "percorrer pastas compartilhadas e internas",
                              "consultar área compartilhada e área interna",
                              "e depois confira a área interna",
                              "a bonificação está encerrada. preserve"):
                    self.assertNotIn(stale, body, msg=source)

class QueryTests(unittest.TestCase):
    @staticmethod
    def contract():
        migration, = (ROOT / 'supabase/migrations').glob('*_pdde_consulta_comprovada.sql')
        return migration.read_text(encoding='utf-8')

    def test_readers_are_separate_from_writes(self):
        for name in (*consulta.READS, "atual"):
            sql = consulta.sql_file(name)
            code = re.sub(r"--.*", "", sql).lower()
            self.assertIsNone(re.search(r"\b(insert|update|delete|alter|drop|truncate|grant|revoke|call|copy)\b",
                                        re.sub(r"'[^']*'", "", code)), name)
            self.assertEqual(code.count(";"), 1)

    def test_select_specific_month_without_defaults(self):
        for name in ("atual", "historico", "alteracoes", "fontes", "corte", "recibos"):
            q = consulta.render(name, mes="2031-03", escolas=["99.99.001","99.99.002"],
                                corte="2031-05-01T00:00:00-03:00", rodada="registro-teste")
            self.assertIn("'2031-03'::text as mes", q)
            self.assertIn("array['99.99.001','99.99.002']", q)
            self.assertNotIn("04.31.", q)
        for schools in (None, ["99.99.001","99.99.001"], ["99.99.001' or true --"]):
            with self.assertRaises(ValueError):
                consulta.render("atual", mes="2031-03", escolas=schools)
        for month in ("03","2031-13","2031-00","2031-01'"):
            with self.assertRaises(ValueError):
                consulta.render("atual", mes=month, todas=True)

    def test_report_source_checks_unit_and_month_and_keeps_old_text_out_of_requests(self):
        sql = consulta.render("fontes", mes="2031-03", escolas=["99.99.001"])
        report = sql.split("'relatorio_historico'", 1)[1].split("union all", 1)[0]
        self.assertIn("relatorio_por_escola_v1", report)
        self.assertIn("->'fichas') ? a.id", report)
        self.assertIn("r.scope_start<a.inicio+interval '1 month'", report)
        self.assertIn("r.scope_end>=a.inicio", report)
        self.assertIn("->a.id->'pagina'", report)
        self.assertNotIn("->>'texto'", report)
        self.assertNotIn("relatorio_por_escola_v1", consulta.sql_file("atual"))

    def test_minuta_requires_matching_revision_and_cannot_use_history(self):
        token = "b"*8 + ("-"+"b"*4)*3 + "-"+"b"*12
        for action in ("minuta", "relatorio", "preparar_alteracao", "conferir"):
            for bad in (None, "a"*64, "", token+"'", token[:-1]):
                with self.assertRaises(ValueError):
                    consulta.render("atual", mes="2031-03", todas=True, modo=action,
                                    comprovante=bad, revisao="a"*64)
            for version in ("", "a"*63, "9"*64+"'"):
                with self.assertRaises(ValueError):
                    consulta.render("atual", mes="2031-03", todas=True, modo=action,
                                    comprovante=token, revisao=version)
            q = consulta.render("atual", mes="2031-03", todas=True, modo=action,
                                comprovante=token, revisao="a"*64)
            self.assertIn("'"+("a"*64)+"'::text as revisao_esperada", q)
            self.assertIn("'"+token+"'::uuid as comprovante", q)
            self.assertIn("radar_private.pdde_consultar(", q)
            self.assertIn("'"+action+"'::text as modo", q)
            with self.assertRaises(ValueError):
                consulta.render("historico", mes="2031-03", todas=True, modo=action,
                                corte="2031-03-11T09:00:00-03:00")
        for view in ("resumo", "ficha"):
            with self.assertRaises(ValueError):
                consulta.render("atual", mes="2031-03", todas=True, modo=view, comprovante=token)
        contract = self.contract()
        for guard in ("s.revisao<>e.revisao_esperada", "r.revisao<>s.revisao", "i.fila='candidata'",
                      "r.escolas is distinct from s.escopo", "r.mes<>e.mes", "r.modalidade<>'ficha'",
                      "r.resultado<>'ok'", "then 'revisao_pendente'", "then 'revisar_grupo'"):
            self.assertIn(guard,contract)

    def test_receipt_is_not_an_operational_write(self):
        sql = self.contract().lower()
        self.assertIn("security invoker", sql)
        self.assertIn("enable row level security", sql)
        self.assertIn("set search_path = pg_catalog", sql)
        self.assertEqual(sql.count("from public, anon, authenticated, service_role"), 2)
        body = re.sub(r"--.*", "", sql.split("$consulta$")[1])
        self.assertEqual(re.findall(r"\b(?:insert into|delete from|update|merge into|truncate)\s+([\w.]+)",body),
                         ["radar_private.pdde_consulta_recibos"])
        self.assertNotIn("pdde_consulta_recibos", consulta.sql_file("controle"))
        self.assertNotIn("relatorio_por_escola_v1", body)

    def test_receipt_lookup_never_assumes_that_the_last_one_is_valid(self):
        q = consulta.render("recibos",mes="2031-03",escolas=["99.99.001"])
        self.assertIn("r.mes=e.mes", q)
        self.assertIn("r.escolas @> e.escolas", q)
        self.assertIn("r.escolas <@ e.escolas", q)
        self.assertIn("resultado_na_emissao", q)
        self.assertNotIn("limit 1", q.lower())
        self.assertNotIn("public.pendencies", q)
        with self.assertRaises(ValueError):
            consulta.render("recibos",mes="2031-03",todas=True,modo="minuta")

    def test_historical_delta_preserves_identifiers_and_distinguishes_deletion(self):
        delta = consulta.render("alteracoes",mes="2031-03",todas=True,corte="2031-03-11T09:00:00-03:00")
        self.assertIn("full join public.pendencies p on a.record_id=p.id",delta)
        for guard in ("'exclusao'", "'em_reanalise'", "'saiu_do_recorte'", "'incluida_apos_corte'",
                      "'reaberta'", "'resolvida'", "'cancelada'", "'sem_evidencia_no_corte'",
                      "'conferir_trilha'", "'corte_invalido'"):
            self.assertIn(guard,delta)
        self.assertNotIn("pedido",re.sub(r"--.*", "", delta))
        for view in ("historico","alteracoes"):
            with self.assertRaises(ValueError):
                consulta.render(view,mes="2031-03",todas=True,corte="2031-03-01")
        for query in (consulta.sql_file("fontes"),self.contract()):
            self.assertIn("m.memory_key,m.revision desc",query)
            self.assertNotIn("where m.period_start<",query)

    def test_general_contacts_invalidate_drafts_and_stay_outside_monthly_items(self):
        current = self.contract()
        self.assertIn("where c.pendency_id is null", current)
        self.assertIn("select 'vinculo',id,row_version,updated_at from vinculos", current)
        self.assertIn("select 'competencia',k.id,k.row_version,k.updated_at", current)
        self.assertIn("select 'contato_geral',id,row_version,updated_at from gerais", current)
        self.assertIn("g.school_id=o.school_id and g.updated_at>d.recorded_at", current)
        self.assertIn("'contatos_sem_vinculo'", current)
        history = consulta.sql_file("historico")
        general = history.split("), gerais as (", 1)[1].split("), por_escola", 1)[0]
        self.assertIn("from ultimos u", general)
        self.assertIn("a.new_record->>'pendency_id' is null", general)
        self.assertIn("u.action<>'DELETE'", general)
        self.assertNotIn("from gerais", history.split("), registros as (")[1].split("), gerais as (")[0])
        self.assertIn("qtd_contatos_sem_vinculo", history)

    def test_date_and_timeline_limits(self):
        for time in ("2031-01-05", "2031-02-31T00:00:00Z", "2031-04-03T00:00:00"):
            with self.assertRaises(ValueError):
                consulta.render("historico", mes="2031-01", todas=True, corte=time)
        for table, code in (("profiles","abc"),("pendencies","x'--")):
            with self.assertRaises(ValueError):
                consulta.render("trajetoria", tabela=table, registro=code)

    def test_schema_transition_keeps_both_versions_and_only_accepts_exact_null_addition(self):
        q = consulta.render("trajetoria", tabela="pendencies", registro="exemplo")
        self.assertIn("a.instante_anterior<'2026-08-23", q)
        self.assertIn("a.occurred_at>='2026-08-23", q)
        self.assertIn("a.action='INSERT' and a.acao_anterior='DELETE'", q)
        self.assertIn("reinclusao_apos_exclusao", q)
        self.assertNotIn("jsonb_strip_nulls", q)
        for table, key in (("pendencies", "registered_invoice_id"),
                           ("pendency_attempts", "available_at")):
            self.assertIn(f"e.tabela='{table}' and not (a.anterior ? '{key}')", q)
            self.assertIn("a.old_record = (a.anterior || '" +
                          json.dumps({key: None}, separators=(",", ":")) + "'::jsonb)", q)
        self.assertIn("a.old_record is distinct from a.anterior", q)

    def test_publication_paths_and_guide_references(self):
        index = consulta.read_map()
        doc = ROOT / index["referencia"]
        for target in re.findall(r"\]\(([^)]+)\)", doc.read_text(encoding="utf-8")):
            path = (doc.parent / target.split("#")[0]).resolve()
            self.assertTrue(path.is_relative_to(ROOT) and path.is_file(), target)
        query = consulta.render("ligacoes")
        for r in index["rodadas"]:
            self.assertIn(r["id"], query)
            self.assertIn(r["caminho"], query)
        for path in ("../outside.md", "docs/missing-not-a-file.md", "docs/../README.md"):
            index["rodadas"][0]["caminho"] = path
            with tempfile.TemporaryDirectory() as d:
                f = Path(d) / "map.json"
                f.write_text(json.dumps(index), encoding="utf-8")
                with self.assertRaises(ValueError):
                    consulta.read_map(f)

    def test_receipt_uses_same_inventory_and_checked_references(self):
        data = consulta.read_map()
        sql = preparar_marco.prepare("a"*40, "b"*40, data)
        self.assertTrue(consulta.sql_file("controle").split("-- RESULTADO DE LEITURA")[0] in sql)
        self.assertIn(data["revisao"], sql)
        self.assertIn("on conflict(run_id) do nothing", sql)
        self.assertIn("controle<>'mapeada'", sql)
        with self.assertRaises(ValueError):
            preparar_marco.prepare("main", "b"*40, data)


class EntregaTests(unittest.TestCase):
    def setUp(self):
        self.args = dict(mes="2031-03", escolas=["99.99.001", "99.99.002"], modo="minuta",
                         comprovante="20000000-0000-4000-8000-000000000002",
                         origem="10000000-0000-4000-8000-000000000001", revisao="a"*64)

    def test_finalidade_explicita_e_conferencia_no_banco(self):
        for modo in consulta.USOS:
            q = consulta.render("entrega", **dict(self.args, modo=modo))
            for value in (self.args["mes"], *self.args["escolas"], modo,
                          self.args["comprovante"], self.args["origem"], self.args["revisao"]):
                self.assertIn("'" + value + "'", q)
            for guard in ("radar_private.pdde_consultar(", "'conferir'", "u.modalidade<>a.finalidade",
                          "u.origem<>f.id", "f.revisao<>u.revisao", "l.escolas_lidas is distinct from v.escopo",
                          "case when controle='ok' then", "'sem_pedidos'"):
                self.assertIn(guard, q)
            for forbidden in ("04.31.", "q.ocorrencias", "q.contexto"):
                self.assertNotIn(forbidden, q)

    def test_rejeita_escopo_ambiguo_ou_incompleto(self):
        for override in [dict(modo=x) for x in ("resumo", "ficha", "conferir", "minuta;")]+[
                dict(origem=self.args["comprovante"]), dict(origem=None), dict(comprovante=None),
                dict(revisao=""), dict(revisao=None), dict(escolas=None, todas=True),
                dict(escolas=self.args["escolas"]*2), dict(escolas=["99.99.002;"]),
                dict(origem=self.args["origem"]+"'"), dict(comprovante=self.args["comprovante"]+"'"),
                dict(desafio="';select 1")]:
            with self.subTest(override=override), self.assertRaises(ValueError):
                consulta.render("entrega", **dict(self.args, **override))
        with self.assertRaises(ValueError):
            consulta.render("atual", **self.args)

    def exemplo(self, modo="minuta"):
        escopo = dict(mes=self.args["mes"], escolas=self.args["escolas"], modo=modo,
                      destino=self.args["escolas"][0] if modo == "minuta" else None)
        linhas = []
        for n, escola in enumerate(escopo["escolas"]):
            item = dict(id="vinculo-1", versao=1, triagem="candidata", status="Aberta",
                        area="Escola", proximo="Escola", grupo="comum", pedido="Texto restrito")
            linhas.append(dict(self.args, modo=modo, escola=escola, controle="ok",
                               ocorrencias=[item] if n == 0 else [], contexto={"fichas": []},
                               cobertura=dict(total=1-n, candidatas=1-n, grupos_candidatos=1-n, revisar=0)))
        return escopo, linhas

    def preparar(self, caminho, modo="minuta"):
        caminho.write_bytes(b"relatorio simulado")
        escopo, linhas = self.exemplo(modo)
        pedido, sql = entrega.solicitar(caminho, escopo, linhas=linhas)
        self.assertIn(pedido["desafio"], sql)
        for proibido in ("Texto restrito", "vinculo-1", "relatorio simulado", str(caminho)):
            self.assertNotIn(proibido, sql + json.dumps(pedido))
        v = dict(self.args, modo=modo, cobertura=pedido["cobertura"], emitido_em="2031-03-12T10:00:00Z",
                 escolas_com_pedidos=escopo["escolas"][:1] if modo == "minuta" else None)
        resposta = [dict(controle="ok", desafio=pedido["desafio"], verificacao=v,
                         consultado_em="2031-03-12T07:01:00-03:00")]
        return pedido, resposta

    def test_tres_finalidades_outra_sessao_e_troca_de_arquivo(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "documento"
            for modo in consulta.USOS:
                pedido, resposta = self.preparar(p, modo)
                recibo = entrega.finalizar(p, pedido, resposta)
                self.assertNotIn("Texto restrito", json.dumps(recibo))
                outra, _ = entrega.solicitar(p, pedido["escopo"], recibo=recibo)
                with self.assertRaises(ValueError):
                    entrega.finalizar(p, outra, resposta)
                resposta[0]["desafio"] = outra["desafio"]
                self.assertEqual(recibo, entrega.finalizar(p, outra, resposta))
                p.write_bytes(b"conteudo alterado")
                with self.assertRaises(ValueError):
                    entrega.finalizar(p, outra, resposta)
                with self.assertRaises(ValueError):
                    entrega.solicitar(p, pedido["escopo"], recibo=recibo)

    def test_vincula_ficha_completa_sem_redigitar_uuid(self):
        escopo, linhas = self.exemplo()
        del escopo["destino"]
        for r in linhas:
            r.update(modo="ficha", origem=None, comprovante=self.args["origem"])
            r["contexto"]["contatos_sem_vinculo"] = []
            r["cobertura"].update(fichas=0, contatos_sem_vinculo=0)
        self.assertEqual(consulta.da_ficha(linhas[::-1], **escopo),
                         (self.args["origem"], self.args["revisao"]))
        for campo, valor in (("total", 2), ("fichas", 2), ("contatos_sem_vinculo", 3), ("revisar", 1)):
            caso = copy.deepcopy(linhas)
            caso[0]["cobertura"][campo] = valor
            with self.assertRaises(ValueError):
                consulta.da_ficha(caso, **escopo)
        for caso in (linhas[:1], linhas[1:]*2, [linhas[0], dict(linhas[1], modo="resumo")],
                     [linhas[0], dict(linhas[1], comprovante=self.args["comprovante"])]):
            with self.assertRaises(ValueError):
                consulta.da_ficha(caso, **escopo)

    def test_bloqueia_resposta_antiga_incompleta_ou_incompativel(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "documento"
            pedido, resposta = self.preparar(p)
            casos = [[], resposta*2, [dict(resposta[0], controle="desatualizada")],
                     [dict(resposta[0], consultado_em="2031-03-12T07:01:00")]]
            for troca in (dict(modo="relatorio"), dict(escolas=[]), dict(origem=self.args["comprovante"]),
                          dict(revisao="b"*64), dict(cobertura=[]), dict(escolas_com_pedidos=[])):
                invalida = copy.deepcopy(resposta)
                invalida[0]["verificacao"].update(troca)
                casos.append(invalida)
            for caso in casos:
                with self.subTest(caso=caso), self.assertRaises(ValueError):
                    entrega.finalizar(p, pedido, caso)

    def test_escola_sem_pedido_e_linhas_truncadas_ficam_de_fora(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "documento"
            p.write_bytes(b"dados")
            escopo, linhas = self.exemplo()
            with self.assertRaises(ValueError):
                entrega.solicitar(p, dict(escopo, destino=escopo["escolas"][1]), linhas=linhas)
            for lote in (linhas[:1], linhas[:1]*2, [dict(linhas[0], ocorrencias=[]), linhas[1]],
                         [linhas[0], dict(linhas[1], revisao="b"*64)]):
                with self.assertRaises(ValueError):
                    entrega.solicitar(p, escopo, linhas=lote)
            for troca in (dict(area="CRE"), dict(triagem="reanalise"), dict(status="Resolvida"),
                          dict(status="Cancelada"), dict(pedido=" "), dict(proximo="CRE")):
                caso = copy.deepcopy(linhas)
                caso[0]["ocorrencias"][0].update(troca)
                with self.assertRaises(ValueError):
                    entrega.solicitar(p, escopo, linhas=caso)

    def test_arquivo_privado_exclusivo(self):
        with tempfile.TemporaryDirectory() as tmp:
            p = Path(tmp) / "controle.json"
            entrega.gravar(p, {"controle": "ok"})
            with self.assertRaises(FileExistsError):
                entrega.gravar(p, {})
            self.assertEqual(json.loads(p.read_text(encoding="utf-8")), {"controle": "ok"})
        with self.assertRaises(ValueError):
            entrega.gravar(ROOT / "teste-invalido.json", {})


if __name__ == "__main__":
    unittest.main()
