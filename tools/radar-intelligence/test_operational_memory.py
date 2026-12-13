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
}


class OperationalMemoryTests(unittest.TestCase):
    def test_queries_reach_the_expected_guide(self):
        passages = {}
        snapshot, _ = catalog.build_snapshot(ROOT, catalog.DEFAULT_MANIFEST, passages=passages)
        catalog.require_current(ROOT / catalog.DEFAULT_INDEX, snapshot)
        for query, expected in ROUTES.items():
            with self.subTest(query=query):
                result = catalog.search(snapshot, query, 3, passages=passages)
                self.assertIn(expected, [item["id"] for item in result["matches"]])
                self.assertIn("operational-decisions",
                              [item["id"] for item in result["authority_context"]])


if __name__ == "__main__":
    unittest.main()
