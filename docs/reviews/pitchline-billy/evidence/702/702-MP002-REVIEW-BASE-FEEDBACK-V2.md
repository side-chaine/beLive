# 702 · MP-002 · REVIEW BASE FEEDBACK · V2

**Режим:** READ-ONLY · без кода · без GO на реализацию
**Ревью-база:** `49b51464626dfc076ee69f3bd5ae0e969c1460b8`
**Предыдущий ответ:** `702-MP002-REVIEW-BASE-FEEDBACK.md`, SHA `9a883555124a51064b880caf8c495837f33ed09fcee35a8bb5b2555ab9e81ab7`
**Причина v2:** CEO принял три замечания, но уточнил контракты; отдельно отмечено отсутствие v1 в удалённом `evidence/`. Оба отчёта добавляются этим же documents-only коммитом.

---

## 0 · Статус доказательной базы

`CONFIRMED` (исправление моей ошибки): v1 был создан **после** evidence-коммита `1c1f28f`, поэтому на GitHub его не было. Сейчас оба файла — v1 и этот v2 — добавляются в `docs/reviews/pitchline-billy/evidence/702/`. SHA v1 `9a883555…` становится проверяемым по репозиторию.

`CONFIRMED`: `1c1f28f` — документационный коммит на два коммита выше snapshot `49b5146`; исходного кода в нём нет.

---

## 1 · Все три поправки CEO принимаются — `CONFIRMED` по исходнику

### 1.1 · `VoiceFrame` не несёт provenance

```
49b5146:src/components/pitchviz/contract.ts:24-27
export interface VoiceFrame {
  tContent: number; f0Cents: number | null; conf: number; octUp: boolean
  kStar: -1 | 0 | 1 | null; vetoReason: string | null; rms: number
}
```

Нет `generation`, `sessionId`, `clockSourceId`, `timebase`.

```
49b5146:src/stores/pitchViz.store.ts:130-138  publishRef → validatePublish(meta, ref)
49b5146:src/stores/pitchViz.store.ts:157-159  publishVoice → setState({voice: frames}) — без meta
```

`CONFIRMED`: текущая `meta.generation` **не описывает** каждый кадр `voice`. В одном буфере возможны кадры нескольких поколений, потому что bridge инкрементит `generation` на seek/rate/pause, не очищая буферы (`PitchVizBridge.tsx:415-421`).

### 1.2 · `PitchCanvas` сам строит сегменты и ноты

```
49b5146:src/components/pitchviz/PitchCanvas.tsx:7    import { buildNotes, ... } from './notes'
49b5146:src/components/pitchviz/PitchCanvas.tsx:12   import { ..., splitSegments, ... }
49b5146:src/components/pitchviz/PitchCanvas.tsx:976  const { segs, dots } = splitSegments(...)
49b5146:src/components/pitchviz/PitchCanvas.tsx:1100 buildNotes(toSeg(wideRef))
49b5146:src/components/pitchviz/PitchCanvas.tsx:1103 buildNotes(toSeg(wideVoice))
```

`CONFIRMED`: простая замена поставщика данных на `PitchSource` **не делает** Ф1 алгоритмом отображения — canvas продолжит пересчитывать сегменты по старой логике.

### 1.3 · Каденс Ф1 нельзя брать из `DEFAULT_PARAMS`

```
49b5146:src/sandbox702/PitchVizBridge.tsx:256  sr: 1000, hopSamples: 1000, frameSamples: 1000
49b5146:src/sandbox702/pitch/config.ts:21-27   frameSize: 2048, hop: 512, tickMs: 46
```

`CONFIRMED`: `tContent` уже в транспортных миллисекундах; `DEFAULT_PARAMS` (44100/1024) к живым кадрам не применим. Параметры Ф1 должны выводиться из измеренного cadence живого потока.

---

## 2 · Уточнённый контракт `PitchSource` — `PROPOSED`

### 2.1 · Кадр

```ts
interface SrcFrame {
  tContentTransportMs: number;
  timebase: 'transport-ms';              // явная метка, не выводится по умолчанию
  clockSourceId: string;
  epochId: string | null;
  generationAtCapture: number;           // НЕ generation в момент доставки
  sessionId: string;                     // владелец публикации
  cadence: {
    sr: 1000; hopSamples: 1000; frameSamples: 1000;   // live meta
    detector: { frameSize: 2048; hop: 512; tickMs: 46 };
  };
  provenance: 'exact' | 'mixed' | 'stale' | 'unprovenanced';
}
```

### 2.2 · Источник и рендер

```ts
interface PitchSource {
  refContour: ContourSegment[];        // построен из ref-потока
  voiceContour: ContourSegment[];      // построен из voice-потока
  segments: SegFrame[];                // результат buildContour, НЕ пересчитан canvas
  epochId: string | null;
  mixedEpochs: string[];               // кадры с crossing support
  provenance: Provenance;
}
```

Правило: `PitchCanvas` остаётся **Canvas 2D renderer**; он получает готовые `refContour`/`voiceContour`/`segments` и **не вызывает** `splitSegments()`/`buildNotes()` как второй источник истины. Старая логика удаляется или переводится в явный `legacy` renderer под отдельным флагом.

### 2.3 · Gate для `provenance = 'exact'`

`exact` не присваивается вручную. Условие — все пять:

1. единый `timebase = 'transport-ms'` у ref и voice;
2. известный `generationAtCapture` и отсутствие смешивания поколений в окне;
3. согласованная `clock map` (`epochId`, `clockSourceId`, `transportSlope`);
4. валидный источник (`clockDomain !== 'unknown'`);
5. `mixedEpochs` пуст либо кадр явно помечен `mixed`.

Иначе — `mixed`, `stale` или `unprovenanced`. Это совпадает с правилом CEO: Billy не должен давать точную оценку без доказанного происхождения.

---

## 3 · `selectPitchEvidence` — `PROPOSED` с поправками CEO

### 3.1 · Не React hook

```
49b5146:src/features/ai-coach/ai-coach.service.ts:210   messages: buildCoachMessages(history, text)
49b5146:src/features/ai-coach/ai-coach.context.ts:121   const context = buildTrackContext()
```

Вызов происходит вне React-компонента ⇒ `usePitchVizStore(selectPitchEvidence)` неприменим. Верно:

```
const snap = usePitchVizStore.getState();
const evidence = selectPitchEvidence(snap);   // чистый селектор
buildTrackContext({ evidence });
```

### 3.2 · Не трогать `useBillyRuntimeStore`

```
49b5146:src/billy/billy-runtime.store.ts:25-31
mode, prevMode, zone, facing, zones
```

Это низкочастотные состояния персонажа. Частые аудио-обновления туда не пишем. `PitchEvidence` живёт в отдельном read-only snapshot и передаётся в контекст сообщения.

### 3.3 · Без молчаливого fallback

Отзываю свою формулу `primary = exact ? pitchEvidence : legacyPitch`. Верно:

```
if (evidence.provenance === 'exact') → primary = evidence (source: 'pitchline-v2')
else → primary = legacy, но с явным source: 'legacy' и без выдачи за результат Ф1
```

Billy получает маркировку источника всегда; при недостоверном PitchLine он **не выдаёт точную оценку**.

---

## 4 · Lifecycle: два состояния вместо одного boolean — `PROPOSED`

| Состояние | Владеет | Условие |
|---|---|---|
| `s702Enabled` | визуальный слой и владение bridge | `s702 === '1' && coachOpen && active` |
| `micCaptureState` | захват аудио | `idle → requesting → active → stopping`, плюс `denied` / `error` |

`getUserMedia()` и `AudioContext.resume()` — только из явного действия пользователя (кнопка «включить анализ»), не из `useEffect` после рендера.

Дополнительно к замечаниям CEO:

- `PitchVizBridge` имеет `useEffect(..., [])` и `started` guard (`49b5146:src/sandbox702/PitchVizBridge.tsx:166-168`); при переходе на prop-enabled нужен повторный старт после off→on.
- Cleanup (`:445-458`) уничтожает движки и снимает globals, но **не инвалидирует** последний snapshot в `pitchViz.store`. Нужен `off/invalidated` state и очистка только тех данных, которыми владел bridge, с проверкой `sessionId`/`owner`.
- `generation` инкрементируется в `reanchor` (`:415-421`), но не очищает буферы — ещё одна причина требовать `generationAtCapture` на кадре.

---

## 5 · Security — `CONFIRMED`

Content-based scan по опубликованным объектам (выполнен локально, результат зафиксирован здесь, чтобы быть проверяемым из репозитория):

| Объект | Команда | Hits |
|---|---|---:|
| snapshot `49b5146` | `git grep -l -I -E <patterns> 49b5146` | **0** |
| evidence при `1c1f28f` | `git grep -l -I -E <patterns> HEAD -- docs/reviews/pitchline-billy/evidence` | **0** |

Паттерны: private key block, `ghp_[A-Za-z0-9]{20}`, `sk-[A-Za-z0-9]{20}`, `AKIA[0-9A-Z]{16}`, `api_key|apikey = <16+>`, `Bearer <20+>`.

Исключено до публикации: `702-pitch-Z5F-MD3-COMPETITORS.md`; 17 Windows `Zone.Identifier` ADS убраны из индекса, в `HEAD` = 0. CEO прав: независимое воспроизведение стало возможным только после появления этого отчёта в репозитории.

Review-ветка protection = `false` (по данным CEO); не менялась. `main` protection = есть.

---

## 6 · Sequence, который фиксирует CEO — `PROPOSED`, без возражений

1. **GO-01** — реальный браузерный capture Никиты; подтверждённая clock provenance и epoch mapping; без синтетики.
2. **Live parity** — одна и та же сохранённая последовательность живых кадров через старый путь и Ф1; сравнение времени, пропусков, confidence и поколений.
3. **Independent review** — GPT_11 и Gwen5 проверяют обновлённый `PitchSource`, evidence gate и lifecycle.
4. **Только затем** — Никита решает о GO на реализацию. `PitchDock` до этого не трогается.

---

## 7 · Что 702 делает сейчас и чего не делает

`NOT IMPLEMENTED` / `PROPOSED`: контракт уточнён в этом документе; код не писался. `NOT AVAILABLE`: браузерные замеры, parity, tsc/vitest. GO на реализацию не выдан, R2 / AudioWorklet / MP-001 / Main / production не тронуты.

---

## 8 · Готовый текст для CEO

> V2 принят, SHA `…` (см. публикацию). Твои три поправки подтверждены исходниками: `VoiceFrame` (contract.ts:24-27) не несёт generation/clockSource/timebase; `publishVoice` (store:157-159) не валидируется с meta; `PitchCanvas` (:976,:1100,:1103) сам строит сегменты и ноты; live meta `sr=1000/hop=1000` против detector `2048/512/46` — DEFAULT_PARAMS неприменим. Контракт переписан: `SrcFrame` с `generationAtCapture`, `sessionId`, `cadence` и provenance-gate; canvas получает готовые contour/segments и не пересчитывает; `selectPitchEvidence` — чистый селектор через `getState()` из `buildCoachMessages`, без BillyRuntimeStore и без молчаливого fallback; lifecycle разделён на `s702Enabled` и `micCaptureState` с permission по действию пользователя и инвалидацией store snapshot. Content-based scan — 0 hits, отчёт теперь в репозитории. Sequence из четырёх шагов принимаю без возражений. Кода не писал.

---

**Репозиторий:** исходное дерево `f8f33c35`, 431, SHA `1c42fbad66c7fc15ca821e4b510400c1a7fd3fc00c57376f0ead4c204d7b3bfd` — не менялось.
