# Phase 0F · README

**TASK:** Phase 0F proof/disprove · три блокера: source identity, ClockMap, timing non-interference
**ROLE:** 006 Diagnostic Supervisor · **MODE:** READ-ONLY PROOF/DISPROVE
**GO:** Phase 0F · OWNER directive · **Implementation GO: NOT GRANTED**
**Date:** 2026-12-12 · isolated Playwright profile · local artifacts only

```text
Вывод: Q1 DISPROVEN · Q2 DISPROVEN · Q3 PROVEN (within documented method).
       Ни один вердикт не является разрешением на реализацию и не выбирает B/A.
Проверено: runtime-консоль, сырые пер-сэмпловые пары D5/D1, пары окон OFF/ON.
Риск: активный producer не идентифицирован (mic недоступен); шум клока не разложен.
Следующий шаг: OWNER DECISION REQUIRED (continue research / B / A limited / STOP).
```

## Состав

```text
README.md
T1-SOURCE-IDENTITY.md
T2-CLOCKMAP.md
T3-NON-INTERFERENCE.md
FINAL-VERDICT.md
NOT-VERIFIABLE-REGISTER.md
SHA256SUMS.txt
RAW-EVIDENCE/
  recovery.png
  T1-runtime-console.log
  T2-playing-10s.json · T2-paused-3s.json · T2-resumed-5s.json · T2-after-seek-5s.json
  T3-non-interference.json · T3-repeat-pairs.json · T3-repeat.png
```

## Что делалось

- Isolated-профиль, приложение `http://localhost:3000/beLive/`, подтверждённый ZIP импортирован штатным file chooser (не drag-drop), вход в Репетицию.
- Никакой PCM/микрофонной записи, никакой внешней передачи, никаких правок кода/конфига/Git.
- Runtime-наблюдение: существующие глобалы (`window.__belive`, `window.audioEngine`), консоль приложения, `performance.now()`.
- Восстановление после потери страницы (`about:blank`) выполнено повторно; факт внесён в ограничения.
