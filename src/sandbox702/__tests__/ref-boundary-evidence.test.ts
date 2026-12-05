import { describe, expect, it } from 'vitest'
import { refBoundaryEvidence, type RefNote, type BFrame } from '../pitch/ref-boundary-evidence'

const N = (t0: number, t1: number, midi: number): RefNote => ({ t0, t1, midi })
const DT = 1024 / 48000

function frames(t0: number, t1: number, base: number, dipAt?: number, dipTo?: number): BFrame[] {
  const out: BFrame[] = []
  for (let t = t0; t <= t1; t += DT) {
    const near = dipAt !== undefined && Math.abs(t - dipAt) < DT / 2
    out.push({ timeSec: t, rms: near ? (dipTo as number) : base })
  }
  return out
}

describe('арифметика раунда 11 в чистых ref-единицах', () => {
  it('2099 = 1285 + 155 + 659; 659 = 648 + 6 + 5', () => {
    expect(1285 + 155 + 659).toBe(2099)
    expect(803 - 155).toBe(648)
    expect(648 + 6 + 5).toBe(659)
    expect(648 / 659).toBeCloseTo(0.9833, 4)
  })

  it('знаменатель 617: 1151 — пост-фильтр, доля 34.9 %', () => {
    expect(441 + 492).toBe(933)
    expect(933).toBeGreaterThan(1151 - 617 - 10)
    expect(617 / (1151 + 617)).toBeCloseTo(0.349, 4)
  })

  it('точка безразличия U = 814', () => {
    expect(2099 - 1285).toBe(814)
    expect(2099 - 814 - 1285).toBe(0)
    expect(2099 - 648 - 1285).toBe(166)
  })
})

describe('классы границ, без порогов', () => {
  it('разная высота → pitch-marked, измерения не нужно', () => {
    const r = refBoundaryEvidence([N(0, 0.4, 60), N(0.4, 0.8, 62)], [])
    expect(r.counts['pitch-marked']).toBe(1)
    expect(r.U).toBe(0)
  })

  it('тишина ≥ 85.3 мс → gapped', () => {
    const r = refBoundaryEvidence([N(0, 0.4, 60), N(0.5, 0.9, 60)], [])
    expect(r.counts.gapped).toBe(1)
    expect(r.U).toBe(0)
  })

  it('легато без события → unmarked, dipDepth ≥ 1', () => {
    const refs = [N(0, 0.4, 60), N(0.4, 0.8, 60)]
    const r = refBoundaryEvidence(refs, frames(0, 0.8, 0.08))
    expect(r.counts.unmarked).toBe(1)
    expect(r.rows[0].dipDepth!).toBeGreaterThanOrEqual(1)
    expect(r.U).toBe(1)
  })

  it('провал в точке границы → energy-marked', () => {
    const refs = [N(0, 0.4, 60), N(0.4, 0.8, 60)]
    const r = refBoundaryEvidence(refs, frames(0, 0.8, 0.08, 0.4, 0.01))
    expect(r.counts['energy-marked']).toBe(1)
    expect(r.U).toBe(0)
  })

  it('короткая внутренность → too-short, в U не входит', () => {
    const refs = [N(0, 0.06, 60), N(0.06, 0.5, 60)]
    const r = refBoundaryEvidence(refs, frames(0, 0.5, 0.08))
    expect(r.counts['too-short']).toBe(1)
    expect(r.U).toBe(0)
  })

  it('дрейф высоты > 50 ¢ → drifting, не unmarked', () => {
    const refs = [N(0, 0.4, 60), N(0.4, 0.8, 60)]
    const f = frames(0, 0.8, 0.08).map((x, i) => ({
      ...x, midiF: Math.floor(i / 2) % 2 === 0 ? 62 : 58,
    }))
    const r = refBoundaryEvidence(refs, f)
    expect(r.counts.drifting).toBe(1)
    expect(r.U).toBe(0)
  })
})

describe('потолок и инвариант', () => {
  const refs = [N(0, 0.4, 60), N(0.4, 0.8, 60), N(0.8, 1.2, 60)]
  const f = frames(0, 1.2, 0.08)

  it('две unmarked-границы → ceiling = 3 − 2 = 1', () => {
    const r = refBoundaryEvidence(refs, f, { pairedMax: 1 })
    expect(r.U).toBe(2)
    expect(r.ceiling).toBe(1)
    expect(r.headroom).toBe(0)
  })

  it('сумма классов = refTotal − 1', () => {
    const r = refBoundaryEvidence(refs, f)
    expect(r.invariantHolds).toBe(true)
    expect(r.boundaries).toBe(2)
  })

  it('вход не мутируется, два прогона идентичны', () => {
    const snap = JSON.stringify({ refs, f })
    const a = refBoundaryEvidence(refs, f)
    const b = refBoundaryEvidence(refs, f)
    expect(JSON.stringify({ refs, f })).toBe(snap)
    expect(a.counts).toEqual(b.counts)
    expect(a.rows).toEqual(b.rows)
  })

  it('пустой и одиночный вход → ноль границ', () => {
    expect(refBoundaryEvidence([], []).boundaries).toBe(0)
    expect(refBoundaryEvidence([N(0, 1, 60)], []).U).toBe(0)
  })
})
