# IMMERSION-REPORT · MO-v3-interceptor «Интерсептор-Хранитель»
> Сессия 2026-09-18 · Фаза: **погружение** → СТОП (ждём план Никиты)
> Объект: `src/audio/engine-v3/integration/V3DataInterceptor.ts` (275 LOC — совпадает с хэндофом)

---

## 1. АТОМ-КАРТА `loadTrack()` (8 шагов + 2 generation-гварда)

| # | Шаг | Строки | Сущность |
|---|---|---|---|
| 0 | generation bump | :56 | `++_loadGeneration` → `myGeneration`; сброс `__setV3Active(false)` |
| 1 | reset | :60-64 | `performance.mark('…02-reset')` → `transport.stop()` → `orchestrator.disposeAll()` |
| 2 | build jobs | :66-89 | MX-01 (skip instrumental при наличии stems) + vocals + BAC-002 «other» swap-in |
| 3 | **PARALLEL decode** | :91-116 | `Promise.all` по всем jobs; 1 retry с backoff 120ms; `job.data.slice(0)` (копия — decodeAudioData детачит буфер) |
| G1 | generation guard #1 | :119-121 | устарелость ПОСЛЕ decode → пустой возврат |
| 4 | pipeline reset | :123-128 | `await _pipeline.reset()` — ТОЛЬКО после decode (старые WASM-буферы живы до конца decode) |
| 5 | load into graph | :130-160 | MP-23: при pipeline → `orchestrator.addStem` НЕ вызывается, только `_pipeline.loadStem`; `Promise.all(pipelineJobs)` |
| G2 | generation guard #2 | :163-166 | «stale load aborted» — ПОСЛЕ reset+loadStem×N |
| 6 | **auto-play** | :168-206 | Zombie Kill Switch: `__setV3Active(true)` → `Promise.race([transport.play(0), 5s timeout])` → проверка `state==='playing'`; fallback: pipeline.stop + flag=false + `audioglitch`/`v3-activation-failed` |
| 7 | track-loaded dispatch | :210-271 | AudioBus.trackLoaded + document `track-loaded` + `track-stem-ready`×N + `track-fully-loaded` + all-dead → `audioglitch` |
| 8 | return | :273 | `{ loadedStemIds, failedStemIds }` |

**Гварды/инвариенты:** `_loadGeneration` (2 точки), MX-01 (phasing-гвард), BAC-002 (other не дропается + retry), MP-23 (pipeline vs orchestrator), MP-28 (play timeout + state-проверка).

---

## 2. ВЕРИФИКАЦИЯ СТЫКОВ (все из хэндофа — LIVE)

| Стык | Проверка | Статус |
|---|---|---|
| `main.tsx:11` импорт | `import { …V3DataInterceptor… } from './audio/engine-v3'` | ✅ совпало |
| `main.tsx:118` инстанс | `new V3DataInterceptor(ctx, transport.orchestrator, transport)` — «СТРОГО ПОСЛЕ Router» | ✅ совпало |
| `main.tsx:224` комментарий | «loadTrack() медленный (addBuffers → AudioWorklet postMessage может зависнуть)» + V3 грузится в фоне, V2 не блокируется | ✅ совпало |
| `engine-v3/index.ts:23` | re-export валиден | ✅ |
| `track.loader.ts:473` | вызов внутри `loadTrack`: `if (ENGINE_MODE === 'v3') return;` — V3-autoplay перехватывает, legacy-таймер не стартует | ✅ ARC-2d-hotfix жив |
| `position-sync.ts:41` | комментарий → **реальный код**: double guard `__v3Active \|\| (state!=='idle' && all().length>0)` | ✅ комментарий=код |
| `audio-reactive.ts:157` | `onTrackLoaded` читает `detail.loadedStems` → `setupAnalyser(loaded)` | ✅ реализовано |

**API-поверхности зависимостей — все вызовы существуют:**
- `StemOrchestrator`: `addStem:53`, `disposeAll:130`, `all():75`, `duration:80`
- `TransportV3`: `play():130`, `pause():171`, `stop():184`, `state:79`, `duration:85`, `dispatchEvent('audioglitch')`
- `HybridPipelineService`: `init():177`, `loadStem():211`, `reset():670`, `stop():374`, `liveStems:146`

---

## 3. НАХОДКИ ДЛЯ ПЛАНА (3 аномалии, отсортированы по значимости)

### 🔴 A-1. `track-stem-ready` / `track-fully-loaded`: разведены шины (document vs EventBus)
Интерсептор эмитит оба события через **`document.dispatchEvent`** (:252, :256). Но `audio-events.ts:99,107` подписан на них через **EventBus** (`eventBus.subscribe('track-stem-ready'…)`).

- `AudioBus.trackStemReady` / `trackFullyLoaded` определены в `channels/audio.ts:6-7`, но **никто их не вызывает** (grep по всему `src/` — 0 publisher'ов).
- Единственный document-подписчик `track-stem-ready` — `PitchTab.tsx:256`.
- Комментарий :246 указывает потребителем `audio.bridge.ts:109,217` — **этого файла не существует** (bridges retired → wrappers).

**Итог:** B1-мост (оживление incremental `addStem(stemId)`, BAC-002) работает только для PitchTab; EventBus-подписчики (audio-events → stem-store) глухи. Раньше мостом был audio.bridge.ts — он ушёл в wrappers, а эммитер не перевели на AudioBus.

### 🟡 A-2. `belive:v3-activation-failed` — событие без подписчиков
:203 эмитит `window.dispatchEvent('belive:v3-activation-failed')` «для AudioCrashModal / useAudioContextHealth». Grep: **0 слушателей** во всём `src/`. `useAudioContextHealth` слушает только `transport 'audioglitch'`. Recovery-канал MP-28/M1 разорван на последней миле.

### 🟡 A-3. `:199 transport.pause?.() ?? transport.stop?.()` — логика всегда выбирает pause
`pause()` возвращает `Promise<void>` — всегда truthy для `??`, поэтому `stop()` никогда не вызовется. Намерение «pause, иначе stop» не достигается. (V3-native recovery ветка.)

### ⚪ A-4 (контекст, не баг). Хэндоф-цифры обновились
Хэндоф ссылается на «V3DataInterceptor:224» из audio-reactive — реальная строка сейчас ~157. Комментарий в файле (:34) «tell me if there's one I'm missing» — риторика эпохи генерации; канон уже утверждён (PARALLEL + HybridClock).

---

## 4. FROZEN-ГРАНИЦА — соблюдена

Работа велась только в `engine-v3/integration/` (живой V3-слой). Frozen-файлы (`AudioEngineV2.ts`, `patchV1.ts`, `bridges/*`, `track.orchestrator.ts`) **не открывались и не изменялись** — упоминания в хэндофе зафиксированы как стыки, правок не предлагалось. Проверка `track.orchestrator.ts:333` намеренно пропущена (frozen).

---

## 5. СЕМЕЙСТВА (подтверждение из хэндофа)

- **MO-engine-v3** — прямой член: 3 зависимости из core/pipeline ✅
- **MO-track-loader** — `:473` стык ENGINE_MODE-гварда ✅
- **MO-stem** — BAC-002 «other» swap + retry ✅
- **MO-mode-switch** — ENGINE_MODE 'v3'/'v2' определяет путь ✅
- **MO-transport** — play/stop/pause + audioglitch ✅

---

## 6. СТАТУС

**Погружение завершено.** Атом-карта собрана, стыки верифицированы, 3 аномалии локализованы (A-1 готовая для плана — разведение шин document/EventBus). Никаких правок не вносилось — только чтение.

**СТОП.** Жду план Никиты.
