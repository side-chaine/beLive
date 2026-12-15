// P1 по решению 702 (`702-FINAL-GATE-HI`): разбить октавный бакет на классы
//   octave_up      — |dev − 1200| < 600   (измерение на октаву ВЫШЕ цели)
//   octave_down    — |dev + 1200| < 600   (на октаву НИЖЕ)
//   double_octave  — |dev| ≥ 1800 (две октавы и дальше), отдельно по знаку
//   other_octave   — остальное
// Плюс проверка: сколько octave-кадров пришло из покадрового пути (|dev| ≥ 600),
// а сколько из оконного (|med| ≥ 600 при |dev| < 600) — на корпусе это должно быть видно.
import fs from 'node:fs'
import path from 'node:path'
import { hitTrack, type HitParams, type HitSample } from '/home/nikit/projects/beLive/src/sandbox702/pitch/hit-signal'
import type { Frame } from '/home/nikit/projects/beLive/src/components/pitchviz/contract'

const ROOT = '/home/nikit/projects/beLive'
const OFF = '/tmp/opencode/dump/jsonl'
const ON = path.join(ROOT, 'team-m/zones/pitch/measure-2026-12-03/dumps-layer')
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

const cls = (dev: number): string => {
  const a = Math.abs(dev)
  if (Math.abs(dev - 1200) < 600) return 'octave_up'
  if (Math.abs(dev + 1200) < 600) return 'octave_down'
  if (a >= 1800) return 'double_octave'
  return 'other_octave'
}

const rowsOut: string[] = []
for (const layer of ['off', 'on'] as const) {
  const dir = layer === 'off' ? OFF : ON
  let addressed = 0, octAll = 0, up = 0, down = 0, dbl = 0, other = 0, fromWindow = 0, dblUp = 0
  for (const slug of SL) {
    const rows = read(path.join(dir, slug + '.jsonl'))
    const S = rows.map(mk)
    const v = hitTrack(S, P)
    let addr = 0, oct = 0, u = 0, dn = 0, db = 0, ot = 0, win = 0, dbu = 0
    for (let i = 0; i < v.length; i += 1) {
      const f = S[i]!.frame.f0Cents, t = S[i]!.targetCents
      if (f !== null && t !== null) addr += 1
      if (v[i]!.reason !== 'octave') continue
      oct += 1
      const dev = (f as number) - (t as number)
      const c = cls(dev)
      if (c === 'octave_up') u += 1; else if (c === 'octave_down') dn += 1
      else if (c === 'double_octave') { db += 1; if (dev > 0) dbu += 1 } else ot += 1
      if (Math.abs(dev) < 600) win += 1
    }
    addressed += addr; octAll += oct; up += u; down += dn; dbl += db; other += ot; fromWindow += win; dblUp += dbu
    const pct = (x: number) => ((x / addr) * 100).toFixed(2)
    rowsOut.push([layer, slug, addr, oct, u, pct(u), dn, pct(dn), db, pct(db), ot, pct(ot), win, dbu].join(','))
  }
  const pct = (x: number) => ((x / addressed) * 100).toFixed(2)
  rowsOut.push([layer, 'TOTAL', addressed, octAll, up, pct(up), down, pct(down), dbl, pct(dbl), other, pct(other), fromWindow, dblUp].join(','))
}
console.log('layer,slug,addressed,octaveTotal,octave_up,up%addr,octave_down,down%addr,double_octave,double%addr,other_octave,other%addr,fromWindowPath,double_up')
console.log(rowsOut.join('\n'))
