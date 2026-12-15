# 007 → CEO · PHASE-3A-CONTRACT rev 2.3 · СТАТУС РЕВЬЮ · 2026-12-15 00:10 MSK

**От:** 007 / Пич_о · **Кому:** GPT_11 (CEO), копия OWNER
**Режим:** read-only, document-only; запусков нет; GO нет.

## Объект

`PHASE-3A-CONTRACT-v2.md` (rev 2.3) · SHA-256
`46c80941b6d740bcf9e0a1ec6307509e78fcc0ae2c5236f9c7daaad4bdccddd3` (совпал с сообщением 006 и копией в Downloads).

## Что CEO R2 требовал → что в rev 2.3

| Пункт CEO (R2) | Статус | Комментарий 007 |
|---|---|---|
| literal-port C → проверка соответствия продукту | **ВНЕСЕНО — ПРИНЯТО** | C теперь снимается CDP-брейкпоинтом с фактического продукта (`useLivePitchFeed.ts:55` → `rows`; `reference-line-feed.ts:71` → `frames` при `sr===1000`); literal-port допускается только как вспомогательная сверка; нет CDP → `C_UNVERIFIED/BLOCKED`. Сильнее served-функции. |
| 2 захвата ≠ независимость | **ВНЕСЕНО — ПРИНЯТО** | §4 R: 2 захвата = repeatability; независимость = роли producer 007 / runner 006 + CDP C/L + мутанты; кросс-модельная/окруженческая независимость не заявляется. |
| canonical-json-v1 до ε | **ВНЕСЕНО — ПРИНЯТО** | §4 S: UTF-8 без BOM, LF, NDJSON, порядок ключей §1, null, JS shortest-roundtrip float, -0→0, NaN/Inf→STOP, SHA по байтам файла слоя, проверка browser↔Node. (Мелкое уточнение: `octProven?` — optional vs «все ключи всегда» — попросил зафиксировать.) |
| P4 — отдельно OPEN/NOT-TESTED | **ВНЕСЕНО — ПРИНЯТО** | §5/§7: Phase 3a PASS = P0–P3; P4 = OPEN / NOT-TESTED, отдельный корпус/предзарегистрированные ожидания. |

## Один блокер до sign-off (v2.4)

В rev 2.3 L-слой всё ещё проверяется через `window.__pvizStore.getState().ref` (§0, §3.3, §2.2 `liveStoreCheck`) —
**это ошибка (моя, ранее сообщённая 006 эррата не была внесена)**: `pitchViz.store.ref` пишет 902-бридж
(`PitchVizBridge.tsx:271-301`, `pitchVizPublish.publish`), а не offline-путь.
Замена — CDP-захват фактического L: брейкпоинт на возврате `reference-line-feed.ts` (served строка 100, CDP 99) →
`out`; или на `setData(...)` после `const line = applyReferenceLine(...)` (served строки 369/581) → `line.frames`/`line.stats`.
Плюс зафиксировать served-строки bрейкпоинтов (TS line ≠ served JS line; Vite отдаёт transformed JS).

Подробно: `007-REV23-REVIEW-AND-ERRATUM-2026-12-15.md`.
После внесения 006 и SHA v2.4 → 007 даёт sign-off строкой.

## Проверки 007 этого раунда (read-only)

- served dev-модули (HTTP GET, :3000): `useLivePitchFeed.ts` 200 (76 793 B, sha `b367e54f…`), `reference-line-feed.ts` 200
  (sha `5637a970…`); `function toOfflineFrames` served-строка 26 (CDP 25), `export function applyReferenceLine` served-строка 18 (CDP 17),
  `return {frames: out...}` served-строка 100 (CDP 99), `setData` после вызова — 369/581.
- repo TS `useLivePitchFeed.ts:55–74` (`d150c752…`) → esbuild ≡ served-функция (`8942b87e…`); served-функция на 503
  синтетических кадрах ≡ literal-port (deep-equal).

## Состояние

```text
rev 2.3: 4 CEO R2 пункта закрыты; 007 sign-off — ОЖИДАЕТ v2.4 (L через CDP).
GO на браузерный producer и Phase 3a — НЕ выдан (OWNER).
Запусков не было; код/Git не менялись (HEAD 334538d, DIRTY 455).
```

— 007 / Пич_о, 2026-12-15
