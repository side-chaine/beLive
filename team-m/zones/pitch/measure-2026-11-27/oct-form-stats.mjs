// 007 · замер 27.11.2026 (v2): форма события по центам, а не по полутонам.
// octaveForm: k=round(dev*100/1200), residual=|dev*100-1200k| <= 50 => isForm.
import fs from 'node:fs'

const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null }
function mainBackward(vals, W = 13, G = 4) {
  const out = [], hist = []; let gap = 0
  for (const v of vals) {
    if (v === null) { gap++; if (gap > G) hist.length = 0; out.push(med(hist)); continue }
    gap = 0; out.push(med(hist)); hist.push(v); if (hist.length > W) hist.shift()
  }
  return out
}

for (const name of ['bth', 'crawling']) {
  const j = JSON.parse(fs.readFileSync(`public/Json/${name}-pitchviz-v1.json`, 'utf8'))
  const midi = j.ref.map((f) => (f.f0Cents === null || !Number.isFinite(f.f0Cents) ? null : Math.round(f.f0Cents / 100)))
  const main = mainBackward(midi)
  const dev = midi.map((m, i) => (m === null || main[i] === null ? null : (m - main[i]) * 100)) // центы

  // максимальные прогоны с одинаковым k (округление по 1200)
  const events = []
  let i = 0
  while (i < dev.length) {
    const d = dev[i]
    if (d === null || Math.abs(d) < 600) { i++; continue }
    const k = Math.round(d / 1200)
    let j2 = i
    while (j2 + 1 < dev.length && dev[j2 + 1] !== null && Math.round(dev[j2 + 1] / 1200) === k) j2++
    const run = dev.slice(i, j2 + 1)
    const m = med(run)
    const kMed = Math.round(m / 1200)
    events.push({ len: j2 - i + 1, k: kMed, dev: m, residual: Math.abs(m - 1200 * kMed) })
    i = j2 + 1
  }

  const isForm = (e) => e.k !== 0 && e.residual <= 50
  const forms = events.filter(isForm)
  const nonForms = events.filter((e) => !isForm(e))
  const kHist = {}
  for (const e of forms) kHist[e.k] = (kHist[e.k] || 0) + 1
  const resHist = { '<=50': 0, '51-150': 0, '151-400': 0, '>400': 0 }
  for (const e of nonForms) {
    if (e.residual <= 50) resHist['<=50']++
    else if (e.residual <= 150) resHist['51-150']++
    else if (e.residual <= 400) resHist['151-400']++
    else resHist['>400']++
  }
  const lens = { '1': 0, '2-3': 0, '4-5': 0, '6-8': 0, '9+': 0 }
  for (const e of forms) {
    if (e.len === 1) lens['1']++
    else if (e.len <= 3) lens['2-3']++
    else if (e.len <= 5) lens['4-5']++
    else if (e.len <= 8) lens['6-8']++
    else lens['9+']++
  }
  const pct = (n) => (100 * n / forms.length).toFixed(1) + '%'
  console.log(`\n=== ${name}`)
  console.log(`событий >=600¢: ${events.length} · octave-form (res<=50¢): ${forms.length} · не-форма: ${nonForms.length}`)
  console.log('  k гистограмма форм:', JSON.stringify(kHist))
  console.log('  длина форм:', JSON.stringify(lens), ` <=5: ${pct(forms.filter((e) => e.len <= 5).length)}  <=6: ${pct(forms.filter((e) => e.len <= 6).length)}`)
  console.log('  residual не-форм:', JSON.stringify(resHist))
  const big = nonForms.filter((e) => Math.abs(e.k) >= 2)
  console.log(`  не-форм с |k|>=2: ${big.length}; примеры:`, big.slice(0, 6).map((e) => `k=${e.k} res=${e.residual}¢ len=${e.len}`).join(' | '))
}
