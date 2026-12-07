# Run inside Pyodide by tools/pyodide_run.mjs (build_assets.py --pyc): compile the
# unpacked generator with Pyodide's own Python and zip it back without its sources,
# so the browser skips compiling ~200 modules on every start. Reproducible: hash-based
# .pyc headers, sorted entries, fixed dates.
import base64
import compileall
import io
import os
import py_compile
import zipfile

ROOT = "/home/pyodide/gen"
if not compileall.compile_dir(
    ROOT,
    quiet=1,
    legacy=True,  # x.pyc beside x.py: imported without its source
    invalidation_mode=py_compile.PycInvalidationMode.UNCHECKED_HASH,
    workers=1,
):
    raise RuntimeError("compileall failed")
buf = io.BytesIO()
with zipfile.ZipFile(buf, "w") as z:
    for dirpath, dirs, files in sorted(os.walk(ROOT)):
        dirs.sort()
        for name in sorted(files):
            if name.endswith(".py") or "__pycache__" in dirpath:
                continue
            path = os.path.join(dirpath, name)
            rel = os.path.relpath(path, ROOT).replace(os.sep, "/")
            info = zipfile.ZipInfo(rel, (1980, 1, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            with open(path, "rb") as f:
                z.writestr(info, f.read(), compresslevel=9)
RESULT = "base64:" + base64.b64encode(buf.getvalue()).decode()
# Pyodide's runPython returns the last expression
RESULT  # noqa: B018  # pyright: ignore[reportUnusedExpression]
