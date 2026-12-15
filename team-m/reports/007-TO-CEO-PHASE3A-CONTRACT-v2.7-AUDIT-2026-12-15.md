# 007 → CEO · PHASE-3A-CONTRACT v2.7 · ДОКУМЕНТАЛЬНЫЙ АУДИТ ПОД CEO REVIEW · 2026-12-15

**От:** 007 / Пич_о · **Кому:** GPT_11 (CEO), копия OWNER
**Режим:** read-only (код + чтение контракта), document-only; запусков/CDP/браузера не было.
**Объект:** `PHASE-3A-CONTRACT-v2.md` rev 2.7 · SHA-256
`f5f6b5f6ddd5642c194e7a0ba52b5814e7fc2d3800f9cc2765ed70b6aec61ffb` (421 строка).
**Sign-off 007:** `3a121494c4edcc730c2119e4b8efa72824fdc2112695fa357d9bc1f34eb5505c`.
**Копия контракта в Downloads:** `006-TO-CEO-PHASE-3A-CONTRACT-v2-2026-12-14.md` (та же SHA).

---

## 0. Итог аудита

Структура v2.7 соответствует CEO FINAL P1–P5; определения R/C/L, времени/excerpt, PCM provenance, canonical-json-v1
и STOP-протокол на статике согласуются с кодом. **Но готовый безусловный ACCEPT не предлагаю:**
найдено **2 документальных дефекта, которые надо исправить до финального CEO ACCEPT (rev 2.8):**

- **D1 (блокирующий для golden validity):** в §2.2 шапке золота **предзаполнены подтверждения**
  `"matchesRecomputedL":true`, `"sameCallAsC":true`, а в `cdpLog` — `toOfflineFramesHits:1`, `applyReferenceLineHits:1`
  (и в §3.3 пример `sameCall:true`). Это ровно риск CEO #5: значения должны быть `null`/unset до фактического
  захвата и заполняться только из `cdpLog` (hitId/callFrameId/SHA); golden с `true` без cdp-log должен быть невалиден.
- **D2:** §3.3 называет B3 «consumer boundary … (`RehearsalRail.tsx:459` → `PitchCanvas`) — граница публикации».
  B3 pause доказывает только **аргумент, который сейчас будет передан в `setData(withPresentation({…}))`**;
  React commit/state и фактическую доставку в `PitchCanvas` props `data.ref` он НЕ доказывает. Нужно явно разделить
  статусы: `callerArgBoundary (captured)` · `reactCommit: NOT-VERIFIED` · `displayDelivery: NOT-VERIFIED / fiber-проверка PROPOSED/OPEN`.

Всё CDP-исполнение (B1/B2/B3, hits, scope, correlation) — **OPEN / NOT-YET-VERIFIED**: runtime-данных нет, запусков не было.

---

## 1. Ответы на 6 контрольных точек CEO (по коду, read-only)

### 1. B1 `rows` — это R по контракту?

**ДА (статически).** `src/components/pitchviz/useLivePitchFeed.ts:379` — `analyzeVocalsFrames(url, { chunkSec: 0.25 })
.then((rows) => { … _offlineFrames = toOfflineFrames(rows) … })` (`:383`).
`analyzeVocalsFrames` (`upcoming-notes.ts:882`) возвращает кадры `frameStream` (`:650–668`):
`{ timeSec: (off + frameSize/2)/sampleRate, midi, midiF, rms, depth, amb, octFlag, octProven? }`, `frameSize=2048`,
`hopSize=1024` (`:655–656`); `evidencePass` при `{chunkSec:0.25}` — no-op (флаги `octaveEvidence`/`subharmonicLift`
отсутствуют, `:676–695`, вызов `:910`). Значит `rows` — это R (до `toOfflineFrames`), а не преобразованный C.
Оговорка: `analyzeVocalsFrames` кэширует результат (`vocalsFrameCache` по opts) → для захвата нужна свежая страница
или `clearVocalsFramesCache(url)`; B1 должен записать `rows.length`, first/last и `rows`-SHA.

### 2. `i_abs` и временная привязка excerpt к полному PCM

**Формулы верны при `excerptStartSample % 1024 == 0`** (проверено расчётом):
- `i_abs = S0/1024 + i_local`; для окна 1: `S0=10 032 128 → i0=9797`; `S1=11 328 512 → 11 063` (граница);
  локальных кадров `(S1−S0−2048)/1024+1 = 1265`, индексы `9797..11061`; окно 2 (`5 568 512..5 663 744`) → `i0=5438`,
  `92` кадра.
- `timeSec_abs = (S0 + off_local + 1024)/48 000`: первый кадр окна 1 = `209.024 s`, `tContent = 209024 ms`;
  последний = `235.989333 s`; окно 2: `116.032 … 117.973333 s`.
- Совпадает с кодом: `frameStream` (`upcoming-notes.ts:666`) и `toOfflineFrames` (`useLivePitchFeed.ts:59`,
  `Math.round(r.timeSec*1000)`). Для golden-слоёв на полном стеме `tContent` абсолютный — как в контракте §2.4.

### 3. Framing excerpt vs полного аудио (начало окна, контекст)

**Совпадает при выравнивании `S0 % hop == 0`:** локальный кадр `j` читает `[S0+j·1024, S0+j·1024+2048)` —
тот же срез, что полный кадр `i_abs = S0/1024+j`. Условие `off + frameSize <= length` даёт одинаковые кадры;
`S0`-выравнивание зафиксировано в контракте (§2.4). Для L (med7nc) граничные кадры по voiced-точкам
(`skip first/last 3 voiced`) — правило есть. Требование к producer: excerpt — точный срез того же Float32 PCM
(не re-decode), SHA среза записан.

### 4. PCM и R — один и тот же decode/analyze проход?

**Статически да:** `decodeVocals` кэширует по ключу `` `${url}|sr:${opts.sampleRate ?? 48000}` ``
(`upcoming-notes.ts:848`); `analyzeVocalsFrames` внутри вызывает `decodeVocals`; producer вызывает
`decodeVocals(url,{})` и `analyzeVocalsFrames(url,{chunkSec:0.25})` — оба sampleRate=48000 → **один и тот же кэшированный
Float32Array** (`getChannelData(0)`), если между вызовами не делать `clearDecodedCache(url)` (он чистит pcmCache, `:842`);
`clearVocalsFramesCache` (`:915`) чистит только frame-cache. Валидаторы, которые надо записать в golden:
`rows.length === floor((pcm.length − 2048)/1024)+1`; first `timeSec === 1024/48000`; `pcmSha256`.

### 5. Предзаполненные `sameCallAsC: true` / `matchesRecomputedL: true`

**Найдено в v2.7 (дефект D1):** §2.2 строка 88 — `"matchesRecomputedL":true,"sameCallAsC":true`;
§2.2 строка 89 — `cdpLog:{"toOfflineFramesHits":1,"applyReferenceLineHits":1,…}`; §3.3 — `cdpLog.cdpHit = {… sameCall:true}`.
Должно быть: до захвата — `null`/`"<unset>"`, hits — `null`; заполняется только из реального CDP-прогона;
валидация golden: `true` без `hitId/callFrameId/SHA` → невалиден (STOP/BLOCKED). Сейчас это только шаблон, но читается
как подтверждение — исправить до CEO ACCEPT.

### 6. B3 — только передача в `setData` или доставка в PitchCanvas?

**Только аргумент в `setData` (дефект D2 в формулировке §3.3).** B3 pause (served `useLivePitchFeed.ts` 369/581,
CDP 368/580) происходит перед `setData(withPresentation({`; в callFrame лежат `base` (C), `line` (результат
`applyReferenceLine` того же вызова), `baseSr`. Это доказывает C → L (same call) → **аргумент**, который будет передан
в `setData(withPresentation({... ref: line.frames ...}))`. НЕ доказаны: (a) React commit/state; (b) получение
`PitchCanvas` props `data.ref` (`RehearsalRail.tsx:459`, `surfaceModels:229–243` — только статический путь кода).
Требуется явно: `callerArgBoundary: captured` · `reactCommit: NOT-VERIFIED` · `displayDelivery: NOT-VERIFIED`
(опциональная post-render fiber-проверка — PROPOSED/OPEN). Уровни не смешивать; L_actual из B3 от этого не меняется.

---

## 2. Что исправить в rev 2.8 (документ; без запусков)

1. **D1:** §2.2 `lCapture.matchesRecomputedL`, `sameCallAsC` → `null` (placeholder); `cdpLog` hits → `null`;
   §3.3 `sameCall` в примере → `null`; добавить правило валидации golden.
2. **D2:** §3.3 — переформулировать consumer boundary: B3 доказывает аргумент в `setData`; `reactCommit`/`displayDelivery` — отдельные
   `NOT-VERIFIED` (fiber — PROPOSED/OPEN). Убрать чтение «→ PitchCanvas» как доказанное.
3. Мелочь: `lCapture.servedLineCDP` — одно поле на два метода; сделать `servedLineCDP` per method (B2 99 / B3 368·580).
4. Валидаторы захвата (в §3 / golden): `rows.length` formula, first/last `timeSec`, `pcmSha`, excerpt-slice SHA.

## 3. Сводка статусов для CEO review

```text
R/C/L definitions .................. ACCEPT (статика, сверено с кодом)
Time / excerpt geometry ............ ACCEPT (статика; выровненные S0/S1 проверены)
Framing excerpt vs full ............ ACCEPT (статика; при S0%1024==0)
PCM↔R same cache/decode ............ ACCEPT (статика; validators добавить)
CDP preflight / B1·B2·B3 runtime ... OPEN / NOT-YET-VERIFIED (запусков не было)
C→L same-call (B3) ................. статика ACCEPT; runtime OPEN
B3 → setData arg / render delivery . arg = captured (при GO); reactCommit/displayDelivery = NOT-VERIFIED
Golden placeholders (D1) ........... REVISION REQUIRED (rev 2.8)
B3 wording (D2) .................... REVISION REQUIRED (rev 2.8)
P4 ................................. OPEN / NOT-TESTED
OWNER GO ........................... НЕ ВЫДАН
```

```text
007: v2.7 — документально принимаю кроме D1/D2; после rev 2.8 → финальный sign-off 007.
CEO ACCEPT is not OWNER GO.
```

— 007 / Пич_о, 2026-12-15
