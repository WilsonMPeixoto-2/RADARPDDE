#!/usr/bin/env python3
"""Behavioral checks with synthetic Markdown, no network, Git, or extra packages."""

from __future__ import annotations

import copy
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


SCRIPT = Path(__file__).with_name("continuity_catalog.py")
MANIFEST = "docs/radar-intelligence/continuity-sources.json"
INDEX = "docs/radar-intelligence/continuity-index.json"


class ContinuityCatalogTests(unittest.TestCase):
    def setUp(self):
        self.temporary = tempfile.TemporaryDirectory(prefix="radar-continuity-test-")
        self.addCleanup(self.temporary.cleanup)
        self.base = Path(self.temporary.name)
        self.repo = self.base / "repo"
        (self.repo / "docs").mkdir(parents=True)
        self.rules = self.repo / "docs/rules.md"
        self.rules.write_text(
            "# Regras vigentes\n\n## Escopo\n\n"
            "Orientação sintética declarada em 01/12/2026.\n", encoding="utf-8")
        self.method = self.repo / "docs/method.md"
        self.method.write_text(
            "# Leitura de PDF e planilhas\n\n## Fórmulas e versões\n\n"
            "BODY_ONLY_SENTINEL: conteúdo sintético que não deve sair no índice.\n\n"
            "```text\n# NOT_A_HEADING_SENTINEL\n```\n", encoding="utf-8")
        self.manifest = {
            "schema_version": 1,
            "notice": "Referências derivadas: ler as regras atuais; não são novo cânone.",
            "scope": "Somente metadados sintéticos de metodologia.",
            "always_read": ["rules"],
            "sources": [
                {"id": "rules", "path": "docs/rules.md", "role": "decisões vigentes",
                 "topics": ["regras", "escopo"], "authority_refs": [],
                 "declared_dates": [{"date": "2026-12-01", "kind": "orientacao_sintetica",
                                     "label": "Regra explicitamente datada",
                                     "source_marker": "Orientação sintética declarada em 01/12/2026."}]},
                {"id": "method", "path": "docs/method.md", "role": "método de leitura",
                 "topics": ["PDF", "planilhas", "fórmulas", "versões"],
                 "authority_refs": ["rules"], "declared_dates": []},
            ],
        }
        self.write_manifest(self.manifest)

    def write_manifest(self, manifest):
        path = self.repo / MANIFEST
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
                        encoding="utf-8")

    def run_catalog(self, *args):
        return subprocess.run([sys.executable, str(SCRIPT), "--repo", str(self.repo), *args],
                              text=True, capture_output=True, check=False, timeout=20)

    def success(self, *args):
        process = self.run_catalog(*args)
        self.assertEqual(process.returncode, 0, process.stderr)
        return json.loads(process.stdout)

    def failure(self, *args):
        process = self.run_catalog(*args)
        self.assertNotEqual(process.returncode, 0, process.stdout)
        self.assertNotIn("Traceback", process.stderr)
        return process.stderr

    def index(self):
        return json.loads((self.repo / INDEX).read_text(encoding="utf-8"))

    def test_reproducible_metadata_search_excludes_body_and_requires_current_rules(self):
        self.success("build")
        first = (self.repo / INDEX).read_bytes()
        self.success("build")
        self.assertEqual((self.repo / INDEX).read_bytes(), first)
        self.success("--check")
        self.success("check")
        self.assertNotIn(b"BODY_ONLY_SENTINEL", first)
        self.assertNotIn(b"NOT_A_HEADING_SENTINEL", first)
        indexed = next(item for item in self.index()["sources"] if item["id"] == "method")
        self.assertEqual(indexed["sha256"], hashlib.sha256(self.method.read_bytes()).hexdigest())
        result = self.success("search", "formulas versoes")
        self.assertEqual([item["id"] for item in result["matches"]], ["method"])
        self.assertEqual([item["id"] for item in result["authority_context"]], ["rules"])
        absent = self.success("search", "BODY_ONLY_SENTINEL")
        self.assertEqual(absent["matches"], [])
        self.assertEqual([item["id"] for item in absent["authority_context"]], ["rules"])

    def test_body_is_opt_in_and_returns_locations_without_copying_private_text(self):
        self.manifest["sources"][1]["search_body"] = True
        self.write_manifest(self.manifest)
        with self.method.open("a", encoding="utf-8") as out:
            out.write("<!-- segredo_oculto -->\n<pre>\nbloco_literal\n</pre>\n")
            out.write("Escola Horizonte: a cotação precisa de revisão. DADO_RESERVADO\n")
            out.write("Carimbo ilegível. Reexaminar o verso.\n")
        self.success("build")
        result = self.success("search", "ESCOLA horizonte")
        match, = result["matches"]
        self.assertEqual(match["matched_lines"], [14])
        self.assertEqual(self.success("search", "carimbo ilegivel")["matches"][0]
                         ["matched_lines"], [15])
        self.assertEqual(self.success("search", "PDF carimbo")["matches"][0]["id"], "method")
        for term in ("cota", "NOT_A_HEADING_SENTINEL", "segredo_oculto", "bloco_literal"):
            self.assertEqual(self.success("search", term)["matches"], [], term)
        self.assertNotIn("DADO_RESERVADO", json.dumps(result))
        self.assertNotIn("DADO_RESERVADO", json.dumps(self.index()))
        self.assertEqual([r["id"] for r in result["authority_context"]], ["rules"])

    def test_body_flag_and_stale_source_are_checked(self):
        self.manifest["sources"][1]["search_body"] = "false"
        self.write_manifest(self.manifest)
        self.assertIn("search_body", self.failure("build"))
        self.manifest["sources"][1]["search_body"] = True
        self.write_manifest(self.manifest)
        self.success("build")
        old = (self.repo / INDEX).read_bytes()
        self.method.write_text("# Nova versão\n\nAssunto recente\n", encoding="utf-8")
        self.assertIn("obsoleto", self.failure("search", "recente"))
        self.assertEqual(old, (self.repo / INDEX).read_bytes())

    def test_supervening_rule_invalidates_reuse_even_when_method_bytes_are_unchanged(self):
        self.success("build")
        old = {item["id"]: item for item in self.index()["sources"]}
        self.rules.write_text(self.rules.read_text(encoding="utf-8")
                              + "\n## Orientação superveniente de 04/12/2026\n\n"
                              + "Mudança sintética de critério, sem alterar o método.\n",
                              encoding="utf-8")
        self.assertIn("obsoleto", self.failure("--check"))
        self.assertIn("obsoleto", self.failure("search", "PDF"))
        self.success("build")
        current = {item["id"]: item for item in self.index()["sources"]}
        self.assertEqual(old["method"]["sha256"], current["method"]["sha256"])
        self.assertNotEqual(old["rules"]["sha256"], current["rules"]["sha256"])
        result = self.success("search", "PDF")
        self.assertEqual(result["authority_context"][0]["sha256"], current["rules"]["sha256"])
        self.assertEqual(self.success("search", "superveniente")["matches"][0]["id"], "rules")
        # Date declarations are curated evidence, not inferred from a new heading or mtime.
        self.assertEqual([item["date"] for item in current["rules"]["declared_dates"]],
                         ["2026-12-01"])

    def test_fence_closer_requires_compatible_delimiter_and_only_whitespace(self):
        for opening, invalid, closing in (
                ("```text", "``` not a closing fence", "```` \t"),
                ("~~~~text", "~~~~ not a closing fence", "~~~~\t"),
                ("````text", "```", "````"),
                ("```text", "~~~", "```")):
            with self.subTest(opening=opening, invalid=invalid):
                self.method.write_text(
                    "# Public title\n\n" + opening + "\nordinary body\n" + invalid
                    + "\n# BODY_FENCE_SENTINEL synthetic value\n" + closing
                    + "\n## Visible after fence\n", encoding="utf-8")
                self.success("build")
                self.assertNotIn("BODY_FENCE_SENTINEL", (self.repo / INDEX).read_text())
                self.assertEqual(self.success("search", "BODY_FENCE_SENTINEL")["matches"], [])
                result = self.success("search", "Visible after fence")
                self.assertEqual([item["id"] for item in result["matches"]], ["method"])
                self.assertEqual([item["id"] for item in result["authority_context"]], ["rules"])

    def test_html_comments_and_literal_blocks_never_supply_headings(self):
        for opening, closing in (
                ("text <!--", "-->"),
                ('<pre class="example">', "</pre>"),
                ('<SCRIPT type="text/plain">', "</SCRIPT>"),
                ("<style>", "</style>"),
                ('<textarea name="example">', "</textarea>")):
            with self.subTest(opening=opening):
                self.method.write_text(
                    "# Public title\n\n" + opening
                    + "\n# BODY_HTML_SENTINEL synthetic value\n```text\n" + closing
                    + "\n## Visible after literal\n", encoding="utf-8")
                self.success("build")
                self.assertNotIn("BODY_HTML_SENTINEL", (self.repo / INDEX).read_text())
                result = self.success("search", "BODY_HTML_SENTINEL")
                self.assertEqual(result["matches"], [])
                self.assertEqual([item["id"] for item in result["authority_context"]], ["rules"])
                self.assertEqual(self.success("search", "Visible after literal")["matches"][0]["id"],
                                 "method")

    def test_rename_requires_explicit_path_reconciliation_and_keeps_content_identity(self):
        self.success("build")
        before = next(item for item in self.index()["sources"] if item["id"] == "method")
        original_index = (self.repo / INDEX).read_bytes()
        renamed = self.method.with_name("renamed-method.md")
        self.method.rename(renamed)
        self.assertIn("ausente", self.failure("--check"))
        self.assertEqual((self.repo / INDEX).read_bytes(), original_index)
        self.manifest["sources"][1]["path"] = "docs/renamed-method.md"
        self.write_manifest(self.manifest)
        self.success("build")
        after = self.success("search", "PDF")["matches"][0]
        self.assertEqual(after["path"], "docs/renamed-method.md")
        self.assertEqual(after["sha256"], before["sha256"])
        self.assertEqual(after["git_blob_sha1"], before["git_blob_sha1"])

    def test_duplicate_sources_and_unknown_authority_are_rejected(self):
        for change in ("id", "path", "authority"):
            with self.subTest(change=change):
                manifest = copy.deepcopy(self.manifest)
                if change in {"id", "path"}:
                    manifest["sources"][1][change] = manifest["sources"][0][change]
                else:
                    manifest["sources"][1]["authority_refs"] = ["missing-rule"]
                self.write_manifest(manifest)
                message = self.failure("build")
                self.assertIn("duplicada" if change != "authority" else "sem fonte", message)

    def test_traversal_absolute_paths_and_escaping_symlinks_are_rejected(self):
        outside = self.base / "outside.md"
        outside.write_text("# Outside\n\nPRIVATE_BODY_SENTINEL\n", encoding="utf-8")
        (self.repo / "docs/escape.md").symlink_to(outside)
        for name in ("../outside.md", str(outside), "docs/escape.md"):
            with self.subTest(path=name):
                manifest = copy.deepcopy(self.manifest)
                manifest["sources"][1]["path"] = name
                self.write_manifest(manifest)
                message = self.failure("build")
                self.assertIn("Caminho", message)
                self.assertNotIn("PRIVATE_BODY_SENTINEL", message)
        self.assertFalse((self.repo / INDEX).exists())

    def test_unproven_or_ambiguous_date_cannot_be_promoted_to_metadata(self):
        for change in ("wrong-date", "missing-marker", "ambiguous-marker"):
            with self.subTest(change=change):
                manifest = copy.deepcopy(self.manifest)
                declaration = manifest["sources"][0]["declared_dates"][0]
                if change == "wrong-date":
                    declaration["date"] = "2026-12-02"
                elif change == "missing-marker":
                    declaration["source_marker"] = "Marker not present"
                else:
                    self.rules.write_text(self.rules.read_text(encoding="utf-8")
                                          + declaration["source_marker"] + "\n", encoding="utf-8")
                self.write_manifest(manifest)
                self.assertIn("data", self.failure("build"))

    def test_build_cannot_overwrite_inputs_or_write_outside_repo(self):
        for name in ("docs/method.md", MANIFEST, "../outside.json"):
            with self.subTest(output=name):
                source_before = self.method.read_bytes()
                manifest_before = (self.repo / MANIFEST).read_bytes()
                self.failure("--index", name, "build")
                self.assertEqual(self.method.read_bytes(), source_before)
                self.assertEqual((self.repo / MANIFEST).read_bytes(), manifest_before)
        outside = self.base / "outside.json"
        outside.write_text("sentinel", encoding="utf-8")
        (self.repo / "docs/escape.json").symlink_to(outside)
        self.failure("--index", "docs/escape.json", "build")
        self.assertEqual(outside.read_text(encoding="utf-8"), "sentinel")

    def test_corrupt_index_is_reported_without_searching_or_mutating_it(self):
        self.success("build")
        target = self.repo / INDEX
        corrupt = b'{"sources": null}\n'
        target.write_bytes(corrupt)
        self.assertIn("inválido", self.failure("search", "PDF"))
        self.assertEqual(target.read_bytes(), corrupt)

    def test_pinned_import_origin_survives_later_edits_without_claiming_equal_bytes(self):
        self.success("build")
        original = next(item for item in self.index()["sources"] if item["id"] == "method")
        self.manifest["sources"][1]["origin"] = {
            "repository": "synthetic/repository", "commit": "a" * 40,
            "path": "docs/method.md", "git_blob_sha1": original["git_blob_sha1"],
            "pull_request": 1,
        }
        self.write_manifest(self.manifest)
        self.success("build")
        imported = self.success("search", "PDF")["matches"][0]
        self.assertTrue(imported["declared_origin_blob_matches_current_bytes"])
        self.assertEqual(imported["origin_verification"], "declared_metadata_only")
        self.assertIn("/blob/" + "a" * 40 + "/", imported["origin"]["url"])
        self.method.write_text(self.method.read_text(encoding="utf-8")
                               + "\n## Complemento metodológico posterior\n", encoding="utf-8")
        self.assertIn("obsoleto", self.failure("--check"))
        self.success("build")
        updated = self.success("search", "PDF")["matches"][0]
        self.assertFalse(updated["declared_origin_blob_matches_current_bytes"])
        self.assertEqual(updated["origin"], imported["origin"])
        self.manifest["sources"][1]["origin"]["commit"] = "main"
        self.write_manifest(self.manifest)
        self.assertIn("completos", self.failure("build"))

    def test_equal_declared_blob_does_not_verify_repository_commit_or_path(self):
        self.success("build")
        original = next(item for item in self.index()["sources"] if item["id"] == "method")
        self.manifest["sources"][1]["origin"] = {
            "repository": "synthetic/does-not-exist", "commit": "0" * 40,
            "path": "unrelated/path.md", "git_blob_sha1": original["git_blob_sha1"],
        }
        self.write_manifest(self.manifest)
        self.success("build")
        declared = self.success("search", "PDF")["matches"][0]
        self.assertEqual(declared["origin_verification"], "declared_metadata_only")
        self.assertTrue(declared["declared_origin_blob_matches_current_bytes"])
        self.assertIn("não verifica", declared["origin_verification_notice"])
        self.assertNotIn("origin_matches_current_bytes", declared)


if __name__ == "__main__":
    unittest.main(verbosity=2)
