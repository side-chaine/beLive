# CANON-A-B-C-COMPARISON (prep, document-only) · 006 → 007/CEO/OWNER

**Дата:** 2026-12-14 · **Статус:** подготовительная сравнительная таблица (CEO просил не ждать выбора A/B/C).
**Не является выбором:** выбор канона — OWNER; CEO рекомендует C, но GO не дан.
**Источник фактов:** `FACTS-007-VERIFIED.md`, `007-04-REF-PATH-PASSPORT-2026-12-14.md` (007, SHA `98f7956a…`).

---

## 1. Три кандидата в канон 04

| | **A · offline (видимый)** | **B · dev-live V2** | **C · гибрид (рекомендация CEO/009)** |
|---|---|---|---|
| Кто производит | `useLivePitchFeed.ts:379` → `analyzeVocalsFrames` | `PitchVizBridge.tsx:389` → `createPitchEngine(true)` → V2 adapter | эталон = A; `pitch-core-v2` = отдельный кандидат Phase 3b |
| Детектор | `detectFrameMidi` (computeCmnd yin-core) | `pitch-core-v2.ts:122 processFrame` | A: `detectFrameMidi`; 3b: `pitch-core-v2` |
| Вход | 48 kHz (`upcoming-notes.ts:855-857`), `decodeAudioData` | ctx.sampleRate (обычно 48k/44.1k) | A: 48 kHz — обязательно |
| Окно/шаг | 2048 / 1024 (`:655-656`) | 2048 / hop=buf.length=2048 (`PitchEngineV2Adapter.ts:261`; config.hop 512 не участвует) | A: 2048/1024 |
| Выход в видимую линию | `toOfflineFrames:55-74` — **квантованный** `midi*100` центов, `conf=1−depth`, tContent=ms | live Frame-поток адаптера | A: уровень C квантует; raw `midiF` фиксируется отдельно |
| Приоритет в показе | `useLivePitchFeed.ts:334,536`: `_offlineFrames.length>0 ? _offlineFrames : live` | работает только при DEV + флаг (?s702PitchV2) | A — основной видимый путь |
| Статус в prod | основной видимый путь (асинхронный предрасчёт всего стема) | **выключен DEV-гейтом** (`createPitchEngine.ts:16-18`) | A — основной; 3b — отдельно |

## 2. Что потребуется для parity proof в каждом варианте

| | A (offline) | B (V2) | C (A как эталон + 3b отдельно) |
|---|---|---|---|
| Producer golden | браузерный offline-путь (нужен OWNER GO); R/C/L | браузерный dev-live V2 (нужен OWNER GO + DEV-контекст) | как A для 3a; для 3b — свой producer |
| Вход PCM | 48 kHz Float32, SHA; тот же буфер (не ре-декод) | ctx-rate (зафиксировать), SHA | как A |
| Уровни | R (detectFrameMidi: midiF/midi/depth/amb/octFlag/timeSec), C (toOfflineFrames), L (applyReferenceLine med7nc) | live frames адаптера (f0, conf, voiced, cents, dipStats…) | A; затем 3b-отдельный контракт |
| ε | точные: voiced/midi/source; float: ≤1e-6 (midiF ≤1e-6 полутона) | аналогично по полям адаптера | как A |
| Мутанты | hop 512, frame 1024, midiF→midi, sr 481vs16k, + held-out | hop, lag, cat-параметры, + held-out | как A; отдельно для 3b |
| Главный риск | `toOfflineFrames`/`frameStream` не экспортированы → port-код; но контракт ловит дрейф | DEV-гейт/браузерная трасса; в prod не влияет на показ | два трека; больше документов, но разделены задачи |
| Плюс | то, что реально видит пользователь; быстрый | есть HMM/Viterbi/conf — потенциально точнее | не смешивает «паритет» и «улучшение»; рекомендован CEO/009 |

## 3. Последствия выбора (коротко)

- **A:** Phase 3a проверяет то, что рисуется сейчас. Никакого изменения продукта. База для 04-метрик —
  квантованные центы (`midi*100`) — т.е. текущая линия в шаге 100¢; raw `midiF` доступен только в R и
  в видимую линию **не** попадает (важно для будущих улучшений).
- **B:** parity даст эталон для `pitch-core-v2`, но **не** докажет правильность текущей видимой Reference Line;
  в prod V2 выключен DEV-гейтом → переносить нельзя без отдельного решения о включении.
- **C:** эталон = A (то, что видит пользователь); `pitch-core-v2` оценивается отдельно как кандидат на замену.
  Контракт Phase 3a уже в `PHASE-3A-CONTRACT-REVISION-2026-12-14.md`; Phase 3b-спека там же (§4).

## 4. Что можно делать до выбора OWNER (без запусков, без GO)

1. Расширить `PHASE-3A-CONTRACT-REVISION` приложением B-контракта (V2) — **когда OWNER/CEO попросит**.
2. Свести SHA-паспорта (007 L2) + наши строки в один `TREE-ID`-манифест для будущего golden
   (`useLivePitchFeed.ts c8777aec…`, `upcoming-notes.ts ec4e4f90…`, `yin-core.ts 1382fa64…`,
   `reference-line-feed.ts 28dfbf2c…`).
3. Подготовить producer-план браузерного golden (какие поля снимать, где hook, как не мутировать прод) —
   остаётся документом до OWNER GO.
4. OWNER annotation (L4): кросс-сверка 8 окон против CSV — ждёт OWNER-меток.

## 5. Что остаётся за OWNER/CEO

- Выбор канона (A/B/C) и GO на браузерный producer golden (для любой ветки parity нужен браузер).
- CEO: решение по контракту (PENDING golden / 48k PCM / R2 audit — R2 аудит 007 независимо PASS).
- OWNER: 5–10 annotation (Source 04) для 7 спорных + 142.266 (внешний якорь — 228.76 отдельно).
