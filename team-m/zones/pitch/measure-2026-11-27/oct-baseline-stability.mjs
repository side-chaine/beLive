// 007 · замер 27.11.2026 (v3): почему 60-70% крупных экскурсий не октавная форма.
// Гипотеза: базлайн (backward-медиана W=13) сам стоит не на той октаве у границы события.
// Сравниваем mainB (до, W=13) и mainF (после, W=13) в точках старта экскурсии.
import fs from 'node:fs'

const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null }
function mainDir(vals, W, dir) {
  const n = vals.length, out = []
  for (let i = 0; i < n; i++) {
    const w = []
    if (dir === 'back') { let gap = 0; for (let k = i - 1; k >= Math.max(0, i - W); k--) { if (vals[k] === null) { if (++gap > 4) break; continue } gap = 0; w.push(vals[k]) } }
    else { let gap = 0; for (let k = i + 1; k < Math.min(n, i + W + 1); k++) { if (vals[k] === null) { if (++gap > 4) break; continue } gap = 0; w.push(vals[k]) } }
    out.push(w.length ? med(w) : null)
  }
  return out
}

for (const name of ['bth', 'crawling']) {
  const j = JSON.parse(fs.readFileSync(`public/Json/${name}-pitchviz-v1.json`, 'utf8'))
  const midi = j.ref.map((f) => (f.f0Cents === null || !Number.isFinite(f.f0Cents) ? null : Math.round(f.f0Cents / 100)))
  const B = mainDir(midi, 13, 'back')
  const F = mainDir(midi, 13, 'fwd')
  const devB = midi.map((m, i) => (m === null || B[i] === null ? null : (m - B[i]) * 100))

  // старты событий >=600¢ по backward-медиане
  const starts = []
  let i = 0
  while (i < devB.length) {
    const d = devB[i]
    if (d === null || Math.abs(d) < 600) { i++; continue }
    const k = Math.round(d / 1200)
    let j2 = i
    while (j2 + 1 < devB.length && devB[j2 + 1] !== null && Math.round(devB[j2 + 1] / 1200) === k) j2++
    starts.push({ i0: i, i1: j2, k })
    i = j2 + 1
  }

  let baselineJump = 0, formB = 0, formF = 0, formEither = 0, none = 0
  for (const s of starts) {
    const b = B[s.i0], f = F[s.i0], m = midi[s.i0]
    const res = (base) => (base === null || m === null ? Infinity : Math.abs((m - base) * 100 - 1200 * Math.round((m - base) * 100 / 1200)))
    const isForm = (base) => {
      if (base === null || m === null) return false
      const d = (m - base) * 100
      const k = Math.round(d / 1200)
      return k !== 0 && Math.abs(d - 1200 * k) <= 50
    }
    const jump = (b !== null && f !== null) ? Math.abs(b - f) : 0
    if (jump >= 6) baselineJump++
    const fb = isForm(b), ff = isForm(f)
    if (fb) formB++
    if (ff) formF++
    if (fb || ff) formEither++; else none++
  }
  const n = starts.length
  console.log(`\n=== ${name} · стартов экскурсий: ${n}`)
  console.log(`  базлайн прыгает >=6 полутонов между «до» и «после»: ${baselineJump} (${(100 * baselineJump / n).toFixed(1)}%)`)
  console.log(`  форма относительно mainB: ${formB} (${(100 * formB / n).toFixed(1)}%)`)
  console.log(`  форма относительно mainF: ${formF} (${(100 * formF / n).toFixed(1)}%)`)
  console.log(`  форма хотя бы по одной стороне: ${formEither} (${(100 * formEither / n).toFixed(1)}%) · ни по одной: ${none} (${(100 * none / n).toFixed(1)}%)`)
}
