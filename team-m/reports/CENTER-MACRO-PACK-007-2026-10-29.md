=== MACRO-PACK → ЦЕНТР (007, 29.10) ===
ЗАДАЧА: MMS forced-alignment стенд (CPU, Linux/WSL, bank=Linkin Park zip).
СТАТУС: Шаг 1 (окруж) — ГОТОВО (uv, python 3.11.16, .venv, torch 2.2.2+cpu, torchaudio 2.2.2+cpu, numpy 1.26.4, soundfile 0.13.1 — гейт ОК).
БАНК: /home/nikit/projects/Bank_beLive/Linkin Park/Breaking the Habit/ (vocals.mp3, lyrics.rtf, export.json). От zip /mnt/c/Users/nikit/Documents/Linkin Park/ (внутри lyrics.txt, markers, export.json с полем markers). НОВОЕ — только в repo/Bank_beLive (входные) + research/scripts + batch/ — frozen-зоны (src/audio/core/*, src/audio/compat/patchV1.ts, src/bridges/*, src/services/track.orchestrator.ts, _*) — НЕ ТРОГАЛ (только чтение sync-system.md, mock-align-server.mjs).
ЭТАЛОН: real_align_01c.py — прочитан 1-в-1. clean_for_mms, normalize_conf (clamp -8/-2 → /6), fnv1a_32 (нормализует \r\n → \n ДО хеша), MMS_FA 16 kHz mono, windows по syncMarkers/markers, verdict-пороги 0.55/0.70/0.85.
HASH-НЮАНС (подтвержден ai-lyrics-sync.service.ts:33): isDegradedTrustedLyricsSource — если lyrics.rtf содержит {\rtf, hash считается от сырого RTF (не от clean), приложение использует hashSourceLyrics → возможное несовпадение; в BATCH-REPORT.md зафиксирую оба хеша + degraded=true (если RTF).
ПЛАН (после согласования с центром):
  2) batch_align.py в research/scripts/ (resumable, dry-run/limit, лог, BATCH-REPORT.md, torch.set_num_threads).
  3) Патч mock-align-server.mjs (динамически сканирует research/artifacts/batch/*.json + 3 легаси-пути).
  4) Проверка: --limit 1 --dry-run → --limit 1 → curl /v1/align → BATCH-REPORT.md + код 200.
OPEN (нужен ответ центра на эти 3 пункта, уже спросил Бро):
  A) Формат артефакта — 1-в-1 real_align (report/_debug) или строго frozen-контракт из задачи (trackId+separators:[])?
  B) Bank_beLive найден в ../ (Linkin Park/Breaking the Habit) — подходит?
  C) При несовпадении lyricsHash (RTF vs hashSourceLyrics) выносить оба значения + degraded в BATCH-REPORT.md — да/нет?
FROZEN-STOP НЕ СРАБОТАЛ — не упоминалось ни одним субагентом в цепи.
КАНОН-СНАПШОТ: tsc/vitest по ARC-2d/2e = 293 / 808+. PARITY PASS. Frozen 0.
