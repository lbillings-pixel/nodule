"""Publish the built app (web/dist) to GitHub Pages from a deploy branch that is
REPLACED at each release, never appended to (ADR 0024 s.12 A): the built files are
about 123 MB and are rebuilt locally (CI has no GPU), so keeping their history would
grow the repository with every re-render.

The branch is made in a throwaway git directory outside the repository (a single
orphan commit of dist/), so the repository's own .git never holds the built files;
it is then force-pushed to the remote's deploy branch. GitHub Pages must be set to
serve that branch's root (once, in the repository's settings).

Checks before anything is written: dist exists and is a production build (sw.js, the
manifest, the generator and its manifest), no file over GitHub's 100 MB limit, the
total under Pages' 1 GB, no source maps, and no file name or text that names the
private specimen sets. Adds .nojekyll (Pages would otherwise drop files whose names
start with "_").

usage: python web/tools/deploy_pages.py [--push] [--branch gh-pages] [--remote origin]
  without --push: a dry run; builds the commit in the throwaway directory, prints
  what would be pushed, and leaves it there for a look.
"""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

WEB = Path(__file__).resolve().parents[1]
REPO = WEB.parent
DIST = WEB / "dist"
MAX_FILE = 100 * 1024**2  # GitHub refuses files over 100 MB
MAX_SITE = 1024**3  # GitHub Pages: published sites up to 1 GB
# names that must never be published (the private specimen sets; CLAUDE.md)
FORBIDDEN = ("specimens/", "private-2026", "friend-photos", "friend's")
REQUIRED = (
    "index.html",
    "sw.js",
    "manifest.webmanifest",
    "gen/manifest.json",
    "assets/stones.json",
)


def check(dist: Path) -> tuple[int, int]:
    if not dist.is_dir():
        raise SystemExit(f"{dist} is missing: build first (npm run build in web/)")
    for rel in REQUIRED:
        if not (dist / rel).is_file():
            raise SystemExit(f"{rel} is missing from {dist}: not a full build")
    files = [f for f in dist.rglob("*") if f.is_file()]
    total = 0
    for f in files:
        rel = f.relative_to(dist).as_posix()
        size = f.stat().st_size
        total += size
        if size > MAX_FILE:
            raise SystemExit(f"{rel}: {size / 1e6:.1f} MB, over GitHub's 100 MB limit")
        if f.suffix == ".map":
            raise SystemExit(f"{rel}: a source map; the app ships none")
        if any(w in rel.lower() for w in FORBIDDEN):
            raise SystemExit(f"{rel}: its name looks private; not publishing")
        if f.suffix in {".html", ".js", ".css", ".json", ".webmanifest"}:
            text = f.read_text("utf-8", errors="replace").lower()
            hit = next((w for w in FORBIDDEN if w in text), None)
            if hit:
                raise SystemExit(f"{rel}: its text contains {hit!r}; check it before publishing")
    if total > MAX_SITE:
        raise SystemExit(f"{total / 1e6:.0f} MB in all, over Pages' 1 GB")
    return len(files), total


def git(gd: Path, *args: str, capture: bool = False) -> str:
    run = subprocess.run(
        ["git", f"--git-dir={gd}", f"--work-tree={DIST}", *args],
        check=True,
        capture_output=capture,
        text=True,
    )
    return run.stdout if capture else ""


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--push", action="store_true", help="publish (otherwise a dry run)")
    ap.add_argument("--branch", default="gh-pages")
    ap.add_argument("--remote", default="origin")
    a = ap.parse_args()
    if DIST.is_dir():
        (DIST / ".nojekyll").write_bytes(b"")
    n, total = check(DIST)
    url = subprocess.run(
        ["git", "-C", str(REPO), "remote", "get-url", a.remote],
        check=True,
        capture_output=True,
        text=True,
    ).stdout.strip()
    head = subprocess.run(
        ["git", "-C", str(REPO), "rev-parse", "--short", "HEAD"],
        check=True,
        capture_output=True,
        text=True,
    ).stdout.strip()
    gd = Path(tempfile.mkdtemp(prefix="nodule-pages-")) / "git"
    git(gd, "init", "-q", "-b", a.branch)
    git(gd, "config", "core.autocrlf", "false")  # the built bytes, exactly
    # the repository's own author settings (its no-reply address)
    for key in ("user.name", "user.email"):
        v = subprocess.run(
            ["git", "-C", str(REPO), "config", key], capture_output=True, text=True
        ).stdout.strip()
        if v:
            git(gd, "config", key, v)
    git(gd, "add", "-A", "--force")  # a global gitignore must not drop built files
    git(gd, "commit", "-q", "-m", f"Nodule web app, built from {head}")
    tracked = len(git(gd, "ls-tree", "-r", "--name-only", "HEAD", capture=True).splitlines())
    if tracked != n:
        sys.exit(f"the commit holds {tracked} files but dist has {n}: not published")
    print(f"{n} files, {total / 1e6:.1f} MB, from nodule {head}; commit in {gd}", file=sys.stderr)
    if not a.push:
        print(f"dry run: would force-push branch {a.branch} to {url}", file=sys.stderr)
        return
    git(gd, "push", "-f", url, f"{a.branch}:{a.branch}")
    shutil.rmtree(gd.parent, ignore_errors=True)
    print(f"pushed {a.branch} to {url}", file=sys.stderr)


if __name__ == "__main__":
    main()
