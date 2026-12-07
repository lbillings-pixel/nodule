"""Serve the built app (web/dist) for a local check, and take one report from it.

The app's workbench posts its stone to /report when opened with ?report on
127.0.0.1 (src/views/studio.ts). This writes that report to OUT and exits.

usage: python web/tools/serve_check.py OUT [--port 8790] [--timeout 1500]
"""

from __future__ import annotations

import argparse
import functools
import http.server
import threading
from pathlib import Path

DIST = Path(__file__).resolve().parents[1] / "dist"


class Handler(http.server.SimpleHTTPRequestHandler):
    out: Path
    done: threading.Event

    def do_POST(self) -> None:
        if self.path != "/report":
            self.send_error(404)
            return
        n = int(self.headers.get("Content-Length", "0"))
        self.out.write_bytes(self.rfile.read(n))
        self.send_response(204)
        self.end_headers()
        self.done.set()

    def end_headers(self) -> None:
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def log_message(self, format: str, *args: object) -> None:
        pass


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("out")
    ap.add_argument("--port", type=int, default=8790)
    ap.add_argument("--timeout", type=float, default=1500)
    ap.add_argument("--forever", action="store_true", help="serve until the timeout")
    a = ap.parse_args()
    Handler.out = Path(a.out)
    Handler.done = threading.Event()
    types = {".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm"}
    Handler.extensions_map = {**Handler.extensions_map, **types}
    handler = functools.partial(Handler, directory=str(DIST))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", a.port), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    ok = Handler.done.wait(a.timeout) if not a.forever else threading.Event().wait(a.timeout)
    srv.shutdown()
    print("report" if ok else "TIMEOUT")


if __name__ == "__main__":
    main()
