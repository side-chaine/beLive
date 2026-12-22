// VOICE FIX CONTRACT v2/v3 · U1–U8 на чистых функциях.
// Тесты не ослабляют существующие: только новые инварианты и фикстуры.
import { describe, expect, it } from 'vitest'
import {
  buildColumnLayer, coverageRatio, dragEnd, framesPerPixel, gapLimitOf, horizonAt,
  lodColumns, medianDeltaSec, splitSegments, voiceSourceForPaint,
  type DrawnRecord,
} from '../core'
import { NOTE_ALPHA } from '../notes-render'
import { selfTest, validSelfTestEnv } from '../PitchCanvas'
import { createSessionViewport } from '../session-viewport'
import { isEnd } from '../notes'
import type { Frame, PitchVizData, Seam, VoiceFrame } from '../contract'

const SR = 1000 // tContent в миллисекундах: 1 мс = 1 сэмпл

const at = (t: number) => ({ tContent: t })

// ── U1 · медиана Δt ─────────────────────────────────────────────────────────
describe('U1 · medianDeltaSec', () => {
  it('43 мс × 20 кадров → 0.043', () => {
    const layer = Array.from({ length: 20 }, (_, i) => at(i * 43))
    expect(medianDeltaSec(layer, SR, 1)).toBeCloseTo(0.043, 9)
  })

  it('1 кадр → fallback min(step, 0.25)', () => {
    expect(medianDeltaSec([at(0)], SR, 1)).toBe(0.25)
    expect(medianDeltaSec([at(0)], SR, 0.1)).toBe(0.1)
  })

  it('немонотонный: Δ≤0 не попадает в медиану', () => {
    const layer = [0, 43, 86, 86, 129, 172].map(at)
    expect(medianDeltaSec(layer, SR, 1)).toBeCloseTo(0.043, 9)
  })

  it('2 кадра через 5 с → 0.25, gapLimit 0.375, разрыв 5 с', () => {
    const layer = [at(0), at(5000)]
    const med = medianDeltaSec(layer, SR, 1)
    expect(med).toBe(0.25)
    expect(gapLimitOf(med)).toBe(0.375)
    const frames = [{ tContent: 0, f0Cents: 6000 }, { tContent: 5000, f0Cents: 6000 }]
    const { segs } = splitSegments(frames, med, 300, SR, gapLimitOf(med))
    expect(segs).toHaveLength(2)
  })

  it('WeakMap: кэш по массиву (мутация элемента не пересчитывает)', () => {
    const layer = Array.from({ length: 20 }, (_, i) => at(i * 43))
    const first = medianDeltaSec(layer, SR, 1)
    layer[1] = at(999)
    expect(medianDeltaSec(layer, SR, 1)).toBe(first)
  })
})

// ── U2 · сегменты ──────────────────────────────────────────────────────────
interface TSeg { tContent: number; f0Cents: number | null; source?: string; generation?: number; sourceInstance?: number }
const voiced = (t: number, extra: Partial<TSeg> = {}): TSeg => ({ tContent: t, f0Cents: 6000, source: 'ref', ...extra })
const silent = (t: number): TSeg => ({ tContent: t, f0Cents: null, source: 'none' })

describe('U2 · splitSegments', () => {
  const med = 0.043
  const gap = gapLimitOf(med)
  it('voiced×3 / null / voiced×2 → 2 сегмента, нет ребра через null', () => {
    const frames = [0, 43, 86].map((t) => voiced(t)).concat([silent(129)], [172, 215].map((t) => voiced(t)))
    const { segs } = splitSegments(frames, med, 300, SR, gap)
    expect(segs.map((s) => s.length)).toEqual([3, 2])
  })

  it('пропуск 86 мс > 64.5 мс → разрыв', () => {
    const frames = [0, 43, 86, 172, 215].map((t) => voiced(t))
    expect(splitSegments(frames, med, 300, SR, gap).segs).toHaveLength(2)
  })

  it('смена стиля (conf/scream) не рвёт', () => {
    const frames = [voiced(0), voiced(43), voiced(86)]
    expect(splitSegments(frames, med, 300, SR, gap).segs.map((s) => s.length)).toEqual([3])
  })

  it('len-1 и len-2 присутствуют в выходе', () => {
    const frames = [0, 700, 743].map((t) => voiced(t))
    const { segs } = splitSegments(frames, med, 300, SR, 0.5)
    expect(segs.map((s) => s.length)).toEqual([1, 2])
  })

  it('2 кадра через 5 с с gapLimit 0.375 → 2 сегмента, не склеены', () => {
    const { segs } = splitSegments([voiced(0), voiced(5000)], med, 300, SR, 0.375)
    expect(segs).toHaveLength(2)
  })

  it('Δt≤0 рвёт', () => {
    const { segs } = splitSegments([voiced(0), voiced(0), voiced(43)], med, 300, SR, gap)
    expect(segs.map((s) => s.length)).toEqual([1, 2])
  })

  it('смена generation/sourceInstance рвёт сегмент', () => {
    const gen = [voiced(0, { generation: 1 }), voiced(43, { generation: 1 }),
      voiced(86, { generation: 2 }), voiced(129, { generation: 2 })]
    expect(splitSegments(gen, med, 300, SR, gap).segs.map((s) => s.length)).toEqual([2, 2])
    const src = [voiced(0, { sourceInstance: 7 }), voiced(43, { sourceInstance: 8 })]
    expect(splitSegments(src, med, 300, SR, gap).segs).toHaveLength(2)
  })
})

// ── U3 · LOD ──────────────────────────────────────────────────────────────
describe('U3 · LOD колонок и гистерезис', () => {
  it('гистерезис 1.05/0.95', () => {
    expect(lodColumns(1.0, false)).toBe(false) // 1.0 → полилиния
    expect(lodColumns(1.06, false)).toBe(true) // >1.05 → колонки
    expect(lodColumns(1.0, true)).toBe(true) // 1.0 при включённых → колонки
    expect(lodColumns(0.94, true)).toBe(false) // <0.95 → полилиния
  })

  it('fpp по своей дорожке: whole 56.86 s / med .043 / W1256 ≈ 1.05, compact 8 s → <1', () => {
    const whole = framesPerPixel(56.86, 0.043, 1256)
    expect(whole).toBeGreaterThan(1.05)
    expect(lodColumns(whole, false)).toBe(true)
    expect(lodColumns(framesPerPixel(8, 0.043, 640), false)).toBe(false)
  })

  it('split-fpp считается от vModel-span, не от общего view', () => {
    const split = framesPerPixel(1, 0.043, 800)
    const shared = framesPerPixel(8, 0.043, 800)
    expect(split).toBeLessThan(shared)
    expect(lodColumns(split, false)).toBe(false)
  })

  it('колонки (segmentId,x) min/max+count; 2 сегмента в одной x не слиты', () => {
    const segs = [[{ tContent: 0, f0Cents: 6000 }], [{ tContent: 0, f0Cents: 7000 }]]
    const { cols } = buildColumnLayer(segs, SR, (t) => t * 30, { link: false })
    expect(cols).toHaveLength(2)
    expect(cols[0].segmentId).not.toBe(cols[1].segmentId)
    expect(cols[0].x).toBe(cols[1].x)
    expect(cols[0].min).toBe(6000)
    expect(cols[0].count).toBe(1)
  })

  it('связка последовательных колонок одного сегмента: dx∈[1,2]', () => {
    const frames = Array.from({ length: 10 }, (_, i) => ({ tContent: i * 43, f0Cents: 6000 + i }))
    const { cols, links } = buildColumnLayer([frames], SR, (t) => t * 30, { link: true })
    expect(cols.length).toBeGreaterThan(1)
    expect(links.length).toBeGreaterThan(0)
    for (let i = 1; i < cols.length; i++) expect(cols[i].x - cols[i - 1].x).toBeLessThanOrEqual(2)
  })

  it('fpp>1.5 — колонки без связки', () => {
    const frames = Array.from({ length: 10 }, (_, i) => ({ tContent: i * 43, f0Cents: 6000 }))
    expect(buildColumnLayer([frames], SR, (t) => t * 30, { link: false }).links).toHaveLength(0)
  })

  it('gapSec не пропускает связку через разрыв', () => {
    const frames = [{ tContent: 0, f0Cents: 6000 }, { tContent: 100, f0Cents: 6000 }]
    const noGap = buildColumnLayer([frames], SR, (t) => t * 20, { link: true })
    expect(noGap.links).toHaveLength(1)
    const withGap = buildColumnLayer([frames], SR, (t) => t * 20, { link: true, gapSec: 0.05 })
    expect(withGap.links).toHaveLength(0)
  })
})

// ── U4 · вьюпорт ─────────────────────────────────────────────────────────
describe('U4 · tMaxDrag и whole-вьюпорт', () => {
  it('ref 56.26 / voice 56.25 / dur 60 → 60; voice-only не схлопывается', () => {
    expect(dragEnd({ refEnd: 56.26, voiceEnd: 56.25, dur: 60 })).toBe(60)
    expect(dragEnd({ refEnd: 0, voiceEnd: 56.25, dur: 0 })).toBe(56.25)
    expect(dragEnd({ refEnd: 10, voiceEnd: 5, dur: 30, live: true, now: 20 })).toBe(30)
    expect(dragEnd({ refEnd: 10, voiceEnd: 5, dur: 0, live: true, now: 20 })).toBe(22)
  })

  it('whole: w1 = tMaxDrag + 0.3 (60.3 и 56.55)', () => {
    const vp = createSessionViewport()
    vp.requestMode('whole', 'line')
    vp.tick({ nowSec: 0, tMax: 60, level: 'line', referenceRange: [5000, 5100], voiceRange: null, dtSec: 0.016 })
    expect(vp.getWindow()!.w1).toBeCloseTo(60.3, 6)
    const vp2 = createSessionViewport()
    vp2.requestMode('whole', 'line')
    vp2.tick({ nowSec: 0, tMax: 56.25, level: 'line', referenceRange: null, voiceRange: [5000, 5100], dtSec: 0.016 })
    expect(vp2.getWindow()!.w1).toBeCloseTo(56.55, 6)
    expect(vp2.getWindow()).not.toBeNull()
  })
})

// ── U5 · whole@0 idle ────────────────────────────────────────────────────
describe('U5 · idle: now=0, horizon=tMaxDrag, isEnd=false', () => {
  it('horizon и isEnd', () => {
    expect(horizonAt(0, 60)).toBe(60)
    expect(horizonAt(0.5, 60)).toBe(0.5)
    expect(isEnd(0, 60)).toBe(false)
  })

  it('selfTest: coverage 1.0 и accept7 на whole-idle env', () => {
    const data = mkData()
    const drawn = mkDrawn({ voiceC: data.voice.map((f) => [f.tContent, f.f0Cents as number]) })
    const res = selfTest({ data }, drawn, 0, null, [], false, {
      tMaxDrag: 60, view: { w0: 0, w1: 1, lo: 5000, hi: 7000 }, horizon: 60, medRef: 0.043, medVoice: 0.043,
    })
    expect(check(res, 'voice-drawn-coverage')?.ok).toBe(true)
    expect(check(res, 'accept7-no-glue')?.ok).toBe(true)
  })
})

// ── U6 · нет склейки ────────────────────────────────────────────────────
describe('U6 · accept7 per-track med, F1 отдельно, bug4', () => {
  const env = { tMaxDrag: 60, view: { w0: 0, w1: 1, lo: 5000, hi: 7000 }, horizon: 60, medRef: 0.043, medVoice: 0.043 }

  it('2×Δt на voice ловится своим med', () => {
    const bad = mkDrawn({ edges: [
      { t0: 0, t1: 0.086, c0: 6000, c1: 6000, style: 'solid', track: 'voice', origin: 'frames' },
    ] })
    expect(check(selfTest({ data: mkData() }, bad, 0, null, [], false, env), 'accept7-no-glue')?.ok).toBe(false)
  })

  it('ref-рёбра проверяются своим med', () => {
    const edge = { t0: 0, t1: 0.15, c0: 6000, c1: 6000, style: 'solid' as const, track: 'ref' as const, origin: 'frames' as const }
    const wide = selfTest({ data: mkData() }, mkDrawn({ edges: [edge] }), 0, null, [], false,
      { ...env, medRef: 0.1 })
    expect(check(wide, 'accept7-no-glue')?.ok).toBe(true)
    const tight = selfTest({ data: mkData() }, mkDrawn({ edges: [edge] }), 0, null, [], false,
      { ...env, medRef: 0.043 })
    expect(check(tight, 'accept7-no-glue')?.ok).toBe(false)
  })

  it('F1-рёбра не валят accept7 и bug4', () => {
    const f1Edge = { t0: 0.03, t1: 5, c0: 6000, c1: 6000, style: 'solid' as const, track: 'ref' as const, origin: 'f1' as const }
    const data = mkData({ seams: [{ t0: 20, t1: 40, reason: 'no-ref' }] })
    const res = selfTest({ data }, mkDrawn({ edges: [f1Edge] }), 0, null, [], false, env)
    expect(check(res, 'accept7-no-glue')?.ok).toBe(true)
    expect(check(res, 'bug4-no-edge-over-seam')?.ok).toBe(true)
    const frameEdge = { ...f1Edge, origin: 'frames' as const }
    expect(check(selfTest({ data }, mkDrawn({ edges: [frameEdge] }), 0, null, [], false, env), 'bug4-no-edge-over-seam')?.ok).toBe(false)
  })

  it('колонки не смешивают сегменты', () => {
    const segs = [[{ tContent: 0, f0Cents: 6000 }], [{ tContent: 0, f0Cents: 6100 }]]
    const { cols } = buildColumnLayer(segs, SR, (t) => t, { link: true })
    expect(new Set(cols.map((c) => c.segmentId)).size).toBe(2)
  })
})

// ── U7 · compact / alpha / split ────────────────────────────────────────
describe('U7 · effective alpha и split', () => {
  it('effective alpha voice-кирпича = 0.8, не 0.128', () => {
    expect(NOTE_ALPHA.voiceBody).toBe(0.8)
    const base = 0.16 // внешний множитель снят: base больше не участвует
    expect(NOTE_ALPHA.voiceBody).not.toBe(base * NOTE_ALPHA.voiceBody)
    expect(base * NOTE_ALPHA.voiceBody).toBeCloseTo(0.128, 9)
  })

  it('split: voiced берётся из всего layerVoice без inWin', () => {
    const layer = [1, 2, 3]
    const inWin = [2]
    expect(voiceSourceForPaint(true, layer, inWin)).toBe(layer)
    expect(voiceSourceForPaint(false, layer, inWin)).toBe(inWin)
  })

  it('voice-версии selfTest не вакуумны: стиль и границы сегментов', () => {
    const base = mkData()
    const data = { ...base, voice: base.voice.map((f, i) => (i === 1 ? { ...f, conf: 0.01 } : f)) }
    const badStyle = mkDrawn({ runs: [
      { style: 'solid', track: 'voice', frames: [data.voice[1] as unknown as Frame] },
    ] })
    expect(check(selfTest({ data }, badStyle, 0, null, [], false, undefined), 'voice-run-style')?.ok).toBe(false)
    const cross = mkDrawn({ edges: [
      { t0: 0.086, t1: 0.52, c0: 6000, c1: 6000, style: 'solid', track: 'voice', origin: 'frames' },
    ] })
    expect(check(selfTest({ data }, cross, 0, null, [], false, undefined), 'voice-no-edge-over-segment')?.ok).toBe(false)
  })
})

// ── U8 · coverage ──────────────────────────────────────────────────────
describe('U8 · voice-drawn-coverage строго 1.0', () => {
  it('44.4% → FAIL, 100% → PASS', () => {
    expect(coverageRatio([0, 1, 2, 3], [0, 1, 2, 3, 4, 5, 6, 7, 8])).toBeCloseTo(4 / 9, 9)
    expect(coverageRatio([0, 1, 2], [0, 1, 2])).toBe(1)
  })

  it('selfTest coverage: 4 из 9 → false, все 9 → true', () => {
    const data = mkData()
    const env = { tMaxDrag: 60, view: { w0: 0, w1: 1, lo: 5000, hi: 7000 }, horizon: 60, medRef: 0.043, medVoice: 0.043 }
    const partial = mkDrawn({ voiceC: data.voice.slice(0, 4).map((f) => [f.tContent, f.f0Cents as number]) })
    expect(check(selfTest({ data }, partial, 0, null, [], false, env), 'voice-drawn-coverage')?.ok).toBe(false)
    const full = mkDrawn({ voiceC: data.voice.map((f) => [f.tContent, f.f0Cents as number]) })
    expect(check(selfTest({ data }, full, 0, null, [], false, env), 'voice-drawn-coverage')?.ok).toBe(true)
  })

  it('старые ref-инварианты активны', () => {
    const data = mkData()
    const badRef = mkDrawn({ runs: [
      { style: 'solid', track: 'ref', frames: [{ ...data.ref[0], unconfirmed: true } as Frame] },
    ] })
    expect(check(selfTest({ data }, badRef, 0, null, [], false, undefined), 'uncertain-not-solid')?.ok).toBe(false)
  })

  it('env валидируется целиком: неполный игнорируется', () => {
    expect(validSelfTestEnv(undefined)).toBeNull()
    expect(validSelfTestEnv({ w0: 0, w1: 1, lo: 0, hi: 1 } as never)).toBeNull()
    const full = { tMaxDrag: 1, view: null, horizon: 1, medRef: 0.04, medVoice: 0.04 }
    expect(validSelfTestEnv(full)).toBe(full)
  })
})

// ── фикстуры ────────────────────────────────────────────────────────────
function mkData(opts: { seams?: Seam[] } = {}): PitchVizData {
  const ref: Frame[] = Array.from({ length: 11 }, (_, i) => ({
    tContent: i * 43, f0Cents: 6000, source: 'ref', unconfirmed: false, conf: 0.9,
    depth: null, rms: 0.2, octUp: false, kStar: null, vetoReason: null, creak: false, residue: false,
  }))
  const voice: VoiceFrame[] = Array.from({ length: 11 }, (_, i) => ({
    tContent: i * 43, f0Cents: 6100, conf: 0.9, octUp: false, kStar: null, vetoReason: null, rms: 0.2,
  }))
  return {
    meta: {
      contract: 'v1', stemSha: 'u', analyzerSha: 'u', sr: SR, hopSamples: 43, frameSamples: 86,
      confFloor: 0.12, unitsSha: 'u', seamClock: 'tContent', lagFrames: 0,
      draw: { jumpCents: 300, confirm: 2, nMin: 6, shareMax: 0.2 },
    },
    ref, voice, seams: opts.seams ?? [], units: null,
  }
}

function mkDrawn(part: Partial<DrawnRecord> = {}): DrawnRecord {
  return { edges: [], runs: [], voiceC: [], cols: [], ...part }
}

function check(
  res: { checks: { id: string; ok: boolean; nA?: boolean }[] }, id: string,
): { id: string; ok: boolean; nA?: boolean } | undefined {
  return res.checks.find((c) => c.id === id)
}
