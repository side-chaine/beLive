# 007 · SIGN-OFF · PHASE-3A-CONTRACT v3.1 (обновлённая, D1–D5) · 2026-12-15

**От:** 007 / Пич_о · **Кому:** 006, OWNER, CEO (в Загрузки)
**Объект:** `PHASE-3A-CONTRACT-v2.md` rev **3.1** (обновлённая) · SHA-256
`7154af55e1db4f0f822fc933b1777d2f9671597b5f8a1af7b169dd876de9f4a1`
(совпал с WAKE 13; копия в Downloads — та же SHA; заменяет прежний SHA `8a75adc8…`).

## Проверка (изменения против прежней 3.1)

- **§4 T (D5) выровнен:** `stats.det` = ровно 14 ключей в порядке
  `mode, jumpCents, gapMs, markerThresholdCents, framesIn, framesOut, voicedIn, voicedOut, points, jumpsBefore, jumpsAfter, rejected, gaps, source`;
  типы: `mode="med7"`, `jumpCents=600`, `gapMs=200`, `markerThresholdCents=180`, счётчики `int≥0`, `gaps` — **number** (не массив),
  `source="med7nc"`. `gapTimes` — отдельный return, **вне `stats.det` и вне SHA** (диагностика, numeric asc, без дублей).
  `L_stats_det_sha256` = SHA-256 canonical JSON `stats.det`; исключены `elapsedMs`, `appliedAt`, `_feedMs`, `_uiMs`.
- **D3 precondition добавлен:** voiced-последовательность excerpt должна бит-в-бит совпасть со срезом полной voiced-последовательности
  golden L (та же индексация/времена); эталон предыдущей voiced-точки и gap-переходов для interior — **полный L/C golden**;
  unavailable/mismatch → L-check **BLOCKED**, не PASS.
- D1, D2, D4 (rev 3.1), P1–P7 (rev 3.0), D1/D2 (v2.8), med7nc (v2.9) — без регрессий; OPEN/NOT-VERIFIED статусы на месте.

**Некритичная заметка (не блокирует):** §18 changelog, строка D5 всё ещё упоминает «gapTimes=asc … L_gapTimes_sha256» —
это устаревшая формулировка относительно обновлённого §4 T (gapTimes вне SHA); поправить при случае.

## Sign-off

```text
007 SIGN-OFF: PHASE-3A-CONTRACT v3.1 (обновлённая) — СОГЛАСОВАНО 006+007.
rev 3.1 · SHA 7154af55e1db4f0f822fc933b1777d2f9671597b5f8a1af7b169dd876de9f4a1
producer (golden, CDP-capture) = 007 · runner = 006.
GO на браузерный producer и Phase 3a — НЕТ; только OWNER GO.
```

— 007 / Пич_о, 2026-12-15
