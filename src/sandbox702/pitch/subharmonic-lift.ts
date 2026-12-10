/**
 * Центр_72 · 01.12 · пост-слой подъёма субгармоники (CHORUS-OCTAVE, З2).
 *
 * Диагноз З1 на BTH (results/z1-*): в припеве детектор держит призрак f/2 всю ноту.
 * Причина — не сигнал: E(f/2) на 41 дБ ниже мелодии, нечётные кратные f/2 на полу
 * (p3 med 0.39), второго голоса октавой ниже нет, к кодеку инвариантно. Призрак
 * рождает правило residue в 'lengthen'-ветке detectFrameMidi (пороги 1 %/20 %,
 * калиброванные 17.11 на скриме): на придыхательном припевном голосе, где H1 слабее
 * H2, тест «основного тона нет» срабатывает ложно и утаскивает верный выбор октавой
 * вниз (octMode 'off' возвращает верную октаву в 99.1 % ghost-кадров). Сырой поток
 * при этом ЧЕРЕДУЕТ призрак/истину покадрово, и медиана-5 stabilizeFrames решает
 * ties в пользу призрака — отсюда устойчивая «ниже»-нота в таблице секций.
 *
 * Правило З2 (одно решение на кадр, без состояния, подъём ТОЛЬКО вверх на 12 пт):
 *   пусть g — выбранная кадром частота; на Ханн-окне кадра считаем шесть энергий
 *   E(k·g), k=1..6 (Гёрцель, семантика energyAt/слоя D — Hann+goertzel оттуда же):
 *     rC = (E(g)+E(3g)+E(5g)) / (E(2g)+E(4g)+E(6g))
 *   У истинного тона нечётные кратные (g, 3g, 5g) — его собственные гармонки, rC ~ O(1)
 *   (med 0.79). У призрака f/2 нечётные кратные сидят между гармонками истинного тона —
 *   на полу; чётные (2g, 4g, 6g) — и есть истинный ряд (med 4.8e-4).
 *
 *   Решение принимается ПО КАДРУ И ЕГО ОКРЕСТНОСТИ (запрет T1-D на счётчик удержания
 *   соблюдён: нет состояния «сколько кадров подряд», только данные окна ±WINDOW кадров):
 *   кадр i поднимается ⇔ median(rC_j по «своим по высоте» соседям j ∈ [i−W, i+W],
 *   |midi_j − midi_i| ≤ 1 пт — конвенция прогонов classifyOctFragments) < THETA;
 *   одиночка решает по собственному rC. Медиана по «своей высоте» убирает дрожание
 *   rC в зоне зазора (10.6 % ghost-кадров с rC ∈ [0.02, 0.06]) — именно их одиночные
 *   провалы рвали поднятые ноты на слоговые обрывки (+61 % сегментов без окна).
 *   Соседей другой высоты не учитываем: сырой поток чередует призрак/истину, и мнение
 *   «чужих» высотой размывало бы решение.
 *
 *   Третий проход — edge-preserving медиана-5 по ФИНАЛЬНЫМ высотам помеченных кадров
 *   (та же семантика, что stage-2 развёртки: |v−med|>3 — спайк, замена медианой;
 *   вибрато и глиссандо сохраняются). Он нужен, потому что помеченные кадры развёртка
 *   больше не чистит, а мусорные пики с conf≥0.5 иначе рвут сегменты.
 *
 *   Помечается каждый кадр С ВЕРДИКТОМ (octLifted: true — поле рендера из OfflineRow):
 *   поднятым — смещение +12 и пометка, подтверждённым (rC ≥ θ) — пометка БЕЗ смены
 *   высоты. Это не косметика: бегущая опора развёртки (?smooth=1) заякоривается на
 *   историческую ghost-высоту и заново стаскивает в midiF ИСТИННО спетые кадры
 *   (замер: кадры 48.4–48.9 с поднятыми призраками и истинными соседями дают блоб
 *   midi=55 — полностью из drag'а опоры), а блобы видимого пути строятся именно по
 *   midiF. Пометка — единственный для слоя способ сказать «октава этого кадра
 *   установлена спектральным доказательством, не переустанавливай её опорой».
 *   Потребитель пометки один — smoothDisplayRows; нотный путь (analyzePcm) пометку
 *   не читает, высоту меняют только подъёмы.
 *
 * Порог выведен на ЭТОМ стеме (results/z2-threshold.txt): зазор декилей
 * down-p90 = 0.0214 против exact-p10 = 0.0626; сетка 0.01..0.5 по Youden J —
 * максимум на 0.02 (J=1736); низкая сторона зазора выбрана осознанно: гейт
 * «выше не растёт» жёстче, чем «ниже». Порог один — θ; окно ±2 кадра и допуск
 * ±1 пт — структурные константы (как медиана-5 движка), не пороги.
 *
 * Инварианты (нарушение = баг):
 *  - чистая функция, вход не мутируется, состояния модуля нет, DOM нет;
 *  - по умолчанию выключен (опция subharmonicLift): без флага путь байт-в-байт прежний;
 *  - подъём только ВВЕРХ, ровно на одну октаву (12 пт), только на целых midi/midiF;
 *  - решение по данным кадра и его окрестности, без счётчика удержания (запрет T1-D);
 *  - охрана диапазона цели — константами движка (f0 голоса 60..1200 Гц): цель 2g
 *    обязана попадать в диапазон, иначе воздержание;
 *  - energies — те же goertzel/hannCopy, что в octave-evidence.ts (числа сравнимы).
 */
import { goertzel, hannCopy } from './octave-evidence'

export interface SubLiftRow {
  timeSec: number
  midi: number | null
  midiF?: number
  octLifted?: boolean
}

export interface SubLiftOptions {
  /** единственный порог правила; по умолчанию THETA_DEFAULT (выведен на этом стеме) */
  theta?: number
  /** полуширина окна соседей для решения (по умолчанию 2 — как медиана-5 stabilizeFrames) */
  window?: number
  /** полуширина окна ремонта деспайка (по умолчанию 5 — как ремонтные окна классификатора) */
  despikeWindow?: number
}

/**
 * Единственный порог. ⚠️ Выведен на BTH_vocals.mp3 (01.12), не на канарейках:
 * Youden J на 7105 размеченных кадрах, зазор декилей down/exact (см. шапку модуля).
 */
export const THETA_DEFAULT = 0.02

/** Диапазон основного тона голоса — те же константы, что валидность f0 в detectFrameMidi. */
const F0_MIN = 60
const F0_MAX = 1200

/** Вердикт — только для кадров голосового качества: depth ≤ 0.5 ⇔ conf ≥ lineConfFloor
 *  (0.5) — линия самого конвейера. Рык/крек (Бридж, медиана depth 0.44–0.53) и мусор
 *  переходов вердикта не получают и уходят старым путём, как в базе. */
const DEPTH_MAX = 0.5

/** Окно соседей для решения: ±2 кадра, как медиана-5 stabilizeFrames. */
const WINDOW_DEFAULT = 2

/** Окно РЕМОНТА деспайка: ±5 кадров. Кратно шире окна решения — как ремонтные окна
 * классификатора (W=13): медиана обязана иметь истинное большинство против любого
 * мусорного прогона до 5 кадров (замер на этом стеме: прогоны мусора ≤4 кадров —
 * 96 % всех одиночных выбросов; длиннее — это уже событие, не шум). */
const DESPIKE_WINDOW_DEFAULT = 5

/** Минимум «своих по высоте» (включая кадр) для решения по окрестности;
 *  меньше — кадр решает по собственному rC (дип на 1–2 кадра — тоже призрак). */
const MIN_SAME = 3

/** Допуск «та же высота» в полутонах — конвенция прогонов classifyOctFragments. */
const SAME_PITCH_ST = 1

const hzOf = (m: number): number => 440 * Math.pow(2, (m - 69) / 12)

const median = (xs: number[]): number => {
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.floor(s.length / 2)]
}

/** rC кадра: (E(g)+E(3g)+E(5g))/(E(2g)+E(4g)+E(6g)) на Ханн-окне; null — воздержание.
 * Диапазон цели НЕ проверяется тут: высокие пики (2g > 1200 Гц) не поднимаются,
 * но измеряются и помечаются — иначе воздержание оставляет их без пометки, развёртка
 * дотащит midiF к заякоренному призраку и кадр станет «скрученным» (midi≠midiF
 * на октаву) — это главный источник обрывков после подъёма. */
function rCAt(
  frame: Float32Array,
  row: SubLiftRow,
  sampleRate: number,
): { rC: number; reason: string } {
  const base = row.midi
  if (base === null || base === undefined) {return { rC: NaN, reason: 'no-candidate' }}
  if (!(sampleRate > 0) || frame.length < 256) {return { rC: NaN, reason: 'bad-input' }}
  const g = hzOf(typeof row.midiF === 'number' ? row.midiF : base)
  const w = hannCopy(frame)
  const e = [1, 2, 3, 4, 5, 6].map((k) => goertzel(w, sampleRate, k * g))
  const eOdd = e[0] + e[2] + e[4]
  const eEven = e[1] + e[3] + e[5]
  if (!(eEven > 0)) {return { rC: NaN, reason: 'no-even-energy' }}
  return { rC: eOdd / eEven, reason: 'measured' }
}

export interface SubApplyResult<T extends SubLiftRow> {
  rows: T[]
  /** сколько кадров поднято на +12 */
  lifted: number
  /** сколько кадров воздержалось (охраны/вырожденные) */
  abstained: number
  /** гистограмма причин — телеметрия, не решения */
  reasons: Record<string, number>
}

/**
 * Прогнать слой по всем кадрам трека. Возвращает НОВЫЙ массив; вход не мутируется.
 * Смещение кадра — из timeSec (контракт frameStream: timeSec = (off + frameSize/2)/sr).
 */
export function applySubharmonicLift<T extends SubLiftRow>(
  rows: readonly T[],
  pcm: Float32Array,
  sampleRate: number,
  frameSize = 2048,
  opts: SubLiftOptions = {},
): SubApplyResult<T> {
  const theta = opts.theta ?? THETA_DEFAULT
  const win = Math.max(0, Math.round(opts.window ?? WINDOW_DEFAULT))
  const dwin = Math.max(0, Math.round(opts.despikeWindow ?? DESPIKE_WINDOW_DEFAULT))
  const n = rows.length

  // Проход 1: rC для каждого голосового кадра (собственные частоты кадра).
  const rc = new Float64Array(n).fill(NaN)
  const reasons: Record<string, number> = {}
  const offs = new Int32Array(n).fill(-1)
  for (let i = 0; i < n; i++) {
    const r = rows[i]
    if (r.midi === null || r.midi === undefined) {continue}
    const dcell = r as unknown as { depth?: number }
    if (typeof dcell.depth === 'number' && dcell.depth > DEPTH_MAX) {
      reasons['aperiodic'] = (reasons['aperiodic'] ?? 0) + 1
      continue
    }
    const off = Math.round(r.timeSec * sampleRate - frameSize / 2)
    if (off < 0 || off + frameSize > pcm.length) {
      reasons['out-of-pcm'] = (reasons['out-of-pcm'] ?? 0) + 1
      continue
    }
    offs[i] = off
    const res = rCAt(pcm.subarray(off, off + frameSize), r as SubLiftRow, sampleRate)
    rc[i] = res.rC
    if (Number.isNaN(res.rC)) {reasons[res.reason] = (reasons[res.reason] ?? 0) + 1}
  }

  // Проход 2: решение по кадру и его окрестности той же высоты.
  // Каждый измеренный кадр получает ВЕРДИКТ: поднять (+12) или подтвердить (пометка).
  const out: T[] = []
  let lifted = 0
  let abstained = 0
  for (let i = 0; i < n; i++) {
    const r = rows[i]
    if (r.midi === null || r.midi === undefined) {out.push({ ...r }); continue}
    if (Number.isNaN(rc[i])) {
      abstained++
      out.push({ ...r })
      continue
    }
    const same: number[] = []
    for (let j = Math.max(0, i - win); j <= Math.min(n - 1, i + win); j++) {
      if (j === i || rows[j].midi === null || rows[j].midi === undefined) {continue}
      if (Number.isNaN(rc[j])) {continue}
      if (Math.abs((rows[j].midi as number) - (r.midi as number)) <= SAME_PITCH_ST) {same.push(rc[j])}
    }
    // Решение: медиана rC «своих по высоте» соседей; одиночка — по собственному rC
    // (дип на 1–2 кадра — всё ещё призрак: поднимаем, чтобы не рвать ноту).
    const rBar = same.length + 1 >= MIN_SAME ? median([...same, rc[i]]) : rc[i]
    // Диапазон цели (те же константы движка 60..1200 Гц) ограничивает ТОЛЬКО подъём;
    // вне диапазона — подтверждение с пометкой без смены высоты (деспайк поглотит мусор).
    const g = hzOf(typeof r.midiF === 'number' ? r.midiF : (r.midi as number))
    const targetOk = 2 * g >= F0_MIN && 2 * g <= F0_MAX
    if (rBar < theta && targetOk) {
      lifted++
      reasons['odd-series-absent'] = (reasons['odd-series-absent'] ?? 0) + 1
      out.push({
        ...r,
        midi: (r.midi as number) + 12,
        midiF: typeof r.midiF === 'number' ? r.midiF + 12 : r.midiF,
        octLifted: true,
      })
    } else {
      // Подтверждение: высота не меняется, но октава установлена слоем — опора
      // развёртки её не переустанавливает (иначе drag вернёт призрак в midiF/блобы).
      reasons['odd-series-present'] = (reasons['odd-series-present'] ?? 0) + 1
      out.push({ ...r, octLifted: true })
    }
  }

  // Проход 3: edge-preserving медиана-5 по финальным высотам — та же семантика, что
  // stage-2 развёртки (|v−med|>3 — спайк, замена медианой): развёртка помеченные
  // кадры больше не чистит, а мусорные пики с conf≥0.5 (случайные пики в переходах)
  // иначе рвут ноты на обрывки. Окно — по ВСЕМ голосовым кадрам (помеченные дают
  // финальные значения, непомеченные — сырые): иначе изолированный помеченный мусор
  // среди непомеченных соседей остаётся без окна и не поглощается.
  const vals = out.map((r) => {
    if (r.midi === null || r.midi === undefined) {return null}
    const cell = r as unknown as { midiF?: number | null }
    return typeof cell.midiF === 'number' ? cell.midiF : (r.midi as number)
  })
  let despiked = 0
  for (let i = 0; i < out.length; i++) {
    if (out[i].octLifted !== true) {continue}
    const winV: number[] = []
    for (let k = i - dwin; k <= i + dwin; k++) {
      const v = vals[k]
      if (v !== null && v !== undefined) {winV.push(v)}
    }
    if (winV.length < 3) {continue}
    const med = median(winV)
    const v = vals[i] as number
    if (Math.abs(v - med) > 3) {
      despiked++
      const cell = out[i] as unknown as { midi?: number | null; midiF?: number | null }
      cell.midiF = med
      cell.midi = Math.round(med)
    }
  }
  reasons['despiked'] = despiked
  return { rows: out, lifted, abstained, reasons }
}
