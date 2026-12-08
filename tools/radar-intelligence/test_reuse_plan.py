"""Synthetic behavioural checks; no hosted data, network or database."""

import copy
import io
import json
import unittest
from contextlib import redirect_stdout
from pathlib import Path

from reuse_plan import main, plan_reuse, read_json, reject_duplicates


FIXTURES = Path(__file__).parent / "fixtures"


class ReusePlanTests(unittest.TestCase):
    def setUp(self):
        self.manifest = read_json(FIXTURES / "manifest.json")
        self.observed = read_json(FIXTURES / "observed.json")

    def result(self, conclusion="conclusion-a"):
        report = plan_reuse(self.manifest, self.observed)
        return next(item for item in report["results"] if item["conclusion_id"] == conclusion)

    def codes(self, conclusion="conclusion-a"):
        return {item["code"] for item in self.result(conclusion)["affected_dependencies"]}

    def test_unchanged_is_only_a_dated_candidate(self):
        report = plan_reuse(self.manifest, self.observed)
        self.assertIs(report["authorizes_writes"], False)
        for result in report["results"]:
            self.assertEqual(result["status"], "candidate_for_reuse")
            self.assertEqual(result["observed_at"], self.observed["observed_at"])
            self.assertEqual(result["affected_dependencies"], [])

    def test_rename_move_and_metadata_changes_preserve_measured_content(self):
        source = self.observed["sources"]["source-a"]
        source.update(name="Renamed.txt", path="/other-folder/Renamed.txt",
                      provider_version="2.0", metadata_version="metadata-2", etag="etag-2")
        result = self.result()
        self.assertEqual(result["status"], "candidate_for_reuse")
        self.assertEqual(result["affected_dependencies"], [])
        self.assertEqual(result["provenance_updates"][0]["changes"]["provider_version"]["observed"], "2.0")

    def test_provider_version_not_offered_does_not_discard_verified_bytes(self):
        self.observed["sources"]["source-a"]["provider_version"] = None
        self.assertEqual(self.result()["status"], "candidate_for_reuse")

    def test_equal_bytes_do_not_merge_distinct_source_identities(self):
        self.observed["sources"]["source-a"]["identity"]["item_id"] = "another-item"
        self.assertEqual(self.result()["status"], "review_required")
        self.assertIn("identity_changed", self.codes())
        self.assertNotIn("content_changed", self.codes())

    def test_unavailable_source_affects_only_its_dependent_conclusion(self):
        self.observed["sources"]["source-a"] = {
            "status": "unavailable", "observed_at": self.observed["observed_at"]
        }
        self.assertEqual(self.result()["status"], "not_verifiable")
        self.assertEqual(self.result("conclusion-b")["status"], "candidate_for_reuse")

    def test_partial_content_change_reports_only_the_affected_dependency(self):
        self.observed["sources"]["source-a"]["sha256"] = "c" * 64
        result = self.result()
        self.assertEqual(result["status"], "review_required")
        self.assertEqual([(item["kind"], item["id"]) for item in result["affected_dependencies"]],
                         [("source", "source-a")])
        self.assertEqual(self.result("conclusion-b")["affected_dependencies"], [])

    def test_reference_update_preserves_school_fact_but_requires_recalculation(self):
        # A is a fact extracted from source-a; B compares that same fact with source-b.
        # The source inventory is unchanged. Only the reference bytes change.
        self.manifest["conclusions"][1]["source_ids"] = ["source-a", "source-b"]
        self.observed["sources"]["source-b"]["sha256"] = "b" * 64
        fact = self.result("conclusion-a")
        comparison = self.result("conclusion-b")
        self.assertEqual(fact["status"], "candidate_for_reuse")
        self.assertEqual(fact["affected_dependencies"], [])
        self.assertEqual(comparison["status"], "review_required")
        self.assertEqual([(item["kind"], item["id"], item["code"])
                          for item in comparison["affected_dependencies"]],
                         [("source", "source-b", "content_changed")])

    def test_record_version_change_is_conservative_within_its_context(self):
        self.observed["records"]["record-a"]["row_version"] += 1
        self.assertEqual(self.codes(), {"record_changed"})
        self.assertEqual(self.result("conclusion-b")["status"], "review_required")
        self.assertEqual(self.codes("conclusion-b"), {"record_changed"})

    def test_indirect_rule_or_record_change_does_not_escape_its_context(self):
        for kind, catalogue, inventory, key, field, value, code in (
            ("rule", "rules", "rule_inventory", "rule-base", "sha256", "e" * 64, "rule_changed"),
            ("record", "records", "record_inventory", "record-a", "row_version", 4, "record_changed"),
        ):
            with self.subTest(kind=kind):
                manifest, observed = copy.deepcopy(self.manifest), copy.deepcopy(self.observed)
                for document in (manifest, observed):
                    document["contexts"]["other-context"] = copy.deepcopy(
                        document["contexts"]["synthetic-context"]
                    )
                    other = document["contexts"]["other-context"]
                    other[inventory]["ids"].remove(key)
                # A depends on the contextual inventory, without a direct ID.
                manifest["conclusions"][0][f"{kind}_ids"].remove(key)
                # B uses a context where this rule/record is not relevant.
                manifest["conclusions"][1]["context_id"] = "other-context"
                if key in manifest["conclusions"][1][f"{kind}_ids"]:
                    manifest["conclusions"][1][f"{kind}_ids"].remove(key)
                observed[catalogue][key][field] = value
                results = plan_reuse(manifest, observed)["results"]
                self.assertEqual(results[0]["status"], "review_required")
                self.assertEqual([(item["kind"], item["id"], item["code"])
                                  for item in results[0]["affected_dependencies"]], [(kind, key, code)])
                self.assertEqual(results[1]["status"], "candidate_for_reuse")
                self.assertFalse(any(item["kind"] == "source"
                                     for item in results[0]["affected_dependencies"]))

    def test_negative_record_set_empty_to_new_requires_review(self):
        for document in (self.manifest, self.observed):
            document["contexts"]["synthetic-context"]["record_inventory"]["ids"] = []
        for conclusion in self.manifest["conclusions"]:
            conclusion["record_ids"] = []
        self.assertEqual(self.result()["status"], "candidate_for_reuse")
        self.observed["contexts"]["synthetic-context"]["record_inventory"]["ids"] = ["record-a"]
        result = self.result()
        self.assertEqual(result["status"], "review_required")
        self.assertEqual([(item["kind"], item["id"], item["code"])
                          for item in result["affected_dependencies"]],
                         [("record_inventory", "record-a", "inventory_added")])

    def test_removed_indirect_record_changes_the_relevant_set(self):
        self.observed["contexts"]["synthetic-context"]["record_inventory"]["ids"].remove("record-a")
        self.observed["records"].pop("record-a")
        result = self.result("conclusion-b")
        self.assertEqual(result["status"], "review_required")
        self.assertEqual([(item["kind"], item["id"], item["code"])
                          for item in result["affected_dependencies"]],
                         [("record_inventory", "record-a", "inventory_removed")])

    def test_unknown_record_inventory_member_is_not_a_known_negative_set(self):
        for document in (self.manifest, self.observed):
            document["contexts"]["synthetic-context"]["record_inventory"]["ids"].append("unread-record")
            document["records"]["unread-record"] = {"status": "unknown"}
        self.assertEqual(self.result()["status"], "not_verifiable")
        self.assertIn("record_inventory_unverifiable", self.codes())

    def test_new_source_in_scope_requires_review_despite_unchanged_dependencies(self):
        context = self.observed["contexts"]["synthetic-context"]
        context["source_inventory"]["ids"].append("source-new")
        self.observed["sources"]["source-new"] = copy.deepcopy(self.observed["sources"]["source-a"])
        self.observed["sources"]["source-new"]["identity"]["item_id"] = "new-item"
        for conclusion in ("conclusion-a", "conclusion-b"):
            self.assertEqual(self.result(conclusion)["status"], "review_required")
            self.assertIn("inventory_added", self.codes(conclusion))

    def test_removed_inventory_entry_cannot_be_ignored(self):
        self.observed["contexts"]["synthetic-context"]["source_inventory"]["ids"].remove("source-a")
        self.assertIn("inventory_removed", self.codes())
        self.assertNotEqual(self.result()["status"], "candidate_for_reuse")

    def test_new_applicable_rule_requires_review_with_old_source_facts_preserved(self):
        self.observed["contexts"]["synthetic-context"]["rule_inventory"]["ids"].append("new-rule")
        self.observed["rules"]["new-rule"] = {
            "status": "observed", "observed_at": self.observed["observed_at"], "sha256": "d" * 64
        }
        result = self.result()
        self.assertEqual(result["status"], "review_required")
        self.assertEqual(result["affected_dependencies"][0]["id"], "new-rule")
        self.assertEqual(result["affected_dependencies"][0]["impact"], "reassess_action_using_prior_facts")
        self.assertFalse(any(item["kind"] == "source" for item in result["affected_dependencies"]))

    def test_changed_rule_does_not_assert_that_document_facts_changed(self):
        self.observed["rules"]["rule-base"]["sha256"] = "e" * 64
        result = self.result()
        self.assertEqual(self.codes(), {"rule_changed"})
        self.assertEqual(result["affected_dependencies"][0]["impact"], "reassess_action_using_prior_facts")

    def test_incomplete_or_unknown_inventories_block_a_candidate(self):
        for field in ("source_inventory", "rule_inventory", "record_inventory"):
            for invalid in (None, {"complete": False, "ids": []}, {"complete": 1, "ids": []}):
                with self.subTest(field=field, value=invalid):
                    observed = copy.deepcopy(self.observed)
                    observed["contexts"]["synthetic-context"][field] = invalid
                    report = plan_reuse(self.manifest, observed)
                    self.assertTrue(all(item["status"] == "not_verifiable" for item in report["results"]))
        del self.observed["contexts"]["synthetic-context"]["record_inventory"]
        self.assertEqual(self.result()["status"], "not_verifiable")

    def test_unknown_rule_in_inventory_blocks_even_without_direct_reference(self):
        for document in (self.manifest, self.observed):
            document["contexts"]["synthetic-context"]["rule_inventory"]["ids"].append("unread-rule")
            document["rules"]["unread-rule"] = {"status": "unknown"}
        self.assertEqual(self.result()["status"], "not_verifiable")
        self.assertIn("rule_inventory_unverifiable", self.codes())

    def test_each_temporal_dimension_is_part_of_the_exact_scope(self):
        for field, value in (("competence", "2026-11"),
                             ("fact_period", {"from": "2026-09-01", "to": "2026-09-30"}),
                             ("data_cutoff", "2026-12-01T00:00:00Z"),
                             ("recording_period", {"from": "2026-12-01", "to": "2026-12-02"})):
            with self.subTest(field=field):
                observed = copy.deepcopy(self.observed)
                observed["contexts"]["synthetic-context"]["scope"][field] = value
                result = plan_reuse(self.manifest, observed)["results"][0]
                self.assertEqual(result["status"], "review_required")
                self.assertEqual(result["affected_dependencies"][0]["code"], "scope_changed")

    def test_query_method_parameters_and_coverage_are_not_interchangeable(self):
        changes = {
            "query_sha256": "f" * 64,
            "methodology": {"id": "other-method", "sha256": "f" * 64},
            "parameters": {"program_id": "OTHER_SYNTH_PROGRAM"},
            "coverage": {"complete": True, "details": {"records": 1}},
        }
        for field, value in changes.items():
            with self.subTest(field=field):
                observed = copy.deepcopy(self.observed)
                observed["contexts"]["synthetic-context"][field] = value
                self.assertEqual(plan_reuse(self.manifest, observed)["results"][0]["status"], "review_required")

    def test_falsy_or_empty_required_values_are_not_versions_or_hashes(self):
        for catalogue, key, field in (("records", "record-a", "row_version"),
                                      ("sources", "source-a", "sha256"),
                                      ("sources", "source-a", "provider_version")):
            for value in (False, 0, ""):
                with self.subTest(field=field, value=value):
                    observed = copy.deepcopy(self.observed)
                    observed[catalogue][key][field] = value
                    self.assertEqual(plan_reuse(self.manifest, observed)["results"][0]["status"], "not_verifiable")
        self.observed["sources"]["source-a"]["hash_verified"] = 1
        self.assertEqual(self.result()["status"], "not_verifiable")

    def test_unknown_context_values_do_not_become_complete_by_default(self):
        for field, value in (("scope", {}), ("scope", {"competence": ""}),
                             ("parameters", None), ("query_sha256", ""),
                             ("methodology", {}), ("definition_complete", False),
                             ("coverage", {"complete": True, "details": {}})):
            with self.subTest(field=field):
                observed = copy.deepcopy(self.observed)
                observed["contexts"]["synthetic-context"][field] = value
                self.assertEqual(plan_reuse(self.manifest, observed)["results"][0]["status"], "not_verifiable")

    def test_boolean_parameter_is_not_numeric_zero(self):
        self.observed["contexts"]["synthetic-context"]["parameters"]["include_closed"] = 0
        self.assertIn("parameters_changed", self.codes())

    def test_unknown_or_stale_observation_dates_are_not_made_current(self):
        for value in (None, "", "2026-12-08", "2026-12-08T00:00:00", "2026-12-06T00:00:00Z"):
            with self.subTest(value=value):
                observed = copy.deepcopy(self.observed)
                observed["sources"]["source-a"]["observed_at"] = value
                self.assertEqual(plan_reuse(self.manifest, observed)["results"][0]["status"], "not_verifiable")
        self.observed["observed_at"] = None
        self.assertEqual(self.result()["status"], "not_verifiable")

    def test_changes_are_preserved_when_another_dependency_is_unverifiable(self):
        self.observed["sources"]["source-a"]["sha256"] = "c" * 64
        self.observed["rules"]["rule-base"]["status"] = "unknown"
        self.assertEqual(self.result()["status"], "not_verifiable")
        self.assertIn("content_changed", self.codes())
        self.assertIn("observation_unavailable", self.codes())

    def test_ambiguous_structural_input_is_rejected(self):
        self.observed["schema_version"] = True
        with self.assertRaises(ValueError):
            plan_reuse(self.manifest, self.observed)
        with self.assertRaises(ValueError):
            reject_duplicates([("schema_version", 1), ("schema_version", 2)])

    def test_cli_reads_fixture_files_and_emits_only_a_report(self):
        output = io.StringIO()
        with redirect_stdout(output):
            exit_code = main([str(FIXTURES / "manifest.json"), str(FIXTURES / "observed.json")])
        self.assertEqual(exit_code, 0)
        report = json.loads(output.getvalue())
        self.assertEqual(len(report["results"]), 2)
        self.assertIs(report["authorizes_writes"], False)


if __name__ == "__main__":
    unittest.main()
