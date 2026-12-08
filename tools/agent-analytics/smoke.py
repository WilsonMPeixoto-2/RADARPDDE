#!/usr/bin/env python3
"""Synthetic PDF/XLSX/decimal-ledger compatibility checks; no institutional I/O."""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
from decimal import Decimal
import hashlib
import importlib.metadata as metadata
import json
from pathlib import Path
import platform
import re
import shutil
import subprocess
import sys
import xml.etree.ElementTree as ET
import zipfile

PROFILE = Path(__file__).resolve().parent


def digest(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def require(condition: bool, label: str, checks: list[str]) -> None:
    if not condition:
        raise AssertionError(label)
    checks.append(label)


def probe_pdf(folder: Path) -> dict:
    import pymupdf

    folder.mkdir(parents=True, exist_ok=True)
    source = folder / "synthetic-source.pdf"
    document = pymupdf.open()
    pages = [
        "SYNTHETIC ONLY - SYN-001 - 2026-11\nInvoice SYN-NF-001\nAmount R$ 1.234,56\nIssue date 2026-11-02",
        "SYNTHETIC ONLY - bank evidence\nTX-SYN-001 R$ 400,00\nTX-SYN-002 R$ 834,56\nVisual signature example; no cryptographic signature.",
    ]
    for text in pages:
        page = document.new_page(width=595, height=842)
        page.insert_text((50, 70), text, fontsize=12)
    document.save(source)
    document.close()
    before = digest(source)
    checks: list[str] = []
    with pymupdf.open(source) as original:
        require(len(original) == 2, "pdf_page_count", checks)
        extracted = [page.get_text("text") for page in original]
        require("SYN-NF-001" in extracted[0], "pdf_page_one_locator", checks)
        require("1.234,56" in extracted[0], "pdf_decimal_text_preserved", checks)
        require("TX-SYN-002" in extracted[1] and "TX-SYN-002" not in extracted[0], "pdf_page_two_locator", checks)
        pixmap = original[1].get_pixmap(matrix=pymupdf.Matrix(1, 1), alpha=False)
        render = folder / "synthetic-page-2.png"
        pixmap.save(render)
        require(render.read_bytes().startswith(b"\x89PNG\r\n\x1a\n") and min(pixmap.samples) < 128,
                "pdf_render_contains_content", checks)
    require(digest(source) == before, "pdf_original_bytes_preserved", checks)
    return {"checks": checks, "source_sha256": before, "page_count": 2,
            "source": source.name, "render": render.name, "render_sha256": digest(render),
            "signature_validation_performed": False, "ocr_performed": False}


def probe_xlsx(folder: Path) -> dict:
    import openpyxl
    import xlsxwriter

    folder.mkdir(parents=True, exist_ok=True)
    source = folder / "synthetic-source.xlsx"
    builder = folder / "synthetic-cache-builder.xlsx"
    with xlsxwriter.Workbook(builder, {"strings_to_formulas": False, "strings_to_urls": False}) as book:
        book.set_properties({"title": "Synthetic agent compatibility fixture", "created": datetime(2026, 1, 1)})
        sheet = book.add_worksheet("Itens")
        sheet.write_row("A1", ["Item", "Reference", "Quantity", "Unit", "Total"])
        rows = [("SYN-ITEM-1", "000123456789012345", 2, "50.25", "100.50"),
                ("SYN-ITEM-2", "000123456789012346", 3, "1.11", "3.33")]
        for row, (item, reference, quantity, unit, total) in enumerate(rows, start=1):
            sheet.write_string(row, 0, item)
            sheet.write_string(row, 1, reference)
            sheet.write_number(row, 2, quantity)
            sheet.write_number(row, 3, float(unit))
            sheet.write_formula(row, 4, f"=C{row + 1}*D{row + 1}", None, float(total))
        sheet.write_formula("E4", "=SUM(E2:E3)", None, 103.83)
        controls = book.add_worksheet("Controles")
        controls.write_string("A1", "<r>abc</r>")
        controls.write_string("A2", "=1+1")
        controls.write_string("A3", "Competência sintética & revisão")
        # Deliberately stale cache: a reader must distinguish it from recalculation.
        controls.write_formula("B1", "=SUM(Itens!E2:E3)", None, 999.00)
        controls.merge_range("C3:D3", "Merged header")
        memory = book.add_worksheet("Memoria")
        memory.hide()
        memory.write_formula("A1", "=Itens!E4", None, 103.83)
        for cell in ("B1", "C1", "D1"):
            memory.write_formula(cell, "=1-1", None, 0)
    # Construct a synthetic source with three distinct OOXML cache states.
    # Only this fixture-construction step writes XML; original readings below are read-only.
    ns = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    with zipfile.ZipFile(builder) as staged, zipfile.ZipFile(source, "w", zipfile.ZIP_DEFLATED) as original:
        for entry in staged.infolist():
            content = staged.read(entry.filename)
            if entry.filename == "xl/worksheets/sheet3.xml":
                root = ET.fromstring(content)
                absent = root.find(".//s:c[@r='B1']", ns)
                absent.remove(absent.find("s:v", ns))
                root.find(".//s:c[@r='C1']/s:v", ns).text = None
                content = ET.tostring(root, encoding="utf-8", xml_declaration=True)
            original.writestr(entry, content)
    builder.unlink()
    before = digest(source)
    checks: list[str] = []
    formulas = openpyxl.load_workbook(source, data_only=False)
    cached = openpyxl.load_workbook(source, data_only=True)
    try:
        require(formulas["Itens"]["E4"].value == "=SUM(E2:E3)", "xlsx_formula_read_separately", checks)
        observed = Decimal(str(cached["Itens"]["E4"].value)).quantize(Decimal("0.01"))
        known_total = sum((Decimal(quantity) * Decimal(unit) for _, _, quantity, unit, _ in rows), Decimal(0))
        require(observed == known_total == Decimal("103.83"), "xlsx_cached_value_and_independent_decimal_control", checks)
        require(cached["Controles"]["B1"].value == 999 and Decimal(str(cached["Controles"]["B1"].value)) != known_total,
                "xlsx_stale_cache_detected_without_recalculation", checks)
        require(formulas["Controles"]["A1"].value == "<r>abc</r>", "xlsx_xml_looking_text_round_trip", checks)
        require(formulas["Controles"]["A2"].value == "=1+1" and formulas["Controles"]["A2"].data_type == "s",
                "xlsx_untrusted_formula_like_text_stays_text", checks)
        require(formulas["Itens"]["B2"].value == "000123456789012345", "xlsx_long_identifier_and_leading_zeros", checks)
        require(formulas["Controles"]["A3"].value == "Competência sintética & revisão", "xlsx_unicode_text_round_trip", checks)
        require("C3:D3" in str(formulas["Controles"].merged_cells), "xlsx_merged_cell_reference", checks)
        require(formulas["Memoria"].sheet_state == "hidden"
                and formulas["Memoria"]["A1"].value == "=Itens!E4"
                and Decimal(str(cached["Memoria"]["A1"].value)) == known_total,
                "xlsx_hidden_memory_sheet_formula_and_cache_read", checks)
        with zipfile.ZipFile(source) as archive:
            memory_xml = ET.fromstring(archive.read("xl/worksheets/sheet3.xml"))
        cache_states = {}
        for cell in ("B1", "C1", "D1"):
            value = memory_xml.find(f".//s:c[@r='{cell}']/s:v", ns)
            state = "absent" if value is None else "empty" if value.text is None else "numeric_zero"
            cache_states[cell] = {"ooxml_cache": state, "data_only": cached["Memoria"][cell].value,
                                  "formula": formulas["Memoria"][cell].value}
        require([cache_states[cell]["ooxml_cache"] for cell in ("B1", "C1", "D1")]
                == ["absent", "empty", "numeric_zero"]
                and [cache_states[cell]["data_only"] for cell in ("B1", "C1", "D1")] == [None, None, 0],
                "xlsx_absent_empty_and_zero_cache_not_coalesced", checks)
        require(all(cache_states[cell]["formula"] == "=1-1" for cell in ("B1", "C1", "D1"))
                and formulas["Memoria"]["E1"].value is None,
                "xlsx_missing_formula_cache_distinguished_from_blank_cell", checks)
    finally:
        formulas.close()
        cached.close()
    with zipfile.ZipFile(source) as archive:
        for name in archive.namelist():
            if name.endswith((".xml", ".rels")):
                ET.fromstring(archive.read(name))
    checks.append("xlsx_ooxml_well_formed")
    require(digest(source) == before, "xlsx_original_bytes_preserved", checks)
    return {"checks": checks, "source": source.name, "source_sha256": before,
            "formula": "=SUM(E2:E3)", "stored_value": str(observed),
            "independent_control": str(known_total), "stale_cache_fixture": "999.00",
            "hidden_sheet": "Memoria", "cache_states": cache_states,
            "formula_recalculation_performed": False, "original_resaved": False}


def probe_ledger(source_sha256: str) -> dict:
    import duckdb

    checks: list[str] = []
    db = duckdb.connect(":memory:", config={"enable_external_access": False,
        "autoload_known_extensions": False, "autoinstall_known_extensions": False})
    try:
        db.execute("CREATE TABLE invoices(invoice_id VARCHAR PRIMARY KEY, school_id VARCHAR, amount DECIMAL(18,2))")
        db.executemany("INSERT INTO invoices VALUES (?,?,?)", [
            ("SYN-I1", "SYN-S1", Decimal("100.10")),
            ("SYN-I2", "SYN-S1", Decimal("49.90")),
            ("SYN-I3", "SYN-S2", Decimal("200.00"))])
        db.execute("CREATE TABLE bank(tx_id VARCHAR PRIMARY KEY, invoice_id VARCHAR, kind VARCHAR, amount DECIMAL(18,2))")
        db.executemany("INSERT INTO bank VALUES (?,?,?,?)", [
            ("SYN-T1", "SYN-I1", "debit", Decimal("50.05")),
            ("SYN-T2", "SYN-I1", "debit", Decimal("50.05")),
            ("SYN-T3", "SYN-I2", "debit", Decimal("49.90")),
            ("SYN-T4", None, "debit", Decimal("20.00")),
            ("SYN-T5", None, "reversal", Decimal("-20.00")),
            ("SYN-T6", None, "internal_transfer", Decimal("500.00"))])
        db.execute("CREATE TABLE receipts(evidence_id VARCHAR PRIMARY KEY, tx_id VARCHAR, source_sha256 VARCHAR)")
        db.executemany("INSERT INTO receipts VALUES (?,?,?)", [
            ("SYN-E1", "SYN-T1", source_sha256), ("SYN-E1-COPY", "SYN-T1", source_sha256),
            ("SYN-E2", "SYN-T2", source_sha256), ("SYN-E3", "SYN-T3", source_sha256)])
        naive = db.execute("SELECT sum(b.amount) FROM bank b JOIN receipts r USING(tx_id)").fetchone()[0]
        query = """WITH paid AS (
            SELECT invoice_id, sum(amount) AS amount FROM bank
            WHERE invoice_id IS NOT NULL AND kind = 'debit' GROUP BY invoice_id
        ) SELECT i.invoice_id, i.amount, p.amount AS bank_confirmed
          FROM invoices i LEFT JOIN paid p USING(invoice_id) ORDER BY i.invoice_id"""
        result = db.execute(query).fetchall()
        confirmed = sum((row[2] for row in result if row[2] is not None), Decimal(0))
        require(naive == Decimal("200.05") and confirmed == Decimal("150.00"),
                "ledger_duplicate_receipt_join_detected_and_avoided", checks)
        require(result[0][2] == Decimal("100.10"), "ledger_equal_value_distinct_transactions_preserved", checks)
        require(result[2][2] is None, "ledger_missing_bank_evidence_is_not_zero_or_unpaid_claim", checks)
        total = db.execute("SELECT sum(amount) FROM invoices").fetchone()[0]
        require(total == Decimal("350.00") and total != confirmed, "ledger_registered_and_bank_confirmed_separated", checks)
        net = db.execute("SELECT sum(amount) FROM bank WHERE kind IN ('debit','reversal')").fetchone()[0]
        require(net == Decimal("150.00"), "ledger_internal_transfer_excluded_and_reversal_paired", checks)
        db.execute("CREATE TABLE provisional(id VARCHAR PRIMARY KEY, invoice_id VARCHAR, amount DECIMAL(18,2))")
        db.executemany("INSERT INTO provisional VALUES (?,?,?)", [
            ("SYN-P1", "SYN-I3", Decimal("200.00")), ("SYN-P2", None, Decimal("30.00"))])
        unresolved = db.execute("SELECT sum(amount) FROM provisional WHERE invoice_id IS NULL").fetchone()[0]
        require(unresolved == Decimal("30.00") and total == Decimal("350.00"),
                "ledger_identified_provisional_not_added_to_invoices", checks)
        require(db.execute("SELECT CAST(0.10 AS DECIMAL(18,2))+CAST(0.20 AS DECIMAL(18,2))").fetchone()[0] == Decimal("0.30"),
                "ledger_decimal_exactness", checks)
        try:
            db.execute("INSERT INTO bank VALUES ('SYN-T1',NULL,'debit',1.00)")
        except duckdb.ConstraintException:
            checks.append("ledger_duplicate_transaction_id_rejected")
        else:
            raise AssertionError("ledger_duplicate_transaction_id_rejected")
        require(db.execute("SELECT current_setting('enable_external_access')").fetchone()[0] is False,
                "ledger_external_access_disabled", checks)
        # A separate bridge makes the many-to-many relation explicit: one expense
        # can have multiple payments, and one payment can cover multiple expenses.
        db.execute("CREATE TABLE expenses(expense_id VARCHAR PRIMARY KEY, amount DECIMAL(18,2))")
        db.executemany("INSERT INTO expenses VALUES (?,?)", [
            ("SYN-X1", Decimal("1500.00")), ("SYN-X2", Decimal("250.00")), ("SYN-X3", Decimal("350.00"))])
        db.execute("CREATE TABLE payments(payment_id VARCHAR PRIMARY KEY, amount DECIMAL(18,2))")
        db.executemany("INSERT INTO payments VALUES (?,?)", [
            ("SYN-Y1", Decimal("1000.00")), ("SYN-Y2", Decimal("500.00")), ("SYN-Y3", Decimal("600.00"))])
        db.execute("CREATE TABLE allocations(expense_id VARCHAR, payment_id VARCHAR, amount DECIMAL(18,2), "
                   "PRIMARY KEY(expense_id,payment_id), FOREIGN KEY(expense_id) REFERENCES expenses(expense_id), "
                   "FOREIGN KEY(payment_id) REFERENCES payments(payment_id))")
        db.executemany("INSERT INTO allocations VALUES (?,?,?)", [
            ("SYN-X1", "SYN-Y1", Decimal("1000.00")), ("SYN-X1", "SYN-Y2", Decimal("500.00")),
            ("SYN-X2", "SYN-Y3", Decimal("250.00")), ("SYN-X3", "SYN-Y3", Decimal("350.00"))])
        db.execute("CREATE TABLE attachments(attachment_id VARCHAR PRIMARY KEY, payment_id VARCHAR)")
        db.executemany("INSERT INTO attachments VALUES (?,?)", [
            (f"SYN-A{index}-{copy}", f"SYN-Y{index}") for index in (1, 2, 3) for copy in (1, 2)])
        relation_query = """WITH evidence AS (
            SELECT payment_id, count(*) AS attachments FROM attachments GROUP BY payment_id
        ) SELECT a.expense_id, sum(a.amount) AS allocated, count(*) AS payment_count,
                 sum(e.attachments) AS attachment_count
          FROM allocations a LEFT JOIN evidence e USING(payment_id)
          GROUP BY a.expense_id ORDER BY a.expense_id"""
        relations = db.execute(relation_query).fetchall()
        multiplied = db.execute("SELECT sum(a.amount) FROM allocations a JOIN attachments t USING(payment_id)").fetchone()[0]
        require(relations[0][1:] == (Decimal("1500.00"), 2, 4)
                and sum((row[1] for row in relations), Decimal(0)) == Decimal("2100.00")
                and multiplied == Decimal("4200.00"),
                "ledger_split_payment_1500_equals_1000_plus_500_without_attachment_multiplication", checks)
        shared = db.execute("SELECT count(*),sum(amount) FROM allocations WHERE payment_id='SYN-Y3'").fetchone()
        unbalanced = db.execute("""SELECT p.payment_id FROM payments p
            JOIN (SELECT payment_id,sum(amount) AS allocated FROM allocations GROUP BY payment_id) a USING(payment_id)
            WHERE p.amount <> a.allocated""").fetchall()
        require(shared == (2, Decimal("600.00")) and not unbalanced,
                "ledger_shared_payment_allocations_reconcile_to_payment_amount", checks)
        try:
            db.execute("INSERT INTO allocations VALUES ('SYN-X1','SYN-Y1',1000.00)")
        except duckdb.ConstraintException:
            checks.append("ledger_duplicate_expense_payment_edge_rejected")
        else:
            raise AssertionError("ledger_duplicate_expense_payment_edge_rejected")
        return {"checks": checks, "registered_amount": str(total), "bank_confirmed_amount": str(confirmed),
                "unresolved_provisional_amount": str(unresolved), "naive_join_negative_control": str(naive),
                "query_sha256": hashlib.sha256(query.encode()).hexdigest(),
                "many_to_many": {"expense_split": "1500.00 = 1000.00 + 500.00", "payment_split": "600.00 = 250.00 + 350.00",
                    "allocated_total": "2100.00", "naive_attachment_join_total": str(multiplied),
                    "query_sha256": hashlib.sha256(relation_query.encode()).hexdigest()},
                "source_sha256": source_sha256, "database": "in-memory synthetic only"}
    finally:
        db.close()


def inventory_commands() -> dict:
    commands = {"pdftotext": ["-v"], "pdfinfo": ["-v"], "pdfsig": ["-v"],
                "pdftoppm": ["-v"], "tesseract": ["--version"], "ocrmypdf": ["--version"]}
    result = {}
    for name, args in commands.items():
        binary = shutil.which(name)
        if not binary:
            result[name] = {"present": False}
            continue
        try:
            response = subprocess.run([binary, *args], capture_output=True, text=True, timeout=8)
            lines = (response.stdout + response.stderr).strip().splitlines()
            result[name] = {"present": True, "version_output": lines[:2], "exit_code": response.returncode}
        except subprocess.TimeoutExpired:
            result[name] = {"present": True, "version_query": "timed_out"}
    return {"purpose": "presence-and-version-only", "signature_or_ocr_certification": False, "commands": result}


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=PROFILE / ".artifacts" / "smoke")
    args = parser.parse_args()
    args.output_dir.mkdir(parents=True, exist_ok=True)
    report = {"schema_version": 1, "generated_at_utc": datetime.now(timezone.utc).isoformat(),
              "environment": "synthetic-local-no-institutional-data", "python": platform.python_version(),
              "platform": platform.platform(), "isolated_venv": sys.prefix != sys.base_prefix,
              "dependencies": {d.metadata["Name"]: d.version for d in metadata.distributions()},
              "sections": {}, "status": "failed"}
    try:
        if sys.version_info[:2] != (3, 12) or not report["isolated_venv"]:
            raise AssertionError("Run the smoke with the dedicated Python 3.12 virtual environment.")
        pins = dict(re.findall(r"^([A-Za-z0-9_.-]+)==([^\s]+)$", (PROFILE / "requirements.in").read_text(), re.M))
        for name, version in pins.items():
            if metadata.version(name) != version:
                raise AssertionError(f"Unexpected {name} version: {metadata.version(name)} != {version}")
        report["sections"]["pdf"] = probe_pdf(args.output_dir)
        report["sections"]["xlsx"] = probe_xlsx(args.output_dir)
        report["sections"]["ledger"] = probe_ledger(report["sections"]["pdf"]["source_sha256"])
        report["command_inventory"] = inventory_commands()
        report["status"] = "passed"
    except Exception as error:
        report["error"] = {"type": type(error).__name__, "message": str(error)}
    report["checks_passed"] = sum(len(section["checks"]) for section in report["sections"].values())
    report["limits"] = ["Synthetic fixtures only; no SharePoint, Supabase or product session was opened.",
        "openpyxl reads formulas and stored values; this run does not recalculate Excel formulas.",
        "PDF extraction/rendering does not validate signatures, OCR, handwriting or arbitrary tables.",
        "No institutional write, automatic fiscal decision, full audit coverage or performance claim."]
    target = args.output_dir / "smoke-report.json"
    target.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps({"status": report["status"], "checks_passed": report["checks_passed"], "report": str(target),
                      "error": report.get("error")}, ensure_ascii=False))
    return 0 if report["status"] == "passed" else 1


if __name__ == "__main__":
    raise SystemExit(main())
