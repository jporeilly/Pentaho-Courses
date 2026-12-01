#!/usr/bin/env python3
"""smtp-sink.py - a test mail server for the "Mail Server" workshop.

Listens on 127.0.0.1:2525, accepts every message it is sent, delivers none,
and writes each one to ~/mail-sink/<time>.eml so you can read what the
Pentaho Server sent. No authentication, no TLS: for a lab machine only.

    python3 smtp-sink.py            # stop it with Ctrl+C
"""
import datetime
import pathlib
import socketserver

HOST, PORT = "127.0.0.1", 2525
OUTBOX = pathlib.Path.home() / "mail-sink"


class SMTPHandler(socketserver.StreamRequestHandler):
    def reply(self, line):
        self.wfile.write((line + "\r\n").encode())

    def handle(self):
        self.reply("220 smtp-sink ready")
        sender, recipients, collecting, data = None, [], False, []
        while True:
            raw = self.rfile.readline()
            if not raw:
                return
            line = raw.decode("utf-8", "replace").rstrip("\r\n")
            if collecting:
                if line == ".":
                    collecting = False
                    OUTBOX.mkdir(exist_ok=True)
                    name = datetime.datetime.now().strftime("%Y%m%d-%H%M%S-%f") + ".eml"
                    (OUTBOX / name).write_text("\n".join(data) + "\n", encoding="utf-8")
                    print(f"received a message from {sender} to {', '.join(recipients)} -> {OUTBOX / name}", flush=True)
                    self.reply("250 OK: queued")
                    sender, recipients, data = None, [], []
                else:
                    data.append(line[1:] if line.startswith("..") else line)
                continue
            verb = line[:4].upper()
            if verb in ("HELO", "EHLO"):
                self.reply("250 smtp-sink")
            elif verb == "MAIL":
                sender = line.split(":", 1)[1].strip()
                self.reply("250 OK")
            elif verb == "RCPT":
                recipients.append(line.split(":", 1)[1].strip())
                self.reply("250 OK")
            elif verb == "DATA":
                collecting = True
                self.reply("354 End data with <CR><LF>.<CR><LF>")
            elif verb in ("RSET", "NOOP"):
                self.reply("250 OK")
            elif verb == "QUIT":
                self.reply("221 Bye")
                return
            else:
                self.reply("502 Command not implemented")


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


if __name__ == "__main__":
    print(f"smtp-sink listening on {HOST}:{PORT}; messages go to {OUTBOX}", flush=True)
    with Server((HOST, PORT), SMTPHandler) as server:
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("stopped")
