"""Bounded, synthetic-only proof of DuckDB tooling; no remote data access."""

from __future__ import annotations

import csv
import hashlib
import json
import platform
import sys
import tempfile
from datetime import datetime, timezone
from decimal import Decimal
from pathlib import Path

import duckdb


ROOT = Path(__file__).resolve().parent
DATA = ROOT / "synthetic-data"
OUTPUT = ROOT / "results"

QUERY = """
WITH ranked_documents AS (
    SELECT *, ROW_NUMBER() OVER (
        PARTITION BY drive_id, item_id
        ORDER BY version_sequence DESC
    ) AS version_rank
    FROM document_versions
), latest_documents AS (
    SELECT * FROM ranked_documents WHERE version_rank = 1
), documents_by_expense AS (
    SELECT expense_id, COUNT(*) AS document_count
    FROM latest_documents GROUP BY expense_id
), pendencies_by_expense AS (
    SELECT expense_id, COUNT(*) FILTER (WHERE status = 'open') AS open_count
    FROM pendencies GROUP BY expense_id
)
SELECT e.school_id, s.name AS school_name, e.competence, e.program,
       COUNT(*) AS expense_count, SUM(e.amount) AS total_amount,
       SUM(COALESCE(d.document_count, 0)) AS document_count,
       SUM(COALESCE(p.open_count, 0)) AS open_pendency_count,
       COUNT(*) FILTER (WHERE s.school_id IS NULL) AS missing_school_count
FROM expenses e
LEFT JOIN schools s USING (school_id)
LEFT JOIN documents_by_expense d USING (expense_id)
LEFT JOIN pendencies_by_expense p USING (expense_id)
GROUP BY e.school_id, s.name, e.competence, e.program
ORDER BY e.school_id, e.competence, e.program
"""


def sha256(content: bytes) -> str:
    return hashlib.sha256(content).hexdigest()


def sql_string_literal(value: str) -> str:
    """Escape a file path as a standard SQL string literal."""
    return "'" + value.replace("'", "''") + "'"


def write_csv(name: str, header: list[str], rows: list[tuple]) -> Path:
    path = DATA / name
    with path.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream, lineterminator="\n")
        writer.writerow(header)
        writer.writerows(rows)
    return path


def json_default(value):
    if isinstance(value, Decimal):
        return str(value)
    raise TypeError(type(value).__name__)


def save_json(path: Path, value) -> None:
    path.write_text(
        json.dumps(value, ensure_ascii=False, indent=2, default=json_default) + "\n",
        encoding="utf-8",
    )


def require(condition: bool, label: str, checks: list[dict]) -> None:
    if not condition:
        raise AssertionError(label)
    checks.append({"name": label, "status": "passed"})


def main() -> None:
    DATA.mkdir(exist_ok=True)
    OUTPUT.mkdir(exist_ok=True)
    checks: list[dict] = []
    require(sys.version_info[:2] == (3, 12), "Python 3.12 runtime", checks)
    require(duckdb.__version__ == "2.0.1", "DuckDB exact version 2.0.1", checks)
    query_path = OUTPUT / "query.sql"
    query_path.write_bytes((QUERY.strip() + "\n").encode("utf-8"))
    executed_query = query_path.read_text(encoding="utf-8")

    expenses = [
        ("e001", "0001", "2026-11", "BASE", "100.10"),
        ("e002", "0001", "2026-11", "BASE", "0.20"),
        ("e003", "0002", "2026-11", "BASE", "99999999.99"),
        ("e004", "0001", "2026-12", "CONEX", "45.67"),
        ("e005", "0002", "2026-12", "CONEX", "12.34"),
        ("e006", "9999", "2026-12", "BASE", "1.23"),
    ]
    schools = [("0001", "Escola Sintética A"), ("0002", "Escola Sintética B")]
    pendencies = [
        ("p001", "e001", "open"),
        ("p002", "e001", "open"),
        ("p003", "e002", "resolved"),
        ("p004", "e004", "open"),
    ]
    # The sequence is synthetic ordering metadata, not a Graph version-ID parser.
    document_specs = [
        ("drive-synthetic-A", "item-synthetic-001", "1.0", 1, "e001", b"Synthetic document A, first revision.\n"),
        ("drive-synthetic-A", "item-synthetic-001", "2.0", 2, "e001", b"Synthetic document A, corrected revision.\n"),
        ("drive-synthetic-A", "item-synthetic-002", "1.0", 1, "e001", b"Synthetic document A, corrected revision.\n"),
        ("drive-synthetic-A", "item-synthetic-003", "1.0", 1, "e002", b"Synthetic document B.\n"),
        ("drive-synthetic-A", "item-synthetic-004", "1.0", 1, "e003", b"Synthetic document C.\n"),
    ]
    document_rows = []
    manifest = []
    for drive_id, item_id, version_id, sequence, expense_id, content in document_specs:
        filename = f"{item_id}-v{sequence}.txt"
        (DATA / filename).write_bytes(content)
        digest = sha256(content)
        document_rows.append((drive_id, item_id, version_id, sequence, expense_id, digest))
        manifest.append({
            "origin": f"synthetic://{drive_id}/{item_id}/versions/{version_id}",
            "drive_id": drive_id,
            "item_id": item_id,
            "version_id": version_id,
            "version_sequence": sequence,
            "expense_id": expense_id,
            "path": f"synthetic-data/{filename}",
            "size_bytes": len(content),
            "sha256": digest,
            "fixture_source": "generated-public-synthetic-data",
        })
    save_json(DATA / "document-manifest.json", manifest)

    csv_paths = {
        "schools": write_csv("schools.csv", ["school_id", "name"], schools),
        "expenses": write_csv("expenses.csv", ["expense_id", "school_id", "competence", "program", "amount"], expenses),
        "pendencies": write_csv("pendencies.csv", ["pendency_id", "expense_id", "status"], pendencies),
        "document_versions": write_csv("document_versions.csv", ["drive_id", "item_id", "version_id", "version_sequence", "expense_id", "sha256"], document_rows),
    }
    schema = {
        "schools": "school_id VARCHAR PRIMARY KEY, name VARCHAR",
        "expenses": "expense_id VARCHAR PRIMARY KEY, school_id VARCHAR, competence VARCHAR, program VARCHAR, amount DECIMAL(18,2)",
        "pendencies": "pendency_id VARCHAR PRIMARY KEY, expense_id VARCHAR, status VARCHAR",
        "document_versions": "drive_id VARCHAR, item_id VARCHAR, version_id VARCHAR, version_sequence INTEGER, expense_id VARCHAR, sha256 VARCHAR",
    }
    with duckdb.connect(":memory:") as connection, tempfile.TemporaryDirectory(prefix="radar-duckdb-proof-") as temporary:
        for name, declaration in schema.items():
            connection.execute(f"CREATE TABLE {name} ({declaration})")
            connection.execute(f"COPY {name} FROM {sql_string_literal(csv_paths[name].as_posix())} (HEADER, DELIMITER ',')")

        result = connection.execute(executed_query).fetchall()
        columns = [column[0] for column in connection.description]
        # Independent, explicit expected result for this small synthetic fixture.
        expected = [
            ("0001", "Escola Sintética A", "2026-11", "BASE", 2, Decimal("100.30"), 3, 2, 0),
            ("0001", "Escola Sintética A", "2026-12", "CONEX", 1, Decimal("45.67"), 0, 1, 0),
            ("0002", "Escola Sintética B", "2026-11", "BASE", 1, Decimal("99999999.99"), 1, 0, 0),
            ("0002", "Escola Sintética B", "2026-12", "CONEX", 1, Decimal("12.34"), 0, 0, 0),
            ("9999", None, "2026-12", "BASE", 1, Decimal("1.23"), 0, 0, 1),
        ]
        require(result == expected, "CTE, joins, latest-version window and grouped DECIMAL match reference", checks)
        total = sum((row[5] for row in result), Decimal("0.00"))
        require(total == Decimal("100000159.53"), "Exact monetary total without join multiplication", checks)
        require(sum(row[8] for row in result) == 1, "Orphan school remains visible", checks)
        require(connection.execute("SELECT school_id FROM expenses WHERE expense_id='e001'").fetchone()[0] == "0001", "Leading-zero identifiers preserved", checks)

        latest = connection.execute("""
            SELECT drive_id, item_id, version_id, sha256 FROM document_versions
            QUALIFY ROW_NUMBER() OVER (
                PARTITION BY drive_id, item_id ORDER BY version_sequence DESC
            ) = 1
            ORDER BY drive_id, item_id
        """).fetchall()
        require(len(latest) == 4 and latest[0][2] == "2.0", "One current synthetic version per stable document identity", checks)

        parquet_path = Path(temporary) / "expenses.parquet"
        parquet_literal = sql_string_literal(parquet_path.as_posix())
        connection.execute(f"COPY expenses TO {parquet_literal} (FORMAT PARQUET)")
        connection.execute(f"CREATE VIEW expenses_parquet AS SELECT * FROM read_parquet({parquet_literal})")
        parquet_rows = connection.execute(executed_query.replace("FROM expenses e", "FROM expenses_parquet e")).fetchall()
        csv_schema = [(row[0], row[1]) for row in connection.execute("DESCRIBE expenses").fetchall()]
        parquet_schema = [(row[0], row[1]) for row in connection.execute("DESCRIBE expenses_parquet").fetchall()]
        require(csv_schema == parquet_schema and dict(parquet_schema)["amount"] == "DECIMAL(18,2)", "CSV and Parquet schemas retain VARCHAR IDs and DECIMAL amounts", checks)
        require(parquet_rows == expected, "Parquet query equals independent reference and CSV query", checks)

        for item in manifest:
            content = (ROOT / item["path"]).read_bytes()
            require(sha256(content) == item["sha256"], f"Manifest bytes verified: {item['item_id']} version {item['version_id']}", checks)
        old, current, duplicate = manifest[:3]
        require((old["drive_id"], old["item_id"]) == (current["drive_id"], current["item_id"]) and old["sha256"] != current["sha256"], "Changed revision keeps identity and changes content hash", checks)
        require(current["item_id"] != duplicate["item_id"] and current["sha256"] == duplicate["sha256"], "Identical content across distinct IDs remains distinguishable", checks)
        altered = Path(temporary) / "altered-copy.txt"
        altered.write_bytes((ROOT / current["path"]).read_bytes() + b"Synthetic change after manifest.\n")
        require(sha256(altered.read_bytes()) != current["sha256"], "Content changed after manifest is detected", checks)

        output_rows = [dict(zip(columns, row)) for row in result]
        proof = {
            "status": "passed",
            "executed_at_utc": datetime.now(timezone.utc).isoformat(),
            "python": platform.python_version(),
            "python_executable": sys.executable,
            "platform": platform.platform(),
            "duckdb": duckdb.__version__,
            "duckdb_engine": connection.execute("SELECT version()").fetchone()[0],
            "data_scope": "entirely synthetic, publicly shareable fixtures",
            "checks_passed": len(checks),
            "checks": checks,
            "rows": {"schools": len(schools), "expenses": len(expenses), "pendencies": len(pendencies), "document_versions": len(document_specs), "latest_documents": len(latest)},
            "amount_total": total,
            "schema": {"csv_typed_table": csv_schema, "parquet": parquet_schema},
            "parquet_bytes": parquet_path.stat().st_size,
            "parquet_sha256": sha256(parquet_path.read_bytes()),
            "query_file": "results/query.sql",
            "query_sha256": sha256(query_path.read_bytes()),
            "source_manifest_sha256": sha256((DATA / "document-manifest.json").read_bytes()),
            "outputs": output_rows,
            "limits": [
                "No Radar Intelligence source repository or actual runtime has been identified by this pilot.",
                "No actual SharePoint, OneDrive, Supabase or institutional documents were accessed.",
                "Version sequences and provenance IDs are synthetic; no Microsoft Graph behavior was certified.",
                "No PDF extraction, product module, deployment, database write, or production integration.",
                "No performance or large-data benchmark; this is a bounded correctness and packaging proof.",
                "Only DuckDB was installed in an isolated venv; no pandas, Polars, PyArrow or SQLGlot was added.",
            ],
        }
        save_json(OUTPUT / "proof.json", proof)
        save_json(OUTPUT / "query-results.json", output_rows)
        print(json.dumps({"status": proof["status"], "python": proof["python"], "duckdb": proof["duckdb"], "checks_passed": len(checks), "amount_total": total, "result_groups": len(result), "parquet_schema_matches": True}, default=json_default))


if __name__ == "__main__":
    main()
