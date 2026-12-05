# 702 · R9-A REV 2.3 · SOURCE FACT PREFLIGHT

**Дата:** 2026-12-05 10:42 MSK
**Исполнитель:** 702
**Режим:** STRICT READ-ONLY. Оператор не запускался. Репозиторий не изменялся. GO не выдавался.
**Основание:** поручение GPT CEO «SOURCE FACT PREFLIGHT · R9-A REV 2.3 PREPARATION».
**Репозиторий:** WSL `/home/nikit/projects/beLive`, ветка `pitch-a8-sandbox`.

---

## 0. Главный результат (одним абзацем)

Таблица в поручении CEO (§A) содержит **фактическую ошибку**, которую нельзя переносить в контракт Gwen5: `useLivePitchFeed.ts` — **не второй физический аудиопоток 44,1 кГц**. Это рендер-сетка на **транспортном** клоке: `tContent = Math.round(transportSec * 44100)`, шаг сетки 10 Гц, `rms` принудительно 0. Числа `44100 / 4410 / 8820` — это знаменатель единиц и шаг **отрисовки**, а не каденс захвата. Физический захват там один — кадры движка (2048 при `ctx.sampleRate`). То есть в одном `meta` репозиторий сам смешивает `ClockDescriptor` и `FrameGridDescriptor` — ровно то смешение, от которого CEO предостерегает. Если отправить addendum как есть, Gwen5 закодирует в контракт ложный source fact.

---

## 1. Дополнительная аудиосетка

### 1.1 `useLivePitchFeed.ts` — паспорт

| Поле | Значение | Статус |
|---|---|---|
| Путь | `src/components/pitchviz/useLivePitchFeed.ts` | SOURCE-FACT |
| SHA256 | `5ac4c38cb0074d92d3771238b9a5e7eda1ccd86a65720dc24365834d6b21b490` | SOURCE-FACT |
| Строк | 559 | SOURCE-FACT |
| `SR` | `44100`, строка 28 | SOURCE-FACT |
| `HOP` | `4410`, строка 29 | SOURCE-FACT |
| `frameSamples` | `HOP * 2` = 8820, строки 264, 518, 541 | SOURCE-FACT |
| Источник значений | module-level `const`, **хардкод**; `ctx.sampleRate` в файле не читается ни разу | SOURCE-FACT |
| `confFloor` | 0.5 (264), 0.3 (518), 0.5 (541) — три разных значения на трёх вызовах | SOURCE-FACT |

### 1.2 Что на самом деле является клоком этого файла

```
:469   const tContent = Math.round(now * SR)
:455   // транспорт стоит — кадры не пишем (иначе на паузе «плывёт»)
:96    const now = useAudioStore.getState().currentTime
:106   const t = contentOf(useAudioStore.getState().currentTime)
```

`now` — это `useAudioStore.currentTime`, то есть **транспортное** время в секундах. Значит `tContent` — транспортные секунды, умноженные на 44 100, и `meta.sr = 44100` лишь возвращает их обратно при делении. Внутри файла единицы **самосогласованы**: `tContent / 44100` = транспортные секунды. Ошибки 8,16 % нет — моя ранняя формулировка «третий каденс 44,1 кГц» была неточной и здесь исправляется.

Отсюда следует:

- **Clock domain файла — транспортный**, не аудио.
- `sr=44100` — произвольный знаменатель единиц, выбранный ради 10 Гц сетки. Он не связан с частотой AudioContext.
- `hopSamples=4410 / frameSamples=8820` описывают **сетку отрисовки** (100 мс шаг, 200 мс окно), а не окно анализа.
- `rms: 0` жёстко (строка ~478) — RMS-сегментов этот путь не производит вообще.
- `source: 'blind' | 'none'` — это презентационный слой, не измерение.

### 1.3 Откуда берутся сами кадры

`onRefMessage` (`:100`) принимает сообщения движка (`m.tAudible` — время AudioContext), но **перештамповывает** их в транспортный клок через `contentOf(currentTime)`; комментарий `:102-105` объясняет, почему: транспорт стартует с нуля на каждом треке, ctx живёт с открытия страницы.

Живой голос приходит из `pitch.store` (`p.isSinging`, `p.midi`, `p.cents`, `p.confidence`). Это кадры `PitchEngineV2Adapter` — то есть **физический каденс 2048 при `ctx.sampleRate`** существует выше по потоку, но в `meta` этого файла он не отражён.

**Вывод (DERIVED):** в `useLivePitchFeed` физический каденс и сетка отрисовки живут в одном `meta`, где `sr/hopSamples/frameSamples` описывают сетку. Это готовый источник будущей путаницы в контракте.

### 1.4 Потребитель

`useLivePitchFeed` импортируется **только** из `src/components/RehearsalRail.tsx:81`. Ни `PitchCanvas`, ни `R3LivePanel` его не используют (`PitchCanvas` явно пишет, что не трогает его замок — `:113`, `:688`).

### 1.5 R3 — физический каденс (для контраста)

| Файл | SHA256 | Что фиксирует |
|---|---|---|
| `src/sandbox702/pitch/r3-live-cadence.ts` | `a2344eb88ebf63c38da9201e7cec6a757086957d4c5d6271cc52045d33cd3b47` | `sampleRateHz: 48000`, hop/frame = 2048, lag = 3 |
| `src/sandbox702/pitch/PitchEngineV2Adapter.ts` | `b6ce697fc6face3c7d1157698c080efaa44187542d13881084561e2353b115c5` | `const sr = ctx.sampleRate; const hop = buf.length` — каденс **runtime-derived** |
| `src/sandbox702/PitchVizBridge.tsx` | `4aa633e89b117100f6e804d24a0a8556e9094e3dafe6f5adc4abe174e2815ff6` | транспорт `sr:1000`, `deviceSr` отдельным полем |
| `src/sandbox702/R3LivePanel.tsx` | `0319dd7b60cda691e00ceeb78fe6a48ff05953d44e6ef8fd72799a24069a2803` | берёт `deviceSr`, иначе 48000 |

**Разделение по домен-типам (SOURCE-FACT по факту наличия):**

| Домен | Где живёт | Единицы |
|---|---|---|
| physical audio capture | `PitchEngineV2Adapter.ts` | сэмплы `ctx.sampleRate` |
| AudioContext | `PitchVizBridge.tsx` (`ctxAnchor`, `latencySec`) | секунды ctx |
| transport | `PitchVizBridge.tsx`, `useLivePitchFeed.ts` | секунды / 1000 мс |
| offline content | `contract.ts`, `reference-service.ts` | сэмплы `sr` эталона |

### 1.6 Дублирование типов каденса (новая находка)

В репозитории уже есть **два** типа, описывающих одно и то же:

- `src/sandbox702/pitch/clock-domain.ts:10` — `CadenceConfig { sampleRate, frameSamples, captureHopSamples, lagFrames }`, SHA `3fecc41c5b3f028c45b2d89b77f7a652551f0edfa7fb1b2788fe5ea17653c347`. Комментарий прямо: «config.hop 512 в mic-пути не используется».
- `src/sandbox702/pitch/live-clock.ts:13` — `CaptureClockSpec { frameSamples, captureHopSamples, sampleRate, lagFrames }`, SHA `fa00afe0063fbfcab783fb34a84497e1c55076c93ed2a1ac40fbb08f41f87d20`.

`FrameGridDescriptor` из REV 2.2 частично **уже существует** под двумя именами. Контракт должен не вводить третье, а назвать эти два и решить, какое канон. → **OPEN-OWNER**

---

## 2. Reanchor / generation

### 2.1 Что делает `reanchor()`

`src/sandbox702/PitchVizBridge.tsx:415-422`:

```
const reanchor = (t: number): void => {
  generation += 1;
  liveMap.ctxAnchor = getAudioCtx()?.currentTime ?? liveMap.ctxAnchor;
  liveMap.transportAnchor = t;
  liveMap.generation = generation;
  // НЕ чистим историю: tContent уже в транспортном времени, старые кадры остаются честными.
  // S4 (Соннет): seek/pause/rate — переякорь, а не амнезия.
};
```

| Утверждение | Статус |
|---|---|
| `generation` увеличивается на каждом reanchor | SOURCE-FACT |
| Якоря `ctxAnchor` / `transportAnchor` перезаписываются | SOURCE-FACT |
| История кадров **не очищается** (явный комментарий) | SOURCE-FACT |
| `generation` штампуется в каждый кадр | SOURCE-FACT — `:317 pushWindowed(buf, { ...f, generation })` |
| Вызовы: seek (`> 0.35 c`), смена `playbackRate` | SOURCE-FACT — `:424-430` |

### 2.2 Stale-frame rejection в runtime — **НЕ ПОДКЛЮЧЁН**

```
src/sandbox702/pitch/pitchviz.ts:126   export function isLiveFrameFresh(frameGeneration: number, m: LiveClockMap): boolean {
src/sandbox702/pitch/__tests__/pitchviz.test.ts:246,247   expect(isLiveFrameFresh(...))
```

Полный grep по `src/` даёт **ровно три** вхождения: определение и два ассерта в тесте. Ни один runtime-файл `isLiveFrameFresh` не вызывает.

**Статус: SOURCE-FACT.** Отбраковка кадров чужого поколения объявлена и протестирована, но в бою не исполняется.

Следствие (DERIVED): старый кадр поколения N и новый кадр поколения N+1 могут одновременно лежать в одном хранилище и участвовать в одном окне `hitTrack`. Наличие поля `generation` в типе — **не доказательство** действующей отбраковки. Ровно та формулировка, которую CEO запретил принимать за доказательство, — подтверждена фактом.

### 2.3 Обязательность `generation` в кадре

`src/sandbox702/pitch/pitchviz.ts:51` — `generation?: number` (опционально). `src/components/pitchviz/contract.ts:70` — `generation?: number` (опционально).

**Статус: CONTRADICTION.** Поле необязательное, а отбраковка на нём держится. Кадр без `generation` неотличим от кадра любого поколения.

---

## 3. Реальный контракт и пути

| Проверка | Результат | Статус |
|---|---|---|
| `src/sandbox702/pitch/contract.ts` | **НЕ СУЩЕСТВУЕТ** (`ls: cannot access`) | SOURCE-FACT |
| `src/components/pitchviz/contract.ts` | существует, 13 808 B, SHA `d09b48419cb3d89f92f1d48908fc1efd270638e890800fd22c509a0709b74f73` | SOURCE-FACT |
| Где объявлен `RefFrame` | `src/sandbox702/pitch/pitchviz.ts`, `extends Frame`, поле `generation?` | SOURCE-FACT |
| Где объявлен `Meta` | `src/components/pitchviz/contract.ts` | SOURCE-FACT |
| Кто создаёт live frame | `PitchVizBridge.tsx` (`pushWindowed`, `:317`) | SOURCE-FACT |
| `seq` в `Frame` / `RefFrame` | **отсутствует** | SOURCE-FACT |

**CONTRADICTION (документарная):** поручения CEO ссылаются на `src/sandbox702/pitch/contract.ts`. Такого файла нет. Правка обязательна в самих поручениях, а не только в документе Gwen5.

---

## 4. R2 canonical denominator

### 4.1 Факт реализации

```
src/sandbox702/pitch/hit-signal.ts:237  /** Доли зон. Знаменатель — кадры с reason === 'ok', не zone !== 'unclear'. */
src/sandbox702/pitch/hit-signal.ts:253    if (x.reason !== 'ok') continue;
src/sandbox702/pitch/card-params.ts:38  const judged = (v: CardVerdict): boolean => v.reason === 'ok'
```

| Вопрос поручения | Ответ | Статус |
|---|---|---|
| `reason === 'ok'` — условие включения в judged denominator? | Да, в обоих местах | SOURCE-FACT |
| Как считаются zone shares? | `zoneShares()`: `in/above/below` только по `reason === 'ok'`, `judged = in+above+below`, `inShare = inn/judged`, при `judged = 0` → `null` | SOURCE-FACT |
| Может ли `zone !== 'unclear'` дать иной знаменатель? | Да, и он **больше** — gap-кадры удерживают зону, но не судятся. Тест `hit-signal.test.ts:140-148` прямо это фиксирует: `expect(held).toBeGreaterThan(z.judged)` | SOURCE-FACT |
| Есть ли другие потребители, считающие знаменатель сами? | **ДА** — `card-params.ts:phraseAccuracy` | SOURCE-FACT |
| Единственный ли источник знаменателей? | **НЕТ** | CONTRADICTION |

### 4.2 Найденный второй счётчик

`src/sandbox702/pitch/card-params.ts` (SHA `1dad2f11f7722db6d1149fb1f63b7ee15df3c5ef162adfd1fbb03ab221d84f1b`), `phraseAccuracy`, строки ~139-163: файл строит массивы `isOk[]` / `isIn[]`, затем по каждой фразе **самостоятельно** считает `j` и `inn` и отдаёт `inShare: j >= minJudged ? inn / j : null`.

Правило `reason === 'ok'` он соблюдает (`:38`), но **считает сам**. Требование E.4 «Потребители не считают знаменатель самостоятельно» **сегодня нарушено в самом репозитории**.

Смягчающее: `minJudged = 30` по умолчанию — при малом `j` доля не выдаётся вовсе (`null`), это защита от шума. Но это второй независимый счётчик, и при расхождении правки в `hit-signal` фразы разойдутся с общим знаменателем.

### 4.3 Числовой контрпример (сконструированный, не измеренный)

**Статус: DERIVED / CONSTRUCTED.** Не замер репозитория.

Пусть на треке 10 кадров: 6 с `reason === 'ok'` (4 из них `zone='in'`, 2 `zone='above'`), 4 — gap-кадры с `zone='in'` (зона удержана, вердикта нет).

| Знаменатель | Значение | `inShare` |
|---|---|---|
| `reason === 'ok'` (канон) | 6 | 4/6 = **0,667** |
| `zone !== 'unclear'` (подмена) | 10 | 4/10 = **0,400** |

Разница — 40 % относительно, при том что ни один кадр не изменился. Именно поэтому подмена опасна: она не падает, она даёт «красивые» проценты.

### 4.4 Что нужно для опровергающей пробы

Мутация: в `zoneShares` заменить `if (x.reason !== 'ok') continue;` на `if (x.zone === 'unclear') continue;`. Проба обязана упасть на `hit-signal.test.ts:140` (`held > judged`) и на сумме долей. Сейчас такая проба существует фактически (тест уже сравнивает `held` и `judged`), но она не сформулирована как mutation-проба и не защищает `card-params`.

**OPEN-OWNER:** нужен ли `card-params` вообще как отдельный счётчик, или он должен брать `zoneShares` снаружи. Решает CEO, не 702.

---

## 5. ClockMap fixture — независимый пересчёт

**Чистая арифметика, без обращения к `PitchVizBridge`.** Вход: `seq 943 → 965632`, `seq 1037 → 1061888` (сэмплы 48 кГц), наблюдения `19997` и `22003` (тики 1 кГц).

| Гипотеза | raw 943 | → | raw 1037 | → | Δ к наблюдению |
|---|---|---|---|---|---|
| `+120 / floor` | 20237,3333 | 20237 | 22242,6667 | 22242 | **+240 / +239** |
| `−120 / floor` | 19997,3333 | 19997 | 22002,6667 | 22002 | 0 / **−1** |
| `−120 / round-half-up` | 19997,3333 | 19997 | 22002,6667 | 22003 | **0 / 0** |
| `−120 / round-half-even` | 19997,3333 | 19997 | 22002,6667 | 22003 | **0 / 0** |

Остатки до округления: `0,3333` и `0,6667` — стабильны во всех гипотезах, они свойство деления на 48, а не знака.

### 5.1 Что из этого следует

1. Пара `(19997, 22003)` воспроизводится **точно** только при `offset = −120` и округлении семейства `round`. При `floor` вторая точка даёт 22002.
2. Знак `+120` отвергается с запасом ~240 тиков — это не погрешность округления, это ошибка знака.
3. Опубликованная фикстура **согласуется** с `−120/round`, но **не доказывает** реальные часы: две точки не различают `round-half-up` и `round-half-even`, и не отделяют калибровку от правила.
4. Промах `−120/floor` ровно в 1 тик = 1 мс. Это **не** основание объявлять `floor` неверным в продукте — это основание не выдавать фикстуру за калибровку.

### 5.2 Проверка на дрейф (DERIVED)

Интервал в аудио: `1061888 − 965632 = 96256` сэмплов = `2005,3333` мс. Наблюдаемый интервал: `2006` мс. Расхождение `+0,667` мс за ~2 с — это **сумма двух ошибок округления** (0,333 + 0,333), а не признак того, что отношение частот отличается от 1/48.

**Вывод:** данных о дефекте rate ratio нет. Вся невязка объясняется знаком offset и правилом округления. Объявлять «часы плывут» — нельзя.

### 5.3 Единица `offsetTick`

`offsetTick = 5760` читается как 120 мс при 48 кГц и как 5,76 с при 1 кГц. В записи `ClockMap` единица не объявлена. **CONTRADICTION.** Фикстура работает только при трактовке «сэмплы 48 кГц», но ни одно поле этого не говорит.

---

## 6. Состояние рабочего дерева (свежий срез, READ-ONLY)

| Параметр | Значение | Статус |
|---|---|---|
| Branch | `pitch-a8-sandbox` | SOURCE-FACT |
| HEAD (полный) | `f8f33c357d8055f52797c6b3b4123863d9594c33` | SOURCE-FACT |
| Строк `git status --porcelain` | 431 | SOURCE-FACT |
| Разбивка | 41 `M`, 178 `D`, 212 `??` | SOURCE-FACT |
| SHA статуса | `1c42fbad66c7fc15ca821e4b510400c1a7fd3fc00c57376f0ead4c204d7b3bfd` | SOURCE-FACT |
| FROZEN diff (`engine-v3/`, `bridges/`, `track.orchestrator.ts`, `patchV1.ts`, `vendor/`) | **пусто** | SOURCE-FACT |
| Файлов в `src/sandbox702/pitch/` | 37 записей (35 `.ts` + `pcm-capture.processor.js` + `__tests__`) | SOURCE-FACT |
| «Пять файлов предполагаемого W3-0» | **список не передан** — сверить не с чем | **NOT-VERIFIABLE** |

Совпадение с исторической точкой из поручения (`f8f33c3` / 431 / `1c42fba…`) — **полное**. Дерево с момента предыдущего отчёта не двигалось.

Напоминание без изменений: backup tag сохраняет только закоммиченное дерево. 41 `M` + 178 `D` + 212 `??` он не сохраняет. Перед любым будущим GO нужен полный snapshot рабочего дерева.

---

## 7. Сводная таблица статусов

| # | Утверждение | Статус |
|---|---|---|
| 1 | `useLivePitchFeed` SR=44100, HOP=4410, frame=8820 — константы, не runtime-derived | SOURCE-FACT |
| 2 | `useLivePitchFeed` — транспортный клок, не аудио 44,1 кГц | SOURCE-FACT |
| 3 | `sr=44100` в этом файле — знаменатель единиц, а не частота захвата | DERIVED |
| 4 | В одном `meta` смешаны ClockDescriptor и FrameGridDescriptor | DERIVED |
| 5 | `reanchor()` повышает generation и не чистит историю | SOURCE-FACT |
| 6 | `isLiveFrameFresh` в runtime не вызывается | SOURCE-FACT |
| 7 | `generation` в типах опционально | CONTRADICTION |
| 8 | `src/sandbox702/pitch/contract.ts` отсутствует | SOURCE-FACT |
| 9 | `seq` отсутствует в `Frame` / `RefFrame` | SOURCE-FACT |
| 10 | R2 знаменатель = `reason === 'ok'` | SOURCE-FACT |
| 11 | Второй счётчик знаменателя — `card-params.phraseAccuracy` | CONTRADICTION |
| 12 | Фикстура ClockMap совместима только с `−120/round` | SOURCE-FACT |
| 13 | `+120` отвергается (+240/+239) | SOURCE-FACT |
| 14 | Единица `offsetTick` не объявлена | CONTRADICTION |
| 15 | Дрейфа rate ratio в фикстуре нет | DERIVED |
| 16 | `CadenceConfig` и `CaptureClockSpec` дублируют друг друга | CONTRADICTION |
| 17 | FROZEN не тронут | SOURCE-FACT |
| 18 | «Пять файлов W3-0» | NOT-VERIFIABLE |
| 19 | Реальная калибровка часов beLive | **OPEN-OWNER** (Q-01/Q-02) |
| 20 | Production rounding policy | **OPEN-OWNER** (Q-19) |

---

## 8. Что это меняет в поручениях (для CEO, кратко)

1. **§A таблицу — исправить.** `useLivePitchFeed` не «44 100 Hz / 4410 / 8820 аудиопоток», а транспортная рендер-сетка с знаменателем 44100. Два физических аудиопотока в репозитории **не найдены**; найден один физический (`PitchEngineV2Adapter`, `ctx.sampleRate`) и один транспортный рендер.
2. **§A.6 «считать source facts до перепроверки» — уже перепроверено**, статус меняется на SOURCE-FACT с поправкой формулировки.
3. **§D — добавить:** `FrameGridDescriptor` уже существует дважды (`CadenceConfig`, `CaptureClockSpec`); контракт должен выбрать канон, а не вводить третий тип.
4. **§E.4 — сейчас ложь в адресе.** `card-params.phraseAccuracy` считает знаменатель сам. Либо контракт объявляет его вторым легальным счётчиком, либо требует свести к `zoneShares`.
5. **§B — фикстура не доказывает калибровку**, только совместимость с `−120/round`. Формулировку «опубликованная fixture согласуется» можно оставить, «подтверждает» — нельзя.

---

## 9. Ограничения этого отчёта

- Числа §4.3 — сконструированный контрпример, не замер. Помечено.
- Полный текст Gwen5 REV 2.2 в рабочей среде 702 отсутствует. Всё, что здесь сказано про REV 2.2, относится к цитатам из сообщений CEO, а не к документу.
- «Пять файлов W3-0» не проверены: список не передан.
- Ни один файл репозитория не изменён, ни одна git-операция не выполнялась, оператор не запускался, GO не выдавался.
