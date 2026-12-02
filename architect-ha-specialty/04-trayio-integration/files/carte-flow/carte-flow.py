#!/usr/bin/env python3
"""carte-flow - the lab's stand-in for a Tray.io workflow that drives Carte.

Tray.io is a cloud integration platform with no Pentaho connector; a Tray.io
workflow drives Pentaho Data Integration through the Carte REST API. This
tool runs the same workflow on the lab machine, step by step, and prints
each step's input and output the way Tray.io's debug panel shows them:

  trigger      a schedule (every N seconds) or a webhook (an HTTP POST with
               a JSON payload)
  HTTP Client  GET the start URL, with the Carte user and password from an
               authentication file, never from the workflow
  Script       read the job's <id> from Carte's <webresult>
  Loop         GET jobStatus, wait, until the status is final
  Notify       a success or error message, appended to notifications.log

Usage:
  python3 carte-flow.py run   <workflow.json> [--payload '{"k": "v"}']
  python3 carte-flow.py serve <workflow.json>      # waits for its trigger

A workflow file:
  {
    "name": "Pentaho ETL Trigger - Daily Load",
    "trigger": {"type": "schedule", "every_seconds": 120},
       or      {"type": "webhook", "port": 8765, "path": "/hooks/load-customer"},
    "authentication": "carte",
    "start_url": "http://10.0.1.40:9001/kettle/executeJob/?job=...&CUSTOMER_ID={{payload.customer_id}}",
    "job_name": "LoadCustomer",
    "poll": {"status_url": "http://10.0.1.40:9001/kettle/jobStatus/?name={{job_name}}&id={{job_id}}&xml=Y",
             "every_seconds": 5, "max_polls": 60},
    "notify": {"success": "Pentaho ETL job completed successfully",
               "error": "Pentaho ETL job ended: {{status}}"}
  }

"authentication": "carte" reads ~/.carte-flow/auth/carte.json, which holds
{"username": ..., "password": ...}: the counterpart of a Tray.io
authentication, kept out of the workflow and its log. {{payload.x}} takes x
from the webhook's JSON body (URL-encoded); a run without a payload uses
the "defaults" object of the workflow, if any.

Python 3 standard library only. Lab tool: no TLS, one run at a time.
"""
import base64
import json
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

HOME = Path.home() / ".carte-flow"
FINAL = ("Finished", "Finished (with errors)", "Stopped", "Stopped (with errors)")


def say(step, text):
    print(f"{datetime.now():%H:%M:%S}  [{step}] {text}", flush=True)


def render(template, values, encode=True):
    def sub(m):
        key = m.group(1).strip()
        cur = values
        for part in key.split("."):
            cur = cur.get(part, "") if isinstance(cur, dict) else ""
        text = str(cur)
        return urllib.parse.quote(text, safe="") if encode else text
    return re.sub(r"\{\{([^}]+)\}\}", sub, template)


def auth_header(name):
    path = HOME / "auth" / f"{name}.json"
    try:
        cred = json.loads(path.read_text())
    except FileNotFoundError:
        sys.exit(f"No authentication '{name}': create {path} with "
                 '{"username": "...", "password": "..."}')
    token = base64.b64encode(f"{cred['username']}:{cred['password']}".encode()).decode()
    return f"Basic {token}"


def http_get(url, auth):
    req = urllib.request.Request(url, headers={"Authorization": auth})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode("utf-8", "replace")
    except OSError as e:
        return 0, str(e)


def tag(xml, name):
    m = re.search(rf"<{name}>(.*?)</{name}>", xml, re.S)
    return m.group(1).strip() if m else None


def run_once(flow, payload):
    values = {"payload": payload or flow.get("defaults", {}), "job_name": flow["job_name"]}
    auth = auth_header(flow["authentication"])
    say("trigger", f"{flow['name']}: payload {json.dumps(values['payload'])}")

    url = render(flow["start_url"], values)
    code, body = http_get(url, auth)
    say("http-client-1", f"GET {url}")
    say("http-client-1", f"-> {code} {' '.join(body.split())[:160]}")
    if code != 200 or tag(body, "result") != "OK":
        return notify(flow, values, f"start failed (HTTP {code}, {tag(body, 'message') or 'no message'})", ok=False)

    job_id = tag(body, "id")
    values["job_id"] = job_id
    say("script-1", f"jobId = {job_id}")

    poll = flow["poll"]
    status = None
    for n in range(1, poll.get("max_polls", 60) + 1):
        url = render(poll["status_url"], values)
        code, body = http_get(url, auth)
        status = tag(body, "status_desc") if code == 200 else f"HTTP {code}"
        say("loop-1", f"poll {n}: jobStatus -> {status}")
        if status in FINAL or code != 200:
            break
        time.sleep(poll.get("every_seconds", 10))
    values["status"] = status
    return notify(flow, values, status, ok=(status == "Finished"))


def notify(flow, values, status, ok):
    values["status"] = status
    msg = render(flow["notify"]["success" if ok else "error"], values, encode=False)
    HOME.mkdir(parents=True, exist_ok=True)
    line = f"{datetime.now():%Y-%m-%d %H:%M:%S}  {flow['name']}  job {values.get('job_id', '-')}  {msg}"
    with open(HOME / "notifications.log", "a", encoding="utf-8") as f:
        f.write(line + "\n")
    say("notify-1", f"{'OK' if ok else 'ERROR'}: {msg}  (appended to {HOME / 'notifications.log'})")
    return ok


def serve(flow):
    trig = flow["trigger"]
    if trig["type"] == "schedule":
        every = int(trig["every_seconds"])
        say("trigger", f"scheduled every {every} s; Ctrl+C stops it")
        while True:
            run_once(flow, None)
            say("trigger", f"next run in {every} s")
            time.sleep(every)
    if trig["type"] == "webhook":
        port, path = int(trig["port"]), trig.get("path", "/")

        class Hook(BaseHTTPRequestHandler):
            def do_POST(self):
                if self.path != path:
                    self.send_response(404); self.end_headers(); return
                raw = self.rfile.read(int(self.headers.get("Content-Length") or 0))
                try:
                    payload = json.loads(raw or b"{}")
                except json.JSONDecodeError:
                    self.send_response(400); self.end_headers(); return
                self.send_response(202)
                self.send_header("Content-Type", "application/json"); self.end_headers()
                self.wfile.write(b'{"accepted": true}\n')
                self.wfile.flush()
                run_once(flow, payload)

            def log_message(self, *a):
                pass

        say("trigger", f"webhook listening on http://0.0.0.0:{port}{path}; Ctrl+C stops it")
        HTTPServer(("0.0.0.0", port), Hook).serve_forever()
    sys.exit(f"Unknown trigger type {trig['type']!r}")


def main(argv):
    if len(argv) < 3 or argv[1] not in ("run", "serve"):
        sys.exit(__doc__.split("Usage:")[1].split("A workflow file")[0].rstrip())
    flow = json.loads(Path(argv[2]).read_text(encoding="utf-8"))
    try:
        if argv[1] == "serve":
            serve(flow)
        payload = None
        if "--payload" in argv:
            payload = json.loads(argv[argv.index("--payload") + 1])
        return 0 if run_once(flow, payload) else 1
    except KeyboardInterrupt:
        print()
        return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
