// 1) Точный баланс причин off→on по каждому стему (запрос GPT-11 §1):
//    judged_on - judged_off = -Σ_{r≠ok}(on[r]-off[r]) — тождество, не декомпозиция «на глаз».
// 2) glide = |Δstat|>50 за 6 кадров: сколько из них монотонны (глиссандо) и сколько с реверсами (вибрато).
import fs from 'node:fs'
import path from 'node:path'
import { hitTrack, type HitParams, type HitSample, type HitVerdict } from '/home/nikit/projects/beLive/src/sandbox702/pitch/hit-signal'
import type { Frame } from '/home/nikit/projects/beLive/src/components/pitchviz/contract'

const ROOT = '/home/nikit/projects/beLive'
const OFF = '/tmp/opencode/dump/jsonl'
const ON = path.join(ROOT, 'team-m/zones/pitch/measure-2026-12-03/dumps-layer')
const HOP = 1024 / 48000
const SL = ['breaking-the-habit', 'crawling', 'from-the-inside', 'in-the-end', 'one-step-closer', 'papercut', 'points-of-authority', 'unforgiven-ii', 'with-you']
const P: HitParams = {
  hopSamples: 1024, sampleRateHz: 48000, confFloor: 0.12, zoneInCents: 35.8,
  zoneOutCents: 50, windowFrames: 7, confirmFrames: 2, maxGapFrames: 1, depthMax: 0.5, octaveCents: 600,
}
const read = (p: string): any[] => fs.readFileSync(p, 'utf8').trim().split('\n').map((l) => JSON.parse(l))

const mk = (r: any): HitSample => ({
  frame: {
    tContent: r.t, f0Cents: r.cents,
    source: r.cents === null ? 'none' : 'ref', unconfirmed: false,
    // off-дамп содержит conf; в layer-дампе его нет — восстановление 1-depth (замер: вердикт сходится с SUMMARY 0 расхождений)
    conf: r.conf ?? (r.depth !== null ? Math.max(0.05, Math.min(1, 1 - r.depth)) : 0),
    depth: r.depth, rms: r.rms, octUp: false, kStar: null, vetoReason: null,
    creak: false, residue: false,
  } as Frame,
  targetCents: r.refCents,
})

const REASONS = ['ok', 'gap', 'no-pitch', 'no-target', 'not-ref', 'unconfirmed', 'veto', 'low-conf', 'creak', 'aperiodic', 'octave', 'no-window', 'pending'] as const
const count = (v: readonly HitVerdict[]): Record<string, number> => {
  const c: Record<string, number> = {}
  for (const r of REASONS) c[r] = 0
  for (const x of v) c[x.reason] = (c[x.reason] ?? 0) + 1
  return c
}

type Row = { slug: string; off: Record<string, number>; on: Record<string, number>; frames: number }
const rows: Row[] = []
const T: Record<string, { off: number; on: number }> = {}
for (const r of REASONS) T[r] = { off: 0, on: 0 }
let framesTot = 0

for (const slug of SL) {
  const o = read(path.join(OFF, slug + '.jsonl')).map(mk)
  const n = read(path.join(ON, slug + '.jsonl')).map(mk)
  const co = count(hitTrack(o, P))
  const cn = count(hitTrack(n, P))
  for (const r of REASONS) { T[r]!.off += co[r] ?? 0; T[r]!.on += cn[r] ?? 0 }
  rows.push({ slug, off: co, on: cn, frames: o.length })
  framesTot += o.length
}

// --- таблица баланса (корпус) ---
console.log('reason,off,on,delta (on-off)')
for (const r of REASONS) console.log(`${r},${T[r]!.off},${T[r]!.on},${T[r]!.on - T[r]!.off}`)
const dOk = T['ok']!.on - T['ok']!.off
let sumOther = 0
for (const r of REASONS) if (r !== 'ok') sumOther += T[r]!.on - T[r]!.off
console.log(`frames ${framesTot} · Δok ${dOk} · Σ(прочие Δ) ${sumOther} · тождество ${dOk + sumOther === 0 ? 'OK' : 'BREAK ' + (dOk + sumOther)}`)
console.log('')
console.log('slug,frames,judged_off,judged_on,doctave,dgap,dpending,dlowconf,daperiodic,dveto,dother')
for (const r of rows) {
  const d = (k: string) => (r.on[k] ?? 0) - (r.off[k] ?? 0)
  console.log([r.slug, r.frames, r.off['ok'], r.on['ok'], d('octave'), d('gap'), d('pending'), d('low-conf'), d('aperiodic'), d('veto'), r.frames - (r.off['ok']! + r.on['ok']!)].join(','))
}

// --- glide: монотонно или с реверсами ---
console.log('')
console.log('slug,glideFrames,monotone,oneReversal,twoPlusReversal,reversalShare%')
let gTot = 0, mTot = 0, oTot = 0, pTot = 0
for (const slug of SL) {
  const n = read(path.join(ON, slug + '.jsonl')).map(mk)
  const v = hitTrack(n, P)
  let mono = 0, one = 0, two = 0
  for (let i = 6; i < v.length; i += 1) {
    const a = v[i]!, b = v[i - 6]!
    if (a.reason !== 'ok' || b.reason !== 'ok' || a.statCents === null || b.statCents === null) continue
    if ((n[i] as HitSample).targetCents !== (n[i - 6] as HitSample).targetCents) continue
    if (Math.abs(a.statCents - b.statCents) <= 50) continue
    // траектория statCents на 7 кадрах: считаем развороты направления с амплитудой > 20 ц
    const tr: number[] = []
    for (let j = i - 6; j <= i; j += 1) { const s = v[j]!.statCents; if (s !== null) tr.push(s) }
    const dirs: number[] = []
    for (let j = 1; j < tr.length; j += 1) {
      const d = tr[j]! - tr[j - 1]!
      if (Math.abs(d) < 20) continue
      dirs.push(Math.sign(d))
    }
    let rev = 0
    for (let j = 1; j < dirs.length; j += 1) if (dirs[j] !== dirs[j - 1]) rev += 1
    if (rev === 0) mono += 1
    else if (rev === 1) one += 1
    else two += 1
  }
  const g = mono + one + two
  gTot += g; mTot += mono; oTot += one; pTot += two
  console.log([slug, g, mono, one, two, ((two / Math.max(1, g)) * 100).toFixed(1)].join(','))
}
console.log(`КОРПУС ${gTot} · моно ${mTot} (${((mTot / gTot) * 100).toFixed(1)} %) · 1 разворот ${oTot} (${((oTot / gTot) * 100).toFixed(1)} %) · ≥2 разворотов ${pTot} (${((pTot / gTot) * 100).toFixed(1)} %)`)
