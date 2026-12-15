// 007 · замер 27.11.2026: октавные события на payload'ах в семантике R4.2-классификатора.
// НЕ трогает репо. Вход: public/Json/{bth,crawling}-pitchviz-v1.json (ref).
import fs from 'node:fs'

const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null }

function mainBackward(vals, W = 13, G = 4) {
  const out = [], hist = []
  let gap = 0
  for (const v of vals) {
    if (v === null) { gap++; if (gap > G) hist.length = 0; out.push(med(hist)); continue }
    gap = 0
    out.push(med(hist))
    hist.push(v); if (hist.length > W) hist.shift()
  }
  return out
}

for (const name of ['bth', 'crawling']) {
  const j = JSON.parse(fs.readFileSync(`public/Json/${name}-pitchviz-v1.json`, 'utf8'))
  const ref = j.ref
  const midi = ref.map((f) => (f.f0Cents === null || !Number.isFinite(f.f0Cents) ? null : Math.round(f.f0Cents / 100)))
  const main = mainBackward(midi)
  const dev = midi.map((m, i) => (m === null || main[i] === null ? null : m - main[i]))

  // все экскурсии |dev| >= 6 полутонов (600 центов), максимальные прогоны одинакового k
  const events = []
  let i = 0
  while (i < dev.length) {
    const d = dev[i]
    if (d === null || Math.abs(d) < 6) { i++; continue }
    const k = Math.round(d / 12)
    const same = (x) => x !== null && Math.round(x / 12) === k
    let j2 = i
    while (j2 + 1 < dev.length && same(dev[j2 + 1])) j2++
    const run = dev.slice(i, j2 + 1)
    events.push({ i0: i, len: j2 - i + 1, k, medDev: med(run) })
    i = j2 + 1
  }

  const byK = {}
  for (const e of events) byK[e.k] = (byK[e.k] || 0) + 1
  const single = events.filter((e) => Math.abs(e.k) === 1)
  const lenBuckets = { '1': 0, '2-3': 0, '4-5': 0, '6-8': 0, '9-12': 0, '13+': 0 }
  for (const e of single) {
    const L = e.len
    if (L === 1) lenBuckets['1']++
    else if (L <= 3) lenBuckets['2-3']++
    else if (L <= 5) lenBuckets['4-5']++
    else if (L <= 8) lenBuckets['6-8']++
    else if (L <= 12) lenBuckets['9-12']++
    else lenBuckets['13+']++
  }
  const le8 = single.filter((e) => e.len <= 8).length
  const le5 = single.filter((e) => e.len <= 5).length
  const le6 = single.filter((e) => e.len <= 6).length

  console.log(`\n=== ${name} · frames ${ref.length} · voiced ${midi.filter((m) => m !== null).length}`)
  console.log('events |dev|>=6st:', events.length, 'byK:', JSON.stringify(byK))
  console.log('single-octave runs:', single.length, 'len buckets:', JSON.stringify(lenBuckets))
  console.log(`<=5: ${le5} (${(100 * le5 / single.length).toFixed(1)}%)  <=6: ${le6} (${(100 * le6 / single.length).toFixed(1)}%)  <=8: ${le8} (${(100 * le8 / single.length).toFixed(1)}%)`)
  const double = events.filter((e) => Math.abs(e.k) >= 2)
  console.log('|k|>=2 events:', double.length, double.slice(0, 8).map((e) => `k=${e.k} len=${e.len} dev=${e.medDev}`).join(' | '))
}
