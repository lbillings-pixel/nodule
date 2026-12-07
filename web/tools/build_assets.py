"""Build the web app's local assets (gitignored, never committed).

1. The cabinet: the prototype's gallery (app/prototype/assets: Nodule's own drawn
   stones only, built by app/prototype/tools/build_gallery.py and build_volume.py) is
   copied to web/public/assets/.
2. The generator: nodule's and agatesim's Python source with stub package metadata
   (as runs/browser-stones/make_zip.py) plus the app's own app_stone.py, zipped to
   web/public/gen/generator-<hash>.zip, with gen/manifest.json naming it.
3. With --pyc, the generator compiled by Pyodide's own Python in a headless Chrome
   (tools/pyodide_run.mjs, tools/compile_gen.py; needs node, Chrome and the network
   for Pyodide), without its sources: gen/generator-pyc-<hash>.zip, named in the
   manifest with the bytecode's magic number. The worker loads it only when its
   Python's magic matches, else the source zip.

usage (nodule's environment): uv run --no-sync python web/tools/build_assets.py
  [--gallery DIR]  the prototype's assets (default: this checkout's, else the main
                   worktree's app/prototype/assets)
  AGATESIM_SRC=<checkout>  bundle that agatesim instead of the installed one
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import os
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path

import agatesim

WEB = Path(__file__).resolve().parents[1]
REPO = WEB.parent
VERSIONS = {"nodule": "0.0.1", "agatesim": "0.1.0"}


def main_checkout() -> Path:
    """The main worktree (gitignored assets live there when this is a second worktree)."""
    common = subprocess.run(
        ["git", "-C", str(REPO), "rev-parse", "--path-format=absolute", "--git-common-dir"],
        capture_output=True,
        text=True,
        check=True,
    ).stdout.strip()
    return Path(common).parent


def gallery_dir(arg: str | None) -> Path:
    if arg:
        return Path(arg)
    for root in (REPO, main_checkout()):
        d = root / "app" / "prototype" / "assets"
        if (d / "stones.json").exists():
            return d
    raise SystemExit("no gallery found: build app/prototype/assets first (build_gallery.py)")


def copy_gallery(src: Path) -> None:
    dst = WEB / "public" / "assets"
    if dst.exists():
        shutil.rmtree(dst)
    shutil.copytree(src, dst, ignore=shutil.ignore_patterns("__pycache__"))
    n = sum(f.stat().st_size for f in dst.rglob("*") if f.is_file())
    print(f"gallery: {src} -> {dst} ({n / 1e6:.1f} MB)", file=sys.stderr)


def _info(name: str) -> zipfile.ZipInfo:
    """An entry with a fixed date, so the same source gives the same zip (and hash)."""
    info = zipfile.ZipInfo(name.replace("\\", "/"))
    info.compress_type = zipfile.ZIP_DEFLATED
    return info


def build_generator(pyc: bool = False) -> None:
    src = os.environ.get("AGATESIM_SRC")
    agate_dir = Path(src) / "src" / "agatesim" if src else Path(agatesim.__file__).parent
    pkgs = {"nodule": REPO / "src" / "nodule", "agatesim": agate_dir}
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for name, root in pkgs.items():
            for f in sorted(root.rglob("*")):
                if f.is_file() and "__pycache__" not in f.parts and f.suffix != ".pyc":
                    z.writestr(_info(str(Path(name) / f.relative_to(root))), f.read_bytes())
            meta = f"Metadata-Version: 2.1\nName: {name}\nVersion: {VERSIONS[name]}\n"
            z.writestr(_info(f"{name}-{VERSIONS[name]}.dist-info/METADATA"), meta)
        z.writestr(_info("app_stone.py"), (WEB / "src" / "maker" / "app_stone.py").read_bytes())
    data = buf.getvalue()
    digest = hashlib.sha256(data).hexdigest()[:12]
    out = WEB / "public" / "gen"
    if out.exists():
        shutil.rmtree(out)
    out.mkdir(parents=True)
    name = f"generator-{digest}.zip"
    (out / name).write_bytes(data)
    manifest: dict[str, object] = {"zip": name, "bytes": len(data)}
    print(f"generator: {name} ({len(data) / 1e6:.2f} MB)", file=sys.stderr)
    if pyc:
        manifest["pyc"] = compile_generator(out / name, out)
    (out / "manifest.json").write_text(json.dumps(manifest) + "\n")


def compile_generator(zip_path: Path, out: Path) -> dict[str, object]:
    """The generator as bytecode, compiled inside Pyodide (module docstring, item 3)."""
    node = shutil.which("node")
    if node is None:
        raise SystemExit("--pyc needs node on PATH")
    tmp = out / "pyc.tmp"
    tools = WEB / "tools"
    script = tools / "compile_gen.py"
    run = [node, str(tools / "pyodide_run.mjs"), str(zip_path), str(script), str(tmp)]
    subprocess.run(run, check=True, timeout=600)
    data = tmp.read_bytes()
    tmp.unlink()
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        first = next(n for n in z.namelist() if n.endswith(".pyc"))
        magic = z.read(first)[:4].hex()
    name = f"generator-pyc-{hashlib.sha256(data).hexdigest()[:12]}.zip"
    (out / name).write_bytes(data)
    print(f"generator, compiled: {name} ({len(data) / 1e6:.2f} MB, magic {magic})", file=sys.stderr)
    return {"zip": name, "bytes": len(data), "magic": magic}


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--gallery")
    ap.add_argument("--no-gallery", action="store_true")
    ap.add_argument("--pyc", action="store_true", help="also the compiled generator")
    a = ap.parse_args()
    if not a.no_gallery:
        copy_gallery(gallery_dir(a.gallery))
    build_generator(pyc=a.pyc)
