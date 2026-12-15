# CHAIN 001→002→001→009 · FACTS VERIFIED BY 007 (file:line)

**Дата:** 2026-12-14 · **Проверка:** 007, read-only по коду · **Статус:** факты для 009 verдикта

## 1. Пути ref-контура 04 (три, не два)

1. **Bridge (live)**: `src/sandbox702/PitchVizBridge.tsx:389` →
   `createPitchEngine(true, ctx, 'vocal')` → `PitchEngineV2Adapter` → `pitch-core-v2`
   (доступно только при `import.meta.env.DEV === true`, см. п.3).
2. **Fallback (live)**: `src/components/pitchviz/useLivePitchFeed.ts:215` →
   `createPitchEngine(false, ...)` → `PitchEngine` V1. Работает только если `bridgeOwns() === false`
   (`useLivePitchFeed.ts:167-175, 202, 421`: при `window.__pitchOwner==='bridge'` свои движки глушатся).
3. **Offline (analyzeVocalsFrames)**: `useLivePitchFeed.ts:379` →
   `analyzeVocalsFrames(url, { chunkSec: 0.25 })` → `upcoming-notes.ts:882` → `frameStream:650`
   → `detectFrameMidi:204` (computeCmnd из `yin-core`).
   Приоритет: `useLivePitchFeed.ts:334` и `:536` — `base = _offlineFrames.length > 0 ? _offlineFrames : live`.
   То есть **если offline-кадры посчитаны — видимая ref-линия берётся из offline-пути**.

## 2. Offline-путь НЕ pitch-core-v2

- `upcoming-notes.ts:655-656` — `frameSize=2048`, `hopSize=1024` (не 512).
- `upcoming-notes.ts:364-370` — `midiF` (float midi) и `midi: Math.round(midiF)` (целый midi).
- `useLivePitchFeed.ts:55-74` `toOfflineFrames` → `f0Cents: voiced ? r.midi! * 100 : null` —
  использует **квантованный `midi`** (шаг 100 центов), не `midiF`; `conf = 1 − depth`.
- `useLivePitchFeed.ts:379` — опции только `{chunkSec:0.25}`; `evidencePass` (`upcoming-notes.ts:910`)
  — no-op при пустых opts (`:684-693`).
- `decodeVocals` (`upcoming-notes.ts:855-857`) — `OfflineAudioContext(1,1, opts.sampleRate ?? 48000)`,
  `decodeAudioData` ресемплит в **48000 Hz**; при этом упакованный FLAC — 16 kHz (нужно учитывать
  при runner: 16k даст другой размер кадра/тайминг).

## 3. DEV-гейт V2

- `src/sandbox702/pitch/createPitchEngine.ts:16`:
  `if (!useV2 || !import.meta.env.DEV) { return new PitchEngine(); }`
- В дев-сервере без production build `import.meta.env.DEV = true` → V2-адаптер включается;
  в production build — нет. В предыдущей диагностике 12.12 runtime был dev :3000 с `__pitchOwner=bridge`.

## 4. Где живёт pitch-core-v2

- `src/sandbox702/pitch/pitch-core-v2.ts:122` `processFrame`, `config.ts:10-31` (`frameSize:2048`, `hop:512`,
  `lag:3`, `thetaWin:0.8`, `tolerance:0.10`, ...). Подключается только через `PitchEngineV2Adapter`
  (в нашем репо — `PitchVizBridge.tsx` dev-путь, `PitchTab` при `?s702PitchV2=1`), НЕ в offline-пути.

## 5. Что это значит для Phase 3 / Path A

- Рекомендация CEO «offline pitch-core-v2» требует переопределения объекта:
  - **Вариант 1 (канон = видимый offline ref)**: parity доказывать для `analyzeVocalsFrames/detectFrameMidi`
    (48 kHz, frame 2048, hop 1024, `midiF` до квантования — как минимум, объект должен быть явно выбран;
    видимая линия сейчас использует квантованный midi).
  - **Вариант 2 (канон = V2 adapter)**: явно принять live/dev/DEV-зависимость, hop=2048 (в адаптере
    `hop=buf.length`, см. `PitchEngineV2Adapter.ts:261`; `config.hop=512` не участвует?), и producer golden
    трассы браузером до runner.
  - **Вариант 3 (предложен 009)**: заморозить canonical offline output как эталон, Phase 3 = порт
    detectFrameMidi/frameStream (48k), а `pitch-core-v2` тестировать отдельно как кандидата на замену (Phase 3b).

## 6. Прочие проверенные факты

- `142.266` — есть в 37 (AUDIO_SUPPORTED_EVENT: Praat 82.13 / CREPE 82.11 vs pYIN 63.2; 02 82.17) —
  это **пример, где 02/аудио правы**, но 04-контура нет, поэтому как «внешний якорь 04» использовать нельзя.
- `228.76` — вне 37 (реальный дип; 02 совпал с pYIN) — валидный внешний якорь.
- 7 SOURCE_DISAGREEMENT → n=30 в метрике; среди n=30 есть 8 интервалов с support 1/2 (NYIN 1/2) —
  учитывать отдельно (CEO/009 требовали не склеивать 1/2 и 2/2).
- golden JSON сейчас отсутствует (в репо нет pitch-golden файла) — нужен producer.
