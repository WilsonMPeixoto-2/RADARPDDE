"""Check routing against published guides. Never open a school file or an account."""
import unittest
from pathlib import Path

import continuity_catalog as catalog


ROOT = Path(__file__).resolve().parents[2]

# Each query must reach a useful source, not just return a non-empty list.
ROUTES = {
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

if __name__ == "__main__":
    unittest.main()
