// falseSwitchRate — новый гейт по решению 702 (`702-ADDENDUM-GPT11-ROUND3`, §3).
//
// Формула 702 (дословно):
//   noteBoundarySwitches = число границ noteEvents, попавших в judgedSec
//   extraSwitches        = max(0, observedSwitches − noteBoundarySwitches)
//   falseSwitchRate      = extraSwitches / judgedSec
//
// Здесь считаются ТРИ варианта, чтобы видеть, где литерал 702 и покадровая правда расходятся:
//   A literal — как написано: (sw − границы в judged-интервале) / judgedSec
//   B precise — по каждому переключению: ложное, если цель не менялась И рядом нет границы ноты
//   C mech    — по каждому переключению: ложное, если цель не менялась (без списка нот)
//   D flap    — мигание в собственном смысле: зона вернулась к прежней за <= K judged-кадров
//
// Вход: /tmp/opencode/dump/jsonl (off) и dumps-layer/*.jsonl (on) + team-m/PITCH-BENCH/refs/*.json
import fs from 'node:fs'
import path from 'node:path'
import { hitTrack, type HitParams, type HitSample } from '/home/nikit/projects/beLive/src/sandbox702/pitch/hit-signal'
import type { Frame } from '/home/nikit/projects/beLive/src/components/pitchviz/contract'

const ROOT = '/home/nikit/projects/beLive'
const OFF = '/tmp/opencode/dump/jsonl'
const ON = path.join(ROOT, 'team-m/zones/pitch/measure-2026-12-03/dumps-layer')
const REFS = path.join(ROOT, 'team-m/PITCH-BENCH/refs')
const SL = ['breaking-the-habit', 'crawling', 'from-the-inside', 'in-the-end', 'one-step-closer', 'papercut', 'points-of-authority', 'unforgiven-ii', 'with-you']
const HOP = 1024 / 48000
const P: HitParams = {
  hopSamples: 1024, sampleRateHz: 48000, confFloor: 0.12, zoneInCents: 35.8,
  zoneOutCents: 50, windowFrames: 7, confirmFrames: 2, maxGapFrames: 1, depthMax: 0.5, octaveCents: 600,
}
const read = (p: string): any[] => fs.readFileSync(p, 'utf8').trim().split('\n').map((l) => JSON.parse(l))
const mk = (r: any): HitSample => ({
  frame: {
    tContent: r.t, f0Cents: r.cents, source: r.cents === null ? 'none' : 'ref', unconfirmed: false,
    conf: r.conf ?? (r.depth !== null ? Math.max(0.05, Math.min(1, 1 - r.depth)) : 0),
    depth: r.depth, rms: r.rms, octUp: false, kStar: null, vetoReason: null, creak: false, residue: false,
  } as Frame,
  targetCents: r.refCents,
})

interface M {
  judged: number; judgedSec: number; sw: number
  noteB: number            // границ нот в judged-интервале (литерал A)
  swAtBoundary: number     // переключений, совпавших с границей ноты (B)
  swTargetChanged: number  // переключений, где цель менялась (C)
  falseB: number; falseC: number
  notes: number; notesStable: number; stableWithFalse: number
  flap4: number; flap8: number
}

const measure = (rows: any[], verdicts: { zone: string; reason: string }[], notes: { t0: number }[]): M => {
  let judged = 0
  for (const v of verdicts) if (v.reason === 'ok') judged += 1
  const judgedSec = judged * HOP
  // индексы judged-кадров в порядке следования
  const idx: number[] = []
  for (let i = 0; i < verdicts.length; i += 1) if (verdicts[i]!.reason === 'ok') idx.push(i)
  const t0 = idx.length ? (rows[idx[0]!]!.t as number) : 0
  const t1 = idx.length ? (rows[idx[idx.length - 1]!]!.t as number) : 0
  // A: границы нот внутри judged-интервала
  const inSpan = notes.filter((n) => n.t0 > t0 - 1e-9 && n.t0 < t1 + 1e-9)
  // карта «переключение»
  let sw = 0, atB = 0, tCh = 0, fB = 0, fC = 0
  const falseFrames: number[] = []
  let flap4 = 0, flap8 = 0
  for (let k = 1; k < idx.length; k += 1) {
    const i = idx[k]!, j = idx[k - 1]!
    if (verdicts[i]!.zone === verdicts[j]!.zone) continue
    sw += 1
    const a = rows[i] as any, b = rows[j] as any
    const targetChanged = a.refCents !== b.refCents
    const mid = ((a.t as number) + (b.t as number)) / 2
    // граница ноты в пределах ±1.5 кадра от середины переключения
    const nearBoundary = inSpan.some((n) => Math.abs(n.t0 - mid) <= 1.5 * HOP)
    if (targetChanged) tCh += 1
    if (nearBoundary) atB += 1
    if (!nearBoundary && !targetChanged) { fB += 1; falseFrames.push(i) }
    // D: возврат к прежней зоне в пределах K следующих judged-кадров
    for (const K of [4, 8] as const) {
      const lim = Math.min(idx.length - 1, k + K)
      for (let q = k + 1; q <= lim; q += 1) {
        if (verdicts[idx[q]!]!.zone === verdicts[j]!.zone) { if (K === 4) flap4 += 1; else flap8 += 1; break }
        if (verdicts[idx[q]!]!.zone !== verdicts[i]!.zone) break
      }
    }
    if (!targetChanged) fC += 1
  }
  // стабильные ноты: длительность >= 0.3 с и внутри judged-интервала
  const stable = notes.filter((n: any) => n.t1 - n.t0 >= 0.3 && n.t0 >= t0 && n.t1 <= t1)
  let withFalse = 0
  for (const n of stable as any[]) {
    if (falseFrames.some((i) => (rows[i] as any).t >= n.t0 && (rows[i] as any).t <= n.t1)) withFalse += 1
  }
  return {
    judged, judgedSec, sw, noteB: inSpan.length, swAtBoundary: atB, swTargetChanged: tCh,
    falseB: fB, falseC: fC, notes: inSpan.length, notesStable: stable.length, stableWithFalse: withFalse,
    flap4, flap8,
  }
}

const out: string[] = []
const T: Record<string, number> = {}
for (const layer of ['off', 'on'] as const) {
  const dir = layer === 'off' ? OFF : ON
  let J = 0, S = 0, NB = 0, AB = 0, TC = 0, FB = 0, FC = 0, NS = 0, SWF = 0, F4 = 0, F8 = 0
  for (const slug of SL) {
    const rows = read(path.join(dir, slug + '.jsonl'))
    const S_ = rows.map(mk)
    const v = hitTrack(S_, P)
    const ref = JSON.parse(fs.readFileSync(path.join(REFS, slug + '.json'), 'utf8'))
    const m = measure(rows, v, ref.notes)
    J += m.judgedSec; S += m.sw; NB += m.noteB; AB += m.swAtBoundary; TC += m.swTargetChanged
    FB += m.falseB; FC += m.falseC; NS += m.notesStable; SWF += m.stableWithFalse
    F4 += m.flap4; F8 += m.flap8
    const lit = Math.max(0, m.sw - m.noteB) / m.judgedSec
    out.push([layer, slug, m.judgedSec.toFixed(3), m.sw, m.noteB, m.swAtBoundary, m.swTargetChanged,
      m.falseB, m.falseC, (m.falseB / m.judgedSec).toFixed(3), (m.falseC / m.judgedSec).toFixed(3),
      lit.toFixed(3), m.notesStable, m.stableWithFalse, m.flap4, (m.flap4 / m.judgedSec).toFixed(3),
      m.flap8, (m.flap8 / m.judgedSec).toFixed(3)].join(','))
  }
  const litC = Math.max(0, S - NB) / J
  out.push([layer, 'TOTAL', J.toFixed(3), S, NB, AB, TC, FB, FC,
    (FB / J).toFixed(3), (FC / J).toFixed(3), litC.toFixed(3), NS, SWF, F4, (F4 / J).toFixed(3),
    F8, (F8 / J).toFixed(3)].join(','))
}

console.log('layer,slug,judgedSec,switches,noteBoundaries,swAtBoundary,swTargetChanged,falseB,falseC,rateB,rateC,rateA_literal,stableNotes,stableWithFalse,flap4,flap4Rate,flap8,flap8Rate')
console.log(out.join('\n'))
