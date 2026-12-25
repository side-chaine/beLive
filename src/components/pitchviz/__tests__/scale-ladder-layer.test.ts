import { describe, expect, it } from 'vitest'
import {
  activeContourCents, computeContourRange, getPreparedContour, isInLadZone, resolveKeyScale,
  shouldUseBuckets, stabilizeBucketCents,
} from '../scale-ladder-layer'
import type { F1ReferenceInput } from '../../../sandbox702/pitchline/f1-source'
import type { ContourPoint, NoteSpan } from '../../../sandbox702/pitchline/contract'

function makeContour(
  noteCents: number,
  bounces: readonly { start: number; frames: number; shift: number }[],
): F1ReferenceInput {
  const total = 60
  const points: ContourPoint[] = []
  for (let i = 0; i < total; i += 1) {
    let c = noteCents + Math.sin(i * 0.7) * 5
    for (const b of bounces) {
      if (i >= b.start && i < b.start + b.frames) {
        c += b.shift
      }
    }
    points.push({ tSec: i * 0.01, cents: c, conf: 0.9, voiced: true })
  }
  return {
    contour: {
      points,
      segments: [{ pointIndexStart: 0, pointIndexEndExclusive: total }],
      notes: [{
        noteId: 'n0', tStartSec: 0, tEndSec: (total - 1) * 0.01,
        pointIndexStart: 0, pointIndexEndExclusive: total,
        pitchCents: noteCents, targetMidi: Math.round(noteCents / 100),
      }],
    },
    identity: {
      trackId: 't1', url: '', optionsKey: '',
      sampleRateHz: 44100, hopSamples: 441, frameSize: 1024, generation: 1,
    },
  }
}

describe('scale-ladder-layer · тональность из реальных данных', () => {
  it('читает key и camelot через каноническую карту проекта', () => {
    const am = resolveKeyScale({ key: 'A minor' })
    expect(am?.rootPc).toBe(9)
    expect(am?.minor).toBe(true)
    expect(resolveKeyScale({ key: 'Am' })?.rootPc).toBe(9)
    expect(resolveKeyScale({ camelot: '8A' })?.rootPc).toBe(9)
    expect(resolveKeyScale({ camelot: '9B' })?.rootPc).toBe(7)
    expect(resolveKeyScale({ key: 'C major' })?.minor).toBe(false)
    expect(resolveKeyScale({ key: 'неизвестно', camelot: null })).toBeNull()
    expect(resolveKeyScale(null)).toBeNull()
  })

  it('проверяет попадание в зелёную зону ±band вокруг диатонической ступени', () => {
    const am = resolveKeyScale({ key: 'Am' })
    expect(am).not.toBeNull()
    if (!am) { return }
    expect(isInLadZone(6900, am, 32)).toBe(true)   // A4 ровно
    expect(isInLadZone(6920, am, 32)).toBe(true)   // +20 ц — девиация детектора прощена
    expect(isInLadZone(6950, am, 32)).toBe(false)  // +50 ц — вне зоны
    expect(isInLadZone(7000, am, 32)).toBe(false)  // A#4 — хроматика мимо A minor
    expect(isInLadZone(7200, am, 32)).toBe(true)   // C5 — ступень лада
  })
})

describe('scale-ladder-layer · run-based фильтр отскоков', () => {
  it('скрывает короткий отскок и длинный провал ≤450 мс целиком, без нарезки хвоста', () => {
    const input = makeContour(6900, [
      { start: 12, frames: 8, shift: 1200 },   // 80 мс — короткий отскок
      { start: 32, frames: 25, shift: 1200 },  // 250 мс — длинный провал, скрыть ЦЕЛИКОМ
    ])
    const prep = getPreparedContour(input)
    expect(prep.bounceRuns.length).toBe(2)
    expect(prep.bounceRuns[0]?.i0).toBe(12)
    expect(prep.bounceRuns[0]?.i1).toBe(19)
    expect(prep.bounceRuns[1]?.i0).toBe(32)
    expect(prep.bounceRuns[1]?.i1).toBe(56)
    for (let i = 12; i <= 19; i += 1) { expect(prep.hidden[i]).toBe(1) }
    for (let i = 32; i <= 56; i += 1) { expect(prep.hidden[i]).toBe(1) }
  })

  it('не трогает честный короткий интервал (не октавный)', () => {
    const input = makeContour(6900, [{ start: 20, frames: 6, shift: 300 }])
    const prep = getPreparedContour(input)
    expect(prep.bounceRuns.length).toBe(0)
    expect(prep.hidden.some((v) => v === 1)).toBe(false)
  })

  it('ярус 2 скрывает клубок «вниз→вверх→вниз» длиннее 180 мс целиком', () => {
    // Как на скрине ~61.7 с: -1000 ц (8 к.), +1200 ц (8 к.), -1000 ц (6 к.) = 220 мс
    const input = makeContour(6900, [
      { start: 16, frames: 8, shift: -1000 },
      { start: 24, frames: 8, shift: 1200 },
      { start: 32, frames: 6, shift: -1000 },
    ])
    const prep = getPreparedContour(input)
    for (let i = 16; i <= 37; i += 1) {
      expect(prep.hidden[i]).toBe(1)
    }
    // Стабильные кадры до и после клубка не задеты
    expect(prep.hidden[10]).toBe(0)
    expect(prep.hidden[45]).toBe(0)
  })

  it('ярус 2 добирает десятки узких провалов 12–17 п.т. на гуляющей мелодии', () => {
    // Реальные иглы на скрине ~2 кадра (~43 мс при hop 21 мс); одиночный кадр med-3 убирает сам
    const total = 120
    const drops = [12, 22, 31, 45, 58, 70, 83, 96, 107]
    const shifts = [-1300, -1600, -1200, -1500, -1250, -1700, -1400, -1200, -1550]
    const points = Array.from({ length: total }, (_, i) => {
      const melody = 6250 + 250 * Math.sin(i / 9) + Math.sin(i * 0.9) * 12
      let shift = 0
      drops.forEach((d, k) => { if (i >= d && i <= d + 1) { shift = shifts[k] ?? 0 } })
      return { tSec: i * 0.01, cents: melody + shift, conf: 0.9, voiced: true }
    })
    const prep = getPreparedContour({
      contour: { points, segments: [{ pointIndexStart: 0, pointIndexEndExclusive: total }], notes: [] },
      identity: { trackId: 't2', url: '', optionsKey: '', sampleRateHz: 44100, hopSamples: 441, frameSize: 1024, generation: 1 },
    })
    for (const d of drops) {
      expect(prep.hidden[d]).toBe(1)
      expect(prep.hidden[d + 1]).toBe(1)
    }
    // Мелодия между провалами не задеты
    expect(prep.hidden[17]).toBe(0)
    expect(prep.hidden[50]).toBe(0)
    expect(prep.hidden[100]).toBe(0)
  })
})


function makePhrase(framesCents: readonly (number | null)[], notes: readonly NoteSpan[] = []): F1ReferenceInput {
  const total = framesCents.length
  const points: ContourPoint[] = framesCents.map((c, i) => ({
    tSec: i * 0.01, cents: c, conf: c === null ? 0.2 : 0.9, voiced: c !== null,
  }))
  return {
    contour: { points, segments: [{ pointIndexStart: 0, pointIndexEndExclusive: total }], notes },
    identity: { trackId: 'ph', url: '', optionsKey: '', sampleRateHz: 44100, hopSamples: 441, frameSize: 1024, generation: 1 },
  }
}

describe('scale-ladder-layer · блобы, шкала и активная нота из контура', () => {
  it('блобы режутся на шагах До->Ре->Ми, а не сливаются в один с медианой между нотами', () => {
    const phrase = [
      ...Array.from({ length: 25 }, () => 6200),  // D4 (Ре) 250 мс
      ...Array.from({ length: 25 }, () => 6400),  // E4 (Ми) 250 мс
      ...Array.from({ length: 25 }, () => 6500),  // F4 (Фа) 250 мс
    ]
    // Нотариус дал один 4-секундный NoteSpan C#4 — мы его игнорируем
    const prep = getPreparedContour(makePhrase(phrase, [{
      noteId: 'bad', tStartSec: 0, tEndSec: 0.75, pointIndexStart: 0, pointIndexEndExclusive: 75,
      pitchCents: 6100, targetMidi: 61,
    }]))
    expect(prep.blobs.length).toBe(3)
    expect(prep.blobs.map((b) => b.midi)).toEqual([62, 64, 65])
  })

  it('шкала Y не уходит вниз от маленького глюк-NoteSpan D3 в фразе D4', () => {
    // Мелодия на D4 (6200 ц) с одним мелким нотным сегментом-мусором D3 (5000 ц)
    const cents = Array.from({ length: 200 }, (_, i) => (i >= 80 && i < 92 ? 5020 : 6200 + Math.sin(i / 5) * 10))
    const clean = Array.from({ length: 200 }, (_, i) => 6200 + Math.sin(i / 5) * 10)
    const junkNote: NoteSpan = {
      noteId: 'junk', tStartSec: 0.8, tEndSec: 0.92, pointIndexStart: 80, pointIndexEndExclusive: 92,
      pitchCents: 5020, targetMidi: 50,
    }
    const prep = getPreparedContour(makePhrase(cents, [junkNote]))
    const prepClean = getPreparedContour(makePhrase(clean))
    const range = computeContourRange(prep, 0, 2, true, { lo: 5000, hi: 7000 })
    const cleanRange = computeContourRange(prepClean, 0, 2, true, { lo: 5000, hi: 7000 })
    // Шкала практически совпадает с чистой фразой и не приближается к D3 (5020 ц)
    expect(Math.abs(range.lo - cleanRange.lo)).toBeLessThan(20)
    expect(range.lo).toBeGreaterThan(5400)
    // Даже сырая шкала без фильтра не должна опускаться к D3
    const rawRange = computeContourRange(prep, 0, 2, false, { lo: 5000, hi: 7000 })
    expect(rawRange.lo).toBeGreaterThan(5400)
  })

  it('активная нота у плейхеда берётся по реальному контуру, а не по чужому NoteSpan', () => {
    const phrase = [...Array.from({ length: 40 }, () => 6400)]  // контур звучит E4
    const prep = getPreparedContour(makePhrase(phrase, [{
      noteId: 'stale', tStartSec: 0, tEndSec: 0.4, pointIndexStart: 0, pointIndexEndExclusive: 40,
      pitchCents: 6100, targetMidi: 61, // нотариус утверждает C#4
    }]))
    const c = activeContourCents(prep, 0.2, true)
    expect(c).not.toBeNull()
    expect(Math.round((c ?? 0) / 100)).toBe(64) // E4 (Ми), а не 61 C#4
  })

  it('скрытый отскок внутри ноты не делит блоб и не сдвигает его центр', () => {
    const prep = getPreparedContour(makeContour(6900, [{ start: 20, frames: 6, shift: -1200 }]))
    expect(prep.hidden[22]).toBe(1)
    const filtered = prep.blobs
    expect(filtered.length).toBe(1)
    expect(Math.abs((filtered[0]?.cents ?? 0) - 6900)).toBeLessThan(20)
  })
})

describe('scale-ladder-layer · ярус 3: высокие иглы со сменой ноты и разрывами голоса', () => {
  it('гасит иглу +22 п.т. (выше окна 11–13 канона), когда до и после скачка разные ноты (E3 -> D4)', () => {
    // E3 (5200 ц) -> игла на D#5/G5 (7500/7600 ц) с неозвученными кадрами внутри -> D4 (6200 ц, держится)
    const frames: (number | null)[] = Array.from({ length: 120 }, (_, i) => 5200 + Math.sin(i) * 8)
    // 20–21 кадры: уход вверх, 22: NaN, 23–24: вершина иглы, 25: NaN, 26: спад, далее D4
    frames[20] = 7100
    frames[21] = 7600
    frames[22] = null
    frames[23] = 7650
    frames[24] = null
    for (let i = 26; i < 120; i += 1) { frames[i] = 6200 + Math.sin(i) * 8 }

    const prep = getPreparedContour(makePhrase(frames))
    for (const idx of [20, 21, 23]) { expect(prep.hidden[idx]).toBe(1) }
    // Ни до скачка, ни после (D4) ни один кадр не скрыт
    expect(prep.hidden[15]).toBe(0)
    expect(prep.hidden[18]).toBe(0)
    for (let i = 26; i < 120; i += 1) { expect(prep.hidden[i]).toBe(0) }
    // Блобы: остаются честные E3 и D4, без блоба D#5
    expect(prep.blobs.map((b) => b.midi)).toEqual([52, 62])
  })

  it("ярус 3 не трогает честный скачок на октаву, если он устойчиво звучит и остаётся на новой ноте", () => {
    // Тир 2 специально гасит короткие октавные отскоки с возвратом к pre-базе; здесь проверяем, что
    // ярус 3 не доедает устойчивую новую ноту (5–10+ кадров) при отсутствии возврата к старой ноте.
    const frames = [
      ...Array.from({ length: 30 }, () => 5500),  // G3
      ...Array.from({ length: 40 }, () => 6700),  // G4 — честная нота, 400 мс, остаётся на G4
      ...Array.from({ length: 30 }, () => 6700),
    ]
    const prep = getPreparedContour(makePhrase(frames))
    for (let i = 28; i < 100; i += 1) { expect(prep.hidden[i]).toBe(0) }
    // И блоб G4 есть
    expect(prep.blobs.some((b) => b.midi === 67)).toBe(true)
  })

  it('гасит веер/клубок из 4 кадров вверх между разными нотами и с паузой по времени', () => {
    // Шаг кадра 21.33 мс как в реальном треке (48000/1024): 4 кадра = 85 мс, с NaN внутри — 128 мс шириной
    const hop = 1024 / 48000
    const total = 100
    const points = Array.from({ length: total }, (_, i) => {
      let c: number | null = i < 40 ? 5900 : 6050  // B3 -> C4
      if (i === 40) { c = 7900 }
      if (i === 41) { c = null }
      if (i === 42) { c = 8050 }
      if (i === 43) { c = 7950 }
      return { tSec: i * hop, cents: c, conf: c === null ? 0.2 : 0.9, voiced: c !== null }
    })
    const prep = getPreparedContour({
      contour: { points, segments: [{ pointIndexStart: 0, pointIndexEndExclusive: total }], notes: [] },
      identity: { trackId: 'needle', url: '', optionsKey: '', sampleRateHz: 48000, hopSamples: 1024, frameSize: 2048, generation: 1 },
    })
    for (const idx of [40, 42, 43]) { expect(prep.hidden[idx]).toBe(1) }
    expect(prep.hidden[39]).toBe(0)
    expect(prep.hidden[44]).toBe(0)
    expect(prep.hidden[50]).toBe(0)
  })

  it('регрессия: две иглы +2 октавы с NaN внутри и разными нотами до/после скрываются без потери перемычки', () => {
    const hop = 1024 / 48000
    const total = 120
    const override = new Map<number, number | null>()
    // Базовая мелодия: 0..37 на 5950, 43..49 перемычка 4450, с 55 плато 5350
    const baseAt = (i: number): number => (i < 50 ? 5900 : 5350)
    // Игла 1: кадры 38,39,41,42 (с NaN на 40) на 7600–7650
    override.set(38, 7600); override.set(39, 7600); override.set(40, null)
    override.set(41, 7650); override.set(42, 7650)
    // Перемычка 5900 на 43..49 (7 кадров — мелодия между иглами)
    // Игла 2: кадры 51,52,54 (NaN на 50 и 53) на 7550–7600
    override.set(50, null); override.set(51, 7550); override.set(52, 7550)
    override.set(53, null); override.set(54, 7600)

    const points = Array.from({ length: total }, (_, i) => {
      const c = override.has(i) ? (override.get(i) ?? null) : baseAt(i)
      return { tSec: i * hop, cents: c, conf: c === null ? 0.2 : 0.9, voiced: c !== null }
    })
    const prep = getPreparedContour({
      contour: { points, segments: [{ pointIndexStart: 0, pointIndexEndExclusive: total }], notes: [] },
      identity: { trackId: 'dbl', url: '', optionsKey: '', sampleRateHz: 48000, hopSamples: 1024, frameSize: 2048, generation: 1 },
    })
    for (const idx of [38, 39, 41, 42, 51, 52, 54]) {
      expect(prep.hidden[idx]).toBe(1)
    }
    // Перемычка 4450 между иглами и мелодия после не тронуты
    for (const idx of [45, 46, 47, 60, 70]) {
      expect(prep.hidden[idx]).toBe(0)
    }
    // Ни одного высокого блоба (выше F4 = 65 MIDI)
    expect(prep.blobs.some((b) => b.midi >= 70)).toBe(false)
  })

  it('ярус 3 гасит длинный гармонический всплеск 7–8 кадров (+20 п.т.) с NaN внутри', () => {
    const hop = 1024 / 48000
    const total = 120
    const override = new Map<number, number | null>()
    // 7-кадровый всплеск на 7600 с паузой внутри (кадр 44 NaN), до — 4450, после — 5350
    for (const i of [40, 41, 42, 43, 45, 46, 47]) { override.set(i, 7600) }
    override.set(44, null)
    const points = Array.from({ length: total }, (_, i) => {
      const c = override.has(i) ? (override.get(i) ?? null) : (i < 40 ? 4450 : 5350)
      return { tSec: i * hop, cents: c, conf: c === null ? 0.2 : 0.9, voiced: c !== null }
    })
    const prep = getPreparedContour({
      contour: { points, segments: [{ pointIndexStart: 0, pointIndexEndExclusive: total }], notes: [] },
      identity: { trackId: 'longburst', url: '', optionsKey: '', sampleRateHz: 48000, hopSamples: 1024, frameSize: 2048, generation: 1 },
    })
    for (const i of [40, 41, 42, 43, 45, 46, 47]) { expect(prep.hidden[i]).toBe(1) }
    expect(prep.hidden[60]).toBe(0)
    expect(prep.blobs.some((b) => b.midi >= 70)).toBe(false)
  })

  it('ярус 3 не трогает честную ноту на октаву выше, которая держится 9+ кадров', () => {
    const frames = [
      ...Array.from({ length: 30 }, () => 5500),  // G3
      ...Array.from({ length: 12 }, () => 6700),  // G4 — 12 кадров (~256 мс), честная нота
      ...Array.from({ length: 30 }, () => 6700),
    ]
    const prep = getPreparedContour(makePhrase(frames))
    for (let i = 28; i < frames.length; i += 1) { expect(prep.hidden[i]).toBe(0) }
    expect(prep.blobs.some((b) => b.midi === 67)).toBe(true)
  })

})

describe("scale-ladder-layer · шкала Y на широком диапазоне и всплески на границах фраз", () => {
  it("далёкий зум: шкала Y включает верхний регистр припева, а не режет его по медиане±450", () => {
    // 60% кадров около 5900, 35% — реальные высокие ноты припева 6600–6900 (G4/A4)
    const frames: number[] = [
      ...Array.from({ length: 120 }, () => 5900),
      ...Array.from({ length: 70 }, () => 6700),
      ...Array.from({ length: 10 }, () => 5250),
    ]
    const prep = getPreparedContour(makePhrase(frames))
    const range = computeContourRange(prep, 0, 2, true, { lo: 5000, hi: 7000 })
    expect(range.hi).toBeGreaterThan(6800)
    expect(range.lo).toBeLessThan(5600)
  })

  it("гасит нестабильную иглу на границе фразы (пауза справа, опора только слева)", () => {
    // Фраза 5200 → 6 кадров скачка (6916,6916,8138,8116,8116,7986) → длинная пауза
    const frames: (number | null)[] = [
      ...Array.from({ length: 30 }, () => 5200),
      6916, 6916, 8138, 8116, 8116, 7986,
      ...Array.from({ length: 40 }, () => null),
      ...Array.from({ length: 20 }, () => 5450),
    ]
    const prep = getPreparedContour(makePhrase(frames))
    for (let i = 30; i < 36; i += 1) { expect(prep.hidden[i]).toBe(1) }
    expect(prep.hidden[10]).toBe(0)
    expect(prep.hidden[80]).toBe(0)
  })

  it("гасит стабильный скачок больше октавы на границе фразы (4 кадра, опора слева 5255)", () => {
    const frames: (number | null)[] = [
      ...Array.from({ length: 30 }, () => 5255),
      8138, 8116, 8116, 7986,
      ...Array.from({ length: 40 }, () => null),
      ...Array.from({ length: 20 }, () => 5450),
    ]
    const prep = getPreparedContour(makePhrase(frames))
    for (let i = 30; i < 34; i += 1) { expect(prep.hidden[i]).toBe(1) }
  })

  it("не трогает честную короткую ноту на границе фразы (7 стабильных кадров в пределах октавы)", () => {
    const frames: (number | null)[] = [
      ...Array.from({ length: 30 }, () => null),
      5665, 5597, 5565, 5565, 5595, 5692, 5720,
      ...Array.from({ length: 30 }, () => 6641),
    ]
    const prep = getPreparedContour(makePhrase(frames))
    for (let i = 30; i < 37; i += 1) { expect(prep.hidden[i]).toBe(0) }
  })

  it("два прохода яруса 3 гасят каскад из двух уровней подряд (4500, затем 5180 между 6573 и 6417)", () => {
    const frames: (number | null)[] = [
      ...Array.from({ length: 30 }, () => 6573),
      4506, 4505, 4504, 4500, 4497, 4497,
      5183, 5183, 5179, 5179, 5509,
      ...Array.from({ length: 30 }, () => 6417),
    ]
    const prep = getPreparedContour(makePhrase(frames))
    for (let i = 30; i < 41; i += 1) { expect(prep.hidden[i]).toBe(1) }
    expect(prep.hidden[50]).toBe(0)
  })
})

describe("scale-ladder-layer · стабильность дальней отрисовки при сдвиге окна", () => {
  it("выбор ветки отрисовки не зависит от плавающей точки на границе 8 с", () => {
    const hop = 1024 / 48000
    const stageW = 1842
    // 69.6-61.6 = 7.999999999999993 и 68.9-60.9 = 8.000000000000007 — оба окна 8 с, обе ветки по-кадровые
    expect(shouldUseBuckets(hop, stageW, 69.6 - 61.6)).toBe(false)
    expect(shouldUseBuckets(hop, stageW, 68.9 - 60.9)).toBe(false)
    expect(shouldUseBuckets(hop, stageW, 7.9)).toBe(false)
    expect(shouldUseBuckets(hop, stageW, 8.1)).toBe(false)
    // Далёкий зум «вся партия» 40 с — бакеты
    expect(shouldUseBuckets(hop, stageW, 59.6 - 19.6)).toBe(true)
  })

  it("stabilizeBucketCents не съедает целую фразу между двумя плато (регрессия каскада)", () => {
    // Плато A (6636) → длинная фраза B3 (5900, 20 бакетов) → плато G4 (6636)
    const cents = [6636, 6636, ...Array.from({ length: 20 }, () => 5900), 6636, 6636]
    const out = stabilizeBucketCents(cents)
    expect(out).toEqual(cents)
  })

  it("stabilizeBucketCents гасит одиночный бакет-выброс между близкими соседями, но не реальную ступень", () => {
    expect(stabilizeBucketCents([6600, 8100, 6600])).toEqual([6600, 6600, 6600])
    // Реальная ступень: соседи по разные стороны далеко друг от друга (6600 vs 5900) — не трогаем
    expect(stabilizeBucketCents([6600, 6600, 5900, 5900])).toEqual([6600, 6600, 5900, 5900])
    // Два подряд выброса — не одиночные, не трогаем (их должен был погасить фильтр)
    expect(stabilizeBucketCents([6600, 8100, 8200, 6600])).toEqual([6600, 8100, 8200, 6600])
  })
})

describe("scale-ladder-layer · ярус 3b: изолированные октавные плато 9–14 кадров", () => {
  it("гасит октавное плато 10 кадров (~190 мс) между одной и той же нотой вокруг", () => {
    const frames = [
      ...Array.from({ length: 30 }, () => 5500),  // G3
      ...Array.from({ length: 10 }, () => 6630),  // G4 (+1130) — 10 озвученных кадров
      ...Array.from({ length: 30 }, () => 5520),  // G3
    ]
    const prep = getPreparedContour(makePhrase(frames))
    for (let i = 30; i < 40; i += 1) { expect(prep.hidden[i]).toBe(1) }
    expect(prep.hidden[10]).toBe(0)
    expect(prep.hidden[50]).toBe(0)
  })

  it("гасит эпизод 92.25–92.76 (9 кадров: 6397 между E3 5193 и G3 5512)", () => {
    const frames = [
      ...Array.from({ length: 20 }, () => 5193),
      6397, 6395, 6397, 6418,
      6158, 6228, 6525, 6660, 6660,
      ...Array.from({ length: 20 }, () => 5512),
    ]
    const prep = getPreparedContour(makePhrase(frames))
    for (let i = 20; i < 29; i += 1) { expect(prep.hidden[i]).toBe(1) }
  })

  it("не трогает не-октавное плато 10 кадров (+350 ц) и длинную реальную ноту на октаву выше", () => {
    const small = [
      ...Array.from({ length: 30 }, () => 5500),
      ...Array.from({ length: 10 }, () => 5850),  // +350 — не октава
      ...Array.from({ length: 30 }, () => 5500),
    ]
    const p1 = getPreparedContour(makePhrase(small))
    for (let i = 30; i < 40; i += 1) { expect(p1.hidden[i]).toBe(0) }
    // 50 кадров при шаге makePhrase 10 мс = 500 мс: дольше лимита Тира 2 (450 мс) и Тира 3b (520 мс/14 кадров)
    const longNote = [
      ...Array.from({ length: 30 }, () => 5500),
      ...Array.from({ length: 50 }, () => 6700),
      ...Array.from({ length: 30 }, () => 5500),
    ]
    const p2 = getPreparedContour(makePhrase(longNote))
    for (let i = 30; i < 80; i += 1) { expect(p2.hidden[i]).toBe(0) }
  })
})

describe("scale-ladder-layer · блобы не дробятся на одной ноте", () => {
  it("вибрато ±70 ц на одной ноте не делит блоб", () => {
    const frames = Array.from({ length: 80 }, (_, i) => 6200 + Math.sin((i * Math.PI) / 4) * 70)
    const prep = getPreparedContour(makePhrase(frames))
    expect(prep.blobs.length).toBe(1)
    expect(prep.blobs[0]?.midi).toBe(62)
  })

  it("скрытый глитч-кластер (пауза >90 мс) внутри длинной ноты не делит блоб", () => {
    // 5900 → 12 кадров низкого глитча 4000 (скрыт, ~120 мс) → снова 5900
    const frames: number[] = [
      ...Array.from({ length: 40 }, () => 5900),
      ...Array.from({ length: 12 }, () => 4000),
      ...Array.from({ length: 40 }, () => 5900),
    ]
    const prep = getPreparedContour(makePhrase(frames))
    expect(prep.hidden[45]).toBe(1)
    const blobs59 = prep.blobs.filter((b) => b.midi === 59)
    expect(blobs59.length).toBe(1)
    expect(blobs59[0]?.t1).toBeGreaterThan(0.8)
  })
})
