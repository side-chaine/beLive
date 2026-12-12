// Θ6 · reseg sweep. Offline re-segmentation over the whole frame array, measured
// against the probe references. Only this test file is rewritten: prod code, defaults,
// FROZEN zones and R2 constants are untouched.
//
// MICRO-PACK note (B.1): the spec maps tSec = tContent / p.sampleRateHz, but the listed
// ResegParams type has no sampleRateHz. It is added here (minimal fix), V0P carries
// DEFAULT_PARAMS.sampleRateHz and the stem V0 overrides it with the stand rate.
import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { detectFrameMidi, stabilizeFrames } from '../upcoming-notes'
import { buildF1Source, type F1Source } from '../pitchline/f1-source'
import { buildContour } from '../pitchline/buildContour'
import { coveragePerRefNote, parseProbe, r2Table, type R2Note } from '../pitchline/r2'
import {
  DEFAULT_PARAMS,
  type Contour,
  type ContourPoint,
  type ContourSegment,
  type Frame,
  type NoteSpan,
} from '../pitchline/contract'

const SR = 48000
const FRAME = 2048
const HOP = 1024
const hopMs = (HOP / SR) * 1000
const MS_PER_SEC = 1000
const NOTE_ID_WIDTH = 6
const ROUNDING_TOLERANCE_MS = 1e-9

const env = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {}
const cwd = (): string => (globalThis as unknown as { process: { cwd(): string } }).process.cwd()

// ── A. helpers ─────────────────────────────────────────────────────────────────

// Дословно из pitch-p1-bench.test.ts:293-313.
function readWavMono(path: string): { sr: number; pcm: Float32Array } {
  const b = readFileSync(path)
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') throw new Error('not wav')
  let off = 12, sr = 0, ch = 0, bits = 0, dataOff = -1, dataLen = 0
  while (off + 8 <= b.length) {
    const id = b.toString('ascii', off, off + 4)
    const sz = b.readUInt32LE(off + 4)
    if (id === 'fmt ') { ch = b.readUInt16LE(off + 10); sr = b.readUInt32LE(off + 12); bits = b.readUInt16LE(off + 22) }
    else if (id === 'data') { dataOff = off + 8; dataLen = sz; break }
    off += 8 + sz + (sz % 2)
  }
  if (dataOff < 0 || bits !== 16) throw new Error(`unsupported wav bits=${bits}`)
  const n = Math.floor(dataLen / 2 / ch)
  const out = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    let s = 0
    for (let c = 0; c < ch; c++) s += b.readInt16LE(dataOff + (i * ch + c) * 2)
    out[i] = s / ch / 32768
  }
  return { sr, pcm: out }
}

function stabilizedRows(pcm: Float32Array): ReturnType<typeof stabilizeFrames> {
  const rows = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const r = detectFrameMidi(pcm.subarray(off, off + FRAME), SR, { octMode: 'off' })
    rows.push({ timeSec: (off + FRAME / 2) / SR, midi: r.midi, midiF: r.midiF, rms: r.rms, depth: r.depth, amb: r.amb })
  }
  return stabilizeFrames(rows, { octaveDipLift: false })
}

// Дословно из buildContour.ts:17-22.
function median(values: readonly number[]): number {
  const sorted = values.slice().sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 1) return sorted[mid] ?? 0
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2
}

// Дословная копия логики buildContour.ts:44-76 (тип сужен до читаемых полей).
type JumpParams = { jumpCents: number; confirmFrames: number; gapBreakMs: number }
function confirmsJump(
  points: readonly ContourPoint[],
  voicedIndices: readonly number[],
  position: number,
  params: JumpParams,
): boolean {
  const needed = params.confirmFrames - 1
  if (needed <= 0) return true

  const firstIndex = voicedIndices[position]
  if (firstIndex === undefined) return false
  const firstCents = points[firstIndex]?.cents
  if (firstCents === null || firstCents === undefined) return false

  const maxGapSec = params.gapBreakMs / MS_PER_SEC
  let previousIndex = firstIndex
  let confirmed = 0

  for (let i = position + 1; i < voicedIndices.length && confirmed < needed; i += 1) {
    const index = voicedIndices[i]
    if (index === undefined) break
    const point = points[index]
    const previous = points[previousIndex]
    if (point === undefined || previous === undefined || point.cents === null) break
    if (point.tSec - previous.tSec > maxGapSec) return false
    if (Math.abs(point.cents - firstCents) >= params.jumpCents) return false
    confirmed += 1
    previousIndex = index
  }

  return confirmed === needed
}

// ── B. оператор reseg (офлайн, по всему массиву) ───────────────────────────────

type ResegParams = {
  sampleRateHz: number
  jumpCents: number
  hystCents: number
  confirmFrames: number
  bridgeMs: number
  minNoteMs: number
  gapBreakMs: number
  lineConfFloor: number
  hopSec: number
}

type ResegResult = { points: ContourPoint[]; segments: ContourSegment[]; notes: NoteSpan[] }

function reseg(frames: readonly Frame[], p: ResegParams): ResegResult {
  // 1. points ТОЧНО как buildContour.ts:83-88.
  const points: ContourPoint[] = frames.map((frame) => ({
    tSec: frame.tContent / p.sampleRateHz,
    cents: frame.f0Cents,
    conf: frame.conf,
    voiced: frame.f0Cents !== null && frame.conf >= p.lineConfFloor,
  }))

  // 2. voicedIndices.
  const voicedIndices: number[] = []
  for (let i = 0; i < points.length; i += 1) {
    if (points[i]?.voiced) voicedIndices.push(i)
  }
  if (voicedIndices.length === 0) return { points, segments: [], notes: [] }

  // 3. состояние.
  const maxGapSec = p.bridgeMs / MS_PER_SEC
  const segments: ContourSegment[] = []
  let runStart = voicedIndices[0] ?? 0
  let lastVoiced = runStart
  let anchor = points[runStart]?.cents ?? 0
  let accepted: number[] = [anchor]
  let miss = 0
  let firstMiss = -1

  const closeRun = (pointIndexEndExclusive: number): void => {
    if (pointIndexEndExclusive > runStart) {
      segments.push({ pointIndexStart: runStart, pointIndexEndExclusive })
    }
  }

  // 4. цикл по pos.
  for (let pos = 0; pos < voicedIndices.length; pos += 1) {
    const index = voicedIndices[pos] ?? 0
    const point = points[index]
    if (point === undefined || point.cents === null) continue
    const c = point.cents

    // a. первая точка.
    if (pos === 0) {
      runStart = index
      lastVoiced = index
      anchor = c
      accepted = [c]
      miss = 0
      firstMiss = -1
      continue
    }

    const previous = points[lastVoiced]
    if (previous === undefined) continue

    // b. ГЭП.
    if (point.tSec - previous.tSec > maxGapSec) {
      closeRun(lastVoiced + 1)
      runStart = index
      lastVoiced = index
      anchor = c
      accepted = [c]
      miss = 0
      firstMiss = -1
      continue
    }

    // c. HARD-JUMP первым.
    if (Math.abs(c - anchor) >= p.jumpCents && confirmsJump(points, voicedIndices, pos, p)) {
      closeRun(index)
      runStart = index
      lastVoiced = index
      anchor = c
      accepted = [c]
      miss = 0
      firstMiss = -1
      continue
    }

    // d. гистерезис вокруг медианы принятых, иначе опора на не-скачке.
    if (p.hystCents > 0) {
      const ref = median(accepted)
      const dev = Math.abs(c - ref)
      if (dev > p.hystCents) {
        if (firstMiss === -1) firstMiss = index
        miss += 1
        if (miss >= p.confirmFrames) {
          closeRun(firstMiss)
          runStart = firstMiss
          lastVoiced = index
          anchor = c
          accepted = [c]
          miss = 0
          firstMiss = -1
          continue
        }
      } else {
        miss = 0
        firstMiss = -1
        accepted.push(c)
        if (accepted.length > 40) accepted.shift()
      }
    } else if (Math.abs(c - anchor) < p.jumpCents) {
      anchor = c
    }

    // e.
    lastVoiced = index
  }

  // 5. закрыть хвост.
  closeRun(lastVoiced + 1)

  // 6. ноты из runs ТОЧНО как buildContour.ts:140-165.
  const notes: NoteSpan[] = []
  for (const segment of segments) {
    const tStartSec = points[segment.pointIndexStart]?.tSec ?? 0
    const next = points[segment.pointIndexEndExclusive]
    const tEndSec = next !== undefined
      ? next.tSec
      : (points[segment.pointIndexEndExclusive - 1]?.tSec ?? 0) + p.hopSec
    const durationMs = (tEndSec - tStartSec) * MS_PER_SEC
    if (durationMs + ROUNDING_TOLERANCE_MS < p.minNoteMs) continue

    const cents: number[] = []
    for (let i = segment.pointIndexStart; i < segment.pointIndexEndExclusive; i += 1) {
      const point = points[i]
      if (point !== undefined && point.voiced && point.cents !== null) cents.push(point.cents)
    }
    if (cents.length === 0) continue

    const pitchCents = median(cents)
    const targetMidi = Math.min(127, Math.max(0, Math.round(pitchCents / 100)))
    notes.push({
      noteId: `n${String(segment.pointIndexStart).padStart(NOTE_ID_WIDTH, '0')}`,
      tStartSec,
      tEndSec,
      pointIndexStart: segment.pointIndexStart,
      pointIndexEndExclusive: segment.pointIndexEndExclusive,
      pitchCents,
      targetMidi,
    })
  }

  return { points, segments, notes }
}

// ── синтетика V0: frame()/run() и пять кейсов дословно из buildContour.test.ts ──

function frame(index: number, cents: number | null, conf = 0.9): Frame {
  return {
    tContent: index * DEFAULT_PARAMS.hopSamples,
    f0Cents: cents,
    source: 'ref',
    unconfirmed: false,
    conf,
    depth: null,
    rms: 0.1,
    octUp: false,
    kStar: 0,
    vetoReason: null,
    creak: false,
    residue: false,
  }
}

function run(count: number, cents: number | null, startIndex = 0, conf = 0.9): Frame[] {
  return Array.from({ length: count }, (_, i) => frame(startIndex + i, cents, conf))
}

// Case 1: a 4-hop (92.9 ms) unvoiced hole, well past gapBreakMs = 34.83 ms.
const gapFrames = [
  ...run(8, 5700),
  ...run(3, null, 8, 0.1),
  ...run(8, 5700, 11),
]
// Case 2: +300 cents held for 8 frames, so confirmFrames = 2 confirms the jump.
const jumpFrames = [...run(8, 5700), ...run(8, 6000, 8)]
// Case 3: one +400 cent spike, then an immediate return to the original pitch.
const spikeFrames = [...run(8, 5700), frame(8, 6100), ...run(8, 5700, 9)]
// Case 4: +18 cents per frame; every step is below jumpCents = 300.
const glissandoFrames = Array.from({ length: 12 }, (_, i) => frame(i, 5700 + i * 18))
// Case 5: no pitch anywhere.
const silenceFrames = Array.from({ length: 10 }, (_, i) => frame(i, null, 0.1))

// Дословно из buildContour.test.ts:32-38.
async function sha256(value: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(value))
  const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}

const V0P: ResegParams = {
  // Шаг B.1 требует p.sampleRateHz; в перечне полей MICRO-PACK он пропущен.
  sampleRateHz: DEFAULT_PARAMS.sampleRateHz,
  jumpCents: 300,
  hystCents: 0,
  confirmFrames: 2,
  bridgeMs: DEFAULT_PARAMS.gapBreakMs,
  minNoteMs: DEFAULT_PARAMS.minNoteMs,
  gapBreakMs: DEFAULT_PARAMS.gapBreakMs,
  lineConfFloor: DEFAULT_PARAMS.lineConfFloor,
  hopSec: DEFAULT_PARAMS.hopSamples / DEFAULT_PARAMS.sampleRateHz,
}

let v0Pass = false

function v0Diff(name: string, expected: Contour, got: ResegResult): void {
  const sections: Array<[string, readonly unknown[], readonly unknown[]]> = [
    ['points', expected.points, got.points],
    ['segments', expected.segments, got.segments],
    ['notes', expected.notes, got.notes],
  ]
  for (const [section, exp, g] of sections) {
    const n = Math.max(exp.length, g.length)
    for (let i = 0; i < n; i += 1) {
      if (JSON.stringify(exp[i]) !== JSON.stringify(g[i])) {
        console.log(`V0-DIVERGE case=${name} section=${section} index=${i} expected=${JSON.stringify(exp[i])} got=${JSON.stringify(g[i])}`)
        return
      }
    }
  }
}

type Stem = { id: string; wav: string; probe: string }

const STEMS: Stem[] = [
  { id: 'BTH', wav: env.P1_STEM ?? 'team-m/pitch-audio/bth_vocals_48k.wav', probe: 'public/probe-linkin-park-breaking-the-habit.out.txt' },
  { id: 'FTI', wav: env.P1_STEM_FTI ?? 'team-m/pitch-audio/fti_vocals_48k.wav', probe: 'public/probe-from-the-inside.out.txt' },
]

function loadStem(stem: Stem): F1Source {
  const wavPath = resolve(cwd(), stem.wav)
  expect(existsSync(wavPath), 'STEM-ABSENT ' + wavPath).toBe(true)
  const { pcm } = readWavMono(wavPath)
  return buildF1Source(stabilizedRows(pcm), {
    trackId: stem.id,
    url: 'file://' + stem.wav,
    optionsKey: 'theta6-sweep',
    sampleRateHz: SR,
    hopSamples: HOP,
    frameSize: FRAME,
    generation: 1,
  })
}

describe('Θ6 · V0-гейт (блокирует матрицу)', () => {
  it('V0: пять кейсов ≡ buildContour, SHA spike, оба стема ≡ source.contour', async () => {
    const cases: Array<[string, Frame[]]> = [
      ['gap', gapFrames],
      ['jump', jumpFrames],
      ['spike', spikeFrames],
      ['glissando', glissandoFrames],
      ['silence', silenceFrames],
    ]
    for (const [name, frames] of cases) {
      const expected = buildContour(frames, DEFAULT_PARAMS)
      const got = reseg(frames, V0P)
      v0Diff(name, expected, got)
      expect(got).toEqual(expected)
    }

    const hash = await sha256(reseg(spikeFrames, V0P))
    console.log('V0 SHA spike = ' + hash)
    expect(hash).toBe('eb46c0c22a91f13a6b8e1564f0280563992236ab08100e29b6d01b5df793c23b')

    for (const stem of STEMS) {
      const source = loadStem(stem)
      const got = reseg(source.frames, {
        ...V0P,
        sampleRateHz: SR,
        hopSec: HOP / SR,
        bridgeMs: hopMs * 1.5,
        minNoteMs: hopMs * 6,
      })
      console.log(`V0 ${stem.id}: frames=${source.frames.length} notes=${source.contour.notes.length}`)
      v0Diff(stem.id, source.contour, got)
      expect(got).toEqual(source.contour)
    }

    v0Pass = true
  }, 300_000)
})

describe('Θ6 · reseg: тесты-убийцы', () => {
  it('порядок: 300¢ дрейфа за 5 кадров + ступенька 200¢ → 2 ноты, граница на кадре ступеньки', () => {
    // дрейф 60¢/кадр (5 кадров = 300¢), затем ступенька +200¢ одним кадром и полка.
    const cents = [0, 60, 120, 180, 240, 440, 440, 440, 440]
    const frames = cents.map((c, i) => frame(i, 5700 + c))
    const p: ResegParams = { ...V0P, hystCents: 150, jumpCents: 1000, confirmFrames: 2, minNoteMs: 0 }
    const out = reseg(frames, p)
    console.log('KILLER-ORDER notes=' + JSON.stringify(out.notes.map((n) => ({ start: n.pointIndexStart, pitch: n.pitchCents }))))
    expect(out.notes).toHaveLength(2)
    expect(out.notes[0]?.pointIndexStart).toBe(0)
    expect(out.notes[1]?.pointIndexStart).toBe(5)
  })

  it('медиана сбрасывается: вторая нота не впитывает центы первой', () => {
    const frames = [
      ...Array.from({ length: 10 }, (_, i) => frame(i, 5700)),
      ...Array.from({ length: 10 }, (_, i) => frame(10 + i, 6000)),
    ]
    const p: ResegParams = { ...V0P, hystCents: 100, jumpCents: 1000, confirmFrames: 2, minNoteMs: 0 }
    const out = reseg(frames, p)
    console.log('KILLER-MEDIAN notes=' + JSON.stringify(out.notes.map((n) => ({ start: n.pointIndexStart, pitch: n.pitchCents }))))
    expect(out.notes).toHaveLength(2)
    expect(out.notes[0]?.pitchCents).toBe(5700)
    expect(out.notes[1]?.pitchCents).toBe(6000)
  })
})

// ── D/E. матрица и метрики ─────────────────────────────────────────────────────

const JUMPS = [40, 70, 85, 90, 100, 150]
const BRIDGE_HOPS = [0, 2, 4]
const MIN_HOPS = [6, 7]

type Cell = {
  jump: number
  bridgeHop: number
  minHop: number
  match: number
  invented: number
  lossTime: number
  pitchRegression: number
  notes: number
  covPitch: number
}

const round3 = (n: number): number => Number(n.toFixed(3))

const toR2 = (notes: readonly NoteSpan[]): R2Note[] =>
  notes.map((n) => ({ id: n.noteId, tStartSec: n.tStartSec, tEndSec: n.tEndSec, pitchCents: n.pitchCents }))

const overlapSec = (a0: number, a1: number, b0: number, b1: number): number =>
  Math.max(0, Math.min(a1, b1) - Math.max(a0, b0))

function countInvented(ref: readonly R2Note[], cand: readonly R2Note[]): number {
  return cand.filter((c) => !ref.some((r) => overlapSec(c.tStartSec, c.tEndSec, r.tStartSec, r.tEndSec) > 0)).length
}

function maxOverlap(note: R2Note, set: readonly R2Note[]): number {
  let best = 0
  for (const c of set) best = Math.max(best, overlapSec(note.tStartSec, note.tEndSec, c.tStartSec, c.tEndSec))
  return best
}

// pitch-blind потеря: ref-нота была покрыта BASE ≥50%, а клетка не перекрывает её вовсе.
function countLossTime(ref: readonly R2Note[], base: readonly R2Note[], variant: readonly R2Note[]): number {
  let n = 0
  for (const r of ref) {
    const dur = r.tEndSec - r.tStartSec
    if (maxOverlap(r, base) >= 0.5 * dur && maxOverlap(r, variant) === 0) n += 1
  }
  return n
}

function bestOverlapNote(note: R2Note, set: readonly R2Note[]): R2Note | null {
  let best: R2Note | null = null
  let bestOv = 0
  for (const c of set) {
    const ov = overlapSec(note.tStartSec, note.tEndSec, c.tStartSec, c.tEndSec)
    if (ov > bestOv) {
      bestOv = ov
      best = c
    }
  }
  return best
}

function countPitchRegression(ref: readonly R2Note[], base: readonly R2Note[], variant: readonly R2Note[]): number {
  let n = 0
  for (const r of ref) {
    const b = bestOverlapNote(r, base)
    const v = bestOverlapNote(r, variant)
    if (!b || !v) continue
    const dB = Math.abs(b.pitchCents - r.pitchCents)
    const dV = Math.abs(v.pitchCents - r.pitchCents)
    if (dB <= 100 && dV > 300) n += 1
  }
  return n
}

describe('Θ6 · отчёт', () => {
  it('шапка, определения и таблица порогов', () => {
    console.log('Θ6: это согласие с 02, НЕ правильность. Если 02 пере-сегментирует, свип тянет нас к пере-сегментации.')
    console.log('invented = число наших нот без временного перекрытия ни с одной ref-нотой')
    console.log('loss_time (pitch-blind, против BASE) = число ref-нот, где baseMaxOverlap >= 0.5*refDur, а variantMaxOverlap === 0')
    console.log('pitch_regression = число ref-нот, где и BASE, и клетка перекрываются, Δbase<=100¢, Δvar>300¢')
    for (const sr of [48000, 44100]) {
      for (const line of thresholdTable(sr)) console.log(line)
    }
  })
})

function thresholdTable(sr: number): string[] {
  const hm = (HOP / sr) * 1000
  const f = (n: number): string => n.toFixed(3)
  return [
    `порог | единица | значение | кадры | мс   [SR=${sr}, hop=${HOP}]`,
    'jumpCents | центы | 300 (BASE) | — | —',
    `jumpCents | центы | ${JUMPS.join(',')} (свип) | — | —`,
    `bridgeMs | мс→кадры | 1.5*hop (BASE) | 1.5 | ${f(hm * 1.5)}`,
    `bridgeMs | мс→кадры | 0,2,4*hop (свип) | 0,2,4 | ${[0, 2, 4].map((h) => f(hm * h)).join(' / ')}`,
    `minNoteMs | мс→кадры | 6*hop (BASE) | 6 | ${f(hm * 6)}`,
    `minNoteMs | мс→кадры | 7*hop (свип) | 7 | ${f(hm * 7)}`,
    `confirmFrames | кадры→мс | 2 | 2 | ${f(hm * 2)}`,
  ]
}

describe('Θ6 · матрица', () => {
  for (const stem of STEMS) {
    it(stem.id + ': 36 клеток (jump 40–150 × bridge 0/2/4 × minNote 6/7)', () => {
      expect(v0Pass).toBe(true)
      if (stem.id === 'FTI') {
        console.log('Θ6 · FTI отдельно, без усреднения: может не опровергнуть, но не подтвердить (n=2 дискордантных пары → p≥0.5)')
      }

      const source = loadStem(stem)
      const frames = source.frames
      const probe = parseProbe(readFileSync(resolve(cwd(), stem.probe)).toString('utf8'))
      const ref = probe.notes

      const baseParams: ResegParams = {
        ...V0P,
        sampleRateHz: SR,
        hopSec: HOP / SR,
        bridgeMs: hopMs * 1.5,
        minNoteMs: hopMs * 6,
      }
      const base = reseg(frames, baseParams)
      const baseNotes = toR2(base.notes)
      const baseTable = r2Table(ref, baseNotes)
      const baseMatch = baseTable.counts.match
      const baseInvented = countInvented(ref, baseNotes)
      console.log(`Θ6-BASE [${stem.id}]: match=${baseMatch} invented=${baseInvented} notes=${baseNotes.length} ref=${ref.length} head=${probe.declared ?? ref.length}`)

      const cells: Cell[] = []
      for (const jump of JUMPS) {
        for (const bridgeHop of BRIDGE_HOPS) {
          for (const minHop of MIN_HOPS) {
            const params: ResegParams = {
              ...baseParams,
              jumpCents: jump,
              hystCents: 0,
              confirmFrames: 2,
              bridgeMs: hopMs * bridgeHop,
              minNoteMs: hopMs * minHop,
            }
            const contour = reseg(frames, params)
            const cand = toR2(contour.notes)
            const t = r2Table(ref, cand)
            const invented = countInvented(ref, cand)
            const lossTime = countLossTime(ref, baseNotes, cand)
            const pitchRegression = countPitchRegression(ref, baseNotes, cand)
            const line = {
              runId: `${stem.id}-${jump}-${bridgeHop}-${minHop}`,
              stem: stem.id,
              head: probe.declared ?? ref.length,
              sr: SR,
              hop: HOP,
              frameSize: FRAME,
              jumpCents: jump,
              hystCents: 0,
              confirmFrames: 2,
              bridgeMs: round3(hopMs * bridgeHop),
              minNoteMs: round3(hopMs * minHop),
              match: t.counts.match,
              octave: t.counts.octave,
              other: t.counts.other,
              absent: t.counts.absent,
              covPitch: round3(t.coverageMean),
              invented,
              loss_time: lossTime,
              pitch_regression: pitchRegression,
              notes: cand.length,
            }
            console.log('TH6J ' + JSON.stringify(line))
            cells.push({
              jump,
              bridgeHop,
              minHop,
              match: line.match,
              invented,
              lossTime,
              pitchRegression,
              notes: line.notes,
              covPitch: line.covPitch,
            })
          }
        }
      }

      const cellOf = (jump: number, bridgeHop: number, minHop: number): Cell => {
        const found = cells.find((x) => x.jump === jump && x.bridgeHop === bridgeHop && x.minHop === minHop)
        if (!found) throw new Error(`no cell ${jump}/${bridgeHop}/${minHop}`)
        return found
      }
      const maxMatch = (list: readonly Cell[]): number => Math.max(...list.map((x) => x.match))

      // 70–100 против 150 и BASE.
      const band = cells.filter((x) => x.jump >= 70 && x.jump <= 100)
      const at150 = cells.filter((x) => x.jump === 150)
      const bandBest = maxMatch(band)
      const h150Best = maxMatch(at150)
      if (bandBest <= Math.max(h150Best, baseMatch)) {
        console.log(`Θ6-ГИПОТЕЗА [${stem.id}]: 70–100 НЕ лучше 150 и BASE (band=${bandBest} ≤ max(150=${h150Best}, BASE=${baseMatch})) → «сладкая зона ниже 150» НЕ подтверждена`)
      } else {
        console.log(`Θ6-ГИПОТЕЗА [${stem.id}]: 70–100 лучше 150 и BASE (band=${bandBest} > max(150=${h150Best}, BASE=${baseMatch}))`)
      }

      // Негативный контроль jump=40: обязан деградировать.
      const neg = cells.filter((x) => x.jump === 40)
      const negDegraded = neg.some((x) => x.match < baseMatch || x.invented > baseInvented || x.lossTime > 0)
      console.log(
        `Θ6-NEG-CTRL [${stem.id}]: ` +
          (negDegraded ? 'OK' : 'NEG-CTRL-FAIL') +
          ' ' +
          JSON.stringify(neg.map((x) => ({ run: `${x.bridgeHop}/${x.minHop}`, match: x.match, invented: x.invented, loss: x.lossTime }))),
      )

      // min7 инертен?
      const pairs: Array<[Cell, Cell]> = []
      for (const jump of JUMPS) for (const bridgeHop of BRIDGE_HOPS) pairs.push([cellOf(jump, bridgeHop, 6), cellOf(jump, bridgeHop, 7)])
      const differs = pairs.filter(
        ([a, b]) =>
          a.match !== b.match ||
          a.invented !== b.invented ||
          a.lossTime !== b.lossTime ||
          a.pitchRegression !== b.pitchRegression ||
          a.notes !== b.notes ||
          a.covPitch !== b.covPitch,
      )
      console.log(
        `Θ6-MIN [${stem.id}]: ` +
          (differs.length === 0
            ? 'min7 ≡ min6 во всех колонках → minNoteMs инертен на 6–7 кадрах'
            : `min7 ≠ min6 в ${differs.length}/${pairs.length} парах`),
      )

      // min × bridge взаимодействие.
      const interactions = JUMPS.map((jump) => {
        const d0 = cellOf(jump, 0, 7).match - cellOf(jump, 0, 6).match
        const d4 = cellOf(jump, 4, 7).match - cellOf(jump, 4, 6).match
        return { jump, d0, d4, same: d0 === d4 }
      })
      console.log(
        `Θ6-MIN×BRIDGE [${stem.id}]: ` +
          (interactions.every((x) => x.same)
            ? 'эффект min7−min6 одинаков при bridge0 и bridge4 → взаимодействия нет'
            : JSON.stringify(interactions)),
      )

      expect(negDegraded, 'NEG-CTRL-FAIL ' + stem.id).toBe(true)
    }, 300_000)
  }

  it('A1: МакНемар для 70/2/6 и 70/4/6 против BASE', () => {
    expect(v0Pass).toBe(true)
    // Точный односторонний хвост: P(X >= c), X ~ Bin(n, 0.5). Итеративно, без факториалов.
    const binomTail = (n: number, c: number): number => {
      if (n === 0) return 1
      let term = Math.pow(2, -n) // C(n,0)/2^n
      let sum = 0
      for (let k = 0; k <= n; k += 1) {
        if (k >= c) sum += term
        term = (term * (n - k)) / (k + 1)
      }
      return sum
    }

    for (const stem of STEMS) {
      const source = loadStem(stem)
      const frames = source.frames
      const ref = parseProbe(readFileSync(resolve(cwd(), stem.probe)).toString('utf8')).notes
      const baseParams: ResegParams = {
        ...V0P,
        sampleRateHz: SR,
        hopSec: HOP / SR,
        bridgeMs: hopMs * 1.5,
        minNoteMs: hopMs * 6,
      }
      const baseCand = toR2(reseg(frames, baseParams).notes)
      const tb = r2Table(ref, baseCand)

      const cells = [
        { label: '70/2/6', jump: 70, bridgeHop: 2, minHop: 6 },
        { label: '70/4/6', jump: 70, bridgeHop: 4, minHop: 6 },
      ]
      for (const cell of cells) {
        const params: ResegParams = {
          ...baseParams,
          jumpCents: cell.jump,
          hystCents: 0,
          confirmFrames: 2,
          bridgeMs: hopMs * cell.bridgeHop,
          minNoteMs: hopMs * cell.minHop,
        }
        const cellCand = toR2(reseg(frames, params).notes)
        const tc = r2Table(ref, cellCand)

        let b = 0
        let c = 0
        for (let i = 0; i < ref.length; i += 1) {
          const baseCls = tb.rows[i]?.cls
          const cellCls = tc.rows[i]?.cls
          if (baseCls === 'match' && cellCls !== 'match') b += 1
          if (cellCls === 'match' && baseCls !== 'match') c += 1
        }
        const n = b + c
        const p = binomTail(n, c)
        const net = c - b
        console.log(
          'TH6M ' +
            JSON.stringify({
              stem: stem.id,
              cell: cell.label,
              b,
              c,
              n,
              p: p.toFixed(6),
              net,
              octBase: tb.counts.octave,
              octCell: tc.counts.octave,
              matchBase: tb.counts.match,
              matchCell: tc.counts.match,
            }),
        )

        for (let i = 0; i < ref.length; i += 1) {
          const baseCls = tb.rows[i]?.cls
          const cellCls = tc.rows[i]?.cls
          if (baseCls === cellCls) continue
          const r = ref[i]
          if (!r) continue
          console.log(
            'TH6P ' +
              JSON.stringify({
                stem: stem.id,
                cell: cell.label,
                refId: r.id,
                baseClass: baseCls,
                candClass: cellCls,
                refStart: r.tStartSec,
                refEnd: r.tEndSec,
                refCents: r.pitchCents,
              }),
          )
        }
      }
    }
  }, 300_000)

  // ── P2/P3: B2/B5 dump ───────────────────────────────────────────────────────
  it('P2/P3: B2/B5 dump', async () => {
    expect(v0Pass).toBe(true)

    const th6dRows: Record<string, unknown>[] = []

    // Точный односторонний хвост P(X >= c), X ~ Bin(n, 0.5) — та же итеративная формула, что в A1.
    const binomTail = (n: number, c: number): number => {
      if (n === 0) return 1
      let term = Math.pow(2, -n)
      let sum = 0
      for (let k = 0; k <= n; k += 1) {
        if (k >= c) sum += term
        term = (term * (n - k)) / (k + 1)
      }
      return sum
    }
    // P(X <= c) той же итерацией.
    const binomCdf = (n: number, c: number): number => {
      if (n === 0) return 1
      let term = Math.pow(2, -n)
      let sum = 0
      for (let k = 0; k <= n; k += 1) {
        if (k <= c) sum += term
        term = (term * (n - k)) / (k + 1)
      }
      return sum
    }
    const round6 = (x: number): number => Number(x.toFixed(6))
    const hSec = hopMs / 1000

    console.log('Θ6 B2/B5: octave canonical = browser decode; ffmpeg = research control; D_stem = flag, NOT veto.')
    console.log('octave unit = ref_notes. +2 is NOT a threshold. No scalar octave budget.')
    console.log('b<=4, gain/4, 200c, octave<=+2 are NOT used.')

    const BUCKETS = ['<-0.5', '[-0.5,-0.1)', '[-0.1,0.1]', '(0.1,0.5]', '>0.5', 'null'] as const
    const bucketOf = (shrink: number | null): string => {
      if (shrink === null) return 'null'
      if (shrink < -0.5) return '<-0.5'
      if (shrink < -0.1) return '[-0.5,-0.1)'
      if (shrink <= 0.1) return '[-0.1,0.1]'
      if (shrink <= 0.5) return '(0.1,0.5]'
      return '>0.5'
    }

    for (const stem of STEMS) {
      const source = loadStem(stem)
      const frames = source.frames
      const ref = parseProbe(readFileSync(resolve(cwd(), stem.probe)).toString('utf8')).notes
      const baseParams: ResegParams = {
        ...V0P,
        sampleRateHz: SR,
        hopSec: HOP / SR,
        bridgeMs: hopMs * 1.5,
        minNoteMs: hopMs * 6,
      }
      const baseCand = toR2(reseg(frames, baseParams).notes)
      const tb = r2Table(ref, baseCand)
      const covBase = coveragePerRefNote(ref, baseCand)

      // Второй прогон — browser decode. Только BTH и только если задан P1_STEM_BROWSER.
      const browserWav = env.P1_STEM_BROWSER
      const browserStem: Stem | null =
        stem.id === 'BTH' && browserWav ? { id: 'BTH-browser', wav: browserWav, probe: stem.probe } : null
      const browserBase = browserStem ? loadStem(browserStem) : null

      // Лучшая наша нота по перекрытию без учёта высоты.
      const bestNote = (r: R2Note, set: readonly R2Note[]): { note: R2Note | null; ov: number } => {
        let best: R2Note | null = null
        let bestOv = 0
        for (const q of set) {
          const ov = overlapSec(r.tStartSec, r.tEndSec, q.tStartSec, q.tEndSec)
          if (ov > bestOv) {
            bestOv = ov
            best = q
          }
        }
        return { note: best, ov: bestOv }
      }

      const cells = [
        { label: '70/2/6', jump: 70, bridgeHop: 2, minHop: 6 },
        { label: '70/4/6', jump: 70, bridgeHop: 4, minHop: 6 },
      ]
      for (const cell of cells) {
        const params: ResegParams = {
          ...baseParams,
          jumpCents: cell.jump,
          hystCents: 0,
          confirmFrames: 2,
          bridgeMs: hopMs * cell.bridgeHop,
          minNoteMs: hopMs * cell.minHop,
        }
        const cellCand = toR2(reseg(frames, params).notes)
        const tc = r2Table(ref, cellCand)

        // 1) основные b, c, n (как в A1).
        let b = 0
        let c = 0
        for (let i = 0; i < ref.length; i += 1) {
          const baseCls = tb.rows[i]?.cls
          const cellCls = tc.rows[i]?.cls
          if (baseCls === 'match' && cellCls !== 'match') b += 1
          if (cellCls === 'match' && baseCls !== 'match') c += 1
        }
        const n = b + c
        const p_gain = binomCdf(n, b)
        const p_worse = binomTail(n, b)
        const one_minus_p_worse = 1 - p_worse
        let flip_distance = 1
        for (let k = 1; ; k += 1) {
          if (binomTail(n, c - k) > 0.05) {
            flip_distance = k
            break
          }
        }

        // 2) b_solid / b_marginal по покрытию BASE (cov = union из coveragePerRefNote).
        let b_solid = 0
        for (let i = 0; i < ref.length; i += 1) {
          const baseCls = tb.rows[i]?.cls
          const cellCls = tc.rows[i]?.cls
          if (!(baseCls === 'match' && cellCls !== 'match')) continue
          const r = ref[i]
          if (!r) continue
          const cov = covBase[i] ?? 0
          const dur = r.tEndSec - r.tStartSec
          const lim = dur > 0 ? hSec / dur : Infinity
          if (cov < 0.5 && Math.abs(cov - 0.5) > lim) b_solid += 1
        }
        const b_marginal = b - b_solid
        const N_covered_base = covBase.filter((x) => x >= 0.5).length
        const N_any_base = covBase.filter((x) => x > 0).length
        const N_gap = covBase.filter((x) => x > 0 && x < 0.5).length

        // 3) loss_time × duration_shrink (без агрегатной строки).
        const lossBuckets: { '0': Record<string, number>; '1': Record<string, number> } = {
          '0': Object.fromEntries(BUCKETS.map((x) => [x, 0])),
          '1': Object.fromEntries(BUCKETS.map((x) => [x, 0])),
        }
        // 4) loss_time × pitch_regression (2×2).
        const pr2x2: { '0': { '0': number; '1': number }; '1': { '0': number; '1': number } } = {
          '0': { '0': 0, '1': 0 },
          '1': { '0': 0, '1': 0 },
        }
        // 007-defined, 702_1 не задал:
        // pitch_regression_all = ref-ноты с |Δcell|>300, где есть cell-нота (независимо от base);
        // pitch_regression_excl = то же без |Δcell| ∈ [1150,1250] (класс octave).
        let pitch_regression_all = 0
        let pitch_regression_excl = 0
        // 5) octave по нормализованным меткам, unit = ref notes.
        let new_oct = 0
        let fixed_oct = 0

        for (let i = 0; i < ref.length; i += 1) {
          const r = ref[i]
          if (!r) continue
          const dur = r.tEndSec - r.tStartSec
          const bb = bestNote(r, baseCand)
          const cc = bestNote(r, cellCand)
          const loss = bb.ov >= 0.5 * dur && cc.ov === 0 ? 1 : 0
          const lossKey: '0' | '1' = loss === 1 ? '1' : '0'

          let shrink: number | null = null
          if (bb.note && cc.note && dur > 0) {
            const dBB = bb.note.tEndSec - bb.note.tStartSec
            const dCC = cc.note.tEndSec - cc.note.tStartSec
            shrink = (dBB - dCC) / dur
          }
          lossBuckets[lossKey][bucketOf(shrink)] += 1

          const dB = bb.note ? Math.abs(bb.note.pitchCents - r.pitchCents) : null
          const dC = cc.note ? Math.abs(cc.note.pitchCents - r.pitchCents) : null
          const preg = dB !== null && dC !== null && dB <= 100 && dC > 300 ? 1 : 0
          pr2x2[lossKey][preg === 1 ? '1' : '0'] += 1

          if (dC !== null && dC > 300) {
            pitch_regression_all += 1
            if (!(dC >= 1150 && dC <= 1250)) pitch_regression_excl += 1
          }

          const baseCls = tb.rows[i]?.cls
          const cellCls = tc.rows[i]?.cls
          if (cellCls === 'octave' && baseCls !== 'octave') new_oct += 1
          if (baseCls === 'octave' && cellCls !== 'octave') fixed_oct += 1
        }
        const n_oct = new_oct + fixed_oct
        const delta_oct = new_oct - fixed_oct
        // Единственная разрешённая формула: P(X >= new_oct). Старая колонка по fixed_oct не печатается.
        const p_worse_oct = binomTail(n_oct, new_oct)

        // ffmpeg = research control, печатается ОТДЕЛЬНО от canonical octave.
        const octave_ffmpeg_control = {
          source: 'ffmpeg_research_control',
          new_oct,
          fixed_oct,
          n_oct,
          delta_oct,
          p_worse_oct: round6(p_worse_oct),
        }

        // Canonical octave = browser base/cell. BTH только если задан P1_STEM_BROWSER; FTI всегда MISSING.
        // D_stem: |octCell_ffmpeg − octCell_browser|. flag, не veto.
        let octave: Record<string, unknown> = { source: 'MISSING' }
        let D_stem: number | 'MISSING' = 'MISSING'
        if (browserBase) {
          const tbBrowser = r2Table(ref, toR2(reseg(browserBase.frames, baseParams).notes))
          const tcBrowser = r2Table(ref, toR2(reseg(browserBase.frames, params).notes))
          let br_new_oct = 0
          let br_fixed_oct = 0
          for (let i = 0; i < ref.length; i += 1) {
            const baseCls = tbBrowser.rows[i]?.cls
            const cellCls = tcBrowser.rows[i]?.cls
            if (cellCls === 'octave' && baseCls !== 'octave') br_new_oct += 1
            if (baseCls === 'octave' && cellCls !== 'octave') br_fixed_oct += 1
          }
          const br_n_oct = br_new_oct + br_fixed_oct
          octave = {
            unit: 'ref_notes',
            source: 'browser_decode',
            new_oct: br_new_oct,
            fixed_oct: br_fixed_oct,
            n_oct: br_n_oct,
            delta_oct: br_new_oct - br_fixed_oct,
            p_worse_oct: round6(binomTail(br_n_oct, br_new_oct)),
          }
          D_stem = Math.abs(tc.counts.octave - tcBrowser.counts.octave)
        }

        const semantics = {
          b_solid: 'OPEN/NOT-SET (не gate)',
          pitch_regression_all: 'OPEN/NOT-SET (не gate)',
          pitch_regression_excl: 'OPEN/NOT-SET (не gate)',
        }

        const th6d = {
          stem: stem.id,
          cell: cell.label,
          b,
          c,
          n,
          p_gain: round6(p_gain),
          p_worse: round6(p_worse),
          one_minus_p_worse: round6(one_minus_p_worse),
          flip_distance,
          b_solid,
          b_marginal,
          N_covered_base,
          N_any_base,
          N_gap,
          loss_time: { '0': lossBuckets['0'], '1': lossBuckets['1'], N_covered_base, N_any_base },
          loss_time_pitch_regression: pr2x2,
          pitch_regression_all,
          pitch_regression_excl,
          metrics_source: 'ffmpeg_research_control',
          octave,
          octave_ffmpeg_control,
          D_stem,
          semantics,
        }
        th6dRows.push(th6d)
        console.log('TH6D ' + JSON.stringify(th6d))
      }
    }

    // ── artifact ─────────────────────────────────────────────────────────────
    // node:fs/node:crypto не объявлены в node-shim.d.ts (tsconfig: types=["vite/client"]),
    // поэтому динамический импорт с нестроковым спецификатором не резолвится tsc; типы сужены вручную.
    const nodeFs = (await import('node:fs' as string)) as {
      mkdirSync(path: string, options?: { recursive?: boolean }): void
      writeFileSync(path: string, data: string): void
    }
    const nodeCrypto = (await import('node:crypto' as string)) as {
      createHash(algorithm: string): { update(data: unknown, inputEncoding?: string): { digest(encoding: string): string } }
    }
    const sha256File = (path: string): string => {
      try {
        return nodeCrypto.createHash('sha256').update(readFileSync(resolve(cwd(), path))).digest('hex')
      } catch {
        return 'MISSING'
      }
    }
    const artifact = {
      generatedAt: new Date().toISOString(),
      head: env.GIT_HEAD ?? 'not-set',
      sr: SR,
      hop: HOP,
      frameSize: FRAME,
      params: {
        base: { jumpCents: 300, confirmFrames: 2, gapBreakMs: 32.0, minNoteMs: 128.0 },
        cells: [
          { label: '70/2/6', jumpCents: 70, confirmFrames: 2, gapBreakMs: 42.6667, minNoteMs: 128.0 },
          { label: '70/4/6', jumpCents: 70, confirmFrames: 2, gapBreakMs: 85.3333, minNoteMs: 128.0 },
        ],
      },
      stems: [
        { id: 'BTH', wav: STEMS[0]?.wav ?? 'MISSING', sha256: sha256File(STEMS[0]?.wav ?? 'MISSING') },
        { id: 'FTI', wav: STEMS[1]?.wav ?? 'MISSING', sha256: sha256File(STEMS[1]?.wav ?? 'MISSING') },
        {
          id: 'BTH_BROWSER',
          wav: env.P1_STEM_BROWSER ?? 'MISSING',
          sha256: env.P1_STEM_BROWSER ? sha256File(env.P1_STEM_BROWSER) : 'MISSING',
        },
      ],
      rows: th6dRows,
    }
    const artifactPath = 'team-m/reports/TH6-B2B5-DUMP-2026-12-11.json'
    const artifactText = JSON.stringify(artifact, null, 2) + '\n'
    nodeFs.mkdirSync(resolve(cwd(), 'team-m/reports'), { recursive: true })
    nodeFs.writeFileSync(resolve(cwd(), artifactPath), artifactText)
    console.log('TH6D-ARTIFACT path=' + artifactPath + ' sha256=' + nodeCrypto.createHash('sha256').update(artifactText).digest('hex'))
  }, 300_000)
})
