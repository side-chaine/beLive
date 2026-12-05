# 702 · MP-002 · GO-01 · FIRST AUTHENTICATED BROWSER BASELINE

**Режим:** GO на READ-ONLY runtime observation · **не GO на реализацию**
**Исходное состояние:** HEAD `f8f33c357d8055f52797c6b3b4123863d9594c33` · branch `pitch-a8-sandbox` · 431 строка статуса · SHA `1c42fbad66c7fc15ca821e4b510400c1a7fd3fc00c57376f0ead4c204d7b3bfd`
**Конечное состояние:** то же (проверено в конце документа)
**Статус сессии:** **NOT AVAILABLE** — владелец ещё не запускал первую авторизованную сессию. Все числа ниже — ожидаемые правила чтения, **не Observed values**. Ни один результат не симулирован.
**Версия:** `correction-pass-1` по отзыву `GO01-CEO-REVIEW.md` (units, derivative direction, null-safety, applied-rate chain). Предыдущая версия SHA `75e0a1a5748399c0fb0b4da4dbd8bdf675dd5233835253fdedfcfd993f6dbe6c` **отозвана** — её §5.3/§5.4 нельзя использовать.

> **Назначение файла:** подготовка команд и критериев чтения. Как только Никита пришлёт выводы консоли, они вносятся в этот же документ как раздел «Observed». До этого документ **не является** отчётом о проведённом браузерном тесте.

---

## 0 · ПРОВЕРЕННЫЙ API (по текущему исходнику, не по старым отчётам)

### 0.1 · Полные SHA прочитанных файлов

| Файл | SHA-256 | Строк |
|---|---|---|
| `src/sandbox702/pitch/r1-live-dump.ts` | `d8a9d9e110599254441d542d0b4f0373acb2fbab4d3a6159c54cf6322416f7cf` | 140 |
| `src/sandbox702/pitch/pitch-core-v2.ts` | `21dfd6602fabd4ab0fa7673155935bb6c91950d9f25dc65db532f5b011bc25eb` | 292 |
| `src/stores/pitchViz.store.ts` | `9766eb0e3bb0bd47ff98d55395e7f42895e0ef8c485f13ee28b6401b78afd558` | 164 |
| `src/components/pitchviz/contract.ts` | `d09b48419cb3d89f92f1d48908fc1efd270638e890800fd22c509a0709b74f73` | 252 |
| `src/audio/engine-v3/integration/V3StatePublisher.ts` | `a3307b66ddf6ee00be73e3797f43629a64727f6e00d3f8d339c7e8b453c2e35c` | 229 |
| `src/audio/engine-v3/core/TransportV3.ts` | `079e9f59f37abe8c8dde9501a0d7365ec6a7ca26f14c1f479d06638de5a32fd6` | 323 |
| `src/sandbox702/PitchVizBridge.tsx` | `4aa633e89b117100f6e804d24a0a8556e9094e3dafe6f5adc4abe174e2815ff6` | 460 |
| `src/sandbox702/pitch/PitchEngineV2Adapter.ts` | `b6ce697fc6face3c7d1157698c080efaa44187542d13881084561e2353b115c5` | 673 |
| `src/sandbox702/pitch/dip-select.ts` | `fac8a8b5bab04a3093bdecb9a935a1b0e5bcee8a79b49534ed39989b88d7b9b1` | 146 |
| `src/audio/engine-v3/core/HybridClock.ts` | `25033c3a3aa7831578f4b5efcb504fd6583148da651fd6edd538ad6c6b51abba` | 176 |

### 0.2 · `window.__s702R1Dump` — точная форма

`CONFIRMED`

```
r1-live-dump.ts:93   interface DumpApi {
r1-live-dump.ts:94     columns: readonly string[];
r1-live-dump.ts:95     lines: () => string[];
r1-live-dump.ts:97     objects: () => Array<Record<string, string>>;
r1-live-dump.ts:99     blockStamp: () => ReturnType<typeof blockStampOk>;
r1-live-dump.ts:100    text: () => string;
r1-live-dump.ts:101    download: () => void;
r1-live-dump.ts:102    clear: () => void;
```

`objects()` возвращает **строки**, а не числа (`:105-109`). Форматирование `fmt` (`:70-76`): числа → `toFixed(6)`, `null`/`undefined` → `'-'`. Поэтому перед арифметикой нужно привести значения через `Number(...)`, а `'-'` отфильтровать.

Поля колонок (`:53-65`), нужные для GO-01:

```
n, blockStartFrame, currentFrameAtPost, srActual, captureHopActual,
hopParamPassed, committedIndex, contentCenterSamples, contentCenterSec,
mainCtxNowAtReceive, receiveJitterMs, crossContextOffsetSec,
anchorUncertaintySec, liveSource, admissible, coreF0, coreConf
```

Установка: `installR1Dump()` вызывается один раз из `PitchEngineV2Adapter.ts:111`, идемпотентна (`r1-live-dump.ts:115-117`). Лимит 2000 строк, кольцевой буфер (`:68`, `:82`).

### 0.3 · Ключевое ограничение дампа: reference-потока в нём НЕТ

`CONFIRMED` — и это главная находка подготовки.

Vocal-ветка заканчивается `return` **до** вызова `_recordR1Dump`:

```
PitchEngineV2Adapter.ts:282   if (this._role === 'vocal') {
PitchEngineV2Adapter.ts:289     this._emit({ type: 'pitch', ..., timestamp: tContentSec });
PitchEngineV2Adapter.ts:298     this._emit({ type: 'no_pitch', rms: frameRms });
PitchEngineV2Adapter.ts:300     this._emit({ type: 'silence', rms: frameRms });
PitchEngineV2Adapter.ts:302     return;
...
PitchEngineV2Adapter.ts:440   // Р3: каждый V3-кадр mic-роли — в буфер ...
PitchEngineV2Adapter.ts:444   this._recordR1Dump({ ... });
```

Значит **все строки `__s702R1Dump` принадлежат mic-роли**. Поле `liveSource` — это НЕ метка потока, а источник питч-решения:

```
PitchEngineV2Adapter.ts:336   let source = gate.source;     // 'ref' | 'blind' | 'none'
PitchEngineV2Adapter.ts:342   source = 'blind';
PitchEngineV2Adapter.ts:372   source = 'none';
PitchEngineV2Adapter.ts:232   liveSource: args.source,
```

`CONFIRMED`: значения `'ref'`, `'blind'`, `'none'` описывают, **как выбран f0** (по эталону / вслепую / нет решения), а не «mic vs reference analyser». Группировка по `liveSource` **не разделяет clock domains**. Моя рекомендация в предыдущем сообщении была неверной — здесь она исправляется.

### 0.4 · `__s702S2Log`

`CONFIRMED`

```
PitchVizBridge.tsx:209  (window as any).__s702S2Log = {
                          lines: () => s2Lines.slice(),
                          text: () => s2Lines.join('\n') + '\n',
                          download: () => ...,
                          ...
```

Кольцевой буфер 40 строк (`:204`). Каждая строка содержит `iso`, `perf`, `micCtx`, `mainCtx`, `deltaMs`, `micSr`, `mainSr`, `micState`, `mainState`, `event`, `gen` (`:190-204`). Удаляется при размонтировании (`:446`).

### 0.5 · Дополнительные доступные точки

`CONFIRMED`

| Объект | Источник | Что даёт |
|---|---|---|
| `window.__pitchOwner` | `PitchVizBridge.tsx:167-168` | `'bridge'` если мост владеет рендером; `'tab'` → мост не монтируется |
| `window.__belive.transport` | `js/audio-facade-v3.js:17-19` | `currentTime`, `playbackRate`, `loopEnabled`, `addEventListener`, `setPlaybackRate` |
| `window.audioEngine.audioContext` | `js/audio-facade-v3.js:285-290` | геттер над `__belive.pipeline.ctx`, может быть `null` |
| `usePitchVizStore` (module) | `pitchViz.store.ts:95` | `getState()` → `{meta, ref, voice, seams, units, bridge}` (`contract.ts:73`) |
| `window.__s702` | `latencyProbe.ts:194-214` | мониторинг-латентность, **не питч** — в этом прогоне не использовать как источник часов |

`usePitchVizStore` не выставлен на `window`, но в Vite-dev доступен через dynamic import:

```js
await import('/beLive/src/stores/pitchViz.store.ts')
```

Проверено: `http://localhost:3000/beLive/src/stores/pitchViz.store.ts` → HTTP 200. Это **read-only** чтение существующего модуля, не изменение кода. Через него видны уже **пост-бриджевые** кадры (`voice[].tContent` в миллисекундах транспорта), но **не сырой** `tContentSec` адаптера.

---

## 1 · PREFLIGHT

### 1.1 · Какую сессию считать валидной

`CONFIRMED` (условие) / `NOT AVAILABLE` (сессия не запускалась)

1. Браузер — **авторизованный** Chrome Никиты. `?s702` без авторизации даёт `WelcomePage`, мост не монтируется (`App.tsx:259`, `:300`). Мой прошлый headless-прогон дошёл до ctx (running, 48 кГц), но не до моста — как раз по этой причине.
2. Dev-сервер уже работает: `http://localhost:3000/beLive/` (Vite, `@vite/client`, `/src/main`). Поднимать новый не надо.
3. Трек загружен, воспроизведение идёт, rate 1.0, микрофон разрешён.
4. В консоли выполняется preflight ниже, и **все** поля осмысленны.

### 1.2 · Выражение preflight (дано CEO, дополнено `__pitchOwner`)

```js
({
  transport: !!window.__belive?.transport,
  bridgeDump: !!window.__s702R1Dump,
  s2Log: !!window.__s702S2Log,
  pitchOwner: window.__pitchOwner ?? null,
  ctxState: window.audioEngine?.audioContext?.state ?? null,
  sampleRate: window.audioEngine?.audioContext?.sampleRate ?? null,
  pageHidden: document.hidden,
  currentTime: window.__belive?.transport?.currentTime ?? null,
  playbackRate: window.__belive?.transport?.playbackRate ?? null,
  loopEnabled: window.__belive?.transport?.loopEnabled ?? null
})
```

**Условие продолжения:** `transport === true`, `bridgeDump === true`, `s2Log === true`, `pitchOwner === 'bridge'`, `ctxState === 'running'`, `pageHidden === false`, `currentTime` растёт между двумя вызовами.

**STOP, если:** любой из API отсутствует, `pitchOwner === 'tab'` или `undefined`, `ctxState !== 'running'`, `currentTime` не растёт. WelcomePage/headless/синтетические значения **не подставляются**.

### 1.3 · Что записать перед началом

```js
window.__go01Start = {
  perf: performance.now(),
  ctx: window.audioEngine.audioContext.currentTime,
  tr: window.__belive.transport.currentTime,
  dumpRows: window.__s702R1Dump.lines().length,
  s2Lines: window.__s702S2Log.lines().length
};
window.__go01Start
```

---

## 2 · УСЛОВИЯ РЕАЛЬНОЙ СЕССИИ

### 2.1 · Пошаговые команды для владельца

`PROPOSED` — выполняет Никита, я не управляю его профилем.

1. Открыть авторизованный Chrome, зайти в beLive.
2. Открыть `http://localhost:3000/beLive/?s702`.
3. В DevTools → Console выполнить preflight из §1.2. Если STOP — прислать вывод и остановиться.
4. Загрузить трек, нажать Play, убедиться `playbackRate === 1.0` и `loopEnabled === false`.
5. Включить микрофон. Дождаться появления строк в `__s702R1Dump` (проверить: `window.__s702R1Dump.lines().length > 20`).
6. Убедиться, что reference-данные идут: `voice.length > 0` через импорт стора (§4.1) и/или в консоли появляется `[s702:v2] vocal first voiced f0=`.
7. Включить сэмплер пар из §5.2, **не переключая ничего в интерфейсе**.
8. Дать системе работать 60–90 секунд.
9. Выполнить команды сбора §3.3, §4.1, §5.4, §6.3 и прислать весь вывод одним сообщением.

**Запрещено в этой сессии:** seek, смена rate, loop, background, смена контекста. Всё это — GO-02.

### 2.2 · Что именно прислать

| Блок | Команда | Раздел |
|---|---|---|
| Preflight | §1.2 + §1.3 | 1 |
| Mic raw | §3.3 (`__go01Mic`) | 3 |
| Reference/voice | §4.1 (`__go01Store`) | 4 |
| Пары perf/ctx | §5.4 (`__go01Clock`) | 5 |
| Лог событий | §6.3 (`__go01Events`) | 6 |
| S2LOG | `__s702S2Log.text()` | 1 |

---

## 3 · MIC RAW DATA

### 3.1 · Что реально можно извлечь

`CONFIRMED` — все mic-строки, сырые поля перечислены в §0.2. Никакого преобразования шкалы между ворклетом и мостом нет: `timestamp: tContentSec` (`PitchEngineV2Adapter.ts:481`) → `ctxTimeToTransportSec(m.tMs/1000, cm)` (`PitchVizBridge.tsx:310`).

### 3.2 · Что считать, а что — нет

| Величина | Формула | Ожидаемый смысл |
|---|---|---|
| `C_i` | `blockStartFrame − n·2048` | константа = кадр контекста, на котором процессор начал первый блок; **не** проверка шкалы |
| `diff_i` | `currentFrameAtPost − blockStartFrame` | константа `F + φ`, `φ ∈ [0,128)` — фаза относительно render quantum |
| `D₀` | `mainCtxNowAtReceive − blockStartFrame/sr` | для глобального счётчика ≈ `42.667 мс + d`; это проверка **реализации**, а не выбор гипотезы |
| `measureToReceive` | `mainCtxNowAtReceive − contentCenterSec` | ≈ `149.333 мс + d` для mic-ветки |

`blockStamp()` **не использовать как доказательство**: `ok:false` ожидаемо, а `monotonic` — тавтология (`samplesFed = (n+1)·hop`, `PitchEngineV2Adapter.ts:191`). Вывод можно записать, но он не несёт информации о шкале.

### 3.3 · Выражение сбора (read-only)

```js
window.__go01Mic = (() => {
  const D = window.__s702R1Dump;
  const num = (v) => (v === '-' || v === '' || v == null) ? null : (Number.isFinite(+v) ? +v : v);
  const finite = (v) => typeof v === 'number' && Number.isFinite(v);
  const rows = D.objects().map(r => Object.fromEntries(Object.entries(r).map(([k,v]) => [k, num(v)])));

  // Каждая метрика фильтруется по СВОИМ полям: null в JS при арифметике превращается в 0.
  const Crows    = rows.filter(r => finite(r.n) && finite(r.blockStartFrame));
  const diffRows = rows.filter(r => finite(r.blockStartFrame) && finite(r.currentFrameAtPost));
  const D0rows   = rows.filter(r => finite(r.mainCtxNowAtReceive) && finite(r.blockStartFrame)
                                    && finite(r.srActual) && r.srActual > 0);
  const lateRows = rows.filter(r => finite(r.mainCtxNowAtReceive) && finite(r.contentCenterSec));

  const stat = (a) => a.length ? a.reduce((o,v) => ({
      n:o.n+1, min:Math.min(o.min,v), max:Math.max(o.max,v)
    }), {n:0,min:Infinity,max:-Infinity}) : {n:0,min:null,max:null};
  const wrap = (s) => ({...s, spread: s.min == null ? null : s.max - s.min});
  const C    = Crows.map(r => r.blockStartFrame - r.n*2048);
  const diff = diffRows.map(r => r.currentFrameAtPost - r.blockStartFrame);
  const D0   = D0rows.map(r => r.mainCtxNowAtReceive - r.blockStartFrame/r.srActual);
  const late = lateRows.map(r => r.mainCtxNowAtReceive - r.contentCenterSec);

  // НЕ поток и НЕ clock domain: ref|blind|none = источник решения о f0.
  const byPitchDecision = {};
  for (const r of lateRows) (byPitchDecision[r.liveSource] ??= []).push(r.mainCtxNowAtReceive - r.contentCenterSec);

  return {
    rowsTotal: rows.length,
    rowsPerMetric: {C: C.length, diff: diff.length, D0: D0.length, measureToReceive: late.length},
    srActual: [...new Set(rows.map(r => r.srActual).filter(finite))],
    hopActual: [...new Set(rows.map(r => r.captureHopActual).filter(finite))],
    C: wrap(stat(C)), diff: wrap(stat(diff)), D0: wrap(stat(D0)),
    measureToReceive: wrap(stat(late)),
    byPitchDecision: Object.fromEntries(Object.entries(byPitchDecision).map(([k,v]) => [k, wrap(stat(v))])),
    blockStamp: D.blockStamp(),
    first: rows[0] ?? null, mid: rows[Math.floor(rows.length/2)] ?? null, last: rows.at(-1) ?? null
  };
})();
window.__go01Mic
```

`NOT AVAILABLE` остаётся для всех метрик, у которых `rowsPerMetric[...] === 0` — пустой массив не должен читаться как «нулевая ошибка».

### 3.4 · Критерии чтения

| Наблюдение | Вывод |
|---|---|
| `C.spread === 0`, `diff.spread === 0` | цепочка `currentFrame → blockStartFrame → post` реализована стабильно |
| `diff.min === 2048`, `diff.max < 2176` | корректная фаза `< 128` сэмплов |
| `D₀` порядка десятков мс | `blockStartFrame` в ctx-шкале (ожидаемо по спецификации) |
| `D₀` порядка секунд | реализация расходится со спецификацией — отдельный разбор |
| `measureToReceive` ≈ 149 мс | обратное датирование штампа работает |
| `measureToReceive` ≈ 0 или отрицательно | штамп попал в момент получения — исходный дефект MP-002 жив |

---

## 4 · REFERENCE RAW DATA

### 4.1 · Что доступно, а что — нет

`CONFIRMED` (ограничение) / `NOT AVAILABLE` (сырой timestamp vocal).

- **Сырой `tContentSec` vocal-роли не логируется никуда** (§0.3). `_recordR1Dump` не вызывается на vocal-пути.
- В консоли один раз появляется `[s702:v2] vocal first voiced f0=` (`PitchEngineV2Adapter.ts:286`) — только факт старта, без времени.
- Доступны **пост-бриджевые** кадры через `usePitchVizStore`: `voice[]` (vocal-роль, `tContent` — миллисекунды транспорта) и `ref[]` (mic-роль).

```js
window.__go01Store = (async () => {
  const m = await import('/beLive/src/stores/pitchViz.store.ts');
  const s = m.usePitchVizStore.getState();
  return {
    voiceN: s.voice.length, refN: s.ref.length,
    voiceFirst: s.voice[0] ?? null, voiceMid: s.voice[Math.floor(s.voice.length/2)] ?? null,
    voiceLast: s.voice.at(-1) ?? null,
    refFirst: s.ref[0] ?? null, refLast: s.ref.at(-1) ?? null,
    meta: s.meta, bridge: s.bridge ?? null
  };
})();
window.__go01Store
```

### 4.2 · Что нужно было бы логировать (НО НЕ ЛОГИРУЕТСЯ — код править запрещено)

`NOT AVAILABLE` — констатация пробела, не задание на правку.

Для полного ответа на «в какой шкале reference timestamp»needed бы один вызов `_recordR1Dump` в vocal-ветке до `:302` с полями `role='vocal'`, `tContentSec`, `source='analyser'`, `stamp=null`. Этого нет. Пока его нет:

- шкала vocal выводится **из кода** — `:275` `performance.now() / 1000 - (lag+0.5)*hop/sr`, то есть page-шкала;
- фактическое значение **`P` для vocal** измерить можно, но только парой `perf/ctx` (§5), а не из дампа;
- утверждение «reference поток активен» подтверждается только через `voice.length > 0` и/или лог `vocal first voiced`.

### 4.3 · Разделение четырёх моментов

| Поток | Измерение | Передача | Получение | Шкала метки |
|---|---|---|---|---|
| mic | `currentFrame` ворклета → `contentCenterSec` | `port.postMessage` (processor:33) | `port.onmessage` (Adapter:589) | `AudioContext` (секунды) |
| vocal | `performance.now()` (Adapter:275) | `_emit` → bridge `onMsg` | `port.onmessage` | `performance.now()` (секунды страницы) |

`CONFIRMED` (по коду). Фактические значения — `NOT AVAILABLE` до прогона.

---

## 5 · СРАВНЕНИЕ CLOCK DOMAINS

### 5.1 · Почему одной точки мало

`CONFIRMED`: `d(perf)/d(ctx)` не гарантирован спецификацией. Одна пара даёт только `P = perf/1000 − ctx`, причём `P` меняется между загрузками (в старых логах 2.28 / 2.02 / 2.87 с). Нужна серия и регрессия по всем точкам.

### 5.2 · Сэмплер пар (read-only)

```js
window.__go01Pairs = [];
window.__go01PairsOn = () => {
  const ac = window.audioEngine.audioContext;
  const tr = window.__belive.transport;
  const id = setInterval(() => {
    let ts = null;
    try { ts = ac.getOutputTimestamp(); } catch (e) {}
    window.__go01Pairs.push({
      perf: performance.now(), ctx: ac.currentTime, state: ac.state,
      tr: tr.currentTime, rate: tr.playbackRate, loop: tr.loopEnabled,
      tsCtx: ts ? ts.contextTime : null, tsPerf: ts ? ts.performanceTime : null
    });
  }, 1000);
  window.__go01PairsOff = () => clearInterval(id);
  console.log('pairs armed');
};
// запустить: window.__go01PairsOn()
// через 60–90 с: window.__go01PairsOff()
```

### 5.3 · Единицы измерения (обязательно до регрессии)

| Поле | Единица в сыром объекте | Нормализация |
|---|---|---|
| `perf` | **мс** (`performance.now()`) | `/1000` |
| `tsPerf` | **мс** (`getOutputTimestamp().performanceTime`) | `/1000` |
| `ctx` | **с** (`AudioContext.currentTime`) | нет |
| `tsCtx` | **с** (`getOutputTimestamp().contextTime`) | нет |
| `tr` | **с** (`transport.currentTime`) | нет |

Старая версия §5.3 смешивала мс и с: `fit('perf','ctx')` давал ≈0.001, а не 1; `fit('perf','tr')` давал `rate/1000`, а не `rate`. **Эта интерпретация снята.**

### 5.4 · Обработка — нормализованная, центрированная регрессия

```js
const toSeconds = {
  perf: v => v / 1000,
  ctx: v => v,
  tr: v => v,
  tsPerf: v => v / 1000,
  tsCtx: v => v,
};

// X = первый аргумент, Y = второй. Центрирование убирает потерю точности
// на больших абсолютных значениях performance.now().
const fit = (rows, xKey, yKey) => {
  const points = rows
    .map(p => [toSeconds[xKey](p[xKey]), toSeconds[yKey](p[yKey])])
    .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  const n = points.length;
  if (n < 2) return { n, note: 'NOT AVAILABLE: fewer than two finite pairs' };
  const meanX = points.reduce((s, p) => s + p[0], 0) / n;
  const meanY = points.reduce((s, p) => s + p[1], 0) / n;
  const den = points.reduce((s, p) => s + (p[0] - meanX) ** 2, 0);
  if (den === 0) return { n, note: 'NOT AVAILABLE: X has no spread' };
  const slope = points.reduce((s, p) => s + (p[0] - meanX) * (p[1] - meanY), 0) / den;
  const residuals = points.map(([x, y]) => y - (meanY + slope * (x - meanX)));
  return {
    n,
    slope,
    meanAbsResidualMs: residuals.reduce((s, e) => s + Math.abs(e), 0) / n * 1000,
    maxAbsResidualMs: Math.max(...residuals.map(Math.abs)) * 1000,
  };
};

window.__go01Clock = (() => {
  const rows = window.__go01Pairs.filter(x =>
    x.state === 'running' && x.loop === false &&
    Number.isFinite(x.perf) && Number.isFinite(x.ctx) && Number.isFinite(x.tr)
  );
  const outputRows = rows.filter(x =>
    Number.isFinite(x.tsPerf) && Number.isFinite(x.tsCtx)
  );
  const P = rows.map(x => x.perf / 1000 - x.ctx);
  const ctxPerPerf       = fit(rows, 'perf', 'ctx');
  const perfPerCtx       = fit(rows, 'ctx', 'perf');
  const transportPerPerf = fit(rows, 'perf', 'tr');
  const transportPerCtx  = fit(rows, 'ctx', 'tr');
  const outputCtxPerPerf = fit(outputRows, 'tsPerf', 'tsCtx');
  const factorizationExpected = Number.isFinite(transportPerPerf.slope) && Number.isFinite(perfPerCtx.slope)
    ? transportPerPerf.slope * perfPerCtx.slope : null;
  const factorizationObserved = Number.isFinite(transportPerCtx.slope)
    ? transportPerCtx.slope : null;
  return {
    n: rows.length,
    Pfirst: P[0] ?? null, Plast: P[P.length - 1] ?? null,
    PspreadMs: P.length ? (Math.max(...P) - Math.min(...P)) * 1000 : null,
    ctxPerPerf, perfPerCtx, transportPerPerf, transportPerCtx, outputCtxPerPerf,
    factorizationExpected, factorizationObserved
  };
})();
window.__go01Clock
```

### 5.5 · Критерии чтения — исправленное направление

Все наклоны **безразмерны** после нормализации в секунды. `meanAbsResidualMs` и `maxAbsResidualMs` — **мс**.

| Величина | Что это | Ожидание при baseline (rate 1.0, loop off) |
|---|---|---|
| `ctxPerPerf.slope` | `d(ctx)/d(perf)` | близко к 1 |
| `perfPerCtx.slope` | `d(perf)/d(ctx)` | близко к обратному `ctxPerPerf` |
| `transportPerPerf.slope` | `d(transport)/d(perf)` | близко к `rate` = 1.0 |
| `transportPerCtx.slope` | `d(transport)/d(ctx)` — **то, что нужно мосту** | ≈ `transportPerPerf.slope * perfPerCtx.slope` |
| `outputCtxPerPerf.slope` | `d(tsCtx)/d(tsPerf)` | близко к 1, если достаточно пар |
| `factorizationExpected` vs `factorizationObserved` | перекрёстная проверка | должны совпасть в пределах остатка |

**Направление:** прежняя запись `transportPerCtx = rate · ctxPerPerf` была неверна. Верно:

```
transportPerCtx = transportPerPerf · perfPerCtx
                = transportPerPerf / ctxPerPerf
```

Если `ctxPerPerf ≈ 1`, обе формы совпадают численно — именно поэтому ошибка не проявилась на WelcomePage-замерах. Не задавать pass/fail-допуск до получения остатков и длительности прогона: сначала сообщить slopes и residuals.

Если в окне регрессии случились `statechange` (suspend/interruption) или замена контекста — данные **не склеивать**, а разбить на отдельные калибровочные эпохи или повторить baseline.

`outputLatency` **не добавляется** ни в одно преобразование координат. `getOutputTimestamp()` годится для наклона, не для абсолютного `P`.

### 5.6 · `_appliedRate` НЕ является доказанным effective rate

`CONFIRMED` (трассировка цепочки, исходники):

```
TransportV3.ts:70   if (this._appliedRate === rate) return
TransportV3.ts:71   this._appliedRate = rate
TransportV3.ts:72   this._pipelineController?.setPlaybackRate(rate)
HybridPipelineService.ts:485-490  setPlaybackRate → void this._stretchPool.scheduleRateAll(rate, 0)
StretchInstancePool.ts:200-208     scheduleRateAll → Promise.allSettled(inst.scheduleRate(...))
StretchInstance.ts:205-212        async scheduleRate → await node.schedule({...})
vendor/SignalsmithStretch.mjs:183-200  schedule → remoteMethods.schedule(obj)
vendor/SignalsmithStretch.mjs:683-688  post() → audioNode.port.postMessage([id, ...data])
vendor/SignalsmithStretch.mjs:188      outputTime = objIn.outputTime ?? objIn.output ?? currentTime + outputLatencySeconds
```

Три факта:

1. `_appliedRate` присваивается **до** вызова контроллера.
2. `HybridPipelineService.setPlaybackRate` и `scheduleRateAll` — **fire-and-forget** (`void`), а `StretchInstance.scheduleRate` — `async` с `await` на ответе ворклета.
3. Фактическая граница — момент обработки `schedule` **внутри AudioWorklet**, с `outputTime = currentTime + outputLatencySeconds`. ни одного `ctx`-штампа в момент применения код не сохраняет.

Значит `_appliedRate` = **commanded rate**, а не effective rate. В геттере его можно называть только `rateCommanded`. Для контракта нужны три отдельные величины: `rateRequested` (UI/запрос), `rateCommanded` (коллбэк throttler'а) и `rateEffective` (реальная граница в аудиодвижке с меткой домена). Пока последняя не наблюдаема — `rateEffective: NOT AVAILABLE`.

Дополнительно: `StemPlayerV3.setLiveRate()` (`:284`) в этой ревизии **не имеет вызывающих** — комментарий `TransportV3.ts:74` утверждает обратное. Фолбэк-путь `this._fallbackSource.playbackRate.value = rate` (`StretchInstance.ts:213`) синхронен, но это деградированный режим, не основная шина.

---

## 6 · РЕАЛЬНЫЕ СОБЫТИЯ

### 6.1 · Проверенные имена, targets и payloads

`CONFIRMED`

| Событие | Target | Payload | Источник |
|---|---|---|---|
| `seek` | TransportV3 (instance) | `{detail:{time}}` | `TransportV3.ts:215` |
| `ratechange` | TransportV3 (instance) | `{detail:{rate}}` | `TransportV3.ts:112-114`, `:246` |
| `statechange` | TransportV3 (instance) | `{detail:{state}}` | `TransportV3.ts:109` |
| `audioglitch` | TransportV3 (instance) | Event без detail | `TransportV3.ts:143`, `:153`, `:225`, `:57` |
| `seek-position-changed` | eventBus (Audio) | `{currentTime, duration}` | `V3StatePublisher.ts:86` |
| `playback-state-changed` | **window** | `{isPlaying, currentTime, duration}` | `V3StatePublisher.ts:137` |
| `loop-set` | **document** | `{startTime, endTime}` | `TransportV3.ts:264` |
| `loop-cleared` | **document** | `{time, wasActive}` | `TransportV3.ts:281` |
| `loopcompleted` | **document** | `{previousTime, newTime, loopStart, loopEnd}` | `V3StatePublisher.ts:167` |
| `visibilitychange` | document | — | `V3StatePublisher.ts:61`, `HybridClock.ts:57` |
| `statechange` | AudioContext (instance) | — (читать `ac.state`) | `HybridClock.ts:49` |

**Не подписываться** на `loopstart`, `playbackRateChanged`, `audioEngine.audioContext.oncontextchange` — таких событий нет.

### 6.2 · Logger (read-only, в baseline только armed)

```js
window.__go01Events = [];
window.__go01EventsOn = () => {
  const tr = window.__belive.transport;
  const ac = window.audioEngine.audioContext;
  const rec = (name, src, detail) => window.__go01Events.push({
    name, src,
    perf: performance.now(), ctx: ac.currentTime,
    tr: tr.currentTime, rate: tr.playbackRate,
    detail: detail ?? null
  });
  const onTr = (name) => (e) => rec(name, 'transport', (e && e.detail) ? e.detail : null);
  const onDoc = (name) => (e) => rec(name, 'document', (e && e.detail) ? e.detail : null);
  const h = {
    seek: onTr('seek'), ratechange: onTr('ratechange'),
    statechangeTr: onTr('statechange-tr'), audioglitch: onTr('audioglitch'),
    playState: (e) => rec('playback-state-changed','window', e && e.detail ? e.detail : null),
    loopSet: onDoc('loop-set'), loopCleared: onDoc('loop-cleared'), loopCompleted: onDoc('loopcompleted'),
    visibility: () => rec('visibilitychange','document', {hidden: document.hidden}),
    ctxState: () => rec('statechange','audiocontext', {state: ac.state})
  };
  tr.addEventListener('seek', h.seek);
  tr.addEventListener('ratechange', h.ratechange);
  tr.addEventListener('statechange', h.statechangeTr);
  tr.addEventListener('audioglitch', h.audioglitch);
  window.addEventListener('playback-state-changed', h.playState);
  document.addEventListener('loop-set', h.loopSet);
  document.addEventListener('loop-cleared', h.loopCleared);
  document.addEventListener('loopcompleted', h.loopCompleted);
  document.addEventListener('visibilitychange', h.visibility);
  ac.addEventListener('statechange', h.ctxState);
  window.__go01EventsOff = () => {
    tr.removeEventListener('seek', h.seek);
    tr.removeEventListener('ratechange', h.ratechange);
    tr.removeEventListener('statechange', h.statechangeTr);
    tr.removeEventListener('audioglitch', h.audioglitch);
    window.removeEventListener('playback-state-changed', h.playState);
    document.removeEventListener('loop-set', h.loopSet);
    document.removeEventListener('loop-cleared', h.loopCleared);
    document.removeEventListener('loopcompleted', h.loopCompleted);
    document.removeEventListener('visibilitychange', h.visibility);
    ac.removeEventListener('statechange', h.ctxState);
    console.log('events off, rows =', window.__go01Events.length);
  };
  console.log('events armed');
};
// в baseline: window.__go01EventsOn() — и НИЧЕГО не переключать
```

### 6.3 · Сбор

```js
window.__go01EventsOff && window.__go01EventsOff();
({count: window.__go01Events.length, events: window.__go01Events.slice(0, 40)})
```

В baseline ожидается `count` ≈ 0–2 (только `playback-state-changed` от старта). Любое `seek`/`ratechange`/`loop*` в baseline означает, что сценарий нарушен.

---

## 7 · ПРОВЕРКА SAMPLE SUPPORT

### 7.1 · Три разных понятия — все реально существуют

`CONFIRMED` (по цепочке данных). Здесь исправляется моя прошлая формулировка: я объявлял одну из двух формул «неверной». Это было **излишне сильно** — обе верны, но для разных поддержек.

| # | Понятие | Интервал | Доказательство |
|---|---|---|---|
| 1 | **Физические сэмплы, поданные в детектор** | `[bsf, bsf + F)` = `[ts + lag·H − F/2, ts + lag·H + F/2)` = `[ts + 106.667, ts + 149.333)` мс | `processor:33` шлёт 2048 сэмплов; `Adapter:279` `processFrame(buf, sr, hop)` получает **этот же** `buf` |
| 2 | **Content timestamp результата** | `ts = (bsf + F/2 − lag·H)/sr` | `clock-domain.ts:50-53`; результат относится к блоку на `lag` назад |
| 3 | **Временна́я поддержка коммита Viterbi** | `[ts − F/2, ts + F/2)` = `[ts − 21.333, ts + 21.333)` мс | `pitch-core-v2.ts:118-122` «Returns the COMMITTED frame (lag L behind)»; `:252-267` backtracking на `lag+1` шагов |

Обе формулы из предыдущих отчётов корректны:
- `[ts + lag·H ± F/2)` — это **поданные сэмплы** (пункт 1);
- `[ts ± F/2)` — это **коммиченный контент** (пункт 3).

Ошибка была не в арифметике, а в отсутствии метки: я называл «support» то одно, то другое. Для epoch mapping релевантен **пункт 3** (контент, к которому относится f0); для анализа задержки доставки — **пункт 1** (когда физически пришли сэмплы).

### 7.2 · Что сохранить в первой сессии

`CONFIRMED` — все поля уже есть в дампе:

```
blockStartFrame, currentFrameAtPost, contentCenterSamples, contentCenterSec,
committedIndex, srActual, captureHopActual, hopParamPassed, mainCtxNowAtReceive
```

Проверка на реальных данных (выражение §3.3 уже её считает):

```
committedIndex === n − 3                       для всех строк
contentCenterSamples === blockStartFrame + 1024 − 3·2048
contentCenterSec === contentCenterSamples / srActual
```

Если эти три тождества выполняются — цепочка «какой блок подан → какому контенту приписан результат» подтверждена **данными**, а не только формулой. Это именно то, чего требовал CEO.

### 7.3 · Выражение проверки

```js
window.__go01Support = (() => {
  const rows = window.__s702R1Dump.objects().map(r => Object.fromEntries(
    Object.entries(r).map(([k,v]) => [k, (v==='-'||v==='') ? null : +v])));
  const g = rows.filter(r => r.blockStartFrame !== null && r.contentCenterSamples !== null);
  const bad = g.filter(r =>
    r.committedIndex !== r.n - 3 ||
    r.contentCenterSamples !== r.blockStartFrame + 1024 - 3*2048 ||
    Math.abs(r.contentCenterSec - r.contentCenterSamples/r.srActual) > 1e-5);
  return {
    rows: g.length,
    mismatches: bad.length,
    examples: bad.slice(0, 5),
    committedIndexDelta: [...new Set(g.map(r => r.committedIndex - r.n))]
  };
})();
window.__go01Support
```

---

## 8 · ЧТО ПОДТВЕРЖДЕНО

Все пункты раздела — по исходнику. **Ни один не является результатом браузерной сессии.**

| # | Утверждение | Статус |
|---|---|---|
| 1 | `__s702R1Dump` есть 6 методов; `objects()` возвращает строки, `'-'` для null | **CONFIRMED** |
| 2 | Дамп содержит **только mic-роль**; vocal-ветка делает `return` до `_recordR1Dump` | **CONFIRMED** |
| 3 | `liveSource` ∈ `ref`/`blind`/`none` — источник f0, не метка потока | **CONFIRMED** |
| 4 | `blockStamp()` бесполезен как чек шкалы; `monotonic` — тавтология | **CONFIRMED** |
| 5 | mic timestamp в ctx-шкале: `currentFrame` → `contentCenterSec` → `m.timestamp` без пересчёта | **CONFIRMED** |
| 6 | vocal timestamp в page-шкале: `performance.now()/1000 − (lag+0.5)·hop/sr` | **CONFIRMED** |
| 7 | Viterbi fixed-lag: результат относится к блоку на 3 назад | **CONFIRMED** |
| 8 | Три поддержки (поданные сэмплы / метка / коммит) различны; обе прежние формулы верны с метками | **CONFIRMED** |
| 9 | `__pitchOwner === 'tab'` ⇒ мост не монтируется | **CONFIRMED** |
| 10 | `usePitchVizStore` доступен через `await import('/beLive/src/stores/pitchViz.store.ts')` (HTTP 200) | **CONFIRMED** |
| 11 | События и их targets перечислены в §6.1; `loop*` уходят на `document`, мост на них не подписан | **CONFIRMED** |
| 12 | Мост не имеет `loopEnabled` (`audio.store.ts`, 62 строки) | **CONFIRMED** |
| 13 | Dev-сервер жив и отдаёт Vite-сборку на `:3000/beLive/` | **CONFIRMED** (проверено HTTP) |

---

## 9 · ЧТО ОСТАЛОСЬ НЕИЗВЕСТНЫМ

| # | Пробел | Статус | Почему |
|---|---|---|---|
| 9.1 | Все реальные числа P-1/P-2 | **NOT AVAILABLE** | сессия не запускалась |
| 9.2 | Сырой `tContentSec` vocal-роли | **NOT AVAILABLE** | не логируется; vocal return до дампа |
| 9.3 | Фактический `d(perf)/d(ctx)` | **NOT AVAILABLE** | нет серии пар |
| 9.4 | Реальные `C`, `diff`, `D₀` | **NOT AVAILABLE** | нет дампа |
| 9.5 | Подтверждение, что Bridge реально работал | **NOT AVAILABLE** | нет preflight'а из авторизованной сессии |
| 9.6 | Поведение при `statechange` / фоновой вкладке | **NOT AVAILABLE** | GO-02 |
| 9.7 | Наклон при rate 0.8 | **NOT AVAILABLE** | GO-02 |
| 9.8 | Поведение при seek / loop | **NOT AVAILABLE** | GO-02 |
| 9.9 | Реальная фаза `φ` блока | **NOT AVAILABLE** | нет дампа |

Явной оговорки требует 9.2: CEO просил «если reference поток нельзя достоверно извлечь из существующего дампа — не додумывай значения, сообщи, что нужно логировать, но не меняй код». Так и сделано: пробел зафиксирован, минимальная требуемая правка описана в §4.2, **код не тронут**.

---

## 10 · СЛЕДУЮЩИЙ РЕКОМЕНДУЕМЫЙ БРАУЗЕРНЫЙ ТЕСТ

`PROPOSED` — только после анализа baseline и отдельного решения CEO.

**GO-02A — events and discontinuities:** armed logger из §6.2 + owner выполняет:
1. seek вперёд ~0.2 с (короткий);
2. seek назад ~0.2 с (короткий);
3. seek вперёд ~2 с (длинный);
4. rate 1.0 → 0.8 через UI;
5. loop on (span ~0.5 с), 3 оборота, loop off;
6. пауза/возобновление.

Снимать: `__go01Events`, `__s702S2Log.text()`, `generation` из S2LOG, `store.currentTime` до/после, `usePitchVizStore.meta.generation`/`sessionId`.

**GO-02B — clock slope:** 60 с при rate 1.0 и 60 с при rate 0.8, два независимых эксперимента (прямой `transport.setPlaybackRate` отдельно от UI), регрессия по всем точкам, `loop === false`, без seek.

**GO-02C — background/suspend:** probe со `statechange` из предыдущего отчёта.

Порядок сохраняется: **реальные данные → контракт → код → снова браузер**. Ни один из GO-02 не начат.

---

## 11 · СОСТОЯНИЕ РЕПО И ГРАНИЦЫ

```
HEAD на входе:    f8f33c357d8055f52797c6b3b4123863d9594c33
HEAD на выходе:   f8f33c357d8055f52797c6b3b4123863d9594c33
branch:           pitch-a8-sandbox
status на входе:  431 строка, SHA 1c42fbad66c7fc15ca821e4b510400c1a7fd3fc00c57376f0ead4c204d7b3bfd
status на выходе: 431 строка, SHA 1c42fbad66c7fc15ca821e4b510400c1a7fd3fc00c57376f0ead4c204d7b3bfd
```

Исходники не менялись. Оператор не запускался. playbackRate/seek/loop не переключались. R2, AudioWorklet, MP-001, production не тронуты. Интеграции нет. GO на реализацию не выдавалось.

**Единственное действие вне чтения файлов:** HTTP GET к уже работающему dev-серверу (`localhost:3000`) для проверки доступности Vite-модуля. Состояние приложения не менялось.

---

## 12 · ПЕРЕДАЧА CEO

`PROPOSED`

После того как Никита выполнит §2.1 и пришлёт выводы, в этот же файл вносится раздел **«Observed»** с сырыми числами, и документ целиком передаётся GPT_11 для независимого разбора. До получения реального дампа браузерный тест **не считается выполненным**.

Текущий статус для CEO: **подготовка завершена, данных нет, GO-01 ожидает действий владельца.**
