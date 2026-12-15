// Заполнение frame.voiced в dumps-layer/*.jsonl — по сырому PCM, ДО слоя и вердикта.
// Формула канона R3: voiced = (rms > 0.005) && (rho > 0.5),
// rho = max нормированной ACF по tau ∈ [sr/1000, sr/65], окно Ханна, среднее убрано.
// Дописывает в каждую строку: voiced: bool, rho: число (4 знака) — провенанс маски.
import fs from 'node:fs'
import path from 'node:path'

const ROOT = '/home/nikit/projects/beLive'
const DIR = path.join(ROOT, 'team-m/zones/pitch/measure-2026-12-03/dumps-layer')
const SR = 48000, N = 2048, HOP = 1024, NFFT = 4096
const RMS_FLOOR = 0.005
const RHO_MIN = Number(process.env.RHO_MIN ?? 0.5)

function fft(re: Float64Array, im: Float64Array, inverse = false): void {
  const n = re.length
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) { let t = re[i]!; re[i] = re[j]!; re[j] = t; t = im[i]!; im[i] = im[j]!; im[j] = t }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = ((inverse ? 2 : -2) * Math.PI) / len
    const wr = Math.cos(ang), wi = Math.sin(ang)
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0
      for (let k = 0; k < len / 2; k += 1) {
        const ur = re[i + k]!, ui = im[i + k]!
        const vr = re[i + k + len / 2]! * cr - im[i + k + len / 2]! * ci
        const vi = re[i + k + len / 2]! * ci + im[i + k + len / 2]! * cr
        re[i + k] = ur + vr; im[i + k] = ui + vi
        re[i + k + len / 2] = ur - vr; im[i + k + len / 2] = ui - vi
        const ncr = cr * wr - ci * wi
        ci = cr * wi + ci * wr; cr = ncr
      }
    }
  }
  if (inverse) for (let i = 0; i < n; i += 1) { re[i] = re[i]! / n; im[i] = im[i]! / n }
}

const HANN = new Float64Array(N)
for (let i = 0; i < N; i += 1) HANN[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1))
const TAU_MIN = Math.max(2, Math.floor(SR / 1000))
const TAU_MAX = Math.ceil(SR / 65)
const re = new Float64Array(NFFT)
const im = new Float64Array(NFFT)

function rhoOf(frame: Float32Array): number {
  let mean = 0
  for (let i = 0; i < N; i += 1) mean += frame[i]!
  mean /= N
  let e0 = 0
  for (let i = 0; i < N; i += 1) { const v = (frame[i]! - mean) * HANN[i]!; re[i] = v; im[i] = 0; e0 += v * v }
  for (let i = N; i < NFFT; i += 1) { re[i] = 0; im[i] = 0 }
  if (!(e0 > 1e-12)) return 0
  fft(re, im, false)
  for (let i = 0; i < NFFT; i += 1) { const p = re[i]! * re[i]! + im[i]! * im[i]!; re[i] = p; im[i] = 0 }
  fft(re, im, true)
  let best = -Infinity
  for (let tau = TAU_MIN; tau <= TAU_MAX; tau += 1) { const v = re[tau]! / e0; if (v > best) best = v }
  return best
}
const rmsOf = (f: Float32Array): number => {
  let s = 0
  for (let i = 0; i < N; i += 1) s += f[i]! * f[i]!
  return Math.sqrt(s / N)
}
const loadPcm = (slug: string): Float32Array => {
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  return new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
}

let grand = 0
for (const file of fs.readdirSync(DIR).filter((f) => f.endsWith('.jsonl')).sort()) {
  const slug = file.replace(/\.jsonl$/, '')
  const pcm = loadPcm(slug)
  const rows: any[] = fs.readFileSync(path.join(DIR, file), 'utf8').trim().split('\n').map((l) => JSON.parse(l))
  const nFrames = Math.floor((pcm.length - N) / HOP) + 1
  if (nFrames !== rows.length) throw new Error(`${slug}: кадров ${nFrames}, строк ${rows.length}`)
  let voiced = 0
  for (let i = 0; i < nFrames; i += 1) {
    const o = i * HOP
    const fr = pcm.subarray(o, o + N)
    const rho = rhoOf(fr)
    const v = rmsOf(fr) > RMS_FLOOR && rho > RHO_MIN
    rows[i].voiced = v
    rows[i].rho = Math.round(rho * 10000) / 10000
    if (v) voiced += 1
  }
  const tmp = path.join(DIR, file + '.tmp')
  fs.writeFileSync(tmp, rows.map((r) => JSON.stringify(r)).join('\n') + '\n')
  fs.renameSync(tmp, path.join(DIR, file))
  grand += voiced
  console.log(`${slug}: кадров ${nFrames} · voiced ${voiced} (${((voiced / nFrames) * 100).toFixed(2)}%)`)
}
console.log('всего voiced', grand)
