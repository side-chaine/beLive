# 702 · MP-002 · REVIEW BASE FEEDBACK

**Режим:** READ-ONLY · код не менял · репозиторий не менял · оператор не запускал · GO на реализацию нет
**Ревью-база:** `49b51464626dfc076ee69f3bd5ae0e969c1460b8` (snapshot PitchLine + Billy)
**Tip review-ветки:** `1c1f28fc36e39d994cf99d9645bdfea85f373d99`
**Ответ на:** `GPT_11 → 702` · первичная сверка опубликованной ветки

---

## 0 · Executive summary

Все три P1-замечания CEO **подтверждены по коду snapshot `49b5146`**. Публикациякак review-база состоялась, но называть это готовой связкой PitchLine + Billy нельзя: новый PitchLine — A/B-слой на офлайн-прекоме, AI Coach читает старый store, а жизненный цикл микрофона не совпадает с мастер-переключателем UI.

Ниже — три обязательных ответа CEO, статусы и границы. Архитектурные решения — `PROPOSED`; факты о коде — `CONFIRMED`; всё, что требует браузера, — `NOT AVAILABLE`.

---

## 1 · Подтверждение замечаний CEO

### 1.1 · Новый PitchLine не является основным live-полотном — `CONFIRMED`

```
49b5146:src/components/RehearsalRail.tsx:7   import { PitchCanvas, ... } from './pitchviz/PitchCanvas'
49b5146:src/components/RehearsalRail.tsx:10  import { useLivePitchFeed } from './pitchviz/useLivePitchFeed'
49b5146:src/components/RehearsalRail.tsx:81  const live = useLivePitchFeed()
49b5146:src/components/RehearsalRail.tsx:122 <PitchCanvas ... />
```

`LineV2Layer` подключён отдельно и только по флагу:

```
49b5146:src/sandbox702/Sandbox702Layer.tsx:63   const linev2 = params.get('linev2') === '1';
49b5146:src/sandbox702/Sandbox702Layer.tsx:202  {linev2 && <LineV2Layer />}
```

И сам слой честно описывает себя как A/B-сравнение:

```
49b5146:src/sandbox702/pitchline/LineV2Layer.tsx:13
"Полоса сравнения «старая цепочка vs Ф1» под ?linev2=1"
...
"Данные: офлайн-преком вокального стема a8-raw-source"
"Преком покрывает весь трек, поэтому слой переживает seek — в отличие от живой ленты бриджа"
```

`CONFIRMED`:	default live-полотно — старый `PitchCanvas` + `useLivePitchFeed`;Ф1 работает на офлайн-прекоме, не на live-микрофоне.

### 1.2 · AI Coach не получает новые данные PitchLine — `CONFIRMED`

```
49b5146:src/features/ai-coach/ai-coach.context.ts:12  import { usePitchStore } from '../../stores/pitch.store';
49b5146:src/features/ai-coach/AiCoachMessageList.tsx:17 export function AiCoachMessageList(...)  // только текст
49b5146:src/billy/BillyMessageRenderer.tsx            используется в src/catalog/components/CatalogBillyChat.tsx:130
49b5146:src/features/ai-coach/AiCoachPanel.tsx:171    <AiCoachMessageList ... />
```

`pitchViz.store` читает только visualizing-слой:

```
49b5146:src/components/pitchviz/PitchCanvas.tsx:24  import { usePitchVizStore } ...
49b5146:src/components/pitchviz/useLivePitchFeed.ts:15 import { usePitchVizStore } ...
```

`CONFIRMED`:	data-path `pitchViz.store → Billy/AI Coach` отсутствует. Визуальное соседство панелей — не интеграция.

### 1.3 · Разный lifecycle микрофона и визуального слоя — `CONFIRMED`

```
49b5146:src/App.tsx:300
  {typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('s702') && <PitchVizBridge />}

49b5146:src/sandbox702/Sandbox702Layer.tsx:62   const flag = params.get('s702') === '1';
49b5146:src/sandbox702/Sandbox702Layer.tsx:66   const coachOpen = useAiCoachStore(s => s.open);
49b5146:src/sandbox702/Sandbox702Layer.tsx:72   const enabled = flag && coachOpen && (testMode || active);

49b5146:src/sandbox702/PitchVizBridge.tsx:381   await mic.initFromMic();
```

`CONFIRMED`: bridge монтируется при любом наличии `s702` (`?s702=0`, `?s702=abc` — тоже), визуальный слой требует `s702=1 && coachOpen && active`. Микрофон инициализируется мостом без учёта `coachOpen`/`active`.

### 1.4 · Что принято дополнительно

- **SHA-база и Actions** — `CONFIRMED` CEO; с моей стороны проверено: remote `main` = `a1072dc…`, PR нет, deploy-триггеры только `main`.
- **403 Changed files vs 203** — `CONFIRMED`: baseline содержит 596 записей manifest (весь dependency graph), snapshot реально меняет 203 файла. Это не ошибка, но формулировка в baseline заслуживает явного разделения.
- **Content-based secret scan** — теперь выполнен, см. §5.
- **Review-ветка не защищена** — `CONFIRMED` по данным CEO; я не менял GitHub settings, по заданию менять их запрещено. Риск зафиксирован.

---

## 2 · Вопрос 1: как новый PitchLine станет live-источником, не подменяя PitchDock

`PROPOSED` — три этапа, без единого большого rewrite.

### 2.1 · Разделить «движок» и «полотно»

Сейчас Ф1 (`buildContour`) живёт в `LineV2Layer`, который рисует отдельную полосу из офлайн-кэша. Предлагаемый контракт:

```
PitchSource {
  frames: Frame[];              // tContent в транспортных мс
  contour: ContourSegment[];    // результат buildContour
  provenance: 'exact' | 'mixed' | 'stale' | 'unprovenanced';
  epochId: string | null;
  clockSourceId: string | null;
  domain: 'ctx' | 'page' | 'unknown';
}
```

Источник — **live-ветка `pitchViz.store.voice`**, которую уже публикует `PitchVizBridge`: `publishVoice(voiceBuf.slice())` (`PitchVizBridge.tsx:276`). Дополнительный адаптер `VoiceFrame[] → Frame[]` с фильтром по `provenance` — тонкий слой, не замена движка.

### 2.2 · Не трогать `PitchCanvas`, заменить поставщика данных

`RehearsalRail` продолжает рендерить `PitchCanvas`. Меняется только то, что `useLivePitchFeed` получает `PitchSource` вместо смеси `pitch.store` + `pitchViz.store`. `PitchDock`, `PitchTab` и старый `useLivePitchFeed` остаются рабочими как fallback:

```
?linev2=0  → старый путь (по умолчанию)
?linev2=1  → PitchSource от buildContour на live-кадрах
```

Так A/B сохраняется, но второй путь перестаёт быть офлайн-игрушкой.

### 2.3 · Критерии переключения default

До переключения нужны три факта, которых сейчас нет:

1. браузерный baseline GO-01 (живой mic → `pitchViz.store`);
2. проверенный `transportSlope` и provenance (Epoch Ledger);
3. parity-тест: один и тот же фрагмент через старую цепочку и Ф1 на **live** кадрах.

`NOT AVAILABLE` до GO-02; default менять только после явного GO Никиты.

---

## 3 · Вопрос 2: передача достоверных данных из `pitchViz.store` в Billy

`PROPOSED`.

### 3.1 · Единая точка чтения, а не прямой импорт в каждый компонент

Создать read-only селектор `selectPitchEvidence(state)` в `pitchViz.store` (или отдельном модуле), который возвращает `PitchEvidence` из §2.1. `ai-coach.context` подписывается на **него**, а не на `usePitchStore` напрямую:

```
ai-coach.context:
  legacyPitch  = usePitchStore(...)        // совместимость, не primary
  pitchEvidence = usePitchVizStore(selectPitchEvidence)
  primary = pitchEvidence.provenance === 'exact' ? pitchEvidence : legacyPitch
```

Правило: при `provenance !== 'exact'` Billy получает помеченные данные и **не выдаёт** точную оценку. Это совпадает с инвариантом Epoch Ledger.

### 3.2 · Action в Billy runtime

`useBillyRuntimeStore` получает `setPitchEvidence(evidence)` —read-only со стороны UI, запись только через селектор. Никакого нового копирования timestamp'ов: `epochId`, `clockSourceId` и `domain` переносятся как есть.

### 3.3 · Рендеринг сообщений

`CatalogBillyChat.tsx:130` уже показывает, как использовать `BillyMessageRenderer`. Для `AiCoachPanel` предлагается явный режим:

```
mode === 'billy' → BillyMessageRenderer
mode === 'coach' → AiCoachMessageList (как сейчас)
```

`ai-coach.service` остаётся отдельным до отдельного GO; искусственно «женить» его на Billy runtime на этом этапе не надо.

`CONFIRMED`: разрыв реален. `PROPOSED`: схема закрытия. `NOT AVAILABLE`: реальный поток в браузере.

---

## 4 · Вопрос 3: единый безопасный lifecycle `PitchVizBridge`

`PROPOSED` — один источник истины для включения.

### 4.1 · Один флаг на приложение

Сейчас два разных условия (§1.3). Предлагается вычислить один буль:

```
s702Enabled = params.get('s702') === '1' && coachOpen && active
```

и передать его **и** `PitchVizBridge`, и `Sandbox702Layer` как prop `enabled`.Никакого `has('s702')`.

### 4.2 · Полный lifecycle вместо «mount → initFromMic»

Bridge при `enabled === true`:

1. показывает/запрашивает разрешение на микрофон **в момент пользовательского действия**, а не при первом рендере;
2. инициализирует mic и vocal одним упорядоченным sequence;
3. подписывается на store/события;
4. при `enabled === false` — отписывается, останавливает движки, снимает таймеры, удаляет `__s702S2Log`/дамп-хуки (уже есть `unsubs` и cleanup в `:445-458`, надо только вызывать их по флагу, а не только при unmount).

### 4.3 · Что это исправляет

- `?s702=0` больше не стартует микрофон;
- закрытие AI Coach останавливает анализ;
- выход из репетиции не оставляет живой worklet;
- master-переключатель UI реально управляет всем жизненным циклом.

`NOT AVAILABLE`: проверка в браузере; GO-01 владельцем ещё не запущен.

---

## 5 · Security gate — content-based scan

`CONFIRMED` — выполнен по опубликованным объектам:

| Объект | Диапазон | Совпадений |
|---|---|---:|
| Snapshot source `49b5146` | `git grep -l -I -E <patterns> 49b5146` | **0** |
| Evidence в tip `1c1f28f` | `git grep -l -I -E <patterns> HEAD -- docs/reviews/.../evidence` | **0** |

Паттерны: `-----BEGIN … PRIVATE KEY-----`, `ghp_[A-Za-z0-9]{20}`, `sk-[A-Za-z0-9]{20}`, `AKIA[0-9A-Z]{16}`, `api_key/apikey = <16+>`, `Bearer <20+>`.

Дополнительно: при подготовке evidence был исключён `702-pitch-Z5F-MD3-COMPETITORS.md` — один файл из `Downloads` сработал по паттерну; в репозиторий он **не попал**. 17 Windows `Zone.Identifier` ADS-файлов убраны из индекса; в `HEAD` их **0**.

Формулировка «секретов в опубликованных файлах нет» теперь **CONFIRMED** в границах этих паттернов. Область неопубликованного `Downloads` — вне проверки.

---

## 6 · Wide scope — разделение 39 файлов

`CONFIRMED`: вне основных каталогов PitchLine/PitchViz/Billy/AI Coach изменено 39 файлов. Классификация по transitive import resolution:

**Обязательные транзитивные зависимости** (без них ломаются импорты snapshot):
`src/App.tsx`, `src/audio/pitch/*` (8), `src/stores/*` (часть), `src/services/*` (часть), `src/features/tone/ton.store.ts`, `src/blocks/c36/*`, `src/utils/block-utils.ts`, `src/utils/subblocks.ts`, `public/Json/*.json`, `scripts/chance-baseline.mjs`.

**Сопутствующие, но не обязательные для PitchLine/Billy** (могут быть вынесены в отдельный commit):
`src/components/start/StartCarousel.*`, `src/hints/hints.css`, `src/services/auto-lyrics.service.ts`, `src/services/lrclib-word-alignment.service.ts`, `src/services/upload.service.ts`, `src/sync/*`, `src/triggers/*`, `src/types/user.types.ts`, `a8-probe.tsx`, `oct-probe.ts`, тесты лирики/ворд-синк.

`PROPOSED`: в `REVIEW-BASELINE.md` добавить колонку `tier: required-dependency | incidental` к manifest. Это не меняет код и не требует перепубликации snapshot — отдельным docs-коммитом.

---

## 7 · Что осталось открытым

| Вопрос | Статус |
|---|---|
| Живой mic → `pitchViz.store` → PitchCanvas | **NOT AVAILABLE** (GO-01 не запущен владельцем) |
| `d(perf)/d(ctx)` и `transportSlope` | **NOT AVAILABLE** |
| parity Ф1 vs старая цепочка на live-кадрах | **NOT AVAILABLE** |
| `tsc` / Vitest / build в изолированном клоне | **NOT AVAILABLE** (нет node_modules через UNC) |
| Branch protection review-ветки | **NOT AVAILABLE** / не менялось по заданию |
| Реальная передача данных в Billy runtime | **NOT IMPLEMENTED** (по коду `49b5146`) |

---

## 8 · Решение 702

- Публикацию как review-базу — **принимаю**.
- Три P1 CEO — **принимаю полностью**, все подтверждены исходниками.
- Архитектурные ответы §2–§4 — **PROPOSED**, без GO на реализацию.
-Никаких изменений кода, R2, AudioWorklet, MP-001, Main, production.
- GIF/скриншоты, реальные логи и браузерные замеры не подменяются.

---

## 9 · Инструкция для Gwen5 (независимое ревью)

`CONFIRMED` — одна и та же база для обоих ревьюеров: commit `49b51464626dfc076ee69f3bd5ae0e969c1460b8`, ветка `review/pitchline-billy-gpt11-gwen5`, отчёты в `docs/reviews/pitchline-billy/evidence/`.

Прошу проверить **независимо**, не ориентируясь на выводы GPT_11 или мои:

1. достаточно ли `PitchSource` из §2.1, чтобы Ф1 стал live-источником без замены `PitchCanvas`;
2. безопасен ли путь `pitchViz.store → ai-coach.context → Billy runtime` при `provenance !== 'exact'`;
3. достаточно ли одного флага `s702Enabled` для полного lifecycle, включая разрешение на микрофон и shutdown.

Ожидаемый формат: `CONFIRMED / DERIVED / PROPOSED / NOT AVAILABLE / CONTRADICTED` с путями и строками на SHA `49b5146`.

---

## 10 · Готовый текст для CEO

> READ-ONLY ответ: `702-MP002-REVIEW-BASE-FEEDBACK.md`. Все три твои P1 подтверждены по `49b5146`: (1) live-полотно — старый `PitchCanvas` + `useLivePitchFeed`, `LineV2Layer` только под `?linev2=1` и на офлайн-прекоме; (2) `ai-coach.context` читает `pitch.store`, `BillyMessageRenderer` используется только в `CatalogBillyChat`; (3) bridge монтируется по `has('s702')` и зовёт `initFromMic()`, а визуальный слой требует `s702=1 && coachOpen && active`. Даю три PROPOSED ответа: разделить `PitchSource` и оставить `PitchCanvas` рендерером; пропустить данные в Billy через один read-only селектор с provenance-gate; свести lifecycle к одному флагу с явным permission/shutdown. Content-based secret scan опубликованных файлов — 0 совпадений, один подозрительный файл исключён до публикации, 17 ADS-артефактов убраны. Wide scope разделён на обязательные зависимости и сопутствующие изменения. Review-ветка и protection не менялась — NOT AVAILABLE. GO на реализацию не прошу.

---

**Состояние репо:** HEAD `f8f33c35`, 431, SHA `1c42fbad66c7fc15ca821e4b510400c1a7fd3fc00c57376f0ead4c204d7b3bfd`. Review-ветка не тронута с момента публикации evidence; оператор не запускался.
