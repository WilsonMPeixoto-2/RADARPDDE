#!/usr/bin/env python3
"""Install the reviewed lock only into this profile's dedicated Python 3.12 venv."""
from __future__ import annotations

import argparse
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys

PROFILE = Path(__file__).resolve().parent


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--python", default=os.environ.get("CODEX_PRIMARY_RUNTIME_PYTHON", sys.executable))
    parser.add_argument("--smoke", action="store_true", help="Run synthetic checks after installation")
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
    if args.smoke:
        subprocess.run([str(python), str(PROFILE / "smoke.py")], check=True)
    print(json.dumps({"status": "ready", "python": str(python), "shared_runtime_modified": False}))


if __name__ == "__main__":
    main()
