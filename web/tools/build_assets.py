"""Build the web app's local assets (gitignored, never committed).

1. The cabinet: the prototype's gallery (app/prototype/assets: Nodule's own drawn
   stones only, built by app/prototype/tools/build_gallery.py and build_volume.py) is
   copied to web/public/assets/.
2. The generator: the part of nodule's and agatesim's Python source that making a
   stone can reach (reach(): import statements followed from app_stone.py, plus the
   data the reached modules open) with stub package metadata (as
   runs/browser-stones/make_zip.py) plus the app's own app_stone.py, zipped to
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
import ast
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


# The modules the worker imports by name (src/maker/worker.ts); app_stone.py is the other root.
ROOT_MODULES = ("nodule.variety", "nodule.sheet")
# never shipped, even beside a kept module: dev pages and sources of compiled parts
DEV_ONLY = {".html", ".cu", ".cuh", ".ts", ".pyc"}


def _module_file(pkgs: dict[str, Path], mod: str) -> Path | None:
    top, *rest = mod.split(".")
    if top not in pkgs:
        return None
    p = pkgs[top].joinpath(*rest)
    if (p / "__init__.py").is_file():
        return p / "__init__.py"
    return p.with_suffix(".py") if p.with_suffix(".py").is_file() else None


def _module_name(pkgs: dict[str, Path], f: Path) -> list[str]:
    for top, root in pkgs.items():
        if f.is_relative_to(root):
            return [top, *f.relative_to(root).with_suffix("").parts]
    return [f.stem]


def reach(pkgs: dict[str, Path], app: Path, roots: tuple[str, ...]) -> set[Path]:
    """The files the generator can use: every nodule/agatesim module reachable by an
    import statement anywhere in a reached module's source (inside functions and
    try blocks too, so lazy and optional imports are kept), every parent package's
    __init__, and the data in each package a reached module opens with
    importlib.resources.files("..."). Neither package imports modules by computed
    name (no import_module/__import__; checked 2026-12-09), so this is the whole
    reach. Leaves out the photo-reading code, the local servers and the dev pages
    (release audit 2026-12-08, item 5)."""
    seen: set[Path] = set()
    resource_pkgs: set[str] = set()
    todo = [app, *(f for m in roots if (f := _module_file(pkgs, m)))]
    while todo:
        f = todo.pop()
        if f in seen:
            continue
        seen.add(f)
        parts = _module_name(pkgs, f)
        here = parts[:-1]  # the package a relative import starts from
        tree = ast.parse(f.read_text("utf-8"))
        names: list[str] = []
        for n in ast.walk(tree):
            if isinstance(n, ast.Import):
                names += [a.name for a in n.names]
            elif isinstance(n, ast.ImportFrom):
                base = n.module or ""
                if n.level:
                    up = here[: len(here) - (n.level - 1)]
                    base = ".".join([*up, base] if base else up)
                names += [base, *(f"{base}.{a.name}" for a in n.names)]
            elif (
                isinstance(n, ast.Call)
                and isinstance(n.func, ast.Attribute)
                and n.func.attr == "files"
                and n.args
                and isinstance(n.args[0], ast.Constant)
                and isinstance(n.args[0].value, str)
            ):
                resource_pkgs.add(n.args[0].value)
        for name in names:
            ps = name.split(".")
            for k in range(1, len(ps) + 1):
                mf = _module_file(pkgs, ".".join(ps[:k]))
                if mf and mf not in seen:
                    todo.append(mf)
    for res in resource_pkgs:
        init = _module_file(pkgs, res)
        if init is None or init.name != "__init__.py":
            continue
        seen.update(
            f for f in init.parent.iterdir() if f.is_file() and (f.suffix != ".py" or f == init)
        )
    return {f for f in seen if f.suffix not in DEV_ONLY and f != app}


def build_generator(pyc: bool = False) -> None:
    src = os.environ.get("AGATESIM_SRC")
    agate_dir = Path(src) / "src" / "agatesim" if src else Path(agatesim.__file__).parent
    pkgs = {"nodule": REPO / "src" / "nodule", "agatesim": agate_dir}
    buf = io.BytesIO()
    files = reach(pkgs, WEB / "src" / "maker" / "app_stone.py", ROOT_MODULES)
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as z:
        for name, root in pkgs.items():
            for f in sorted(root.rglob("*")):
                if f in files:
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
