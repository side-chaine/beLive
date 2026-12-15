// PICHZ-RUN · дампы кадров для PITCH-BENCH (GO 702, автономные прогоны).
// Цепочка = ПРОДАКШН-модули через реальные импорты (tsx), ничего не переписано:
//   detectFrameMidi (тот же детектор, hop 1024 @ 48000) → stabilizeFrames →
//   classifyOctFragments → дамп {frames:[{t, c, conf}]} в формате __linev2dump.
// Отклонение от контракта §1 (слот браузера): декодер ffmpeg вместо WebAudio —
// указано в отчёте. usage: npx tsx bench-dump.mjs <pcm> <out.json> [endSecCap]
import { readFileSync, writeFileSync } from 'node:fs'
import { detectFrameMidi, stabilizeFrames } from '../../src/sandbox702/upcoming-notes.ts'
import { classifyOctFragments } from '../../src/components/pitchviz/oct-fragment-classifier.ts'

const [pcmPath, outPath] = process.argv.slice(2)
if (!pcmPath || !outPath) {
  console.error('usage: npx tsx bench-dump.mjs <pcm-f32le-48k-mono> <out.json>')
  process.exit(2)
}

const SR = 48000
const FRAME = 2048
const HOP = 1024

const buf = readFileSync(pcmPath)
const pcm = new Float32Array(buf.buffer, buf.byteOffset, Math.floor(buf.byteLength / 4))

// 1) сырые кадры: тот же детектор, то же окно/hop, что в analyzeVocalsFrames.
const raw = []
for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
  const frame = pcm.subarray(off, off + FRAME)
  const r = detectFrameMidi(frame, SR)
  raw.push({
    timeSec: (off + FRAME / 2) / SR,
    midi: r.midi,
    midiF: r.midiF,
    rms: r.rms ?? 0,
    depth: r.depth,
    amb: r.amb,
  })
}

// 2) та же стабилизация, что в a8-raw-source (медиана ±2, дыры ≤2 кадров).
const stab = stabilizeFrames(raw)

// 3) тот же октавный классификатор (W13/G4/Lmax8, dtSec по факту, gliss 0.5).
const dts = []
for (let i = 1; i < stab.length; i += 1) {
  const dt = stab[i].timeSec - stab[i - 1].timeSec
  if (dt > 0) {dts.push(dt)}
}
dts.sort((a, b) => a - b)
const dtSec = dts.length > 0 ? dts[Math.floor(dts.length / 2)] : 1024 / 44100
const classified = classifyOctFragments(stab, { W: 13, G: 4, Lmax: 8, dtSec, glissMinStPerSec: 0.5 })

// 4) дамп в формате __linev2dump: {t, c, conf}; c = (midiF ?? midi) × 100 —
//    с тем же производственным нюансом: midiF не следует за фолдами классификатора.
const frames = classified.rows.map((r) => ({
  t: +r.timeSec.toFixed(4),
  c: r.midi === null ? null : +((r.midiF ?? r.midi) * 100).toFixed(2),
  conf: r.midi === null ? 0 : +Math.max(0.05, Math.min(1, 1 - r.depth)).toFixed(3),
}))

writeFileSync(outPath, JSON.stringify({ frames }))
const voiced = frames.filter((f) => f.c !== null).length
console.log(JSON.stringify({
  out: outPath,
  frames: frames.length,
  voiced,
  voicedShare: +(voiced / Math.max(1, frames.length)).toFixed(3),
  stepMs: +(1000 / (frames.length / Math.max(1, (frames[frames.length - 1] || { t: 1 }).t))).toFixed(2),
  octFixes: classified.folds ?? 0,
}))
