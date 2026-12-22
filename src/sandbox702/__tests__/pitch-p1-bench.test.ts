import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { detectFrameMidi, stabilizeFrames, type AnalyzeOptions } from '../upcoming-notes'
import { applyOctaveEvidence, octaveEvidenceAt } from '../pitch/octave-evidence'
import { applySubharmonicLift } from '../pitch/subharmonic-lift'
import { computeCmnd } from '../pitch/yin-core'
import { pickWindowV2 } from '../pitch/window-v2'
import { goertzel } from '../pitch/octave-evidence'
import { PITCH_V2_CONFIG } from '../pitch/config'
import { YinDetector } from '../../audio/pitch/yin-detect'

const SR = 48000
const FRAME = 2048
const HOP = 1024
const DUR = 1.0

type Row = {
  timeSec: number; midi: number | null; midiF?: number; rms?: number
  depth: number; amb: number; octFlag?: 0 | 1 | 2; octProven?: boolean
}

type LayerOpts = { octaveEvidence?: boolean; subharmonicLift?: boolean; octMode?: AnalyzeOptions['octMode']; preferHarmonicOctave?: boolean }

const harm = (f0: number, amps: number[]): Array<[number, number]> => amps.map((a, i) => [f0 * (i + 1), a])

function tone(partials: Array<[number, number]>, durSec = DUR, phase: 'zero' | 'random' = 'zero', seed = 1): Float32Array {
  const n = Math.round(durSec * SR)
  const out = new Float32Array(n)
  let s = seed >>> 0
  const rnd = (): number => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296 }
  for (const [f, a] of partials) {
    const ph = phase === 'random' ? rnd() * Math.PI * 2 : 0
    for (let i = 0; i < n; i++) out[i] += a * Math.sin(2 * Math.PI * f * i / SR + ph)
  }
  return out
}

const freqToMidi = (f: number): number => 69 + 12 * Math.log2(f / 440)
const MOVE = (() => {
  const a = tone(harm(783.99, [0.8, 0.25, 0.12, 0.06]), 0.35)
  const b = tone(harm(196, [0.8, 0.25, 0.12, 0.06]), 0.35)
  const c = tone(harm(783.99, [0.8, 0.25, 0.12, 0.06]), 0.35)
  const out = new Float32Array(a.length + b.length + c.length)
  out.set(a, 0); out.set(b, a.length); out.set(c, a.length + b.length)
  return out
})()

type Bench = {
  id: string; cls: 'A' | 'B' | 'C' | 'D'; pcm: Float32Array
  truthAt: (t: number) => number | null
}

const CASES: Bench[] = [
  { id: 'A1-SCREAM', cls: 'A', pcm: tone([[370, 0.0943], [740, 2.5436], [1110, 0.4243]]), truthAt: () => freqToMidi(370) },
  { id: 'A2-SCREAM-DOWN', cls: 'A', pcm: tone([[185, 0.0943], [370, 2.5436], [555, 0.4243]]), truthAt: () => freqToMidi(185) },
  { id: 'B1-E', cls: 'B', pcm: tone([[196, 0.60], [392, 0.85], [783.99, 0.15]]), truthAt: () => freqToMidi(196) },
  { id: 'B2-E-UP', cls: 'B', pcm: tone([[392, 0.60], [784, 0.85], [1567.98, 0.15]]), truthAt: () => freqToMidi(392) },
  { id: 'C1-ADV', cls: 'C', pcm: tone([[98, 0.9], [196, 0.7], [294, 0.5], [392, 0.45], [490, 0.25], [588, 0.2]]), truthAt: () => freqToMidi(98) },
  { id: 'C2-09', cls: 'C', pcm: tone([[261.63, 0.30], [523.25, 0.66]]), truthAt: () => freqToMidi(261.63) },
  { id: 'C3-K2', cls: 'C', pcm: tone([[783.99, 0.6], [1567.98, 0.85], [3135.96, 0.15]]), truthAt: () => freqToMidi(783.99) },
  { id: 'C4-MOVE', cls: 'C', pcm: MOVE, truthAt: (t) => freqToMidi(t < 0.35 ? 783.99 : t < 0.70 ? 196 : 783.99) },
  { id: 'C5-MF', cls: 'C', pcm: tone([[392, 0.85], [588, 0.40], [784, 0.15]]), truthAt: () => freqToMidi(196) },
  { id: 'D1-HIGH', cls: 'D', pcm: tone([[2000, 0.6]]), truthAt: () => null },
  { id: 'D2-LOW', cls: 'D', pcm: tone([[58.27, 0.6]]), truthAt: () => null },
]

type LayerStats = { lifted: number; abstained: number; reasons: Record<string, number> } | null

function runPipeline(pcm: Float32Array, opts: LayerOpts): { rows: Row[]; ev: LayerStats; lift: LayerStats } {
  const base: Row[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const r = detectFrameMidi(pcm.subarray(off, off + FRAME), SR, { octMode: opts.octMode, preferHarmonicOctave: opts.preferHarmonicOctave })
    base.push({
      timeSec: (off + FRAME / 2) / SR, midi: r.midi, midiF: r.midiF, rms: r.rms,
      depth: r.depth, amb: r.amb, octFlag: r.octFlag, ...(r.octProven ? { octProven: true } : {}),
    })
  }
  let rows: Row[] = base
  let ev: LayerStats = null
  let lift: LayerStats = null
  if (opts.octaveEvidence) {
    const res = applyOctaveEvidence(rows, pcm, SR, FRAME, {})
    ev = { lifted: res.lifted, abstained: res.abstained, reasons: res.reasons }
    rows = res.rows as Row[]
  }
  if (opts.subharmonicLift) {
    const res = applySubharmonicLift(rows, pcm, SR, FRAME, {})
    lift = { lifted: res.lifted, abstained: res.abstained, reasons: res.reasons }
    rows = res.rows as Row[]
  }
  return { rows: stabilizeFrames(rows, { octaveDipLift: false }), ev, lift }
}

function verdict(base: Row[], run: Row[], truthAt: (t: number) => number | null): { changed: number; keep: number; wrong: number; other: number } {
  let changed = 0, keep = 0, wrong = 0, other = 0
  for (let i = 0; i < run.length; i++) {
    const b = base[i]?.midi ?? null
    const r = run[i]?.midi ?? null
    if (r !== b) changed++
    const tr = truthAt(run[i].timeSec)
    if (tr === null || r === null) continue
    const d = r - tr
    if (Math.abs(d) <= 0.5) keep++
    else if (Math.abs(Math.abs(d) - 12) <= 1) wrong++
    else other++
  }
  return { changed, keep, wrong, other }
}

const CONFIGS: Array<{ id: string; opts: LayerOpts }> = (() => {
  const out: Array<{ id: string; opts: LayerOpts }> = []
  for (const o of [0, 1]) for (const e of [0, 1]) for (const l of [0, 1]) {
    out.push({ id: `f-${o}${e}${l}`, opts: {
      octMode: o ? 'fundamental' : 'off', octaveEvidence: !!e, subharmonicLift: !!l,
    } })
  }
  return out
})()

describe('P1 bench · synthetic', () => {
  it('CONFIGS: полный 2³ без дублей', () => {
    expect(CONFIGS).toHaveLength(8)
    expect(new Set(CONFIGS.map((c) => c.id)).size).toBe(8)
    const combos = new Set(CONFIGS.map((c) => `${c.opts.octMode === 'fundamental' ? 1 : 0}${c.opts.octaveEvidence ? 1 : 0}${c.opts.subharmonicLift ? 1 : 0}`))
    expect(combos.size).toBe(8)
  })

  it('shape и контракт нарезки кадров', () => {
    const pcm = CASES[0].pcm
    const rows = runPipeline(pcm, { octMode: 'off' }).rows
    expect(rows.length).toBeGreaterThan(0)
    for (const r of rows) {
      expect(typeof r.timeSec).toBe('number')
      expect(r).toHaveProperty('midi')
      expect(r).toHaveProperty('depth')
      expect(r).toHaveProperty('amb')
      expect('rms' in r).toBe(true)
      const off = Math.round(r.timeSec * SR - FRAME / 2)
      expect(off).toBeGreaterThanOrEqual(0)
      expect(off + FRAME).toBeLessThanOrEqual(pcm.length)
      expect(off % HOP).toBe(0)
    }
  })

  it('матрица 4+2: отчёт и охранные ассерты', () => {
    const report: Record<string, unknown> = {}
    const baselines = new Map<string, Row[]>()
    for (const c of CASES) {
      const base = runPipeline(c.pcm, { octMode: 'off' }).rows
      baselines.set(c.id, base)
      const per: Record<string, unknown> = {}
      for (const cfg of CONFIGS) {
        const rr = runPipeline(c.pcm, cfg.opts)
        per[cfg.id] = { ...verdict(base, rr.rows, c.truthAt), ev: rr.ev, lift: rr.lift }
      }
      report[c.id] = per
    }
    const yates = (caseId: string, metric: 'changed' | 'keep' | 'wrong'): Record<string, number> => {
      const per = report[caseId] as Record<string, Record<string, number>>
      const y = (o: number, e: number, l: number): number => per[`f-${o}${e}${l}`]?.[metric] ?? 0
      const mean = (sel: (o: number, e: number, l: number) => boolean): number => {
        let s = 0, n = 0
        for (const o of [0, 1]) for (const e of [0, 1]) for (const l of [0, 1]) if (sel(o, e, l)) { s += y(o, e, l); n++ }
        return n ? s / n : 0
      }
      return {
        oct: mean((o) => o === 1) - mean((o) => o === 0),
        ev: mean((_, e) => e === 1) - mean((_, e) => e === 0),
        lift: mean((_, __, l) => l === 1) - mean((_, __, l) => l === 0),
        octEv: mean((o, e) => o === 1 && e === 1) - mean((o, e) => o === 1 && e === 0) - mean((o, e) => o === 0 && e === 1) + mean((o, e) => o === 0 && e === 0),
        octLift: mean((o, _, l) => o === 1 && l === 1) - mean((o, _, l) => o === 1 && l === 0) - mean((o, _, l) => o === 0 && l === 1) + mean((o, _, l) => o === 0 && l === 0),
        evLift: mean((_, e, l) => e === 1 && l === 1) - mean((_, e, l) => e === 1 && l === 0) - mean((_, e, l) => e === 0 && l === 1) + mean((_, e, l) => e === 0 && l === 0),
        triple: mean((o, e, l) => o === 1 && e === 1 && l === 1) - mean((o, e, l) => o === 1 && e === 1 && l === 0) - mean((o, e, l) => o === 1 && e === 0 && l === 1) - mean((o, e, l) => o === 0 && e === 1 && l === 1) + mean((o, e, l) => o === 1 && e === 0 && l === 0) + mean((o, e, l) => o === 0 && e === 1 && l === 0) + mean((o, e, l) => o === 0 && e === 0 && l === 1) - mean((o, e, l) => o === 0 && e === 0 && l === 0),
      }
    }
    const interactions: Record<string, unknown> = {}
    for (const c of CASES.filter((x) => x.cls !== 'D')) {
      interactions[c.id] = { wrong: yates(c.id, 'wrong'), changed: yates(c.id, 'changed'), keep: yates(c.id, 'keep') }
    }
    // eslint-disable-next-line no-console
    console.log('YATES ' + JSON.stringify(interactions))
    // C-класс: ни одна конфигурация не имеет права дать 'wrong' на контролях.
    for (const c of CASES.filter((x) => x.cls === 'C')) {
      const per = report[c.id] as Record<string, { wrong: number }>
      for (const [id, res] of Object.entries(per)) {
        expect(res.wrong, `${c.id} ${id}`).toBe(0)
      }
    }
    // eslint-disable-next-line no-console
    console.log('BENCH ' + JSON.stringify(report))
  }, 60000)

  it('случайная фаза и свип расстройки (запись, без ассерта на вердикт)', () => {
    const out: Record<string, unknown> = {}
    for (const id of ['A1-SCREAM', 'B1-E']) {
      const c = CASES.find((x) => x.id === id)!
      const base = runPipeline(c.pcm, { octMode: 'off' }).rows
      const variants: Record<string, unknown> = {}
      for (const seed of [1, 2, 3]) {
        const pcm = id === 'A1-SCREAM'
          ? tone([[370, 0.0943], [740, 2.5436], [1110, 0.4243]], DUR, 'random', seed)
          : tone([[196, 0.60], [392, 0.85], [783.99, 0.15]], DUR, 'random', seed)
        variants[`phase${seed}`] = verdict(base, runPipeline(pcm, { octMode: 'off' }).rows, c.truthAt)
      }
      for (const det of [0.01, 0.5, 2]) {
        const pcm = id === 'A1-SCREAM'
          ? tone([[370, 0.0943], [740, 2.5436], [1110, 0.4243 + det]])
          : tone([[196, 0.60], [392, 0.85], [783.99 + det, 0.15]])
        variants[`det${det}`] = verdict(base, runPipeline(pcm, { octMode: 'off' }).rows, c.truthAt)
      }
      out[id] = variants
    }
    // eslint-disable-next-line no-console
    console.log('PHASE-DETUNE ' + JSON.stringify(out))
  })

  it('контроли контракта: сдвиг timeSec меняет чтение', () => {
    const a1 = runPipeline(CASES[0].pcm, { octMode: 'off' }).rows
    const fwd = a1.map((r) => ({ ...r, timeSec: r.timeSec + HOP / SR }))
    const neg = applySubharmonicLift(fwd, CASES[0].pcm, SR, FRAME, {})
    expect(neg.reasons['out-of-pcm'] ?? 0).toBeGreaterThan(0)

    const nHalf = Math.round(0.5 * SR)
    const mixed = new Float32Array(nHalf * 2)
    mixed.set(tone([[370, 0.01], [740, 2.0], [1110, 0.01]], 0.5), 0)
    mixed.set(tone([[261.63, 0.5]], 0.5), nHalf)
    const rowAt = (t: number): Row => ({ timeSec: t, midi: 66, midiF: 66, depth: 0.1, amb: 0 })
    const onScream = applySubharmonicLift([rowAt(0.25)], mixed, SR, FRAME, {})
    const onClean = applySubharmonicLift([rowAt(0.75)], mixed, SR, FRAME, {})
    expect(onScream.lifted).toBe(1)
    expect(onClean.lifted).toBe(0)
  })

  it('D-класс: фактическое поведение (range-policy)', () => {
    const out: Record<string, unknown> = {}
    for (const c of CASES.filter((x) => x.cls === 'D')) {
      const rows = runPipeline(c.pcm, { octMode: 'off' }).rows
      const midis = [...new Set(rows.map((r) => r.midi))]
      out[c.id] = { midis, rangeViolation: rows.some((r) => r.midi !== null) }
    }
    // eslint-disable-next-line no-console
    console.log('RANGE ' + JSON.stringify(out))
    // D1 2000 Гц: документируем известный дефект — уверенная октава вниз (987.77 Гц, midi 83).
    expect((out['D1-HIGH'] as { rangeViolation: boolean }).rangeViolation).toBe(true)
    // D2 58.27 Гц: ниже нижней границы, ожидаемо midi=null.
    expect((out['D2-LOW'] as { rangeViolation: boolean }).rangeViolation).toBe(false)
  })

  it('P2 · pickWindowV2: три refHz на кейс', () => {
    const out: Record<string, unknown> = {}
    for (const c of CASES) {
      const frame = c.pcm.subarray(0, FRAME)
      const cmnd = computeCmnd(frame, Math.floor(SR / PITCH_V2_CONFIG.fmin), 1).cmnd
      const t = c.truthAt(0)
      const truthHz = t === null ? null : 440 * Math.pow(2, (t - 69) / 12)
      const refs = truthHz === null ? [2000, 58.27] : [truthHz, truthHz / 2, truthHz * 2]
      out[c.id] = refs.map((refHz) => {
        const r = pickWindowV2(cmnd, refHz, SR)
        return { refHz: +refHz.toFixed(2), f0: +r.f0.toFixed(2), source: r.source, octUp: r.octUp, edge: r.edge }
      })
    }
    const b1 = (out['B1-E'] as Array<{ source: string; f0: number }>)[0]
    expect(b1.source).toBe('ref')
    expect(Math.abs(b1.f0 - 196) / 196).toBeLessThan(0.03)
    const d2 = (out['D2-LOW'] as Array<{ source: string }>)[1]
    expect(d2.source).toBe('blind')
    // eslint-disable-next-line no-console
    console.log('P2 ' + JSON.stringify(out))
  })

  it('P3 · YinDetector: пин ≤49 кадров, _autoCal не срабатывает', () => {
    const out: Record<string, unknown> = {}
    for (const c of CASES) {
      const d = new YinDetector(FRAME)
      const midis: Array<number | null> = []
      let frames = 0
      for (let off = 0; off + FRAME <= c.pcm.length && frames < 45; off += HOP, frames++) {
        const r = d.detect(c.pcm.subarray(off, off + FRAME), SR)
        midis.push(r ? r.midi : null)
      }
      const priv = d as unknown as { _calDone: boolean; _lo: number; _hi: number }
      expect(frames).toBeLessThanOrEqual(49)
      expect(priv._calDone).toBe(false)
      expect(priv._lo).toBe(75)
      expect(priv._hi).toBe(1200)
      out[c.id] = { frames, midis: midis.slice(0, 6) }
    }
    // eslint-disable-next-line no-console
    console.log('P3 ' + JSON.stringify(out))
  })

  const readWavMono = (path: string): { sr: number; pcm: Float32Array } => {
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

  it('реальный стем: ценз движения (эмулируется путь analyzePcm: detect → layers → stabilize)', () => {
    const env = (globalThis as unknown as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {}
    const stem = env.P1_STEM ?? resolve((globalThis as unknown as { process: { cwd(): string } }).process.cwd(), 'PACK-CENTER12-SONNET-2026-11-16/data/stem.vocals.wav')
    if (!existsSync(stem)) { console.log('STEM-ABSENT ' + stem); return }
    const { sr, pcm } = readWavMono(stem)
    expect([44100, 48000]).toContain(sr)
    // Приводим к канону стенда 48k сохранением частот: y[m] = x[m · sr / 48000].
    const ratio = sr / 48000
    const n48 = Math.floor(pcm.length / ratio)
    const pcm48 = new Float32Array(n48)
    for (let m = 0; m < n48; m++) {
      const x = m * ratio
      const i0 = Math.floor(x)
      const i1 = Math.min(pcm.length - 1, i0 + 1)
      const fr = x - i0
      pcm48[m] = pcm[i0] * (1 - fr) + pcm[i1] * fr
    }
    const sec = 20
    const start = Math.min(4 * 48000, Math.max(0, pcm48.length - sec * 48000))
    const ex = pcm48.subarray(start, start + sec * 48000)
    const baseline = runPipeline(ex, { octMode: 'off' }).rows
    const report: Record<string, unknown> = {}
    for (const cfg of CONFIGS) {
      const rr = runPipeline(ex, cfg.opts)
      const dirs: Record<string, number> = {}
      let changed = 0
      for (let i = 0; i < rr.rows.length; i++) {
        const b = baseline[i]?.midi ?? null
        const r = rr.rows[i]?.midi ?? null
        if (r === b) continue
        changed++
        if (r === null || b === null) { dirs.null = (dirs.null ?? 0) + 1; continue }
        const d = r - b
        const k = Math.abs(Math.abs(d) - 12) <= 1 ? (d > 0 ? '+12' : '-12') : String(Math.round(d))
        dirs[k] = (dirs[k] ?? 0) + 1
      }
      report[cfg.id] = { changed, dirs, lifted: (rr.ev?.lifted ?? 0) + (rr.lift?.lifted ?? 0),
        abstained: (rr.ev?.abstained ?? 0) + (rr.lift?.abstained ?? 0),
        evReasons: rr.ev?.reasons ?? null, liftReasons: rr.lift?.reasons ?? null }
    }
    console.log('STEM ' + JSON.stringify({ seconds: sec, fromSec: start / 48000, srcSr: sr, frames: baseline.length, report }))
    const all = Object.values(report) as Array<{ changed: number; lifted: number }>
    console.log('STEM-STOP ' + JSON.stringify({ changedTotal: all.reduce((s, x) => s + x.changed, 0), liftedTotal: all.reduce((s, x) => s + x.lifted, 0) }))
    const cand: Array<Record<string, unknown>> = []
    for (let i = 0; i < baseline.length; i++) {
      const r = baseline[i]
      if (r.midi === null) continue
      const off = Math.round(r.timeSec * 48000 - FRAME / 2)
      if (off < 0 || off + FRAME > ex.length) continue
      const res = octaveEvidenceAt(ex.subarray(off, off + FRAME), baseline, i, 48000, {})
      if (res.reason === 'no-octave-support' || res.reason === 'absent-and-supported') {
        cand.push({ i, t: +r.timeSec.toFixed(3), midi: r.midi, verdict: res.verdict, reason: res.reason, prom: +res.prominence.toFixed(3) })
      }
    }
    const rowsF = runPipeline(ex, { octMode: 'fundamental' }).rows
    const shifts: Array<Record<string, unknown>> = []
    for (let i = 0; i < baseline.length; i++) {
      const a = baseline[i]?.midi ?? null
      const b = rowsF[i]?.midi ?? null
      if (a !== null && b !== null && a !== b) shifts.push({ i, t: +baseline[i].timeSec.toFixed(3), from: a, to: b, d: +(b - a).toFixed(3) })
    }
    // eslint-disable-next-line no-console
    console.log('STEM-DIAG ' + JSON.stringify({ cand, shiftsN: shifts.length, shifts: shifts.slice(0, 60) }))
    const rep010 = report['f-010'] as { evReasons?: Record<string, number> | null }
    expect(cand.filter((x) => x.reason === 'no-octave-support').length).toBe(rep010.evReasons?.['no-octave-support'] ?? 0)
    expect(shifts.length).toBe((report['f-100'] as { changed: number }).changed)

    const offRows = runPipeline(ex, { octMode: 'off', preferHarmonicOctave: false }).rows
    const tAB = performance.now()
    const onRows = runPipeline(ex, { octMode: 'off', preferHarmonicOctave: true }).rows
    const msAB = performance.now() - tAB
    let changed = 0, up = 0, down = 0, confUp = 0, confDown = 0, deadZoneChanged = 0
    const confOf = (d: number): number => Math.max(0.05, Math.min(1, 1 - d))
    for (let i = 0; i < offRows.length; i++) {
      const b = offRows[i]
      const r = onRows[i]
      if (!b || !r) continue
      const bm = b.midi ?? null
      const rm = r.midi ?? null
      if (bm !== rm) {
        changed++
        if (bm !== null && rm !== null) { if (rm > bm) up++; else down++ }
        if (bm !== null) {
          const hz = 440 * Math.pow(2, (bm - 69) / 12)
          if (hz <= 130.4) deadZoneChanged++
        }
      }
      const bc = confOf(b.depth)
      const rc = confOf(r.depth)
      if (bc < 0.5 && rc >= 0.5) confUp++
      if (bc >= 0.5 && rc < 0.5) confDown++
    }
    // eslint-disable-next-line no-console
    console.log('AB-HARM ' + JSON.stringify({ changed, up, down, confUp, confDown, deadZoneChanged, ms: +msAB.toFixed(1) }))
    // preferHarmonicOctave срабатывает только при 2τ<tauMax ⇒ f0>130.4 Гц; ниже изменений быть не может.
    expect(deadZoneChanged).toBe(0)
  const r1s: number[] = []
  const r3s: number[] = []
  let d1sig = 0
  let mfsig = 0
  for (let i = 0; i < baseline.length; i++) {
    const r = baseline[i]
    if (r.midi === null) continue
    const off = Math.round(r.timeSec * 48000 - FRAME / 2)
    if (off < 0 || off + FRAME > ex.length) continue
    const frame = ex.subarray(off, off + FRAME)
    const f = 440 * Math.pow(2, (r.midi - 69) / 12)
    const e2 = goertzel(frame, 48000, 2 * f)
    if (e2 <= 1e-9) continue
    const a = goertzel(frame, 48000, f) / e2
    const b = goertzel(frame, 48000, 3 * f) / e2
    r1s.push(a)
    r3s.push(b)
    if (a < 0.1 && b < 0.1) d1sig++
    if (a < 0.1 && b >= 0.1) mfsig++
  }
  const pct = (arr: number[], p: number): number => {
    const s = [...arr].sort((x, y) => x - y)
    return s.length ? +s[Math.min(s.length - 1, Math.floor(s.length * p))].toFixed(4) : 0
  }
  // eslint-disable-next-line no-console
  console.log('RATIOS ' + JSON.stringify({
    measured: r1s.length, d1sig, mfsig,
    r1: { p10: pct(r1s, .1), p50: pct(r1s, .5), p90: pct(r1s, .9) },
    r3: { p10: pct(r3s, .1), p50: pct(r3s, .5), p90: pct(r3s, .9) },
  }))
  }, 60000)

  it('T12 HARM A/B на стимулах', () => {
    const out: Record<string, unknown> = {}
    for (const c of CASES.filter((x) => x.cls !== 'D')) {
      const base = runPipeline(c.pcm, { octMode: 'off', preferHarmonicOctave: false }).rows
      const alt = runPipeline(c.pcm, { octMode: 'off', preferHarmonicOctave: true }).rows
      const vb = verdict(base, base, c.truthAt)
      const va = verdict(base, alt, c.truthAt)
      out[c.id] = { base: vb, alt: va }
      // кандидат не имеет права ухудшить ни один кейс
      expect(va.wrong, c.id).toBeLessThanOrEqual(vb.wrong)
    }
    // eslint-disable-next-line no-console
    console.log('HARM ' + JSON.stringify(out))
  })
})
