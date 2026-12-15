#!/usr/bin/env python3
"""PULSE TG bridge: localhost-only sendMessage через Telegram Bot API + proxy.

Env: ~/.config/opencode/pulse-tg.env (600)
  TG_BOT_TOKEN, TG_API_BASE, TG_PROXY, PULSE_TG_CHAT_ID, PULSE_TG_LOCAL_TOKEN
HTTP:
  GET  /health
  POST /notify  {"text":"..."}  + X-PULSE-TG: <PULSE_TG_LOCAL_TOKEN>
"""
from __future__ import annotations

import json
import os
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

try:
    import httpx
except ModuleNotFoundError:
    print("tg-bridge: нужен httpx (запусти через /home/nikit/projects/api-zorroo/.venv/bin/python)", file=sys.stderr)
    raise SystemExit(1)

ENV_PATH = Path(os.environ.get("PULSE_TG_ENV", Path.home() / ".config/opencode/pulse-tg.env"))
MAX_TEXT = 3500


def load_env() -> dict[str, str]:
    env: dict[str, str] = {}
    if not ENV_PATH.exists():
        raise SystemExit(f"tg-bridge: нет {ENV_PATH}")
    for line in ENV_PATH.read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        env[k.strip()] = v.strip().strip('"').strip("'")
    missing = [k for k in ("TG_BOT_TOKEN", "PULSE_TG_CHAT_ID", "PULSE_TG_LOCAL_TOKEN") if not env.get(k)]
    if missing:
        raise SystemExit(f"tg-bridge: пусто в env: {', '.join(missing)}")
    return env


CFG = load_env()


def send(text: str) -> dict:
    base = (CFG.get("TG_API_BASE") or "https://api.telegram.org").rstrip("/")
    url = f"{base}/bot{CFG['TG_BOT_TOKEN']}/sendMessage"
    payload = {"chat_id": int(CFG["PULSE_TG_CHAT_ID"]), "text": text}
    try:
        with httpx.Client(proxy=CFG.get("TG_PROXY") or None, timeout=25) as client:
            resp = client.post(url, json=payload)
    except Exception as exc:
        return {"ok": False, "http": 0, "error": type(exc).__name__}
    try:
        body = resp.json()
    except Exception:
        body = {}
    out = {
        "ok": bool(resp.status_code == 200 and body.get("ok") is True),
        "http": int(resp.status_code),
        "message_id": (body.get("result") or {}).get("message_id"),
    }
    if not out["ok"]:
        out["description"] = str(body.get("description") or "Telegram rejected")[:300]
    return out


class Handler(BaseHTTPRequestHandler):
    server_version = "pulse-tg/1"

    def _json(self, code: int, body: dict) -> None:
        raw = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def log_message(self, fmt: str, *args) -> None:
        # только метод/путь/код, без тел и секретов
        sys.stderr.write("tg-bridge: " + (fmt % args) + "\n")

    def do_GET(self) -> None:
        if self.path.split("?")[0] == "/health":
            self._json(200, {
                "ok": True,
                "service": "pulse-tg",
                "bot": CFG.get("PULSE_TG_BOT_USERNAME") or "Pulse_Harness_Bot",
                "chat_id_masked": str(CFG["PULSE_TG_CHAT_ID"])[:2] + "***" + str(CFG["PULSE_TG_CHAT_ID"])[-2:],
            })
            return
        self._json(404, {"ok": False, "error": "not found"})

    def do_POST(self) -> None:
        if self.path.split("?")[0] != "/notify":
            self._json(404, {"ok": False, "error": "not found"})
            return
        if self.headers.get("X-PULSE-TG", "") != CFG["PULSE_TG_LOCAL_TOKEN"]:
            self._json(401, {"ok": False, "error": "unauthorized"})
            return
        try:
            n = int(self.headers.get("Content-Length", "0") or "0")
            if n <= 0 or n > 64_000:
                raise ValueError("body size")
            data = json.loads(self.rfile.read(n))
            text = str(data.get("text") or "").strip()
        except Exception:
            self._json(400, {"ok": False, "error": "bad json"})
            return
        if not text:
            self._json(400, {"ok": False, "error": "empty text"})
            return
        if len(text) > MAX_TEXT:
            text = text[:MAX_TEXT] + "\n… (обрезано)"
        result = send(text)
        self._json(200 if result.get("ok") else 502, result)


def main() -> int:
    port = int(os.environ.get("PULSE_TG_PORT", "4099"))
    host = "127.0.0.1"
    srv = ThreadingHTTPServer((host, port), Handler)
    print(f"tg-bridge: http://{host}:{port} · @{CFG.get('PULSE_TG_BOT_USERNAME', 'Pulse_Harness_Bot')}", file=sys.stderr, flush=True)
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        pass
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
