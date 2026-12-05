# 702 · MP-001 FINAL REVIEW + GENERATION LIFECYCLE TRACE

**Дата:** 2026-12-05 12:10 MSK
**Режим:** READ-ONLY. Исходный репозиторий не изменён. Изолированная копия MP-001 не изменена. Оператор не запускался. Интеграции нет.
**База:** snapshot `064f4ea4…`, HEAD `f8f33c357d8055f52797c6b3b4123863d9594c33`, branch `pitch-a8-sandbox`
**Копия MP-001:** `/home/nikit/mp-001/beLive`

---

## A. MP-001 FINAL REVIEW

### A.1 Полный diff: snapshot baseline → MP-001

Получен сравнением `snapshot-verify-2026-12-05/beLive` против `mp-001/beLive` (не против HEAD — HEAD в грязном дереве даёт 221 файл и не является базой пакета).

```diff
--- src/sandbox702/pitch/pitchviz.ts
+++ src/sandbox702/pitch/pitchviz.ts
@@ -48,7 +48,7 @@
    * Поколение сессии (K3 Гвен_PE): кадр принадлежит конкретному проходу.
    * after seek старые кадры не должны попадать в контракт — визуал фильтрует по нему.
    */
-  generation?: number;
+  generation: number;
 }
 
 /** Порог уверенности ядра по умолчанию (совпадает с PITCH_V2_CONFIG.octConfFloor). */
```

```diff
--- src/sandbox702/PitchVizBridge.tsx
+++ src/sandbox702/PitchVizBridge.tsx
@@ -115,7 +115,7 @@
  * Любой msg движка → кадр контракта, включая silence/no_pitch (Sonnet S5).
  * Живой кадр живёт в миллисекундах транспорта (clockMap.sr = 1000).
  */
-function toFrame(m: LiveMsg, cm: LiveClockMap, source: 'ref' | 'blind'): RefFrame | null {
+function toFrame(m: LiveMsg, cm: LiveClockMap, source: 'ref' | 'blind'): Omit<RefFrame, 'generation'> | null {
   const transportSec = ctxTimeToTransportSec(m.tMs / 1000, cm);
   if (!Number.isFinite(transportSec)) {return null;}
   const isPitch = m.type === 'pitch' || m.type === undefined;
```

```diff
--- src/sandbox702/pitch/__tests__/pitchviz.test.ts
+++ src/sandbox702/pitch/__tests__/pitchviz.test.ts
@@ -11,6 +11,7 @@
 const mkFrame = (over: Partial<RefFrame> = {}): RefFrame => ({
   tContent: 0, f0Cents: 5700, source: 'ref', unconfirmed: false, conf: 1, voiced: true,
   depth: 0.02, rms: 0.1, octUp: false, kStar: 0, vetoReason: null, creak: false, residue: false,
+  generation: 0,
   ...over,
 });
 
@@ -256,3 +257,13 @@
     expect(m.fwd).toContain('latencySec');
   });
 });
+
+describe('MP-001 · generation обязателен для живого кадра', () => {
+  it('RefFrame с generation компилируется, без generation — нет', () => {
+    const ok: RefFrame = { ...mkFrame(), generation: 1 }
+    expect(ok.generation).toBe(1)
+    // @ts-expect-error MP-001: live-кадр без generation не компилируется
+    const bad: RefFrame = { ...mkFrame(), generation: undefined }
+    expect(bad).toBeDefined()
+  })
+})
```

### A.2 SHA до и после

| Файл | До | После |
|---|---|---|
| `src/sandbox702/pitch/pitchviz.ts` | `c3ef2bca494bd0374ac64efc5f000c1657859facf8674be82fdeb6d31b6cd982` | `9077680e2296b646bcf199a92117f6521021a212164bad75fc7896612f0fd87f` |
| `src/sandbox702/PitchVizBridge.tsx` | `4aa633e89b117100f6e804d24a0a8556e9094e3dafe6f5adc4abe174e2815ff6` | `d02348d1630b3e536993e184b9eda690087181572d723d667d52450f6a2c0e76` |
| `src/sandbox702/pitch/__tests__/pitchviz.test.ts` | `aa579155edf34900aab1451237cca0dcc8a12dc4aad307217220416a25c62788` | `b458facaa35b3b0a5a3aaa0ffe2e855e1224df817534e4ae90bf7f653fb6f05f` |
| `src/components/pitchviz/contract.ts` | `d09b48419cb3d89f92f1d48908fc1efd270638e890800fd22c509a0709b74f73` | **не изменён** |

### A.3 Финальные определения

```ts
// src/components/pitchviz/contract.ts:9-23 — НЕ ИЗМЕНЁН
export interface Frame {
  tContent: number; f0Cents: number | null; source: Source; unconfirmed: boolean
  conf: number; depth: number | null; rms: number; octUp: boolean
  kStar: -1 | 0 | 1 | null; vetoReason: string | null; creak: boolean; residue: boolean
  voiced?: boolean
  acoustic?: 'silence' | 'quiet' | 'voiced'
  analyzed?: boolean
  needsVerdict?: boolean
  octFolded?: boolean
}
```

```ts
// src/sandbox702/pitch/pitchviz.ts:38-52 — ИЗМЕНЁН
export interface RefFrame extends Frame {
  voiced?: boolean;
  refHzNum?: number | null;
  refAgeMs?: number;
  vadPassed?: boolean;
  generation: number;      // ← было generation?: number
}
```

### A.4 Все места создания

**`RefFrame` создаётся в двух местах:**

| Место | Строка | Что делает |
|---|---|---|
| `PitchVizBridge.tsx` → `toFrame()` | 118 | возвращает `Omit<RefFrame,'generation'> \| null`; поколение добавляется вызывающей стороной |
| `PitchVizBridge.tsx` → `pushWindowed(buf, { ...f, generation })` | 317 | единственная точка, где объект становится полным `RefFrame` |
| `__tests__/pitchviz.test.ts` → `mkFrame()` | 11 | тест-хелпер, `generation: 0` |

**`Frame` создаётся (не `RefFrame`) как минимум в:**
`contract.ts` (`adaptLegacy`, `adaptV1`), `useLivePitchFeed.ts:469` (живой тик), `pitch.store.ts`, `components/pitchviz/fixtures.ts`, `a8-*`, `pitchline/*`, `pitch/metrics.ts`, `pitch/analyze-log.ts`.

### A.5 Потребители и импорты

| Тип | Файлов | Список |
|---|---|---|
| `RefFrame` | 5 | `pitchViz.store.ts`, `pitch/pitchviz.ts`, `pitch/reference-line.ts`, `__tests__/pitchviz.test.ts`, `PitchVizBridge.tsx` |
| `Frame` (по ссылке) | 36 | `pitch.store.ts`, `pitchViz.store.ts`, `pitchviz/core.ts`, `useLivePitchFeed.ts`, `a8-smoothing.ts`, `a8-interpolate.ts`, `a8-raw-source.ts`, `octave-consistency.ts`, `fixtures.ts`, `reference-line-feed.ts`, `truth-metrics.ts`, `FullAvatar.tsx`, `pitchline/LineV2Layer.tsx`, `pitchline/hopCost.ts`, `pitchline/envelope.ts`, `R3LivePanel.tsx`, `hit-signal.ts`, `card-params.ts`, `metrics.ts`, `analyze-log.ts` и др. |

### A.6 Подтверждение отсутствия runtime-изменений

- В `PitchVizBridge.tsx` изменена **одна строка** — сигнатура `toFrame`. Тело функции (все ~30 строк) не тронуто.
- Строка `:317 pushWindowed(buf, { ...f, generation })` не тронута.
- Ни в один runtime-объект `generation` не добавлялся: он там был.
- `git diff --numstat` по `PitchVizBridge.tsx` против **snapshot** = `1/1`. Против HEAD он показывает `9/1`, потому что в базе уже лежал несохранённый блок `R1b` (`:380`) — он входит в исходный SHA `4aa633e8…` и к пакету отношения не имеет.
- Радиус по всему дереву: из 64 024 записей отличаются 5 — три файла пакета, `.git/index` (stat-кэш) и `node_modules/.vite/vitest/…/results.json` (артефакт прогона).

### A.7 Прогоны (точные результаты)

```
$ npx tsc --noEmit --listFiles | grep -c pitchviz.test.ts
1

$ npx tsc --noEmit
(вывод пуст)
exit=0

$ npx vitest run src/sandbox702/pitch/__tests__/pitchviz.test.ts \
    src/sandbox702/pitch/__tests__/r3-live-cadence.test.ts \
    src/sandbox702/pitch/__tests__/hit-signal.test.ts
 ✓  app  src/sandbox702/pitch/__tests__/hit-signal.test.ts (15 tests) 15ms
 ✓  app  src/sandbox702/pitch/__tests__/pitchviz.test.ts (21 tests) 16ms
 Test Files  3 passed (3)
      Tests  41 passed (41)
```

Гейт `--listFiles` важен: без него «tsc зелёный» не доказывает, что файл вообще проверялся. Файл в программе (1), `@ts-expect-error` израсходован (иначе TS2578 уронил бы tsc) — значит негативный кейс действительно не компилируется. Проба умеет падать.

### A.8 Поправка к моей же формулировке: `Frame` — НЕ доказанно offline-тип

Ты просил проверить это отдельно. Проверил — **утверждение «`Frame` = offline-кадр» не следует из usage/import graph**.

- `useLivePitchFeed.ts:469` создаёт **живой** кадр именно как `Frame` (`const frame: Frame = { … }`) и складывает его в `framesRef: useRef<Frame[]>`.
- `pitch.store.ts` (живой стор движка) оперирует `Frame`.
- `PitchCanvas`, `pitchline/*`, `a8-*` читают `Frame` в живом и офлайн-контекстах.

**Корректная формулировка:** `Frame` — **базовый тип кадра без поколения**, используемый и живым, и офлайн-путём. `generation` есть только у `RefFrame`. Моя спека MP-001 называла `Frame` «offline-кадром» — это упрощение, и его надо снять: оператор на него не опирался, но в контракт такое утверждение переносить нельзя.

---

## B. GENERATION LIFECYCLE TRACE

| # | Переход | Путь : строки | SHA файла | Что происходит с generation | Может ли устаревший кадр пройти | Проверка generation |
|---|---|---|---|---|---|---|
| 1 | присвоение | `PitchVizBridge.tsx:179` `let generation = 1` | `d02348d1…` | начальное значение | — | — |
| 2 | инкремент при reanchor | `:416 generation += 1` | `d02348d1…` | растёт на каждом seek/pause/rate | — | — |
| 3 | публикация в карту | `:419 liveMap.generation = generation` | `d02348d1…` | актуальное значение живёт в `liveMap` | — | — |
| 4 | штамп в кадр | `:317 pushWindowed(buf, { ...f, generation })` | `d02348d1…` | каждому кадру присваивается текущее поколение | — | нет |
| 5 | буфер / история | `:40-44 pushWindowed`, `BUFFER_MS = 600_000` (`:34`) | `d02348d1…` | кадр лежит в `buf: RefFrame[]` до 10 минут; обрезка **только по времени**, не по поколению | **да** | **нет** |
| 6 | публикация ref | `:248 publishRef(refBuf.slice(), …)` → `pitchViz.store.ts:130` | `d02348d1…` / `9766eb0e…` | поколение едет внутри кадров; `validatePublish` его не смотрит (`pitchviz.ts:345-357`) | **да** | **нет** |
| 7 | публикация voice | `:276 publishVoice(voiceBuf.slice())` → `pitchViz.store.ts:158` | `d02348d1…` / `9766eb0e…` | `voiceBuf: RefFrame[]` (`:223`) кладётся в слот `voice: VoiceFrame[]`. **В runtime объекты сохраняют `generation`**, тип его скрывает | **да** | **нет** |
| 8 | выборка потребителем | `R3LivePanel.tsx:47` `voice`, `:58 voice.slice(-MAX_VOICE)` | `0319dd7b…` | берутся последние N кадров, без разбора поколений | **да** | **нет** |

**Отдельно про `toVoice`.** Есть два разных пути, и их нельзя смешивать:

| Путь | Где | Что с generation |
|---|---|---|
| Мост (`PitchVizBridge` → `publishVoice`) | `:276` | **не теряется в runtime**: объекты `RefFrame` попадают в слот `VoiceFrame[]` со всеми полями; тип скрывает поле от потребителя |
| Витрина репетиции (`useLivePitchFeed`) | `toVoice()` `:276-281` | **теряется явно**: `map` копирует ровно 7 полей (`tContent, f0Cents, conf, octUp, kStar, vetoReason, rms`), остальное отбрасывается. Но вход — `Frame[]`, у которого поколения и не было |

**Это поправка к моему предыдущему утверждению.** Я писал «`toVoice()` теряет generation, поэтому фильтр на уровне UI невозможен в принципе». Точнее так: на пути моста данные **есть**, их скрывает только тип; на пути витрины данных **нет** по построению. Разница принципиальная для выбора варианта в §D.

---

## C. isLiveFrameFresh

### C.1 Тело

```ts
// src/sandbox702/pitch/pitchviz.ts:125-128
/** Кадр живого потока годится к показу только если его generation совпадает с текущим. */
export function isLiveFrameFresh(frameGeneration: number, m: LiveClockMap): boolean {
  return frameGeneration === m.generation;
}
```

### C.2 Все места упоминания (полный grep по `src/`)

| Файл | Строка | Тип |
|---|---|---|
| `pitch/pitchviz.ts` | 126 | определение |
| `pitch/__tests__/pitchviz.test.ts` | 5 | импорт |
| `pitch/__tests__/pitchviz.test.ts` | 246 | ассерт `false` |
| `pitch/__tests__/pitchviz.test.ts` | 247 | ассерт `true` |

**Runtime-вызовов: ноль.** Ни один файл вне теста функцию не вызывает.

### C.3 Ответы по пунктам

1. Тело — одна строка сравнения, см. C.1.
2. Все места — четыре, см. C.2.
3. **Runtime-вызова на реальном пути кадров нет ни одного.**
4. Актуальное поколение после `reanchor()` берётся из `liveMap.generation`, которое обновляется в `PitchVizBridge.tsx:419`.
5. Да, функция сравнивает поколение кадра с `m.generation` — логика верная, но она не подключена.
6. **Да, старый кадр проходит.** Буфер держит до 10 минут (`BUFFER_MS = 600_000`), обрезка по времени; `reanchor()` историю не чистит (явный комментарий `:420-421`: «НЕ чистим историю… переякорь, а не амнезия»); ни `publishRef`, ни `publishVoice`, ни потребитель поколение не проверяют.

**Вывод:** stale-frame rejection **не работает**. Функция существует, протестирована и не вызывается. Утверждать обратное нельзя.

---

## D. АРХИТЕКТУРНАЯ ГРАНИЦА: Option A vs Option B

### Option A — фильтровать в мосте до `toVoice()`

| Параметр | Значение |
|---|---|
| Точка изменения | `PitchVizBridge.tsx`, `publish()` перед `:276` (или внутри `pushWindowed`), сравнение `f.generation !== generation` |
| Runtime impact | **есть**: после reanchor часть кадров исчезает из стора |
| Файлов затронуто | 1 (`PitchVizBridge.tsx`) |
| Потребители | 0 изменений |
| Нужные тесты | unit на фильтр: кадр A до reanchor принят, после reanchor отброшен |
| Существующие функции | `isLiveFrameFresh(f.generation, liveMap)` — ровно для этого написана |
| Риск | **конфликт с зафиксированным решением.** `:420-421` прямо: «НЕ чистим историю: tContent уже в транспортном времени, старые кадры остаются честными. S4 (Соннет): seek/pause/rate — переякорь, а не амнезия». Option A эту позицию разворачивает |

### Option B — протащить generation в `VoiceFrame` и фильтровать у потребителя

| Параметр | Значение |
|---|---|
| Точка изменения | `contract.ts` (`VoiceFrame` + опциональное поле), `useLivePitchFeed.ts:276-281` (`toVoice`), потребители (`R3LivePanel.tsx:58`, `PitchCanvas`) |
| Runtime impact | на пути моста **нулевой** — объекты уже несут `generation`; на пути витрины значения нет, потребуется `null`/отсутствие |
| Файлов затронуто | 2–4 |
| Потребители | `R3LivePanel`, `PitchCanvas` (+ любые читатели `d.voice`) |
| Нужные тесты | типы (nullable), фильтр у потребителя, отсутствие регрессии офлайн-витрины |
| Существующие функции | `isLiveFrameFresh` (нужен `LiveClockMap`, у потребителя его может не быть) |
| Риск | nullable-семантика: у офлайн-кадров поколения нет, и «нет поколения» ≠ «устаревший». Смешение даст ложную отбраковку витрины |

### Что следует из source evidence

- Option A **дешевле** (1 файл) и использует уже написанную функцию, но **противоречит документированному решению S4** о «не амнезии».
- Option B **дороже**, но не спорит с S4: история остаётся, а отбраковка становится решением потребителя, а не удалением данных.
- Ключевой факт, который меняет цену Option B: на пути моста `generation` **уже в объектах**, поэтому это правка типа, а не данных.

**Не выбираю.** Это решение владельца: цена Option A — отмена решения S4; цена Option B — nullable-семантика в публичном типе. Оба варианта требуют отдельного GO и не входят в MP-001.

---

## E. TEST DESIGN (только план, без реализации)

| # | Сценарий | Вход | Ожидание | Где проверять |
|---|---|---|---|---|
| T-1 | Кадр поколения A до reanchor принимается | `liveMap.generation = 1`, кадр `generation = 1` | проходит | unit на фильтр |
| T-2 | После reanchor актуально B | `reanchor()` → `generation = 2` | `liveMap.generation === 2` | unit на `reanchor` |
| T-3 | Старый кадр A после reanchor отбрасывается | кадр `generation = 1`, карта `2` | не проходит | unit на фильтр |
| T-4 | Новый кадр B принимается | кадр `2`, карта `2` | проходит | unit на фильтр |
| T-5 | Переход через несколько поколений не пропускает старые | кадры 1, 2, 3; карта `4` | проходят только 4 | unit, параметризованный |
| T-6 | Офлайн-путь не получает live-семантику | офлайн-кадр без поколения | не отбраковывается | unit + type-level |
| T-7 | История/ring после reanchor не возвращает устаревший кадр в UI | буфер с A, затем reanchor | A не появляется в выборке потребителя | интеграционный на сторе |

Дополнительно обязательна **mutation-проба**: подмена сравнения `===` на `!==` в фильтре должна ронять T-3 и T-4. Без этого гейт слепой.

---

## F. SNAPSHOT COMPLETION

### F.1 Почему 64 025 против 64 024

`tar` включает **сам корневой каталог** `beLive/` как отдельную запись. Первая запись архива:

```
$ tar -tzf beLive-snapshot-2026-12-05.tar.gz | head -3
beLive/
beLive/.tmp-cr-res2.json
beLive/package-lock.json
```

Манифест считает содержимое каталога и корень не включает. Отсюда ровно +1: 64 024 + корень `beLive/` = 64 025. Расхождения в данных нет.

### F.2 Восстановление с сохранением режимов

Причина расхождения режимов — umask при распаковке (`0o777 → 0o755`, `0o664 → 0o644`). Сохранить исходные права:

```
tar -xzf beLive-snapshot-2026-12-05.tar.gz -C <каталог> --same-permissions --same-owner
```

`--same-permissions` (кратко `-p`) отключает применение umask. `--same-owner` имеет смысл только при распаковке от root; от обычного пользователя владелец будет текущим, и это нормально. Проверка после распаковки — тот же манифест: расхождений по режимам быть не должно.

### F.3 Checksum рядом с архивом

```
/home/nikit/beLive-snapshots/beLive-snapshot-2026-12-05.tar.gz.sha256   (100 B)
содержимое:
064f4ea4dfa65b7007787eff9d64deefd866c1487671952812962776cb70d2d9  beLive-snapshot-2026-12-05.tar.gz
```

Проверка: `cd /home/nikit/beLive-snapshots && sha256sum -c beLive-snapshot-2026-12-05.tar.gz.sha256`.

---

## G. Ограничения

- Продуктовый прогон не выполнялся: dev-сервер не поднимался, поведение в UI не наблюдалось. Компилятор и unit-тесты — не то же самое, что работающее приложение.
- `MAX_VOICE` и полный список читателей `d.voice` не перечислены построчно — потребителей `voice` больше, чем два; для решения по §D нужен отдельный проход.
- Никакого кода не написано, ничего не изменено, оператор не запускался.
