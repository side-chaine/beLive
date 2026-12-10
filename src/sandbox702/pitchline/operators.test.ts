import { describe, expect, it } from 'vitest'
import type { Contour, ContourPoint, NoteSpan } from './contract'
import { drift, modulation, operatorMetrics, transition } from './operators'

const HOP_SEC = 1024 / 44100

function point(index: number, cents: number | null, voiced = cents !== null): ContourPoint {
  return {
    tSec: index * HOP_SEC,
    cents,
    conf: voiced ? 0.9 : 0.1,
    voiced,
  }
}

function synth(): Contour {
  const count = 130
  const points = Array.from({ length: count }, (_, i) => {
    const tSec = i * HOP_SEC
    return point(i, 5700 + 100 * tSec + 50 * Math.sin(2 * Math.PI * 5 * tSec))
  })
  const notes: NoteSpan[] = [{
    noteId: 'n000000',
    tStartSec: 0,
    tEndSec: (count - 1) * HOP_SEC,
    pointIndexStart: 0,
    pointIndexEndExclusive: count,
    pitchCents: 5700,
    targetMidi: 57,
  }]
  return { points, segments: [{ pointIndexStart: 0, pointIndexEndExclusive: count }], notes }
}

function voicedPoints(contour: Contour): readonly ContourPoint[] {
  return contour.points.filter((p) => p.voiced && p.cents !== null)
}

function medianCents(contour: Contour): number {
  const sorted = voicedPoints(contour).map((p) => p.cents ?? 0).sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)] ?? 0
}

function fit(points: readonly ContourPoint[]): { slope: number; intercept: number } {
  const usable = points.filter((p) => p.cents !== null)
  const meanX = usable.reduce((sum, p) => sum + p.tSec, 0) / usable.length
  const meanY = usable.reduce((sum, p) => sum + (p.cents ?? 0), 0) / usable.length
  let num = 0
  let den = 0
  for (const p of usable) {
    const dx = p.tSec - meanX
    num += dx * ((p.cents ?? 0) - meanY)
    den += dx * dx
  }
  const slope = den > 0 ? num / den : 0
  return { slope, intercept: meanY - slope * meanX }
}

function residualRms(points: readonly ContourPoint[], line: { slope: number; intercept: number }): number {
  const usable = points.filter((p) => p.cents !== null)
  const sum = usable.reduce((total, p) => {
    const residual = (p.cents ?? 0) - (line.slope * p.tSec + line.intercept)
    return total + residual * residual
  }, 0)
  return Math.sqrt(sum / usable.length)
}

describe('Ф4 gates', () => {
  it('1. drift removes slow drift and keeps vibrato inside 85–105 %', () => {
    const raw = synth()
    const out = drift(raw, { windowMs: 500 })
    const rawFit = fit(voicedPoints(raw))
    const outFit = fit(voicedPoints(out))
    const rawVib = residualRms(voicedPoints(raw), rawFit)
    const outVib = residualRms(voicedPoints(out), outFit)

    expect(Math.abs(outFit.slope)).toBeLessThanOrEqual(Math.abs(rawFit.slope) * 0.15)
    expect(outVib).toBeGreaterThanOrEqual(rawVib * 0.85)
    expect(outVib).toBeLessThanOrEqual(rawVib * 1.05)
  })

  it('2. modulation scales depth without moving the median beyond 2 ¢', () => {
    const raw = synth()
    const out = modulation(raw, { depthScale: 0.5 })
    expect(Math.abs(medianCents(out) - medianCents(raw))).toBeLessThanOrEqual(2)
    expect(residualRms(voicedPoints(out), fit(voicedPoints(out))))
      .toBeLessThan(residualRms(voicedPoints(raw), fit(voicedPoints(raw))))
  })

  it('3. transition pulls the note start to target within 20 ¢', () => {
    const points = Array.from({ length: 50 }, (_, i) => point(i, i < 5 ? 5500 : 5700))
    const note: NoteSpan = {
      noteId: 'n000001', tStartSec: points[0]!.tSec, tEndSec: points[49]!.tSec,
      pointIndexStart: 0, pointIndexEndExclusive: 50, pitchCents: 5500, targetMidi: 57,
    }
    const contour: Contour = { points, segments: [{ pointIndexStart: 0, pointIndexEndExclusive: 50 }], notes: [note] }
    const out = transition(contour, { transitionMs: 60 })
    expect(Math.abs((out.points[0]?.cents ?? 0) - 5700)).toBeLessThanOrEqual(20)
    expect(out.points[5]?.cents).toBe(5700)
  })

  it('4. no operator changes segment or note counts', () => {
    const raw = synth()
    const results = [
      drift(raw, { windowMs: 500 }),
      modulation(raw, { depthScale: 0.5 }),
      transition(raw, { transitionMs: 60 }),
    ]
    for (const out of results) {
      expect(out.segments).toHaveLength(raw.segments.length)
      expect(out.notes).toHaveLength(raw.notes.length)
    }
  })

  it('5. frozen input is untouched and only voiced cents change', () => {
    const points = [
      point(0, 5700),
      point(1, 5000, false),
      point(2, 5710),
      point(3, 5700),
    ]
    const contour: Contour = {
      points,
      segments: [{ pointIndexStart: 0, pointIndexEndExclusive: 4 }],
      notes: [{
        noteId: 'n000000', tStartSec: 0, tEndSec: 3 * HOP_SEC,
        pointIndexStart: 0, pointIndexEndExclusive: 4, pitchCents: 5703, targetMidi: 57,
      }],
    }
    const frozen: Contour = Object.freeze({
      points: Object.freeze(contour.points.map((p) => Object.freeze({ ...p }))),
      segments: Object.freeze(contour.segments.map((s) => Object.freeze({ ...s }))),
      notes: Object.freeze(contour.notes.map((n) => Object.freeze({ ...n }))),
    })
    const before = JSON.stringify(frozen)
    const outputs = [
      drift(frozen, { windowMs: 500 }),
      modulation(frozen, { depthScale: 0.5 }),
      transition(frozen, { transitionMs: 60 }),
    ]
    expect(JSON.stringify(frozen)).toBe(before)
    for (const out of outputs) {
      expect(out.segments).toBe(frozen.segments)
      expect(out.notes).toBe(frozen.notes)
      expect(out.points[1]?.cents).toBe(5000)
      expect(out.points[1]?.voiced).toBe(false)
      for (let i = 0; i < out.points.length; i += 1) {
        if (i === 1) continue
        const original = frozen.points[i]!
        expect(out.points[i]?.tSec).toBe(original.tSec)
        expect(out.points[i]?.conf).toBe(original.conf)
        expect(out.points[i]?.voiced).toBe(original.voiced)
      }
    }
  })

  it('6. metrics before/after stay finite and expose the operator effect', () => {
    const raw = synth()
    const [before, afterDrift, afterModulation] = operatorMetrics([
      raw,
      drift(raw, { windowMs: 500 }),
      modulation(raw, { depthScale: 0.5 }),
    ])
    for (const value of [before, afterDrift, afterModulation]) {
      for (const number of Object.values(value)) expect(Number.isFinite(number)).toBe(true)
    }
    expect(afterDrift.jitterCentsPerSec).toBeLessThanOrEqual(before.jitterCentsPerSec * 1.02)
    expect(afterDrift.breaksPerSec).toBeLessThanOrEqual(before.breaksPerSec)
    expect(afterModulation.jitterCentsPerSec).toBeLessThan(afterDrift.jitterCentsPerSec)
  })

  it('7. neutral parameters are exact no-ops', () => {
    const raw = synth()
    const before = JSON.stringify(raw)
    expect(JSON.stringify(drift(raw, { windowMs: 0 }))).toBe(before)
    expect(JSON.stringify(modulation(raw, { depthScale: 1 }))).toBe(before)
    expect(JSON.stringify(transition(raw, { transitionMs: 0 }))).toBe(before)
  })
})
