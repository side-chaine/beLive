# 🗄 «КТО КОГО СЛУШАЕТ»: МАТРИЦА СОБЫТИЙНОЙ ПОВЕРХНОСТИ

**Метод 11.12:** машинный скан `src/` + `js/` по литеральным строкам: `dispatchEvent(new CustomEvent('x'))`, `window/document.addEventListener('x')`, `eventBus.publish/subscribe(EventBusChannel.X, 'y')`. **Ограничение метода:** имена, переданные константой (`const STEM_EVENT = 'belive:stem-degraded'`), и кастомные эмиттеры (`aiHub.on(...)`, `transport.addEventListener(...)`) в скан не попадают — каждый пограничный случай проверен руками. ЭТО ВАЖНО: первая версия матрицы объявила `belive:stem-degraded` мёртвым, а на деле его слушает `useStemDegradation.ts:17`.

---

## 1. Восемь слоёв коммуникации (кто с кем говорит)

| # | Слой | Механизм | Примеры |
|---|---|---|---|
| L1 | **Аудио-тред ↔ главный** | `AudioWorkletNode.port.postMessage` | `yin-processor` → `{pitch,silence,no_pitch,ready}`; `pcm-capture.processor` → `{pcm, blockStartFrame, blockIndex, sr}`; обратно `{config,reset}` |
| L2 | **Транспорт** | `EventTarget` (нативный) | `TransportV3`: `statechange`, `ratechange`, `seek`, `audioglitch` → `V3StatePublisher`, `useAudioContextHealth` |
| L3 | **EventBus v2** | 6 каналов / 32 события | `eventBus.publish(EventBusChannel.Audio, 'track-loaded', …)` |
| L4 | **Legacy CustomEvent** | `window` / `document` | `before-track-change`, `playback-state-changed`, `tracks-changed`… |
| L5 | **Zustand subscribe** | стор → движок | `useStemStore` → `stem-engine-sync.diffAndApply`; `useAudioStore` → rate |
| L6 | **Кастомные эмиттеры** | объектные emitter’ы | `aiHub.on('modelChanged')`; `pitchTelemetry.subscribePitch`; `triggerBus` |
| L7 | **DOM-публикация** | CSS-переменные | `--bl-word-active`, `--bl-stem-*-energy`, `--bl-accent` |
| L8 | **Персистентность** | IndexedDB (3 базы) | `TextAppDB` · `beLive_journal` · `beLive_scenes` |

Главный хаб между L3 и L4 — `BridgeFacade`: он **монки-патчит `EventTarget.prototype`** (`facade.ts:101-159`) и превращает 32 legacy-события в EventBus-события.

---

## 2. EventBus: 32 объявленных события, 28 живут в коде

| Канал | Объявлено | В коде | Publish / Subscribe |
|---|---:|---:|---|
| Audio | 10 | 10 | всё парно |
| Track | 2 | 2 | парно |
| Catalog | 4 | 4 | `catalog-close` — **publish-only** |
| Sync | 8 | 8 | `loop-set`, `loopcompleted`, `save-track-markers` — **publish-only** |
| UI | 3 | 3 | `block-scenes-loaded`, `camera-permission-resolved` — **publish-only** |
| Practice | 1 | 1 | парно |

**Горячие точки:** `Audio:track-loaded` (7 publish / 11 subscribe) · `Track:before-change` (5/9) · `Audio:playback-state-changed` (2/6) · `Audio:seek-position-changed` (4/3) · `Sync:blocks-applied` (2/3).

**Publish-only (EB-подписчика нет):** `Catalog:catalog-close` · `Sync:loop-set` · `Sync:loopcompleted` · `Sync:save-track-markers` · `UI:block-scenes-loaded` · `UI:camera-permission-resolved`.
⚠️ Не равно «мёртвое»: у части есть legacy-подписчики на window (`catalog-close` слушают `CatalogLayout`, `UploadPanel`) или объектный транспорт (`loopcompleted` читает `practice-session.store`). Это означает, что **EB-канал не является их единственной поверхностью** — дуальная доставка.

---

## 3. Legacy-события: 44 приложенческих имени на window/document

Топ по связности (dispatch / listen):

| Событие | D | L | Кто |
|---|---:|---:|---|
| `before-track-change` | 13 | 14 | `aetherBoot`, `billy*`, `block-scene`, `lyrics-structure-gate` |
| `tracks-changed` | 14 | 1 | `BlockScenesModal`, `CatalogLayout`, `track.actions`, `upload.service`, `useBackgroundManagers` |
| `playback-state-changed` | 2 | 5 | `PitchTab`, `PitchVizBridge`, `V3StatePublisher`, `stem-reactive`, `trigger-visual` |
| `track-saved` | 3 | 3 | `CatalogContent`, `CatalogLayout`, `HintLayer`, `upload.service` |
| `active-line-changed` | 2 | 2 | `RehearsalBackground`, `lyrics-events`, `lyrics.service`, `monitor-mix` |
| `belive:track-urls-ready` | 1 | 2 | `aetherBoot` → `RehearsalRail`, `f1-precompute` |
| `loopcompleted` | 1 | 1 | `V3StatePublisher` → `practice-session.store` |
| `devicechange` (браузер) | 0 | 2 | `DeviceManager` (метод не вызывается!), `MixerPanel` |

**Дисциплина target (window vs document):** среди литеральных приложенческих событий **ни одного** случая dispatch на одном target и listen на другом. Доктрина §13 соблюдена на этой выборке. (Счёт: 0 mismatches.)

---

## 4. Реально мёртвые эмиттеры (после ручной проверки)

| Событие | Dispatch | Listener | Вердикт |
|---|---|---|---|
| `belive:open-hall` | `components/Header.tsx` | **нет нигде** | 🔴 мёртвый эмиттер: кнопка «открыть зал» ничего не открывает |
| `belive:v3-activation-failed` | `engine-v3/integration/V3DataInterceptor.ts` | **нет нигде** | 🔴 мёртвый эмиттер: отказ активации V3 никуда не доходит |
| `taxonomy-seek-mismatch` | `TrackInfoBoard/ai-tools.ts` ×2 | **нет нигде** | 🟠 диагностика в пустоту |

**Не мёртвые, хотя скан их такими назвал:**
- `belive:stem-degraded` → слушает `useStemDegradation.ts:17` через константу;
- `belive:track-load-failed` → `useStemDegradation.ts:18`;
- `modelChanged` → кастомный `aiHub.on` в 3 местах;
- `audioglitch`, `seek`, `stretch-crash` → слушаются на объектах (`transport`, stretch-node), а не на window;
- `catalog-cleared`, `lyrics-rendered`, `monitor-route-changed`, `blocks-applied`, `loop-set`, `loop-cleared`, `mode-changed`, `track-load-failed` → живут через фасад в EventBus.

**Слушаются, но никем не отправляются:**
- `save-track-markers` (window) — ждёт `track.actions.ts`;
- `practice:completed`, `practice:cancelled`, `practice:completed-kept` (window) — ждёт `AiExpertPanel`, а реальные практис-события идут через EventBus Practice как `practice:state-changed`;
- `keyup`, `DOMContentLoaded` — браузерные, ок.

---

## 5. Фасад: 32 legacy-события → EventBus

| Канал | Legacy-имён | Список |
|---|---:|---|
| Audio | 9 | `track-loaded`, `track-fully-loaded`, `track-stem-ready`, `playback-state-changed`, `playback-rate-changed`, `vocalmix-state-changed`, `microphone-state-changed`, `monitor-state-changed`, `monitor-route-changed` |
| Track | 2 | `before-track-change` → `before-change`, `track-load-failed` → `load-failed` |
| Catalog | 4 | `track-saved`, `tracks-changed`, `catalog-close`, `catalog-cleared` |
| Sync | 8 | `blocks-applied`, `active-line-changed`, `lyrics-rendered`, `save-track-markers`, `loop-set`, `loop-cleared`, `loopcompleted`, `sections-updated` |
| UI | 3 | `mode-changed`, `block-scenes-loaded`, `camera-permission-resolved` |
| Practice | 6 → 1 | `practice:started/completed/completed-kept/cancelled/auto-paused/pass-complete` → `practice:state-changed` |

---

## 6. Дыры и риски

| # | Факт | Где | Тяжесть |
|---|---|---|---|
| EV-1 | `belive:open-hall` отправляется, никто не слушает | `Header.tsx` | 🔴 |
| EV-2 | `belive:v3-activation-failed` отправляется, никто не слушает | `V3DataInterceptor.ts` | 🔴 |
| EV-3 | `save-track-markers` слушается, но никто не отправляет (на window) | `track.actions.ts` | 🟠 |
| EV-4 | `AiExpertPanel` слушает `practice:completed*` на window, а практис шлёт EventBus `practice:state-changed` | `AiExpertPanel.tsx` vs `practice.ts` | 🟠 |
| EV-5 | 6 EB-событий publish-only при живых legacy-близнецах → двойная поверхность без владельца | §2 | 🟠 |
| EV-6 | Фасад монки-патчит `EventTarget.prototype` — вся событийная модель зависит от одного глобального патча | `facade.ts:101-159` | 🔴 архитектурный |
| EV-7 | 41 «listener без dispatcher» в сыром скане, из них большинство — браузерные события; приложенческих реальных 5 | §4 | 🟡 |
| EV-8 | Пять слушателей `devicechange`-метода нет: `DeviceManager.enableChangeListener` не вызывается | `DeviceManager.ts:121` | 🟠 |

---

## 7. Вывод

Событийная система **не хаос**: target-дисциплина соблюдена, EventBus типизирован, фасад документирован. Но у неё **три поверхности истины** (EventBus, legacy window/document, объектные EventTarget) и **один глобальный патч** как шов между ними. Реально мёртвых эмиттеров мало (3), но 6 EB-событий и 5 window-событий живут в подвешенном состоянии «одна сторона есть, другая не подтверждена». Для современного стека эту тройку поверхностей надо свести к двум: типизированный EventBus + нативные EventTarget для транспорта/ворклера, а legacy-слой снять вместе с js-оболочками.
