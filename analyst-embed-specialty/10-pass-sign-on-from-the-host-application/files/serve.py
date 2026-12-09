#!/usr/bin/env python3
"""serve.py - a tiny static web server for the course's host pages.

Serves the files in this folder (or --root) at http://localhost:8000/,
so a host page runs from its own origin, separate from the Pentaho
Server at http://localhost:8080. Read-only: it serves GET requests for
files under the root and nothing else, and listens on localhost only.
Stop it with Ctrl+C.

    python3 serve.py
    python3 serve.py --port 8001 --root ~/some/folder
"""
import argparse
import http.server
import os
import sys
import urllib.parse

TYPES = {
    ".html": "text/html; charset=utf-8",
    ".htm": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".ico": "image/x-icon",
}


def make_handler(root):
    class Handler(http.server.BaseHTTPRequestHandler):
        server_version = "serve.py"
        sys_version = ""

        def _refuse(self):
            self.send_response(405)
            self.send_header("Content-Length", "0")
            self.end_headers()

        do_POST = do_PUT = do_DELETE = do_PATCH = do_HEAD = do_OPTIONS = _refuse

        def do_GET(self):
            path = urllib.parse.urlsplit(self.path).path
            rel = urllib.parse.unquote(path).lstrip("/")
            if rel == "" or rel.endswith("/"):
                rel += "index.html"
            full = os.path.realpath(os.path.join(root, rel))
            if not (full == root or full.startswith(root + os.sep)) or not os.path.isfile(full):
                self.send_response(404)
                self.send_header("Content-Length", "0")
                self.end_headers()
                return
            with open(full, "rb") as f:
                body = f.read()
            ext = os.path.splitext(full)[1].lower()
            self.send_response(200)
            self.send_header("Content-Type", TYPES.get(ext, "application/octet-stream"))
            self.send_header("Cache-Control", "no-store")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, fmt, *args):
            # One line per request: status, method, path.
            pass

        def log_request(self, code="-", size="-"):
            method = self.command or "-"
            path = urllib.parse.urlsplit(self.path or "").path
            print(f"{code} {method} {path}", flush=True)

    return Handler


def main():
    here = os.path.dirname(os.path.realpath(__file__))
    p = argparse.ArgumentParser(description="Serve a folder at http://localhost:PORT/")
    p.add_argument("--port", type=int, default=8000)
    p.add_argument("--root", default=here)
    a = p.parse_args()
    root = os.path.realpath(os.path.expanduser(a.root))
    httpd = http.server.ThreadingHTTPServer(("localhost", a.port), make_handler(root))
    print(f"Serving {root} at http://localhost:{a.port}/  (Ctrl+C to stop)", flush=True)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print()
    finally:
        httpd.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
