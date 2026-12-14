#!/usr/bin/env python3
"""Install the reviewed lock only into this profile's dedicated Python 3.12 venv."""
from __future__ import annotations

import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
from urllib.request import urlopen

PROFILE = Path(__file__).resolve().parent
POR_URL = ("https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/"
           "87416418657359cb625c412a48b6e1d6d41c29bd/por.traineddata")
POR_SHA256 = "c4932b937207a9514b7514d518b931a99938c02a28a5a5a553f8599ed58b7deb"


def install_portuguese(target: Path, source: str) -> None:
    """Keep Portuguese recognition data separate from the system installation."""
    binary = shutil.which("tesseract")
    if not binary:
        raise SystemExit("O reconhecimento em português exige o executável tesseract.")
    folder = target / "tessdata"
    model = folder / "por.traineddata"
    if folder.is_symlink() or model.is_symlink():
        raise SystemExit("O diretório de OCR e o modelo devem pertencer ao ambiente isolado.")
    if not model.is_file() or hashlib.sha256(model.read_bytes()).hexdigest() != POR_SHA256:
        with (Path(source).open("rb") if source else urlopen(POR_URL, timeout=45)) as stream:
            data = stream.read(2_000_000)
        if hashlib.sha256(data).hexdigest() != POR_SHA256:
            raise SystemExit("O arquivo por.traineddata não confere com a versão de referência.")
        folder.mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory(dir=folder) as tmp:
            staged = Path(tmp) / model.name
            staged.write_bytes(data)
            staged.replace(model)
    langs = subprocess.check_output(
        [binary, "--tessdata-dir", str(folder), "--list-langs"], text=True, timeout=15)
    if "por" not in langs.splitlines():
        raise SystemExit("O Tesseract não encontrou o idioma por no diretório isolado.")
    print(json.dumps({"ocr": "por", "tessdata_dir": str(folder), "sha256": POR_SHA256}))


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--python", default=os.environ.get("CODEX_PRIMARY_RUNTIME_PYTHON", sys.executable))
    parser.add_argument("--smoke", action="store_true", help="Run synthetic checks after installation")
    parser.add_argument("--ocr-por", nargs="?", const="", metavar="ARQUIVO",
                        help="Preparar o português do Tesseract a partir da origem oficial ou de uma cópia local")
    args = parser.parse_args()
    uv = shutil.which("uv")
    if not uv:
        raise SystemExit("uv is required; this bootstrap does not install global tools.")
    version = json.loads(subprocess.check_output(
        [args.python, "-c", "import json,sys;print(json.dumps(list(sys.version_info[:3])))"], text=True
    ))
    if version[:2] != [3, 12]:
        raise SystemExit(f"Python 3.12 required; selected interpreter reports {version}.")
    target = PROFILE / ".venv"
    if target.is_symlink():
        raise SystemExit("Refusing a symlink as the managed virtual environment.")
    if target.exists() and not (target / "pyvenv.cfg").is_file():
        raise SystemExit("Refusing to install into an existing directory that is not a venv.")
    if not target.exists():
        subprocess.run([uv, "venv", "--python", args.python, "--no-python-downloads", str(target)], check=True)
    python = target / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    isolation = json.loads(subprocess.check_output(
        [str(python), "-c", "import json,sys;print(json.dumps({'prefix':sys.prefix,'base':sys.base_prefix,'version':list(sys.version_info[:2])}))"],
        text=True,
    ))
    if isolation["prefix"] == isolation["base"] or Path(isolation["prefix"]).resolve() != target.resolve():
        raise SystemExit("The selected Python is not this profile's isolated virtual environment.")
    if isolation["version"] != [3, 12]:
        raise SystemExit("Existing profile uses another Python minor; create a separate Python 3.12 profile.")
    if "include-system-site-packages = true" in (target / "pyvenv.cfg").read_text().lower():
        raise SystemExit("System site packages must not be inherited by this profile.")
    subprocess.run([
        uv, "pip", "sync", str(PROFILE / "requirements.lock"), "--python", str(python),
        "--require-hashes", "--only-binary", ":all:", "--default-index", "https://pypi.org/simple",
    ], check=True)
    subprocess.run([uv, "pip", "check", "--python", str(python)], check=True)
    if args.ocr_por is not None:
        install_portuguese(target, args.ocr_por)
    if args.smoke:
        subprocess.run([str(python), str(PROFILE / "smoke.py")], check=True)
    print(json.dumps({"status": "ready", "python": str(python), "shared_runtime_modified": False}))


if __name__ == "__main__":
    main()
