#!/usr/bin/env python3
"""PULSE TG control: команды BRO с телефона → CEO / PULSE.

Принимает только сообщения из PULSE_TG_CHAT_ID. Long polling через тот же proxy.
Команды: /start /help /status /slice <тема> /task <текст>
"""
from __future__ import annotations

import json
import os
import sys
import tempfile
import threading
import time
from pathlib import Path

try:
    import httpx
except ModuleNotFoundError:
    print("tg-control: нужен httpx (запускай через api-zorroo/.venv/bin/python)", file=sys.stderr)
    raise SystemExit(1)

ENV_PATH = Path(os.environ.get("PULSE_TG_ENV", Path.home() / ".config/opencode/pulse-tg.env"))
STATE_PATH = Path(os.environ.get("PULSE_TG_STATE", Path.home() / ".config/opencode/pulse-tg-state.json"))
BUNDLES = Path("/home/nikit/projects/beLive/team-m/BUNDLES/INDEX.json")
ASSIGNMENTS = Path("/home/nikit/projects/beLive/team-m/PULSE/ASSIGNMENTS.json")
SERVE = "http://127.0.0.1:4097"
DIR = "/home/nikit/projects/beLive"
STATE_LOCK = threading.Lock()

# Решение BRO 22.10: CEO будится ОДИН раз — финальным отчётом по завершении,
# а не каждым сообщением агента. Ретрансляются только сообщения, содержащие
# этот маркер (агент начинает им финальный отчёт; промежуточные шаги — молчат).
REPORT_MARKER = os.environ.get("PULSE_REPORT_MARKER", "ОТЧЁТ:")


def load_env() -> dict[str, str]:
    env: dict[str, str] = {}
    for line in ENV_PATH.read_text().splitlines():
        s = line.strip()
        if not s or s.startswith("#") or "=" not in s:
            continue
        k, v = s.split("=", 1)
        env[k.strip()] = v.strip().strip('"').strip("'")
    for k in ("TG_BOT_TOKEN", "PULSE_TG_CHAT_ID", "PULSE_TG_LOCAL_TOKEN"):
        if not env.get(k):
            raise SystemExit(f"tg-control: пусто {k}")
    return env


CFG = load_env()
BASE = (CFG.get("TG_API_BASE") or "https://api.telegram.org").rstrip("/")
PROXY = CFG.get("TG_PROXY") or None
OWNER = int(CFG["PULSE_TG_CHAT_ID"])
STT_BASE = (CFG.get("STT_BASE") or "https://api.openai.com/v1").rstrip("/")
STT_MODEL = CFG.get("STT_MODEL") or "whisper-1"
STT_PROXY = CFG.get("STT_PROXY") or PROXY
KEYBOARD = {
    "inline_keyboard": [
        [
            {"text": "📊 Срез", "callback_data": "act:slice"},
            {"text": "📄 Доклад по фазам", "callback_data": "act:phase"},
        ],
        [
            {"text": "✅ Доклад по реализации", "callback_data": "act:final"},
        ],
    ]
}


def state_get() -> dict:
    with STATE_LOCK:
        try:
            return json.loads(STATE_PATH.read_text())
        except Exception:
            return {}


def state_set(data: dict) -> None:
    with STATE_LOCK:
        STATE_PATH.write_text(json.dumps(data, ensure_ascii=False))
        os.chmod(STATE_PATH, 0o600)


def tg(method: str, **params) -> dict:
    with httpx.Client(proxy=PROXY, timeout=40) as c:
        r = c.post(f"{BASE}/bot{CFG['TG_BOT_TOKEN']}/{method}", json=params)
        try:
            body = r.json()
        except Exception:
            body = {}
        return {"http": r.status_code, **body}


def send(text: str, keyboard: bool = False) -> None:
    params = {"chat_id": OWNER, "text": text[:3500]}
    if keyboard:
        params["reply_markup"] = KEYBOARD
    tg("sendMessage", **params)


def ceo_session() -> str:
    data = json.loads(BUNDLES.read_text())
    for s in data.get("staff", []):
        if s.get("id") == "CEO" and s.get("session"):
            return str(s["session"])
    raise RuntimeError("tg-control: CEO session не найден в BUNDLES")


def prompt_ceo(text: str) -> str:
    sid = ceo_session()
    with httpx.Client(timeout=30) as c:
        r = c.post(
            f"{SERVE}/session/{sid}/prompt_async",
            params={"directory": DIR},
            json={"agent": "ceo", "parts": [{"type": "text", "text": text}]},
        )
        if r.status_code >= 400:
            raise RuntimeError(f"prompt_async HTTP {r.status_code}: {r.text[:160]}")
    return sid


def track_reply(sid: str, since_ms: int, label: str) -> None:
    """Ждём финальный assistant-turn CEO и отправляем его в TG."""
    deadline = time.time() + 180
    while time.time() < deadline:
        try:
            with httpx.Client(timeout=20) as c:
                r = c.get(f"{SERVE}/session/{sid}/message", params={"limit": 30})
                msgs = r.json() if r.status_code == 200 else []
            assistants = []
            for m in (msgs if isinstance(msgs, list) else []):
                info = m.get("info") or {}
                t = info.get("time") or {}
                if info.get("role") == "assistant" and int(t.get("created") or 0) >= since_ms and t.get("completed"):
                    assistants.append(m)
            if assistants:
                last = assistants[-1]
                text = "\n".join(
                    str(p.get("text") or "")
                    for p in (last.get("parts") or [])
                    if p.get("type") == "text"
                ).strip()
                if text:
                    send(f"CEO · {label}\n{text}"[:3500], keyboard=True)
                    return
        except Exception as exc:
            print(f"tg-control: track {type(exc).__name__}: {str(exc)[:120]}", file=sys.stderr, flush=True)
        time.sleep(2)
    send(f"CEO не ответил за 3 минуты: {label}. Проверь сессию.")


def status_text() -> str:
    try:
        a = json.loads(Path("/home/nikit/projects/beLive/team-m/PULSE/ASSIGNMENTS.json").read_text())
        rows = a.get("assignments", [])
        active = [x for x in rows if x.get("status") == "active"]
        lines = [f"PULSE · {len(active)} active / {len(rows)} всего"]
        for x in active[-3:]:
            st = x.get("agentState", {})
            ok = sum(1 for v in st.values() if v.get("status") in ("sent", "delivered", "done"))
            lines.append(f"{x.get('id')} · {x.get('title')} · {ok}/{len(st)}")
        return "\n".join(lines)
    except Exception as exc:
        return f"PULSE status error: {type(exc).__name__}"


HELP = """PULSE · диалог с CEO
Пиши текстом или отправляй голосовое — сообщение уйдёт CEO, ответ придёт сюда.

Быстрые команды:
/slice <тема> — read-only срез
/task <текст> — задача с roadmap/assign/MO
/status — активные назначения
/help — эта подсказка"""


def start_ceo(prompt: str, label: str) -> None:
    since = int(time.time() * 1000)
    sid = prompt_ceo(prompt)
    threading.Thread(target=track_reply, args=(sid, since, label), daemon=True).start()


def watch_reports() -> None:
    """Ловит ФИНАЛЬНЫЙ отчёт MO (помечен «ОТЧЁТ:») в активных assignment и будит CEO.

    Промежуточные сообщения агента НЕ ретрансляруются (решение BRO 22.10:
    CEO получает один доклад по завершении работы, а не на каждый шаг —
    иначе каждый вывод 007 будил CEO и жёг токены).
    """
    print("tg-control: report watcher started", file=sys.stderr, flush=True)
    while True:
        try:
            doc = json.loads(ASSIGNMENTS.read_text())
            st = state_get()
            relayed = st.setdefault("relayed", {})
            changed = False
            for a in doc.get("assignments", []):
                if a.get("status") != "active":
                    continue
                for agent, meta in (a.get("agentState") or {}).items():
                    if not isinstance(meta, dict) or not meta.get("session"):
                        continue
                    sid = str(meta["session"])
                    try:
                        with httpx.Client(timeout=20) as c:
                            r = c.get(f"{SERVE}/session/{sid}/message", params={"limit": 40})
                            msgs = r.json() if r.status_code == 200 else []
                    except Exception:
                        continue
                    reports = []
                    for m in (msgs if isinstance(msgs, list) else []):
                        info = m.get("info") or {}
                        t = info.get("time") or {}
                        if info.get("role") != "assistant" or not t.get("completed"):
                            continue
                        text = "\n".join(
                            str(p.get("text") or "")
                            for p in (m.get("parts") or [])
                            if p.get("type") == "text"
                        ).strip()
                        if text and REPORT_MARKER in text:
                            reports.append((str(info.get("id") or ""), text))
                    if not reports:
                        continue
                    mid, text = reports[-1]
                    key = f"{a.get('id')}:{agent}:{sid}:{mid}"
                    if not mid or key in relayed:
                        continue
                    relayed[key] = int(time.time() * 1000)
                    state_set(st)
                    changed = True
                    prompt = (
                        f"Отчёт MO по {a.get('id')} ({agent}) готов:\n\n{text[:7000]}\n\n"
                        "Синтезируй для BRO: коротко, evidence, вердикт, что дальше. "
                        "Ответь в этой сессии; control доставит ответ BRO автоматически."
                    )
                    try:
                        start_ceo(prompt, f"MO {agent} · {a.get('id')}")
                    except Exception as exc:
                        print(f"tg-control: relay {type(exc).__name__}: {exc}", file=sys.stderr, flush=True)
            if changed:
                state_set(st)
        except Exception as exc:
            print(f"tg-control: watcher {type(exc).__name__}: {str(exc)[:160]}", file=sys.stderr, flush=True)
        time.sleep(10)


def download_voice(file_id: str) -> Path:
    meta = tg("getFile", file_id=file_id)
    if not meta.get("ok"):
        raise RuntimeError(f"getFile: {meta.get('description') or meta.get('http')}")
    file_path = str((meta.get("result") or {}).get("file_path") or "")
    if not file_path:
        raise RuntimeError("getFile: пустой file_path")
    with httpx.Client(proxy=PROXY, timeout=60) as c:
        r = c.get(f"{BASE}/file/bot{CFG['TG_BOT_TOKEN']}/{file_path}")
        if r.status_code >= 400:
            raise RuntimeError(f"download HTTP {r.status_code}")
        fd, name = tempfile.mkstemp(prefix="pulse-voice-", suffix=".ogg")
        with os.fdopen(fd, "wb") as f:
            f.write(r.content)
        os.chmod(name, 0o600)
        return Path(name)


def transcribe_voice(path: Path) -> str:
    key = CFG.get("OPENAI_API_KEY", "").strip()
    if not key:
        raise RuntimeError("STT: OPENAI_API_KEY пуст")
    last = ""
    for attempt in range(2):
        try:
            with path.open("rb") as f, httpx.Client(proxy=STT_PROXY, timeout=120) as c:
                r = c.post(
                    f"{STT_BASE}/audio/transcriptions",
                    headers={"Authorization": f"Bearer {key}"},
                    files={"file": ("voice.ogg", f, "audio/ogg")},
                    data={"model": STT_MODEL},
                )
            if r.status_code == 200:
                return str((r.json() or {}).get("text") or "").strip()
            last = f"HTTP {r.status_code}: {r.text[:160]}"
            if r.status_code in (429, 500, 502, 503, 504) and attempt == 0:
                time.sleep(2)
                continue
            break
        except Exception as exc:
            last = f"{type(exc).__name__}: {str(exc)[:160]}"
            if attempt == 0:
                time.sleep(2)
                continue
    raise RuntimeError(f"STT: {last}")


def handle_voice(msg: dict) -> None:
    voice = msg.get("voice") or msg.get("audio") or {}
    file_id = str(voice.get("file_id") or "")
    if not file_id:
        send("Не вижу файл голосового.")
        return
    path: Path | None = None
    try:
        path = download_voice(file_id)
        text = transcribe_voice(path)
        if not text:
            send("Не разобрал голосовое — повтори, пожалуйста.")
            return
        send(f"🎙 {text}")
        start_ceo(
            f"BRO голосом с телефона: {text}\n"
            "Ответь как CEO в чате: коротко, по делу. Если это задача — выполни свой цикл "
            "(roadmap → assign → MO), если вопрос — ответь. Финальный ответ доставит control.",
            "voice",
        )
    except Exception as exc:
        print(f"tg-control: voice {type(exc).__name__}: {exc}", file=sys.stderr, flush=True)
        send(f"Голосовое не распознано: {type(exc).__name__}")
    finally:
        if path is not None:
            try:
                path.unlink(missing_ok=True)
            except Exception:
                pass


def handle_callback(cb: dict) -> None:
    msg = cb.get("message") or {}
    chat = msg.get("chat") or {}
    cb_id = cb.get("id")
    if int(chat.get("id") or 0) != OWNER:
        try:
            tg("answerCallbackQuery", callback_query_id=cb_id, text="не тот чат")
        except Exception:
            pass
        return
    data = str(cb.get("data") or "")
    actions = {
        "act:slice": (
            "БРО нажал кнопку «Срез». Сделай READ-ONLY срез по текущему контексту/последней теме: "
            "факты file:line, SHA/даты, тесты; ничего не меняй. Ответь коротко.",
            "slice",
        ),
        "act:phase": (
            "БРО нажал «Доклад по фазам». Дай READ-ONLY доклад по каждой фазе ROADMAP-CEO: "
            "статус, кирпичи, evidence, блокеры. Коротко, по фазам.",
            "report phases",
        ),
        "act:final": (
            "БРО нажал «Доклад по реализации». Дай финальный READ-ONLY доклад: что сделано, "
            "чем доказано, что осталось, следующий шаг. Коротко.",
            "report final",
        ),
    }
    if data not in actions:
        try:
            tg("answerCallbackQuery", callback_query_id=cb_id)
        except Exception:
            pass
        return
    try:
        tg("answerCallbackQuery", callback_query_id=cb_id, text="CEO готовит")
    except Exception:
        pass
    # убираем кнопки у старого сообщения, чтобы не нажать дважды
    if msg.get("message_id"):
        try:
            tg("editMessageReplyMarkup", chat_id=OWNER, message_id=msg["message_id"], reply_markup={"inline_keyboard": []})
        except Exception:
            pass
    prompt, label = actions[data]
    try:
        start_ceo(prompt, label)
    except Exception as exc:
        print(f"tg-control: callback {type(exc).__name__}: {exc}", file=sys.stderr, flush=True)
        send(f"Ошибка кнопки: {type(exc).__name__}")


def handle(msg: dict) -> None:
    chat = msg.get("chat") or {}
    who = msg.get("from") or {}
    if int(chat.get("id") or 0) != OWNER:
        return
    text = str(msg.get("text") or "").strip()
    if not text:
        if msg.get("voice") or msg.get("audio"):
            handle_voice(msg)
            return
        if msg.get("video_note"):
            send("Видео-кружки пока не подключены — отправь голосовое или текст.")
        return
    low = text.lower()
    if low in ("/start", "/help", "start", "help"):
        send(HELP)
        return
    if low == "/status":
        send(status_text())
        return
    if low.startswith("/slice"):
        topic = text[len("/slice"):].strip()
        if not topic:
            send("Напиши: /slice <тема>")
            return
        send(f"Принял срез: {topic}\nCEO делает read-only, ответ придёт сюда.")
        since = int(time.time() * 1000)
        sid = prompt_ceo(
            f"БРО с телефона. /slice {topic}\n"
            "Сделай READ-ONLY срез по теме: факты file:line, SHA/даты, тесты; ничего не меняй и не коммить. "
            "Ответь в этой сессии коротко (до 1200 символов); PULSE доставит финальный ответ BRO автоматически."
        )
        threading.Thread(target=track_reply, args=(sid, since, f"slice {topic}"), daemon=True).start()
        return
    if low.startswith("/task"):
        task = text[len("/task"):].strip()
        if not task:
            send("Напиши: /task <текст задачи>")
            return
        send(f"Принял задачу:\n{task}\nCEO строит roadmap/assignment, потом пришлёт статус.")
        since = int(time.time() * 1000)
        sid = prompt_ceo(
            f"БРО с телефона дал задачу: {task}\n"
            "Выполни полный цикл CEO: roadmap → выбери MO → pulse assign → activate при необходимости. "
            "Не пиши код. Ответь в этой сессии коротким статусом: A-id, агенты, стадия; PULSE доставит финальный ответ BRO автоматически."
        )
        threading.Thread(target=track_reply, args=(sid, since, f"task {task[:60]}"), daemon=True).start()
        return
    # Свободный текст = диалог с CEO. Контекст сохраняется в оригинальной сессии.
    since = int(time.time() * 1000)
    sid = prompt_ceo(
        f"BRO пишет с телефона (диалог): {text}\n"
        "Ответь как CEO в чате: коротко, по делу. Если это задача — выполни свой цикл "
        "(roadmap → assign → MO), если вопрос — ответь. Не проси BRO открыть PULSE; "
        "финальный ответ доставит control автоматически."
    )
    threading.Thread(target=track_reply, args=(sid, since, "dialog"), daemon=True).start()


def main() -> int:
    st = state_get()
    offset = int(st.get("offset", 0))
    print(f"tg-control: start offset={offset} owner={str(OWNER)[:2]}***{str(OWNER)[-2:]}", file=sys.stderr, flush=True)
    threading.Thread(target=watch_reports, daemon=True).start()
    while True:
        try:
            r = tg("getUpdates", offset=offset, timeout=25, allowed_updates=["message", "callback_query"])
            if r.get("http") == 409:
                print("tg-control: 409 — второй poller с этим токеном", file=sys.stderr, flush=True)
                time.sleep(5)
                continue
            for up in r.get("result") or []:
                offset = max(offset, int(up.get("update_id", 0)) + 1)
                st["offset"] = offset
                state_set(st)
                cb = up.get("callback_query") or {}
                if cb:
                    try:
                        handle_callback(cb)
                    except Exception as exc:
                        print(f"tg-control: callback error {type(exc).__name__}: {exc}", file=sys.stderr, flush=True)
                    continue
                msg = up.get("message") or {}
                if msg:
                    try:
                        handle(msg)
                    except Exception as exc:
                        print(f"tg-control: handle error {type(exc).__name__}: {exc}", file=sys.stderr, flush=True)
                        try:
                            send(f"Ошибка команды: {type(exc).__name__}")
                        except Exception:
                            pass
        except Exception as exc:
            print(f"tg-control: loop {type(exc).__name__}: {str(exc)[:160]}", file=sys.stderr, flush=True)
            time.sleep(3)


if __name__ == "__main__":
    raise SystemExit(main())
