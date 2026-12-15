// Верификация P1-правки Гвен3 (клок единиц): два фикстура на реальных BTH-вердиктах.
import fs from 'node:fs'
import { hitTrack, type HitParams, type HitSample } from '/home/nikit/projects/beLive/src/sandbox702/pitch/hit-signal'
import type { Frame } from '/home/nikit/projects/beLive/src/components/pitchviz/contract'

const HOP = 1024, SR = 48000
const rows: any[] = fs.readFileSync('/tmp/opencode/dump/jsonl/breaking-the-habit.jsonl', 'utf8').trim().split('\n').map((l) => JSON.parse(l))
const P: HitParams = { hopSamples: HOP, sampleRateHz: SR, confFloor: 0.12, zoneInCents: 35.8, zoneOutCents: 50, windowFrames: 7, confirmFrames: 2, maxGapFrames: 1, depthMax: 0.5, octaveCents: 600 }
const S: HitSample[] = rows.map((r, i) => {
  // tContent = ЦЕНТР окна (off + N/2) — как в upcoming-notes.frameStream, а не левая граница
  const c = r.cents
  return {
    frame: { tContent: i * HOP + HOP, f0Cents: c, source: c === null ? 'none' : 'ref', unconfirmed: false, conf: r.conf, depth: r.depth, rms: r.rms, octUp: false, kStar: null, vetoReason: null, creak: false, residue: false } as Frame,
    targetCents: r.refCents,
  }
})
const V = hitTrack(S, P)
const isOk = V.map((v) => v.reason === 'ok')
const isIn = V.map((v) => v.reason === 'ok' && v.zone === 'in')
const judgedTotal = isOk.filter(Boolean).length
const inTotal = isIn.filter(Boolean).length

type Span = readonly [number, number]
const phrases: Span[] = [[20, 60], [60, 100], [100, 140], [140, 184]]

function report(times: number[], spans: readonly Span[], minJudged = 30) {
  const out = []
  let sum = 0
  for (const s of spans) {
    let j = 0, inn = 0
    for (let i = 0; i < times.length; i += 1) {
      if (!isOk[i]) continue
      const t = times[i]!
      if (t < s[0] || t >= s[1]) continue
      j += 1
      if (isIn[i]) inn += 1
    }
    sum += j
    out.push({ span: `[${s[0]},${s[1]})`, judged: j, inShare: j >= minJudged ? +(inn / j).toFixed(6) : null })
  }
  let covered = 0
  for (let i = 0; i < times.length; i += 1) {
    if (!isOk[i]) continue
    const t = times[i]!
    for (const s of spans) if (t >= s[0] && t < s[1]) { covered += 1; break }
  }
  return { out, sum, uncovered: judgedTotal - covered, partitionHolds: sum <= judgedTotal }
}

// ── Fixture A: живой транспорт, tContent в мс, cm.sr = 1000 ──
const msTimes = S.map((s) => (s.frame.tContent / SR) * 1000)          // мс
const aNew = report(msTimes.map((ms) => ms / 1000), phrases)          // новый: / cm.sr
const aOld = report(msTimes.map((ms) => ms / SR), phrases)            // старый: / meta.sr
const trap: Span[] = [[0, 4]]
const aNewTrap = report(msTimes.map((ms) => ms / 1000), trap)
const aOldTrap = report(msTimes.map((ms) => ms / SR), trap)

// ── Fixture B: офлайн-экспорт, tContent в сэмплах, cm.sr = meta.sr ──
const bTimes = S.map((s) => s.frame.tContent / SR)
const bNew = report(bTimes, phrases)
const bPlain = report(bTimes, phrases) // без clockMap — та же арифметика

// ── Перекрытие ──
const overlap: Span[] = [[20, 100], [60, 140], [100, 184]]
const ov = report(bTimes, overlap)

// ── Лист кадра 941/942 ──
const idx = Math.round(20096 / (HOP / SR * 1000))
const tc = idx * HOP
const cap = { idx, tContentMs: (tc / SR) * 1000, oldSec: tc / SR / SR * 1000 / 1000, newSec: (tc / SR * 1000) / 1000, ratio: (tc / SR * 1000) / 1000 / (tc / (SR * SR) * 1000) }
const exact = { idx, tc, oldSec: +(tc / SR / SR).toFixed(6), newSec: +(tc / SR).toFixed(6) }

const guards = [0, -1, NaN].map((v) => ({ sr: String(v), ok: Number.isFinite(v) && v > 0 }))

console.log('judged', judgedTotal, 'in', inTotal, 'inShare', (inTotal / judgedTotal).toFixed(6))
console.log('A NEW', JSON.stringify(aNew))
console.log('A OLD', JSON.stringify(aOld))
console.log('A trap NEW', JSON.stringify(aNewTrap), 'OLD', JSON.stringify(aOldTrap))
console.log('B new', JSON.stringify(bNew))
console.log('B plain == B new', JSON.stringify(bNew) === JSON.stringify(bPlain))
console.log('A NEW == B NEW', JSON.stringify(aNew.out) === JSON.stringify(bNew.out))
console.log('overlap', JSON.stringify(ov), 'excess', ov.sum - judgedTotal)
console.log('frame', JSON.stringify(exact), 'ms', (tc / SR * 1000).toFixed(3), 'ratio', (exact.newSec / exact.oldSec).toFixed(6))
console.log('guards', JSON.stringify(guards))
