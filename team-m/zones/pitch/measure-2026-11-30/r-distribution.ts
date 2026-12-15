// 007 · Пич_оп · 01.12.2026 · Spec A · canary E: распределение r = E(f0)/max(E(2f0),E(4f0))
// по 42 стимулам. Read-only: src/ не трогаем, energyAt не экспортирован — реплицируем
// его дословно (Гёрцель, upcoming-notes.ts:143-152).
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi } from '../../../../src/sandbox702/upcoming-notes'

const SR = 44100, FRAME = 2048, HOP = 1024
const hzOf = (m: number) => 440 * Math.pow(2, (m - 69) / 12)

function energyAt(frame: Float32Array, sampleRate: number, hz: number): number {
  if (!(hz > 20) || hz > sampleRate / 2.2) return 0
  const w = (2 * Math.PI * hz) / sampleRate
  const c = 2 * Math.cos(w)
  let s1 = 0, s2 = 0
  for (let i = 0; i < frame.length; i++) {
    const s0 = frame[i] + c * s1 - s2
    s2 = s1
    s1 = s0
  }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / frame.length
}

const rAt = (frame: Float32Array, midi: number) => {
  const f = hzOf(midi)
  const e0 = energyAt(frame, SR, f)
  const e2 = energyAt(frame, SR, 2 * f)
  const e4 = energyAt(frame, SR, 4 * f)
  return e0 / Math.max(e2, e4, 1e-12)
}

function readWav(file: string) {
  const b = fs.readFileSync(file)
  let off = 12, dataOff = -1, dataLen = 0, bits = 16, ch = 1
  while (off + 8 <= b.length) {
    const id = b.toString('ascii', off, off + 4)
    const size = b.readUInt32LE(off + 4)
    if (id === 'fmt ') { ch = b.readUInt16LE(off + 10); bits = b.readUInt16LE(off + 22) }
    if (id === 'data') { dataOff = off + 8; dataLen = size; break }
    off += 8 + size + (size % 2)
  }
  const n = Math.floor(dataLen / (bits / 8) / ch)
  const pcm = new Float32Array(n)
  for (let i = 0; i < n; i++) pcm[i] = b.readInt16LE(dataOff + i * 2) / 32768
  return pcm
}

const dirs = [
  { dir: path.resolve('.'), tag: 'stress' },
  { dir: '/tmp/opencode/re/mdaw/probe', tag: 'probe12' },
]
const rows: any[] = []
const allR: number[] = []
const detail: any[] = []

for (const { dir, tag } of dirs) {
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.wav')).sort()) {
    const pcm = readWav(path.join(dir, f))
    const per: any[] = []
    for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
      const fr = pcm.subarray(off, off + FRAME)
      const d = detectFrameMidi(fr, SR)
      if (d.midi === null) continue
      const r1 = rAt(fr, d.midi)
      let m = d.midi, steps = 0
      const chain: number[] = []
      while (steps < 2) {
        const rr = rAt(fr, m)
        chain.push(+rr.toFixed(3))
        if (rr < 0.25) { m += 12; steps++ } else break
      }
      per.push({ midi: d.midi, r: r1, lifted: m, steps })
      allR.push(r1)
      detail.push({ file: f, midi: d.midi, r: +r1.toFixed(4), lifted: m, steps })
    }
    if (!per.length) continue
    const rs = per.map((p) => p.r).sort((a, b) => a - b)
    const q = (p: number) => rs[Math.min(rs.length - 1, Math.floor(p * rs.length))]
    const lifted = per.filter((p) => p.steps > 0)
    rows.push({
      tag, file: f, frames: per.length,
      p05: +q(0.05).toFixed(3), p25: +q(0.25).toFixed(3),
      med: +q(0.5).toFixed(3), p75: +q(0.75).toFixed(3), p95: +q(0.95).toFixed(3),
      shareBelow025: +(per.filter((p) => p.r < 0.25).length / per.length).toFixed(3),
      liftedFrames: lifted.length,
      liftPairs: [...new Set(lifted.map((p) => `${p.midi}→${p.lifted}`))].slice(0, 4),
    })
  }
}

const sorted = allR.slice().sort((a, b) => a - b)
const q = (p: number) => sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))]
console.log(`\n=== ВСЕ КАДРЫ: n=${allR.length}`)
console.log(`p01=${q(0.01).toFixed(3)} p05=${q(0.05).toFixed(3)} p10=${q(0.1).toFixed(3)} p25=${q(0.25).toFixed(3)} med=${q(0.5).toFixed(3)} p75=${q(0.75).toFixed(3)} p95=${q(0.95).toFixed(3)} p99=${q(0.99).toFixed(3)} max=${sorted[sorted.length - 1].toFixed(3)}`)
console.log(`доля r<0.25: ${(allR.filter((x) => x < 0.25).length / allR.length).toFixed(4)}  (${allR.filter((x) => x < 0.25).length} кадров)`)
console.log(`доля r<0.10: ${(allR.filter((x) => x < 0.10).length / allR.length).toFixed(4)}`)
console.log(`доля r<0.50: ${(allR.filter((x) => x < 0.50).length / allR.length).toFixed(4)}`)
console.log(`доля r<1.00: ${(allR.filter((x) => x < 1.00).length / allR.length).toFixed(4)}`)

console.log('\n=== ПО СТИМУЛАМ (только там, где гейт что-то поднимает) ===')
console.log('файл'.padEnd(34), 'кадр', ' med ', ' p05 ', ' r<.25 ', 'поднято', ' пары')
for (const r of rows.filter((x) => x.liftedFrames > 0)) {
  console.log(r.file.padEnd(34), String(r.frames).padStart(4), String(r.med).padStart(6), String(r.p05).padStart(6), String(r.shareBelow025).padStart(6), String(r.liftedFrames).padStart(7), ' ' + r.liftPairs.join(' '))
}
console.log('\n=== СТИМУЛЫ БЕЗ ПОДЪЁМА (гейт молчит) ===')
console.log(rows.filter((x) => x.liftedFrames === 0).map((r) => `${r.file}(med ${r.med})`).join(' · '))

fs.writeFileSync('r-distribution.json', JSON.stringify({ detail, all: rows, quantiles: { n: allR.length, p01: q(0.01), p05: q(0.05), p10: q(0.1), p25: q(0.25), med: q(0.5), p75: q(0.75), p95: q(0.95), p99: q(0.99) }, share: { lt025: allR.filter((x) => x < 0.25).length / allR.length, lt010: allR.filter((x) => x < 0.10).length / allR.length, lt050: allR.filter((x) => x < 0.5).length / allR.length } }, null, 1))
