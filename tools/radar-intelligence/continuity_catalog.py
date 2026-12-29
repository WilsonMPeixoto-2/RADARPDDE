#!/usr/bin/env python3
"""Index curated continuity metadata with Python's standard library only.

Usage (from any directory):
  python3 tools/radar-intelligence/continuity_catalog.py build
  python3 tools/radar-intelligence/continuity_catalog.py --check
  python3 tools/radar-intelligence/continuity_catalog.py search "versões documentos"

Source files are read only. Only build writes the derived JSON index. Search
refuses a stale index and returns references, never paragraphs or table rows.
Opted-in Markdown is searched in memory using the same bytes as the checksums.
Git blob IDs are computed from bytes; Git timestamps are not analysis dates.
Pinned origins are declared metadata: this CLI does not verify commit/path
membership in a repository, even when the declared blob matches local bytes.
"""

from __future__ import annotations

import argparse
from datetime import date
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import tempfile
import unicodedata
from urllib.parse import quote

from criterios import MANIFEST as CRITERIA_MANIFEST, CriterionError, load_catalog, lookup as lookup_criteria


DEFAULT_MANIFEST = "docs/radar-intelligence/continuity-sources.json"
DEFAULT_INDEX = "docs/radar-intelligence/continuity-index.json"
DEFAULT_REPO = Path(__file__).resolve().parents[2]
ORIGIN_VERIFICATION_NOTICE = (
    "Compara somente o blob declarado aos bytes locais; o CLI não verifica a "
    "existência do repositório/commit nem se o caminho pertence ao commit declarado."
)


class CatalogError(ValueError):
    """Invalid source metadata, unsafe paths, or a stale derived index."""


def text_value(value: object, field: str) -> str:
    if not isinstance(value, str) or not value.strip():
        raise CatalogError(f"{field}: texto não vazio obrigatório")
    return value


def string_list(value: object, field: str, *, nonempty: bool = False) -> list[str]:
    if not isinstance(value, list) or (nonempty and not value):
        raise CatalogError(f"{field}: lista obrigatória")
    result = [text_value(item, field) for item in value]
    if len(result) != len(set(result)):
        raise CatalogError(f"{field}: entradas duplicadas")
    return result


def repo_path(repo: Path, value: str) -> Path:
    """Reject traversal and symlinks outside the repository, including outputs."""
    text_value(value, "caminho")
    if ("\\" in value or "\x00" in value or Path(value).is_absolute()
            or any(part in {"", ".", ".."} for part in value.split("/"))):
        raise CatalogError(f"Caminho inválido no repositório: {value}")
    candidate = (repo / value).resolve()
    if not candidate.is_relative_to(repo):
        raise CatalogError(f"Caminho fora do repositório: {value}")
    return candidate


def fingerprints(content: bytes) -> dict[str, str]:
    git_header = f"blob {len(content)}\0".encode("ascii")
    return {
        "sha256": hashlib.sha256(content).hexdigest(),
        "git_blob_sha1": hashlib.sha1(git_header + content).hexdigest(),
    }


def read_bytes(path: Path, label: str) -> bytes:
    try:
        return path.read_bytes()
    except OSError as error:
        raise CatalogError(f"Fonte ausente ou ilegível: {label}") from error


def read_json(content: bytes, label: str) -> dict:
    try:
        value = json.loads(content)
    except (UnicodeDecodeError, json.JSONDecodeError) as error:
        raise CatalogError(f"JSON inválido: {label}") from error
    if not isinstance(value, dict):
        raise CatalogError(f"Objeto JSON obrigatório: {label}")
    return value


def readable_lines(lines: list[str]):
    """Yield line numbers and Markdown outside fenced code and literal HTML.

    Lines touching comments or pre/script/style/textarea blocks are omitted,
    including opening/closing lines. This is not a complete Markdown renderer.
    """
    fence = None
    html_end = None
    html_start = re.compile(r"<!--|<(pre|script|style|textarea)(?=[\s>/]|$)", re.IGNORECASE)
    for line_number, line in enumerate(lines, 1):
        if fence is not None:
            closing = re.fullmatch(r" {0,3}(`{3,}|~{3,})[ \t]*", line)
            if closing:
                value = closing.group(1)
                if value[0] == fence[0] and len(value) >= fence[1]:
                    fence = None
            continue
        if html_end is None:
            opening = re.match(r"^ {0,3}(`{3,}|~{3,})", line)
            if opening:
                value = opening.group(1)
                fence = (value[0], len(value))
                continue
        literal_line = html_end is not None
        offset = 0
        while True:
            if html_end is not None:
                closing = html_end.search(line, offset)
                if closing is None:
                    break
                offset = closing.end()
                html_end = None
            opening = html_start.search(line, offset)
            if opening is None:
                break
            literal_line = True
            tag = opening.group(1)
            html_end = re.compile(r"</" + tag + r"\s*>" if tag else r"-->", re.IGNORECASE)
            offset = opening.end()
        if literal_line:
            continue
        if not line.startswith(("    ", "\t")) and line.strip():
            yield line_number, line


def headings_from(visible: list[tuple[int, str]]) -> list[dict]:
    headings = []
    for line_number, line in visible:
        match = re.match(r"^ {0,3}(#{1,6})\s+(.+?)\s*$", line)
        if match:
            heading = re.sub(r"\s+#+\s*$", "", match.group(2))
            headings.append({"level": len(match.group(1)), "text": heading,
                             "line": line_number})
    return headings


def explicit_dates(source: dict, lines: list[str]) -> list[dict]:
    dates = source.get("declared_dates", [])
    if not isinstance(dates, list):
        raise CatalogError(f"{source['id']}: declared_dates deve ser uma lista")
    result = []
    for declaration in dates:
        if not isinstance(declaration, dict):
            raise CatalogError(f"{source['id']}: declaração de data inválida")
        value = text_value(declaration.get("date"), "declared_dates.date")
        try:
            parsed = date.fromisoformat(value)
        except ValueError as error:
            raise CatalogError(f"{source['id']}: data ISO inválida: {value}") from error
        if parsed.isoformat() != value:
            raise CatalogError(f"{source['id']}: usar data YYYY-MM-DD: {value}")
        marker = text_value(declaration.get("source_marker"), "source_marker")
        matches = [(number, line) for number, line in enumerate(lines, 1)
                   if marker in line]
        if len(matches) != 1:
            raise CatalogError(f"{source['id']}: marcador de data ausente ou ambíguo")
        number, line = matches[0]
        if value not in line and parsed.strftime("%d/%m/%Y") not in line:
            raise CatalogError(f"{source['id']}: data declarada não comprovada na linha")
        result.append({"date": value,
                       "kind": text_value(declaration.get("kind"), "declared_dates.kind"),
                       "label": text_value(declaration.get("label"), "declared_dates.label"),
                       "line": number})
    return result


def pinned_origin(source: dict, current_blob: str) -> dict:
    """Compare declared blob metadata; never verify repository/commit/path membership."""
    origin = source.get("origin")
    if origin is None:
        return {}
    if not isinstance(origin, dict):
        raise CatalogError(f"{source['id']}: origem pinada inválida")
    repository = text_value(origin.get("repository"), "origin.repository")
    if not re.fullmatch(r"[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+", repository):
        raise CatalogError(f"{source['id']}: repositório de origem inválido")
    commit = text_value(origin.get("commit"), "origin.commit")
    blob = text_value(origin.get("git_blob_sha1"), "origin.git_blob_sha1")
    if not re.fullmatch(r"[0-9a-f]{40}", commit) or not re.fullmatch(r"[0-9a-f]{40}", blob):
        raise CatalogError(f"{source['id']}: origem exige commit e blob SHA-1 completos")
    name = text_value(origin.get("path"), "origin.path")
    if ("\\" in name or "\x00" in name or Path(name).is_absolute()
            or any(part in {"", ".", ".."} for part in name.split("/"))):
        raise CatalogError(f"{source['id']}: caminho de origem inválido")
    result = {"repository": repository, "commit": commit, "path": name,
              "git_blob_sha1": blob,
              "url": f"https://github.com/{repository}/blob/{commit}/{quote(name, safe='/')}"}
    if "pull_request" in origin:
        number = origin["pull_request"]
        if type(number) is not int or number <= 0:
            raise CatalogError(f"{source['id']}: número de PR de origem inválido")
        result["pull_request"] = number
    return {"origin": result,
            "origin_verification": "declared_metadata_only",
            "declared_origin_blob_matches_current_bytes": blob == current_blob,
            "origin_verification_notice": ORIGIN_VERIFICATION_NOTICE}


Passages = dict[str, list[tuple[int, str]]]


def build_snapshot(repo: Path, manifest_name: str, *,
                   passages: Passages | None = None) -> tuple[dict, set[Path]]:
    manifest_path = repo_path(repo, manifest_name)
    manifest_bytes = read_bytes(manifest_path, manifest_name)
    manifest = read_json(manifest_bytes, manifest_name)
    if manifest.get("schema_version") != 1:
        raise CatalogError("Versão de manifesto não suportada")
    entries = manifest.get("sources")
    if not isinstance(entries, list) or not entries:
        raise CatalogError("sources: lista não vazia obrigatória")
    always_read = string_list(manifest.get("always_read"), "always_read", nonempty=True)
    sources = []
    ids: set[str] = set()
    paths: set[Path] = set()
    for entry in entries:
        if not isinstance(entry, dict):
            raise CatalogError("Entrada de fonte inválida")
        source_id = text_value(entry.get("id"), "sources.id")
        if not re.fullmatch(r"[a-z][a-z0-9_-]*", source_id):
            raise CatalogError(f"ID de fonte inválido: {source_id}")
        name = text_value(entry.get("path"), f"{source_id}.path")
        path = repo_path(repo, name)
        if source_id in ids or path in paths:
            raise CatalogError(f"Entrada duplicada (ID ou caminho): {source_id}")
        if path.suffix.lower() != ".md":
            raise CatalogError(f"Fonte metodológica deve ser Markdown: {name}")
        ids.add(source_id)
        paths.add(path)
        content = read_bytes(path, name)
        try:
            lines = content.decode("utf-8-sig").splitlines()
        except UnicodeDecodeError as error:
            raise CatalogError(f"Fonte não é UTF-8: {name}") from error
        search_body = entry.get("search_body", False)
        if type(search_body) is not bool:
            raise CatalogError(f"{source_id}: search_body deve ser booleano")
        visible = list(readable_lines(lines))
        if passages is not None and search_body:
            passages[source_id] = visible
        headings = headings_from(visible)
        title = next((heading for heading in headings if heading["level"] == 1), None)
        if title is None:
            raise CatalogError(f"Fonte sem título Markdown de nível 1: {name}")
        revision = fingerprints(content)
        sources.append({
            "id": source_id, "path": name, **revision,
            "search_body": search_body,
            "title": title["text"], "title_line": title["line"],
            "role": text_value(entry.get("role"), f"{source_id}.role"),
            "topics": string_list(entry.get("topics"), f"{source_id}.topics", nonempty=True),
            "authority_refs": string_list(entry.get("authority_refs"),
                                          f"{source_id}.authority_refs"),
            "declared_dates": explicit_dates(entry, lines), "headings": headings,
            **pinned_origin(entry, revision["git_blob_sha1"]),
        })
    references = always_read + [ref for source in sources for ref in source["authority_refs"]]
    unknown = sorted(set(references) - ids)
    if unknown:
        raise CatalogError(f"Ponte de autoridade sem fonte: {', '.join(unknown)}")
    return {
        "schema_version": 1,
        "notice": text_value(manifest.get("notice"), "notice"),
        "scope": text_value(manifest.get("scope"), "scope"),
        "manifest": {"path": manifest_name, **fingerprints(manifest_bytes)},
        "always_read": always_read,
        "sources": sources,
    }, paths | {manifest_path}


def serialized(snapshot: dict) -> bytes:
    return (json.dumps(snapshot, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def output_path(repo: Path, name: str, inputs: set[Path]) -> Path:
    path = repo_path(repo, name)
    if path in inputs or any(path.exists() and path.samefile(item) for item in inputs):
        raise CatalogError("O índice não pode sobrescrever uma fonte ou o manifesto")
    if path.suffix.lower() != ".json":
        raise CatalogError("O índice deve ser um arquivo JSON")
    return path


def require_current(path: Path, snapshot: dict) -> None:
    actual = read_bytes(path, "índice derivado; execute build")
    if actual == serialized(snapshot):
        return
    old = read_json(actual, "índice derivado")
    old_sources = old.get("sources", [])
    if not isinstance(old_sources, list):
        raise CatalogError("Índice inválido; execute build e revise a alteração")
    previous = {source.get("id"): source for source in old_sources if isinstance(source, dict)}
    changed = [source["path"] for source in snapshot["sources"]
               if source["sha256"] != previous.get(source["id"], {}).get("sha256")]
    detail = ", ".join(changed) if changed else "manifesto, caminhos ou metadados"
    raise CatalogError(f"Índice obsoleto ({detail}); execute build e revise a alteração")


def write_index(path: Path, snapshot: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(dir=path.parent, prefix=".continuity-index-",
                                         suffix=".tmp", delete=False) as stream:
            temporary = Path(stream.name)
            stream.write(serialized(snapshot))
        os.replace(temporary, path)
    finally:
        if temporary is not None:
            temporary.unlink(missing_ok=True)


def normalized(value: str) -> str:
    return "".join(char for char in unicodedata.normalize("NFKD", value.casefold())
                   if not unicodedata.combining(char))


def reference(source: dict) -> dict:
    result = {key: source[key] for key in ("id", "path", "title", "title_line", "role",
            "sha256", "git_blob_sha1", "authority_refs", "declared_dates")}
    if "origin" in source:
        result.update({key: source[key] for key in (
            "origin", "origin_verification", "declared_origin_blob_matches_current_bytes",
            "origin_verification_notice")})
    return result


def words(value: str) -> list[str]:
    return re.findall(r"[^\W_]+", normalized(value))


def search(snapshot: dict, query: str, limit: int, *, passages: Passages | None = None) -> dict:
    phrase = words(query)
    if not phrase:
        raise CatalogError("Busca exige pelo menos um termo lexical")
    terms = set(phrase)
    needle = " " + " ".join(phrase) + " "
    weights = {"path": 1, "title": 4, "role": 1, "topics": 3, "headings": 2}
    matches = []
    for source in snapshot["sources"]:
        fields = {"path": source["path"], "title": source["title"],
                  "role": source["role"], "topics": " ".join(source["topics"]),
                  "headings": " ".join(item["text"] for item in source["headings"])}
        tokens = {name: set(words(value)) for name, value in fields.items()}
        missing = terms.difference(*tokens.values())
        # Prefer a phrase on one line over terms scattered through unrelated sections.
        hits = []
        for number, line in (passages or {}).get(source["id"], ()):
            line_words = words(line)
            found = terms.intersection(line_words)
            if not found or not missing.issubset(found):
                continue
            exact = needle in (" " + " ".join(line_words) + " ")
            hits.append((not exact, -len(found), number))
        if missing and not hits:
            continue
        hits.sort()
        score = sum(weights[name] * len(terms & values) for name, values in tokens.items())
        if hits:
            score += 1 if hits[0][0] else 2 * len(terms)
        matches.append({**reference(source), "score": score,
                        "matched_lines": [number for _, _, number in hits[:5]],
                        "matched_headings": [heading for heading in source["headings"]
                                             if terms.intersection(words(heading["text"]))]})
    matches.sort(key=lambda item: (-item["score"], item["id"]))
    matches = matches[:limit]
    by_id = {source["id"]: source for source in snapshot["sources"]}
    queue = list(snapshot["always_read"])
    queue.extend(ref for match in matches for ref in match["authority_refs"])
    seen: set[str] = set()
    authority_context = []
    while queue:
        source_id = queue.pop(0)
        if source_id in seen:
            continue
        seen.add(source_id)
        source = by_id[source_id]
        authority_context.append(reference(source))
        queue.extend(source["authority_refs"])
    return {"query": query, "notice": snapshot["notice"],
            "ranking": "Lexical; não determina autoridade, validade ou data da análise.",
            "authority_context": authority_context, "matches": matches}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--repo", type=Path, default=DEFAULT_REPO)
    parser.add_argument("--manifest", default=DEFAULT_MANIFEST,
                        help="Caminho relativo ao repositório")
    parser.add_argument("--index", default=DEFAULT_INDEX,
                        help="Caminho relativo ao repositório")
    parser.add_argument("--check", action="store_true", help="Equivale ao comando check")
    commands = parser.add_subparsers(dest="command")
    commands.add_parser("build", help="Gerar somente o índice derivado")
    commands.add_parser("check", help="Falhar se fontes ou índice estiverem obsoletos")
    lookup = commands.add_parser("search", help="Buscar referências e regras aplicáveis")
    lookup.add_argument("query")
    lookup.add_argument("--limit", type=int, default=8)
    lookup.add_argument("--tarefa", help="Modalidade para localizar critérios")
    lookup.add_argument("--programa", help="Programa para localizar critérios")
    lookup.add_argument("--data-analise", help="Data de análise AAAA-MM-DD; não competência")
    args = parser.parse_args(argv)
    if args.check and args.command:
        parser.error("Use --check sem subcomando")
    command = "check" if args.check else args.command
    if command is None:
        parser.error("Informe build, check, --check ou search")
    if command == "search" and not 1 <= args.limit <= 100:
        parser.error("--limit deve estar entre 1 e 100")
    try:
        repo = args.repo.resolve(strict=True)
        if not repo.is_dir():
            raise CatalogError("--repo deve apontar para um diretório")
        has_criteria = (repo / CRITERIA_MANIFEST).is_file()
        # Check the referenced passages before returning a criterion; custom legacy
        # catalogs without routing continue to support the original lexical API.
        if has_criteria and command != "search":
            load_catalog(repo)
        passages = {} if command == "search" else None
        snapshot, inputs = build_snapshot(repo, args.manifest, passages=passages)
        if has_criteria:
            inputs.add((repo / CRITERIA_MANIFEST).resolve())
        target = output_path(repo, args.index, inputs)
        if command == "build":
            write_index(target, snapshot)
            result = {"status": "built", "sources": len(snapshot["sources"]),
                      "index": args.index}
        else:
            require_current(target, snapshot)
            if command == "search":
                result = search(snapshot, args.query, args.limit, passages=passages)
                if has_criteria:
                    result["criterios"] = lookup_criteria(args.query, repo=repo,
                        task=args.tarefa, program=args.programa, as_of=args.data_analise, limit=args.limit)
                elif any((args.tarefa, args.programa, args.data_analise)):
                    raise CatalogError("Catálogo de critérios não configurado; confira as fontes")
            else:
                result = {"status": "current", "sources": len(snapshot["sources"]),
                          "index": args.index}
        print(json.dumps(result, ensure_ascii=False, indent=2))
        return 0
    except (CatalogError, CriterionError, OSError, UnicodeError, json.JSONDecodeError) as error:
        print(f"continuity-catalog: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
