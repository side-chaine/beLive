// Манифест дампов: slug → SHA256, кадры, шаг, voiced. Только числа (контракт §5).
import { readFileSync, readdirSync, existsSync } from 'node:fs'; import { createHash } from 'node:crypto'

const OUT = new URL('../PITCH-BENCH/out/', import.meta.url)
const rows = []
for (const f of readdirSync(OUT).filter((f) => f.endsWith('.json') && !f.includes('-result') && f !== 'dumps-manifest.json').sort()) {
  const buf = readFileSync(new URL(f, OUT))
  const d = JSON.parse(buf.toString('utf8'))
  const frames = d.frames ?? []
  const dts = []
  for (let i = 1; i < frames.length; i += 1) {
    const dt = frames[i].t - frames[i - 1].t
    if (dt > 0) dts.push(dt)
  }
  dts.sort((a, b) => a - b)
  const stepMs = dts.length ? +(dts[Math.floor(dts.length / 2)] * 1000).toFixed(2) : 0
  const voiced = frames.filter((f) => f.c !== null).length
  rows.push({
    slug: f.replace('.json', ''),
    sha256: createHash('sha256').update(buf).digest('hex'),
    bytes: buf.length,
    frames: frames.length,
    stepMs,
    voiced,
    voicedShare: +(voiced / Math.max(1, frames.length)).toFixed(3),
    exists: existsSync(new URL(f.replace('.json', '-result.json'), OUT)),
  })
}
console.log(JSON.stringify(rows, null, 2))
