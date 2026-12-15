# 04 · Задача R3: параметры карточки разбора

007 → Гвен_исс_3 · 02.12.2026 · документ 4 из 5

## 1. Что просим

Карточка разбора — главная механика продукта: после прогона певец видит не «67 %», а **что именно
у него не так и где**. Твоя задача — набор параметров, из которых такая карточка собирается,
с честными знаменателями.

Не интерфейс. Не тексты. **Признак + гейт + режим отказа** для каждого параметра. Если параметр
нельзя посчитать честно — так и скажи, это тоже результат.

## 2. Главная ловушка: часть «мимо» — арифметика, а не сигнал

Мы уже один раз искали ошибку не там. Разбор «836 мимо» показал: канон — one-to-one аллокация,
поэтому часть бакета задана арифметикой:

```
paired ≤ min(refTotal, ourTotal)   ⇒   miss ≥ max(0, refTotal − ourTotal)
```

На одном из треков 409 эталонных нот против 282 наших блобов — то есть **минимум 127 «мимо»
не снимет никакой DSP**. Прежде чем смотреть в детектор, бакет надо разделить: сколько «мимо»
порождено нехваткой наших нот, а сколько — реальным промахом по высоте.

Это и есть первый параметр карточки: **доля «мимо», объяснимая арифметикой**. Без него карточка врёт
в сторону движка.

## 3. Вторая ловушка: стратификация

`min` и `median` падают с длиной прогона даже без провалов (замер: +0.026…+0.043 от n = 10 к n = 30).
Значит **сравнивать прогоны разной длины напрямую нельзя** — число будет зависеть от длины, а не
от пения. Либо стратифицируй по длине, либо нормируй. Это не пожелание: без этого параметр
«устойчивость» будет измерять длину нот.

## 4. Третья ловушка: окно для громкости

`rms`, посчитанный на окне детектора (2048 = 42.67 мс), ослабляет провал 20 мс до 0.729;
на окне шага (1024 = 21.33 мс) — до 0.250. Для CMND кадр 2048 нужен, **для rms он вреден**.
Если твой параметр опирается на «звучал / не звучал», окно обязано быть названо.

И ещё: `q90C == 0` — это не вырождение, а **идеальное разделение** (≥ 90 % прогонов имеют
полностью тихий кадр). Старая проверка его отбрасывала; не повторяй.

## 5. Что должно быть в ответе

Таблица параметров. Для каждого — пять колонок:

| колонка | что писать |
|---|---|
| параметр | название и что он отвечает певцу |
| признак | формула по полям контракта (документ 02) |
| знаменатель | что именно внизу дроби — и почему не другое |
| гейт | при каком условии параметр вообще считается |
| режим отказа | когда он `null`, а не ноль |

Минимальный набор, который мы ждём (можешь расширить или оспорить):

1. **точность по фразам** — не по нотам: где именно провал;
2. **амплитуда расхождения** — в центах, отдельно «выше» и «ниже» (это разные болезни);
3. **длительность** — сколько времени человек реально в зоне, а не сколько нот задел;
4. **класс паттерна** — октава, скольжение, недодержание, разъезд с ритмом;
5. **устойчивость** — с стратификацией по длине, иначе см. раздел 3.

Дополнительно ответь: **какой параметр первым попадёт в карточку и почему**. Один, не пять.

## 6. Гейты приёмки

- параметр воспроизводится на 9 стемах командой;
- не ломает note-level канон C1 (388 нот);
- `null` отличим от нуля везде, где величина может быть не посчитана;
- `tsc` 0, `run1 ≡ run2`.

## 7. Код, на который ты опираешься

Два модуля целиком. Первый — как разделять бакет «мимо». Второй — как считать популяции прогонов
так, чтобы сравнение было осмысленным.

### 7.1 `miss-decomposition.ts` — разложение бакета «мимо»

```ts
/**
 * 702 · 01.12 · разложение бакета «мимо» (Gwen_iss_2, раунд 6).
 *
 * Зачем. «836 мимо» выглядит как ошибка детектора, но C1 — one-to-one аллокация,
 * поэтому часть бакета задана арифметикой, а не сигналом:
 *
 *     paired ≤ min(refTotal, ourTotal)   ⇒   miss ≥ max(0, refTotal − ourTotal)
 *
 * На Crawling 409 эталонных нот против 282 наших блобов: минимум 127 «мимо»
 * не снимет никакой DSP. Смотреть в детектор до разделения — искать не там.
 *
 * Что делает модуль. Добавляет РЯДОМ с каноном (не меняя его) колонку `covered`
 * в смысле many-to-one и раскладывает `miss` на пять структурных бакетов:
 *
 *     covered   = #{ ref : ∃ наша нота с overlap ≥ need(ref) }
 *     uncovered = refTotal − covered          ← единственный бакет «звук не найден»
 *     consumed  = covered − paired            ← нашли, но ноту забрал другой ref
 *     miss      = uncovered + consumed        (тождество, см. ниже)
 *
 * ⚠️ Тождество `miss = uncovered + consumed` выполняется АЛГЕБРАИЧЕСКИ при любом
 * входе — это не проверка, а следствие определений. Реальная проверка одна:
 * `covered ≥ paired`. Её и надо гонять как гейт; тождество печатать как контроль
 * арифметики, не как приёмку.
 *
 * ⚠️ `covered` — many-to-one, поэтому одна длинная нота может «накрыть» десяток
 * коротких ref, и `uncovered` станет оптимистичным. Поэтому рядом публикуется
 * `coverPitchMatchShare`: доля covering-пар с |Δmidi| ≤ 1. Если она низкая,
 * перекрытие есть, а высоты нет, и колонка врёт.
 *
 * Ни одного нового порога: разделение идёт по `need(ref)` (канон C1) и по наличию
 * кадра с высотой (структура). `rmsMax`/`depthMin` публикуются для деления
 * `no-pitch` на VAD и апериодичность — существующими константами движка.
 *
 * Инварианты: чистые функции, вход не мутируется, состояния модуля нет, DOM нет.
 */

export interface Span { t0: number; t1: number; midi: number }
export interface FrameLike { timeSec: number; midi: number | null; rms?: number; depth?: number }

/** Канон C1, дословно: 25 % длины, но не больше 30 мс, пол 20 мс. */
export const c1Need = (lenSec: number): number => Math.min(0.25 * Math.max(0.02, lenSec), 0.03)

const overlapOf = (a: { t0: number; t1: number }, b: { t0: number; t1: number }): number =>
  Math.max(0, Math.min(a.t1, b.t1) - Math.max(a.t0, b.t0))

export type MissKind =
  | 'consumed'
  | 'short-overlap'
  | 'dropped-by-segmentation'
  | 'no-pitch'
  | 'silent'

export interface MissRow {
  refIndex: number
  refMidi: number
  refLenSec: number
  kind: MissKind
  need: number
  maxOverlap: number
  bestOurIndex: number
  framesInWindow: number
  voicedFrames: number
  voicedShare: number
  rmsMax: number | null
  depthMin: number | null
}

export interface MissReport {
  refTotal: number
  ourTotal: number
  paired: number
  miss: number
  covered: number
  uncovered: number
  consumed: number
  /** max(0, refTotal − ourTotal): нижняя граница miss, которую DSP не снимает. */
  forcedFloor: number
  buckets: Record<MissKind, number>
  rows: MissRow[]
  /** доля covering-пар с |Δmidi| ≤ 1 — защита от «накрыл, а высоты нет» */
  coverPitchMatchShare: number
  coverFracP10: number | null
  coverFracMed: number | null
  /** covered ≥ paired — единственная содержательная проверка структуры */
  structureHolds: boolean
}

export function decomposeMiss(
  refs: readonly Span[],
  ours: readonly Span[],
  frames: readonly FrameLike[] = [],
): MissReport {
  // Аллокация канона C1: все допустимые пары по убыванию перекрытия, one-to-one.
  const cand: Array<{ ri: number; oi: number; ov: number }> = []
  for (let ri = 0; ri < refs.length; ri++) {
    const need = c1Need(refs[ri].t1 - refs[ri].t0)
    for (let oi = 0; oi < ours.length; oi++) {
      const ov = overlapOf(refs[ri], ours[oi])
      if (ov >= need) {cand.push({ ri, oi, ov })}
    }
  }
  cand.sort((a, b) => b.ov - a.ov || a.ri - b.ri || a.oi - b.oi)
  const usedR = new Set<number>()
  const usedO = new Set<number>()
  for (const c of cand) {
    if (usedR.has(c.ri) || usedO.has(c.oi)) {continue}
    usedR.add(c.ri)
    usedO.add(c.oi)
  }

  const buckets: Record<MissKind, number> = {
    consumed: 0, 'short-overlap': 0, 'dropped-by-segmentation': 0, 'no-pitch': 0, silent: 0,
  }
  const rows: MissRow[] = []
  const coverFracs: number[] = []
  let covered = 0
  let coverPairs = 0
  let coverPitchOk = 0

  for (let ri = 0; ri < refs.length; ri++) {
    const R = refs[ri]
    const len = Math.max(1e-9, R.t1 - R.t0)
    const need = c1Need(R.t1 - R.t0)
    let maxOv = 0
    let bestOi = -1
    for (let oi = 0; oi < ours.length; oi++) {
      const ov = overlapOf(R, ours[oi])
      if (ov >= need) {
        coverFracs.push(ov / len)
        coverPairs++
        if (Math.abs(ours[oi].midi - R.midi) <= 1) {coverPitchOk++}
      }
      if (ov > maxOv) {maxOv = ov; bestOi = oi}
    }
    const isCovered = maxOv >= need
    if (isCovered) {covered++}
    if (usedR.has(ri)) {continue}

    let nFrames = 0
    let nVoiced = 0
    let rmsMax: number | null = null
    let depthMin: number | null = null
    for (const f of frames) {
      if (f.timeSec < R.t0 || f.timeSec >= R.t1) {continue}
      nFrames++
      if (f.midi !== null) {nVoiced++}
      if (typeof f.rms === 'number') {rmsMax = rmsMax === null ? f.rms : Math.max(rmsMax, f.rms)}
      if (typeof f.depth === 'number') {depthMin = depthMin === null ? f.depth : Math.min(depthMin, f.depth)}
    }

    let kind: MissKind
    if (isCovered) {kind = 'consumed'}
    else if (maxOv > 0) {kind = 'short-overlap'}
    else if (nFrames === 0) {kind = 'silent'}
    else if (nVoiced > 0) {kind = 'dropped-by-segmentation'}
    else {kind = 'no-pitch'}
    buckets[kind]++

    rows.push({
      refIndex: ri, refMidi: R.midi, refLenSec: len, kind,
      need, maxOverlap: maxOv, bestOurIndex: bestOi,
      framesInWindow: nFrames, voicedFrames: nVoiced,
      voicedShare: nFrames > 0 ? nVoiced / nFrames : 0,
      rmsMax, depthMin,
    })
  }

  const paired = usedR.size
  const miss = refs.length - paired
  const uncovered = refs.length - covered
  const s = coverFracs.slice().sort((a, b) => a - b)
  const q = (p: number): number | null =>
    (s.length ? s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))] : null)

  return {
    refTotal: refs.length,
    ourTotal: ours.length,
    paired,
    miss,
    covered,
    uncovered,
    consumed: covered - paired,
    forcedFloor: Math.max(0, refs.length - ours.length),
    buckets,
    rows,
    coverPitchMatchShare: coverPairs > 0 ? coverPitchOk / coverPairs : 1,
    coverFracP10: q(0.1),
    coverFracMed: q(0.5),
    structureHolds: covered >= paired,
  }
}
```

### 7.2 `run-populations.ts` — популяции прогонов одной высоты

```ts
/**
 * 702 · 01.12 · популяции прогонов одной высоты (Gwen_iss_2, раунд 10).
 *
 * Две правки против раунда 9, обе из измерения:
 *  (1) rms считается на окне hopSize, а не frameSize. Окно детектора 2048 = 42.67 мс
 *      ослабляет провал 20 мс до 0.729; окно hop 1024 = 21.33 мс — до 0.250.
 *      Кадр 2048 нужен CMND; для rms он не нужен и вреден.
 *  (2) `q90C == 0` — не вырождение, а ИДЕАЛЬНОЕ разделение (≥90 % прогонов popC
 *      имеют полностью тихий кадр). Старая проверка его отбрасывала.
 *
 * Стратификация обязательна: min/median падает с длиной прогона даже без провалов
 * (замер: +0.026…+0.043 от n=10 к n=30), а popC по построению длиннее popP.
 * depthMax = минимум по валидным стратам; если ни одной — null, правило не включаем.
 *
 * Ни одной новой константы: rmsWindow = hopSize, страты по minLenSec.
 * Чистые функции, вход не мутируется, состояния модуля нет, DOM нет.
 */

export interface Span { t0: number; t1: number; midi: number }
export interface RFrame { timeSec: number; midi: number | null }

export const c1Need = (lenSec: number): number => Math.min(0.25 * Math.max(0.02, lenSec), 0.03)

const overlapOf = (a: Span, b: Span): number =>
  Math.max(0, Math.min(a.t1, b.t1) - Math.max(a.t0, b.t0))

/** RMS на окне winSamples; вне диапазона NaN, а не ноль. */
export function rmsShort(pcm: Float32Array, off: number, winSamples: number): number {
  if (off < 0 || winSamples <= 0 || off + winSamples > pcm.length) {return NaN}
  let s = 0
  for (let i = off; i < off + winSamples; i++) {s += pcm[i] * pcm[i]}
  return Math.sqrt(s / winSamples)
}

const q = (xs: readonly number[], p: number): number => {
  const s = xs.slice().sort((a, b) => a - b)
  return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))]
}

export interface DipDerivation {
  depthMax: number
  q90C: number
  q10P: number
  gap: number
  nP: number
  nC: number
  perfect: boolean
}

/** Порог ВЫВОДИТСЯ или отказывает. q90C == 0 — лучший случай, не вырождение. */
export function deriveDipDepth(popP: readonly number[], popC: readonly number[]): DipDerivation | null {
  if (popP.length < 30 || popC.length < 30) {return null}
  const P = popP.filter(Number.isFinite)
  const C = popC.filter(Number.isFinite)
  if (P.length < 30 || C.length < 30) {return null}
  const q90C = q(C, 0.9)
  const q10P = q(P, 0.1)
  if (!(q90C < q10P) || !(q10P > 0)) {return null}
  const perfect = q90C === 0
  return {
    depthMax: perfect ? q10P / 2 : Math.sqrt(q90C * q10P),
    q90C,
    q10P,
    gap: perfect ? Infinity : q10P / q90C,
    nP: P.length,
    nC: C.length,
    perfect,
  }
}

export interface RunRow {
  ourIndex: number
  nFrames: number
  m: number
  medianRms: number
  refsCovered: number
  paired: boolean
  lowSnr: boolean
  stratum: string
}

const stratumOf = (n: number): string =>
  (n < 15 ? '10-14' : n < 20 ? '15-19' : n < 30 ? '20-29' : '30+')

export interface PopulationOptions {
  hopSamples?: number
  frameSize?: number
  sampleRate?: number
  /** прогоны с median(rms) ниже snrFactor·minRms исключаются из обеих популяций */
  snrFactor?: number
  minRms?: number
}

export interface PopulationResult {
  rows: RunRow[]
  popP: number[]
  popC: number[]
  byStratum: Record<string, DipDerivation | null>
  depthMax: number | null
  droppedLowSnr: number
  droppedShort: number
  stratumCounts: Record<string, { p: number; c: number }>
}

/**
 * Проход по прогонам одной высоты. popP — нота спарена ровно с одним ref;
 * popC — нота накрывает ≥2 ref. Страты по длине, n < 30 не участвуют в выводе.
 */
export function runPopulations(
  refs: readonly Span[],
  ours: readonly Span[],
  frames: readonly RFrame[],
  pcm: Float32Array,
  pairedOur: ReadonlySet<number>,
  opts: PopulationOptions = {},
): PopulationResult {
  const hop = opts.hopSamples ?? 1024
  const frameSize = opts.frameSize ?? 2048
  const sr = opts.sampleRate ?? 48000
  const minRms = opts.minRms ?? 0.012
  const snr = (opts.snrFactor ?? 2) * minRms
  const rows: RunRow[] = []
  let droppedLowSnr = 0
  let droppedShort = 0

  for (let oi = 0; oi < ours.length; oi++) {
    const O = ours[oi]
    const idx: number[] = []
    for (let k = 0; k < frames.length; k++) {
      const f = frames[k]
      if (f.midi !== null && f.timeSec >= O.t0 && f.timeSec <= O.t1) {idx.push(k)}
    }
    if (idx.length < 10) {droppedShort++; continue}
    const vals: number[] = []
    for (const k of idx) {
      const off = Math.round(frames[k].timeSec * sr - frameSize / 2)
      const v = rmsShort(pcm, off, hop)
      if (Number.isFinite(v)) {vals.push(v)}
    }
    if (vals.length < 10) {droppedShort++; continue}
    const med = q(vals, 0.5)
    let refsCovered = 0
    for (const R of refs) {if (overlapOf(R, O) >= c1Need(R.t1 - R.t0)) {refsCovered++}}
    const lowSnr = !(med > snr)
    rows.push({
      ourIndex: oi,
      nFrames: vals.length,
      m: med > 0 ? Math.min(...vals) / med : NaN,
      medianRms: med,
      refsCovered,
      paired: pairedOur.has(oi),
      lowSnr,
      stratum: stratumOf(vals.length),
    })
    if (lowSnr) {droppedLowSnr++}
  }

  const usable = rows.filter((r) => !r.lowSnr && Number.isFinite(r.m))
  const popP = usable.filter((r) => r.paired && r.refsCovered === 1).map((r) => r.m)
  const popC = usable.filter((r) => r.refsCovered >= 2).map((r) => r.m)
  const byStratum: Record<string, DipDerivation | null> = {}
  const stratumCounts: Record<string, { p: number; c: number }> = {}
  for (const s of ['10-14', '15-19', '20-29', '30+']) {
    const P = usable.filter((r) => r.stratum === s && r.paired && r.refsCovered === 1).map((r) => r.m)
    const C = usable.filter((r) => r.stratum === s && r.refsCovered >= 2).map((r) => r.m)
    stratumCounts[s] = { p: P.length, c: C.length }
    byStratum[s] = deriveDipDepth(P, C)
  }
  const valid = Object.values(byStratum).filter((d): d is DipDerivation => d !== null)
  return {
    rows, popP, popC, byStratum, stratumCounts,
    depthMax: valid.length ? Math.min(...valid.map((d) => d.depthMax)) : null,
    droppedLowSnr,
    droppedShort,
  }
}
```

## 8. Чего не просим

- нового акустического признака;
- UI, текстов, вёрстки, скриншотов;
- «средней оценки» из пяти параметров одной цифрой — если хочешь, обоснуй отдельно, но не по
  умолчанию: склейка прячет причину, а карточка существует ради причины.
