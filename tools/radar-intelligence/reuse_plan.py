#!/usr/bin/env python3
"""Compare declarative observations offline; prepare reuse, never approve it."""

import argparse
import json
import re
import sys
from datetime import datetime
from pathlib import Path


SHA256 = re.compile(r"[0-9a-f]{64}\Z")
INSTANT = re.compile(
    r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})\Z"
)
CATALOGUES = ("sources", "rules", "records", "contexts")
METADATA = ("name", "path", "etag", "metadata_version", "provider_version")


def nonempty(value):
    return isinstance(value, str) and bool(value.strip())


def digest(value):
    return isinstance(value, str) and SHA256.fullmatch(value) is not None


def instant(value):
    if not isinstance(value, str) or not INSTANT.fullmatch(value):
        return None
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None


def ids(value):
    return (isinstance(value, list) and all(nonempty(item) for item in value)
            and len(set(value)) == len(value))


def equal(left, right):
    # JSON equality must not conflate False with 0 or True with 1.
    return json.dumps(left, sort_keys=True, allow_nan=False) == json.dumps(
        right, sort_keys=True, allow_nan=False
    )


def known_definition(value):
    """Null/blank mean unknown; explicit numeric zero and booleans retain meaning."""
    if value is None or isinstance(value, str) and not value.strip():
        return False
    if isinstance(value, dict):
        return all(nonempty(key) and known_definition(item) for key, item in value.items())
    if isinstance(value, list):
        return all(known_definition(item) for item in value)
    return True


def validate_document(document, manifest=False):
    if not isinstance(document, dict) or type(document.get("schema_version")) is not int:
        raise ValueError("schema_version deve ser o inteiro 1.")
    if document["schema_version"] != 1:
        raise ValueError("schema_version não suportado.")
    for name in CATALOGUES:
        if not isinstance(document.get(name), dict):
            raise ValueError(f"Catálogo obrigatório inválido: {name}.")
        for key, value in document[name].items():
            if not nonempty(key) or not isinstance(value, dict):
                raise ValueError(f"Entrada inválida no catálogo {name}.")
    if manifest:
        conclusions = document.get("conclusions")
        if not isinstance(conclusions, list) or not conclusions:
            raise ValueError("O manifesto exige ao menos uma conclusão.")
        seen = set()
        for conclusion in conclusions:
            if not isinstance(conclusion, dict) or not nonempty(conclusion.get("id")):
                raise ValueError("Conclusão sem identidade válida.")
            if conclusion["id"] in seen or not nonempty(conclusion.get("context_id")):
                raise ValueError("Conclusão duplicada ou contexto sem identidade.")
            seen.add(conclusion["id"])
            for field in ("source_ids", "rule_ids", "record_ids"):
                if not ids(conclusion.get(field)):
                    raise ValueError(f"Lista de dependências inválida: {field}.")
            if not any(conclusion[field] for field in ("source_ids", "rule_ids", "record_ids")):
                raise ValueError("Conclusão sem dependências explícitas.")


def plan_reuse(manifest, observed):
    """Return deterministic reasons per conclusion, without reading any sources."""
    validate_document(manifest, manifest=True)
    validate_document(observed)
    results = []
    for conclusion in manifest["conclusions"]:
        affected = []
        provenance_updates = []
        rule_ids = set(conclusion["rule_ids"])
        record_ids = set(conclusion["record_ids"])

        def issue(kind, key, code, reason, unverifiable=False, impact=None):
            entry = {
                "kind": kind, "id": key, "code": code,
                "status": "not_verifiable" if unverifiable else "review_required",
                "reason": reason,
            }
            if impact:
                entry["impact"] = impact
            if entry not in affected:
                affected.append(entry)

        def dates(kind, key, before, after):
            valid = True
            for label, document, value in (("manifest", manifest, before),
                                           ("observed", observed, after)):
                moment = instant(value.get("observed_at"))
                end = instant(document.get("observed_at"))
                if moment is None or end is None or moment > end:
                    issue(kind, key, "observation_unknown",
                          f"Data de observação ausente, inválida ou incoerente em {label}.", True)
                    valid = False
            old_time, new_time = instant(before.get("observed_at")), instant(after.get("observed_at"))
            baseline_end = instant(manifest.get("observed_at"))
            if new_time is not None and (
                old_time is not None and new_time < old_time
                or baseline_end is not None and new_time < baseline_end
            ):
                issue(kind, key, "observation_older", "A observação precede a referência anterior.", True)
                valid = False
            return valid

        def pair(catalogue, key, kind):
            before, after = manifest[catalogue].get(key), observed[catalogue].get(key)
            if before is None or after is None:
                issue(kind, key, "observation_missing", "Dependência sem observação comparável.", True)
                return None
            if before.get("status") != "observed" or after.get("status") != "observed":
                issue(kind, key, "observation_unavailable",
                      "Dependência desconhecida, inacessível ou não observada.", True)
                return None
            dates(kind, key, before, after)
            return before, after

        old_end, new_end = instant(manifest.get("observed_at")), instant(observed.get("observed_at"))
        if old_end is None or new_end is None or new_end < old_end:
            issue("observation", "snapshot", "observation_unknown",
                  "Corte da observação ausente, inválido ou anterior ao manifesto.", True)

        context_id = conclusion["context_id"]
        contexts = pair("contexts", context_id, "context")
        if contexts:
            before, after = contexts
            if not all(item.get("definition_complete") is True for item in contexts):
                issue("context", context_id, "definition_unknown",
                      "A definição de escopo, parâmetros, consulta e metodologia não está completa.", True)
            for field in ("scope", "parameters"):
                # An explicitly empty parameter object is legitimate; omission is not.
                good = all(isinstance(item.get(field), dict) and known_definition(item[field]) for item in contexts)
                if field == "scope":
                    good = good and all(item[field] for item in contexts)
                if not good:
                    issue("context", context_id, f"{field}_unknown",
                          f"{field} precisa ser explícito e estruturalmente completo.", True)
                elif not equal(before[field], after[field]):
                    issue("context", context_id, f"{field}_changed", f"{field} mudou.")
            for field in ("query_sha256", "methodology"):
                good = all(digest(item.get(field)) if field == "query_sha256" else (
                    isinstance(item.get(field), dict)
                    and nonempty(item[field].get("id")) and digest(item[field].get("sha256"))
                ) for item in contexts)
                if not good:
                    issue("context", context_id, f"{field}_unknown",
                          f"Identidade/hash de {field} ausente ou inválido.", True)
                elif not equal(before[field], after[field]):
                    issue("context", context_id, f"{field}_changed", f"{field} mudou.")
            coverage = [item.get("coverage") for item in contexts]
            if not all(isinstance(item, dict) and item.get("complete") is True
                       and isinstance(item.get("details"), dict) and item["details"]
                       and known_definition(item["details"]) for item in coverage):
                issue("coverage", context_id, "coverage_unknown",
                      "Cobertura precisa ser conhecida, detalhada e completa.", True)
            elif not equal(*coverage):
                issue("coverage", context_id, "coverage_changed", "O recorte de cobertura mudou.")
            for kind, dependency_field in (("source", "source_ids"), ("rule", "rule_ids"),
                                           ("record", "record_ids")):
                inventory_name = f"{kind}_inventory"
                inventories = [item.get(inventory_name) for item in contexts]
                good = all(isinstance(item, dict) and item.get("complete") is True
                           and ids(item.get("ids")) for item in inventories)
                if not good:
                    issue(inventory_name, context_id, "inventory_unknown",
                          "Inventário ausente, incompleto ou desconhecido; novidade não pode ser descartada.", True)
                    continue
                old_ids, new_ids = (set(item["ids"]) for item in inventories)
                if not set(conclusion[dependency_field]) <= old_ids:
                    issue(inventory_name, context_id, "inventory_inconsistent",
                          "Dependências não constam do inventário anterior do escopo.", True)
                for key in sorted(new_ids - old_ids):
                    issue(inventory_name, key, "inventory_added", "Novo item no inventário do escopo.",
                          impact={"rule": "reassess_action_using_prior_facts", "source": "inspect_new_source",
                                  "record": "reassess_record_scope"}[kind])
                for key in sorted(old_ids - new_ids):
                    issue(inventory_name, key, "inventory_removed", "Item deixou o inventário do escopo.")
                # Applicable rules and relevant record sets support conclusions even
                # without direct IDs (for example, an aggregate or a negative result).
                if kind in ("rule", "record"):
                    (rule_ids if kind == "rule" else record_ids).update(old_ids & new_ids)
                    for key in sorted(old_ids | new_ids):
                        for label, document, selected in (("manifest", manifest, old_ids),
                                                           ("observed", observed, new_ids)):
                            if key not in selected:
                                continue
                            item = document[f"{kind}s"].get(key, {})
                            known = (digest(item.get("sha256")) if kind == "rule" else
                                     nonempty(item.get("table")) and nonempty(item.get("id"))
                                     and type(item.get("row_version")) is int and item["row_version"] > 0)
                            moment, end = instant(item.get("observed_at")), instant(document.get("observed_at"))
                            if (item.get("status") != "observed" or not known
                                    or moment is None or end is None or moment > end
                                    or label == "observed" and old_end is not None and moment < old_end):
                                issue(kind, key, f"{kind}_inventory_unverifiable",
                                      f"Item do inventário sem conteúdo/versão/observação verificável em {label}.", True)

        for key in conclusion["source_ids"]:
            values = pair("sources", key, "source")
            if values is None:
                continue
            before, after = values
            identities = [item.get("identity") for item in values]
            if not all(isinstance(item, dict) and set(item) == {"provider", "container_id", "item_id"}
                       and all(nonempty(value) for value in item.values()) for item in identities):
                issue("source", key, "identity_unknown", "Identidade de origem incompleta ou inválida.", True)
            elif not equal(*identities):
                issue("source", key, "identity_changed",
                      "A identidade de origem mudou; bytes iguais não fundem documentos distintos.")
            if not all(digest(item.get("sha256")) and item.get("hash_verified") is True for item in values):
                issue("source", key, "content_unverifiable", "SHA-256 dos bytes não foi informado e verificado.", True)
            elif before["sha256"] != after["sha256"]:
                issue("source", key, "content_changed", "Os bytes da fonte mudaram.", impact="recheck_source_facts")
            for item in values:
                version = item.get("provider_version")
                if version is not None and not nonempty(version):
                    issue("source", key, "provider_version_invalid",
                          "provider_version deve ser string não vazia ou null quando não oferecida.", True)
            changes = {field: {"before": before.get(field), "observed": after.get(field)}
                       for field in METADATA if not equal(before.get(field), after.get(field))}
            if changes:
                provenance_updates.append({"source_id": key, "changes": changes})

        for key in sorted(rule_ids):
            values = pair("rules", key, "rule")
            if values is None:
                continue
            before, after = values
            if not all(digest(item.get("sha256")) for item in values):
                issue("rule", key, "rule_unverifiable", "Hash da regra/metodologia não verificável.", True)
            elif before["sha256"] != after["sha256"]:
                issue("rule", key, "rule_changed", "A regra aplicável mudou.",
                      impact="reassess_action_using_prior_facts")

        for key in sorted(record_ids):
            values = pair("records", key, "record")
            if values is None:
                continue
            before, after = values
            if not all(nonempty(item.get("table")) and nonempty(item.get("id")) for item in values):
                issue("record", key, "record_identity_unknown", "Tabela/ID do registro não verificável.", True)
            elif any(before[field] != after[field] for field in ("table", "id")):
                issue("record", key, "record_identity_changed", "O registro observado tem outra identidade.")
            if not all(type(item.get("row_version")) is int and item["row_version"] > 0 for item in values):
                issue("record", key, "record_version_unknown", "row_version deve ser inteiro positivo; bool/zero são inválidos.", True)
            elif before["row_version"] != after["row_version"]:
                issue("record", key, "record_changed", "A versão do registro mudou; revisão conservadora necessária.",
                      impact="refresh_canonical_record")

        status = "candidate_for_reuse"
        if affected:
            status = ("not_verifiable" if any(item["status"] == "not_verifiable" for item in affected)
                      else "review_required")
        results.append({"conclusion_id": conclusion["id"], "status": status,
                        "observed_at": observed.get("observed_at"),
                        "affected_dependencies": affected, "provenance_updates": provenance_updates})
    return {"schema_version": 1, "purpose": "offline_reuse_preparation", "authorizes_writes": False,
            "manifest_observed_at": manifest.get("observed_at"),
            "observed_at": observed.get("observed_at"), "results": results}


def reject_duplicates(pairs):
    value = {}
    for key, item in pairs:
        if key in value:
            raise ValueError("JSON com chave duplicada.")
        value[key] = item
    return value


def read_json(path):
    def reject_constant(_value):
        raise ValueError("JSON com número não finito.")
    return json.loads(Path(path).read_text(encoding="utf-8"), object_pairs_hook=reject_duplicates,
                      parse_constant=reject_constant)


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", help="Manifesto anterior, JSON UTF-8")
    parser.add_argument("observed", help="Observações atuais declaradas, JSON UTF-8")
    args = parser.parse_args(argv)
    try:
        report = plan_reuse(read_json(args.manifest), read_json(args.observed))
    except (OSError, UnicodeError, ValueError) as error:
        print(json.dumps({"error": "invalid_input", "message": str(error)}, ensure_ascii=False), file=sys.stderr)
        return 2
    print(json.dumps(report, ensure_ascii=False, indent=2, allow_nan=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
