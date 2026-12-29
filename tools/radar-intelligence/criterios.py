#!/usr/bin/env python3
"""Curated criterion routing and verifiable source-version bindings.

No criterion is inferred from a lexical score. The manifest identifies source
passages; their bytes and applicability metadata determine a version. This
module is read-only and does not inspect institutional documents or alter
pendências. Dates refer to the decision in force when analysing, not the
financial competence. Historical validity is never inferred from Git dates.
"""
from __future__ import annotations

import argparse
from datetime import date
import hashlib
import json
from pathlib import Path
import re
import sys
import unicodedata

ROOT = Path(__file__).resolve().parents[2]
MANIFEST = "docs/radar-intelligence/criterios-sources.json"
AUTHORITY = {"decisao_proprietario": 100, "procedimento_metodologico": 20}
TASKS = {"consulta", "analise_tecnica", "bonificacao", "reanálise", "comunicacao", "comparacao"}
SOURCE_ROLES = {"decisao", "metodo", "exemplo", "limite", "data"}
NOTICE = (
    "Resultado de localização de critério, não enquadramento automático. "
    "Leia a fonte e sua autoridade, valide aplicabilidade e evidência da unidade. "
    "Decisão expressa prevalece sobre método; caso histórico não constitui norma. "
    "Data da análise não é a competência. Nenhuma gravação ou cobrança autorizada por esta consulta."
)


class CriterionError(ValueError):
    """Invalid criterion catalog, missing reference or unsafe binding."""


def norm(value):
    return " ".join(re.findall(r"[^\W_]+", "".join(c for c in unicodedata.normalize(
        "NFKD", str(value).casefold()) if not unicodedata.combining(c))))


def digest(data):
    return hashlib.sha256(data).hexdigest()


def canonical(value):
    return json.dumps(value, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def require(condition, message):
    if not condition:
        raise CriterionError(message)


def parse_date(value, label):
    if value is None:
        return None
    try:
        parsed = date.fromisoformat(value)
    except (ValueError, TypeError):
        raise CriterionError(f"{label}: data inválida; use AAAA-MM-DD") from None
    require(value == parsed.isoformat(), f"{label}: data ISO completa obrigatória")
    return parsed


def safe_path(repo, path, *, markdown=False):
    require(isinstance(path, str) and not path.startswith("/") and "\\" not in path
            and not any(part in ("..", ".", "") for part in path.split("/")), f"Caminho inválido: {path}")
    resolved = (repo / path).resolve()
    require(resolved.is_relative_to(repo), f"Caminho fora do repositório: {path}")
    if markdown:
        require(path.startswith("docs/auditoria-operacional/") and resolved.suffix == ".md",
                f"Fonte não pertence às regras operacionais: {path}")
    return resolved


def extract(repo, source):
    require(isinstance(source, dict) and set(source) == {"path", "marker", "mode", "role"},
            "Referência de fonte inválida")
    require(source["mode"] in {"line", "section", "heading_intro"}
            and source["role"] in SOURCE_ROLES, "Modo/papel de fonte inválido")
    marker = source["marker"]
    require(isinstance(marker, str) and bool(marker), "Marcador vazio")
    filename = safe_path(repo, source["path"], markdown=True)
    data = filename.read_bytes()
    lines = data.decode("utf-8").splitlines()
    matches = [i for i, line in enumerate(lines) if line.startswith(marker)]
    require(len(matches) == 1,
            f"Marcador ausente ou ambíguo: {source['path']} — {marker}")
    start = matches[0]
    end = start + 1
    if source["mode"] in {"section", "heading_intro"}:
        header = re.match(r"^(#{1,6})\s+", lines[start])
        require(header is not None, f"Marcador não é cabeçalho: {marker}")
        if source["mode"] == "section":
            level = len(header.group(1))
            for i in range(end, len(lines)):
                h = re.match(r"^(#{1,6})\s+", lines[i])
                if h and len(h.group(1)) <= level:
                    break
                end = i + 1
        else:
            while end < len(lines) and not lines[end].strip():
                end += 1
            while end < len(lines) and lines[end].strip():
                end += 1
    while end > start + 1 and not lines[end - 1].strip():
        end -= 1
    passage = "\n".join(lines[start:end]) + "\n"
    return ({**source,
             "line_start": start + 1, "line_end": end,
             "passage_sha256": digest(passage.encode("utf-8")),
             "source_sha256": digest(data)}, passage)


def string_set(values, label, *, allow_empty=False):
    require(isinstance(values, list) and (allow_empty or values), f"{label}: lista obrigatória")
    require(all(isinstance(v, str) and norm(v) for v in values), f"{label}: termos vazios")
    require(len({norm(v) for v in values}) == len(values), f"{label}: entradas duplicadas")
    return values


def load_catalog(repo=ROOT):
    repo = Path(repo).resolve()
    manifest = json.loads(safe_path(repo, MANIFEST).read_text(encoding="utf-8"))
    require(isinstance(manifest, dict) and manifest.get("schema_version") == 1,
            "Versão de catálogo de critérios incompatível")
    require(isinstance(manifest.get("rules"), list) and manifest["rules"], "Catálogo vazio")
    result = []
    for item in manifest["rules"]:
        require(isinstance(item, dict), "Critério inválido")
        required = {"id", "label", "authority", "precedence", "valid_from", "valid_until",
                    "validity_basis", "scope", "aliases", "intent_groups", "sources"}
        require(set(item) == required, "Chaves inesperadas/ausentes na definição de critério")
        rule_id = item["id"]
        require(isinstance(rule_id, str) and re.fullmatch(r"pdde\.[a-z0-9-]+(?:\.[a-z0-9-]+)+", rule_id),
                "ID de critério inválido")
        require(item["authority"] in AUTHORITY and type(item["precedence"]) is int
                and item["precedence"] == AUTHORITY[item["authority"]], f"{rule_id}: autoridade incoerente")
        require(isinstance(item["label"], str) and item["label"].strip()
                and isinstance(item["validity_basis"], str) and item["validity_basis"].strip(),
                f"{rule_id}: descrição e fundamento temporal exigidos")
        begin = parse_date(item["valid_from"], rule_id)
        end = parse_date(item["valid_until"], rule_id)
        require(end is None or begin is not None and begin < end, f"{rule_id}: vigência invertida")
        require(item["authority"] != "decisao_proprietario" or begin is not None,
                f"{rule_id}: decisão requer data de fonte")
        scope = item["scope"]
        require(isinstance(scope, dict) and set(scope) == {"tasks", "programs", "condition"}
                and isinstance(scope["condition"], str) and scope["condition"].strip(),
                f"{rule_id}: escopo incompleto")
        require(set(string_set(scope["tasks"], "tarefas")) <= TASKS, "Tarefa desconhecida")
        string_set(scope["programs"], "programas")
        string_set(item["aliases"], "aliases")
        require(isinstance(item["intent_groups"], list), f"{rule_id}: grupos de intenção inválidos")
        for group in item["intent_groups"]:
            string_set(group, "grupo de intenção")
        require(isinstance(item["sources"], list) and item["sources"], f"{rule_id}: fonte obrigatória")
        refs, passages = [], []
        for source in item["sources"]:
            ref, passage = extract(repo, source)
            refs.append(ref)
            if ref["role"] in {"decisao", "data"}:
                passages.append(passage)
        require(any(ref["role"] == ("decisao" if item["authority"] == "decisao_proprietario" else "metodo")
                    for ref in refs), f"{rule_id}: autoridade sem trecho compatível")
        if begin is not None:
            formatted = begin.strftime("%d/%m/%Y")
            require(any(formatted in p or begin.isoformat() in p for p in passages),
                    f"{rule_id}: vigência inicial sem prova textual")
        # Stable semantic version: source excerpts and applicability, not mutable line numbers
        # or incidental edits elsewhere in a source. Full document SHA remains provenance.
        version_basis = {k: item[k] for k in ("id", "label", "authority", "precedence",
                         "valid_from", "valid_until", "validity_basis", "scope")}
        version_basis["sources"] = [{k: r[k] for k in
            ("path", "marker", "mode", "role", "passage_sha256")} for r in refs]
        result.append({**item, "sources": refs, "version_sha256": digest(canonical(version_basis))})
    # A stable ID may carry several non-overlapping historical revisions.
    for rule_id in {r["id"] for r in result}:
        chain = sorted((r for r in result if r["id"] == rule_id),
                       key=lambda r: r["valid_from"] or "")
        if len(chain) > 1:
            require(all(r["valid_from"] is not None for r in chain),
                    f"{rule_id}: versões sem data não podem concorrer")
            for previous, successor in zip(chain, chain[1:]):
                require(previous["valid_until"] is not None
                        and previous["valid_until"] <= successor["valid_from"],
                        f"{rule_id}: vigências sobrepostas")
    return result


def temporal_status(rule, as_of):
    instant = parse_date(as_of, "data de análise")
    start = parse_date(rule["valid_from"], "vigência inicial")
    end = parse_date(rule["valid_until"], "vigência final")
    if instant is None:
        return "superada_no_catalogo" if end else (
            "atual_sem_data_individual_confirmada" if start is None else "vigente_no_catalogo")
    if start is None:
        return "vigencia_temporal_nao_comprovada"
    if instant < start:
        return "posterior_a_data_consultada"
    if end is not None and instant >= end:
        return "superada_na_data_consultada"
    return "vigente_na_data_consultada"


def scope_status(rule, task, program):
    if task is not None and task not in TASKS:
        raise CriterionError("Modalidade desconhecida")
    scope = rule["scope"]
    if task is not None and task not in scope["tasks"]:
        return "fora_do_escopo"
    if program is not None and "todos" not in scope["programs"]:
        values = {norm(v) for v in scope["programs"]}
        if norm(program) not in values:
            return "fora_do_escopo"
    if task is None or program is None:
        return "escopo_a_confirmar"
    return "compativel_com_recorte_informado"


def intent_score(rule, query):
    needle = f" {norm(query)} "
    tokens = set(needle.split())
    aliases = [a for a in rule["aliases"] if f" {norm(a)} " in needle]
    if aliases:
        return 100 + max(len(norm(a).split()) for a in aliases), aliases
    groups = rule["intent_groups"]
    hits = [[t for t in group if f" {norm(t)} " in needle] for group in groups]
    if groups and all(hits):
        return 30 + sum(len(h) for h in hits), [t for group in hits for t in group]
    return 0, []


def lookup(query, *, repo=ROOT, task=None, program=None, as_of=None, limit=8):
    require(isinstance(query, str) and norm(query), "Consulta vazia")
    require(type(limit) is int and 1 <= limit <= 100, "Limite inválido")
    parse_date(as_of, "data de análise")
    require(task is None or task in TASKS, "Modalidade desconhecida")
    matches = []
    unavailable = []
    for rule in load_catalog(repo):
        score, hits = intent_score(rule, query)
        if not score:
            continue
        temporal = temporal_status(rule, as_of)
        scope = scope_status(rule, task, program)
        entry = {k: v for k, v in rule.items() if k not in {"aliases", "intent_groups"}}
        entry.update({"temporal_status": temporal, "scope_status": scope, "intent_score": score,
                      "matched_terms": hits})
        if scope == "fora_do_escopo" or temporal in {"superada_no_catalogo",
                "posterior_a_data_consultada", "superada_na_data_consultada"}:
            unavailable.append(entry)
        else:
            matches.append(entry)
    # Authority wins among competing references; intent only orders within authority.
    matches.sort(key=lambda r: (-r["precedence"], -r["intent_score"], r["id"]))
    unavailable.sort(key=lambda r: (-r["precedence"], -r["intent_score"], r["id"]))
    return {"query": query, "as_of_analysis_date": as_of, "notice": NOTICE,
            "status": "referencias_localizadas" if matches else "sem_criterio_localizado",
            "criteria": matches[:limit], "unavailable_references": unavailable[:limit]}


def resolve_binding(rule_id, version_sha256, *, task, program, as_of=None, repo=ROOT):
    """Verify an explicit, current/historical rule version for a conclusion.

    Returns provenance and scope/temporal status, not a verdict of applicability.
    A known source with no individual effective date can support current analysis
    after human/contextual validation; it cannot certify historical validity.
    """
    require(isinstance(version_sha256, str) and re.fullmatch(r"[a-f0-9]{64}", version_sha256),
            "Versão SHA-256 de critério obrigatória")
    require(task is not None and isinstance(program, str) and program.strip(),
            "Modalidade e programa são obrigatórios para vínculo")
    matches = [r for r in load_catalog(repo) if r["id"] == rule_id and r["version_sha256"] == version_sha256]
    require(len(matches) == 1, "ID/versão inexistente ou alterada; releia a fonte. Para versão anterior, recupere seu commit.")
    rule = matches[0]
    temporal = temporal_status(rule, as_of)
    scope = scope_status(rule, task, program)
    require(scope == "compativel_com_recorte_informado", "Critério fora do recorte")
    require(temporal in {"vigente_no_catalogo", "atual_sem_data_individual_confirmada",
                        "vigente_na_data_consultada"},
            f"Vigência não comprovada para o recorte: {temporal}")
    return {**{k: v for k, v in rule.items() if k not in {"aliases", "intent_groups"}},
            "temporal_status": temporal, "scope_status": scope, "notice": NOTICE}


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--repo", type=Path, default=ROOT)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("check")
    find = commands.add_parser("buscar")
    find.add_argument("query")
    verify = commands.add_parser("vincular")
    verify.add_argument("rule_id")
    verify.add_argument("version_sha256")
    for cmd in (find, verify):
        cmd.add_argument("--tarefa")
        cmd.add_argument("--programa")
        cmd.add_argument("--data-analise")
    find.add_argument("--limit", type=int, default=8)
    try:
        args = parser.parse_args(argv)
        if args.command == "check":
            rules = load_catalog(args.repo)
            result = {"status": "current", "rules": len(rules), "stable_ids": len({r["id"] for r in rules})}
        elif args.command == "buscar":
            result = lookup(args.query, repo=args.repo, task=args.tarefa,
                            program=args.programa, as_of=args.data_analise, limit=args.limit)
        else:
            result = resolve_binding(args.rule_id, args.version_sha256, repo=args.repo,
                                     task=args.tarefa, program=args.programa, as_of=args.data_analise)
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0
    except (CriterionError, OSError, UnicodeError, json.JSONDecodeError) as error:
        print(f"criterios: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
