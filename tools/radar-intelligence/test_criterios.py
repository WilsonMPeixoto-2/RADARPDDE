import copy
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

from criterios import CriterionError, MANIFEST, ROOT, load_catalog, lookup, resolve_binding


class CriterionRouting(unittest.TestCase):
    def test_four_previous_failures_and_natural_variants(self):
        cases = {
            "devolução de saldo por erro no pagamento": "pdde.financeiro.estornos-recomposicoes",
            "Houve um PIX estornado, como conciliar débito e crédito?": "pdde.financeiro.estornos-recomposicoes",
            "nota fiscal e extrato em meses diferentes": "pdde.financeiro.competencia-pagamento",
            "NF emitida em novembro e pagamento no mês posterior": "pdde.financeiro.competencia-pagamento",
            "pagamento em duas parcelas": "pdde.financeiro.pagamentos-multiplos",
            "uma nota e pagamentos complementares": "pdde.financeiro.pagamentos-multiplos",
            "entrega posterior": "pdde.entregas.posteriores",
            "recebemos documentos corrigidos depois da análise": "pdde.entregas.posteriores",
        }
        for expression, expected in cases.items():
            with self.subTest(expression=expression):
                result = lookup(expression, task="analise_tecnica", program="BASIC")
                self.assertEqual(result["status"], "referencias_localizadas")
                top = result["criteria"][0]
                self.assertEqual(top["id"], expected)
                self.assertEqual(top["scope_status"], "compativel_com_recorte_informado")
                self.assertRegex(top["version_sha256"], r"^[a-f0-9]{64}$")
                self.assertTrue(all(s["line_start"] <= s["line_end"] for s in top["sources"]))

    def test_date_20_december_precedes_older_guidance_without_backdating(self):
        newer = lookup("entrega posterior")["criteria"][0]
        self.assertEqual(newer["valid_from"], "2026-12-20")
        old = lookup("entrega posterior", as_of="2026-12-19")["criteria"][0]
        self.assertEqual(old["valid_from"], "2026-12-03")
        exact = lookup("entrega posterior", as_of="2026-12-20")["criteria"][0]
        self.assertEqual(exact["version_sha256"], newer["version_sha256"])
        self.assertNotEqual(old["version_sha256"], newer["version_sha256"])
        before = lookup("entrega posterior", as_of="2026-12-02")
        self.assertEqual(before["criteria"], [])
        self.assertTrue(before["unavailable_references"])
        self.assertIn("DECISION_LOG.md", newer["sources"][0]["path"])

    def test_authority_precedes_lexical_match_and_contextual_examples(self):
        result = lookup("entrega posterior de nota fiscal paga em outro mês")
        first = result["criteria"][0]
        self.assertEqual(first["id"], "pdde.entregas.posteriores")
        self.assertIn("pdde.financeiro.competencia-pagamento",
                      {r["id"] for r in result["criteria"]})
        for item in result["criteria"]:
            self.assertNotEqual(item["authority"], "exemplo")
            self.assertIn("não enquadramento automático", result["notice"])

    def test_no_rule_or_out_of_scope_is_not_a_new_criterion(self):
        none = lookup("desconto de aniversário para o fornecedor")
        self.assertEqual(none["status"], "sem_criterio_localizado")
        self.assertEqual(none["criteria"], [])
        bonus = lookup("pagamento em duas parcelas", task="bonificacao", program="BASIC")
        self.assertEqual(bonus["criteria"], [])
        self.assertEqual(bonus["unavailable_references"][0]["scope_status"], "fora_do_escopo")
        self.assertEqual(lookup("entrega posterior")["criteria"][0]["scope_status"],
                         "escopo_a_confirmar")

    def test_exact_version_binding_requires_recorte_and_validity(self):
        now = lookup("entrega posterior", task="reanálise", program="BASIC")["criteria"][0]
        verified = resolve_binding(now["id"], now["version_sha256"], task="reanálise", program="BASIC",
                                   as_of="2026-12-20")
        self.assertEqual(verified["temporal_status"], "vigente_na_data_consultada")
        self.assertEqual(verified["sources"], now["sources"])
        with self.assertRaises(CriterionError):
            resolve_binding(now["id"], now["version_sha256"], task="reanálise", program="BASIC",
                            as_of="2026-12-19")
        with self.assertRaises(CriterionError):
            resolve_binding(now["id"], "f"*64, task="reanálise", program="BASIC")
        with self.assertRaises(CriterionError):
            resolve_binding(now["id"], now["version_sha256"], task="bonificacao", program="BASIC")

    def test_method_without_individual_effective_date_is_not_historical_rule(self):
        rule = lookup("pagamento em duas parcelas")["criteria"][0]
        self.assertIsNone(rule["valid_from"])
        bound = resolve_binding(rule["id"], rule["version_sha256"], task="analise_tecnica", program="BASIC")
        self.assertEqual(bound["temporal_status"], "atual_sem_data_individual_confirmada")
        with self.assertRaises(CriterionError):
            resolve_binding(rule["id"], rule["version_sha256"], task="analise_tecnica", program="BASIC",
                            as_of="2026-11-21")

    def _fixture(self, folder):
        target = Path(folder)
        manifest = json.loads((ROOT / MANIFEST).read_text())
        (target / MANIFEST).parent.mkdir(parents=True)
        shutil.copyfile(ROOT / MANIFEST, target / MANIFEST)
        for source in {s["path"] for r in manifest["rules"] for s in r["sources"]}:
            (target / source).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(ROOT / source, target / source)
        return target

    def test_source_revision_changes_digest_and_rejects_stale_binding(self):
        with tempfile.TemporaryDirectory() as folder:
            repo = self._fixture(folder)
            previous = lookup("nota fiscal e extrato em meses diferentes", repo=repo)["criteria"][0]
            source = repo / previous["sources"][0]["path"]
            # Change only text in the exact paragraph, retaining the anchor.
            original = source.read_text()
            source.write_text(original.replace("Não duplique a despesa nas duas competências.",
                                   "Não duplique a despesa nas duas competências. Releitura de teste."),
                              encoding="utf-8")
            changed = lookup("nota fiscal e extrato em meses diferentes", repo=repo)["criteria"][0]
            self.assertNotEqual(previous["version_sha256"], changed["version_sha256"])
            self.assertNotEqual(previous["sources"][0]["passage_sha256"], changed["sources"][0]["passage_sha256"])
            self.assertEqual(previous["id"], changed["id"])
            with self.assertRaises(CriterionError):
                resolve_binding(previous["id"], previous["version_sha256"], task="analise_tecnica",
                                program="BASIC", repo=repo)

    def test_missing_or_ambiguous_source_fails_closed(self):
        for ambiguous in (False, True):
            with tempfile.TemporaryDirectory() as folder:
                repo = self._fixture(folder)
                source = repo / "docs/auditoria-operacional/METODOLOGIA.md"
                data = source.read_text()
                marker = "**Nota paga em outro mês.**"
                if ambiguous:
                    source.write_text(data + "\n" + marker + " duplicado\n")
                else:
                    source.write_text(data.replace(marker, "**Outras datas.**"))
                with self.assertRaises(CriterionError):
                    load_catalog(repo)

    def test_overlapping_revision_or_unsupported_date_rejected(self):
        with tempfile.TemporaryDirectory() as folder:
            repo = self._fixture(folder)
            filename = repo / MANIFEST
            manifest = json.loads(filename.read_text())
            old = next(r for r in manifest["rules"] if r["id"] == "pdde.entregas.posteriores"
                       and r["valid_from"] == "2026-12-03")
            old["valid_until"] = "2026-12-21"
            filename.write_text(json.dumps(manifest))
            with self.assertRaises(CriterionError):
                load_catalog(repo)
            old["valid_until"] = "2026-12-20"
            old["valid_from"] = "2026-12-01"
            filename.write_text(json.dumps(manifest))
            with self.assertRaises(CriterionError):
                load_catalog(repo)

    def test_legacy_search_cli_exposes_new_route_without_replacing_results(self):
        result = subprocess.run([sys.executable, "-B", str(ROOT / "tools/radar-intelligence/continuity_catalog.py"),
                                 "search", "devolução de saldo por erro no pagamento",
                                 "--tarefa", "analise_tecnica", "--programa", "BASIC"],
                                check=True, capture_output=True, text=True)
        response = json.loads(result.stdout)
        self.assertIn("matches", response)
        self.assertEqual(response["criterios"]["criteria"][0]["id"], "pdde.financeiro.estornos-recomposicoes")

    def test_reproducible_digest_and_reference_lines(self):
        first, second = load_catalog(), load_catalog()
        self.assertEqual(first, second)
        for rule in first:
            for source in rule["sources"]:
                data = (ROOT / source["path"]).read_bytes()
                lines = data.decode("utf-8").splitlines()
                excerpt = "\n".join(lines[source["line_start"] - 1:source["line_end"]]) + "\n"
                self.assertEqual(hashlib.sha256(excerpt.encode()).hexdigest(), source["passage_sha256"])
                self.assertEqual(hashlib.sha256(data).hexdigest(), source["source_sha256"])


if __name__ == "__main__":
    unittest.main()
