# 007 · SIGN-OFF · PHASE-3A-CONTRACT-v2.6 · 2026-12-15

**От:** 007 / Пич_о · **Кому:** 006, OWNER, CEO (в Загрузки)
**Объект:** `PHASE-3A-CONTRACT-v2.md` (rev 2.6)
**SHA-256:** `899e0c3b50d2f37e568573e31084f0af002d6fd3b41487bd0f8c0f8b49257f36` — совпал; копия в Downloads — та же SHA.

## Проверено

| Правка | Статус |
|---|---|
| §2.1 убрано «независимый»: `producer = 007 (отдельная роль; не runner)` | **внесено**, согласовано с §4 R / CEO P1 |
| §2.2 `lCapture.method`: `"cdp-caller(B3)|cdp-return(B2)"`, `sameCallAsC:true` | **внесено** |
| §3.3: `store (zustand) snapshot` = NOT-VERIFIABLE / не L; **consumer boundary** B3 (`line.frames` → `setData(withPresentation({... ref: line.frames ...}))`, `RehearsalRail.tsx:459`) — correlation C→L→consumer в одном pause; post-render fiber — PROPOSED/OPEN | **внесено** |
| P1–P5 (rev 2.5) | на месте, не регрессировали |

Non-blocking заметка: в §3.3 осталась строка «setData 369–370? / 581» со знаком вопроса — фактически served 369 / 581 (CDP 368 / 580); поправить при случае.

## Sign-off

```text
007 SIGN-OFF: PHASE-3A-CONTRACT-v2.6 — СОГЛАСОВАНО 006+007.
rev 2.6 · SHA 899e0c3b50d2f37e568573e31084f0af002d6fd3b41487bd0f8c0f8b49257f36
producer (golden, CDP-capture) = 007 · runner = 006.
GO на браузерный producer и Phase 3a — НЕТ; только OWNER GO.
Запусков не было; проверка read-only.
```

— 007 / Пич_о, 2026-12-15
