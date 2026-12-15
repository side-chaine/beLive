// voiced = (rms > 0.005) && (rho > 0.5) по сырому PCM, ДО слоя и вердикта.
// rho = max нормированной автокорреляции r(tau)=sum x[i]x[i+tau] / sum x[i]^2
// по tau в [sr/1000, sr/65]; x = frame - mean, окно Ханна. Расчёт через FFT (линейная ACF).
import fs from 'node:fs'
import path from 'node:path'
import { hitTrack, type HitParams, type HitSample } from '/home/nikit/projects/beLive/src/sandbox702/pitch/hit-signal'
import type { Frame } from '/home/nikit/projects/beLive/src/components/pitchviz/contract'

const ROOT = '/home/nikit/projects/beLive'
const DIR = path.join(ROOT, 'team-m/zones/pitch/measure-2026-12-03/dumps-layer')
const SR = 48000, N = 2048, HOP = 1024, NFFT = 4096
const RMS_FLOOR = 0.005
const RHO_MIN = Number(process.env.RHO_MIN ?? 0.5)

const P: HitParams = {
  hopSamples: HOP, sampleRateHz: SR, confFloor: 0.12,
  zoneInCents: 35.8, zoneOutCents: 50,
  windowFrames: 7, confirmFrames: 2, maxGapFrames: 1,
  depthMax: 0.5, octaveCents: 600,
}

// ---------- FFT radix-2 ----------
function fft(re: Float64Array, im: Float64Array, inverse = false): void {
  const n = re.length
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      let t = re[i]!; re[i] = re[j]!; re[j] = t
      t = im[i]!; im[i] = im[j]!; im[j] = t
    }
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
        ci = cr * wi + ci * wr
        cr = ncr
      }
    }
  }
  if (inverse) { for (let i = 0; i < n; i += 1) { re[i] = re[i]! / n; im[i] = im[i]! / n } }
}

const HANN = new Float64Array(N)
for (let i = 0; i < N; i += 1) HANN[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (N - 1))

const TAU_MIN = Math.max(2, Math.floor(SR / 1000))   // 48
const TAU_MAX = Math.ceil(SR / 65)                    // 739

const re = new Float64Array(NFFT)
const im = new Float64Array(NFFT)

/** rho кадра: max нормированной ACF по tau ∈ [48, 739]. */
function rhoOf(frame: Float32Array): number {
  let mean = 0
  for (let i = 0; i < N; i += 1) mean += frame[i]!
  mean /= N
  let e0 = 0
  for (let i = 0; i < N; i += 1) {
    const v = (frame[i]! - mean) * HANN[i]!
    re[i] = v; im[i] = 0
    e0 += v * v
  }
  for (let i = N; i < NFFT; i += 1) { re[i] = 0; im[i] = 0 }
  if (!(e0 > 1e-12)) return 0
  fft(re, im, false)
  for (let i = 0; i < NFFT; i += 1) {
    const p = re[i]! * re[i]! + im[i]! * im[i]!
    re[i] = p; im[i] = 0
  }
  fft(re, im, true)
  let best = -Infinity
  for (let tau = TAU_MIN; tau <= TAU_MAX; tau += 1) {
    const v = re[tau]! / e0
    if (v > best) best = v
  }
  return best
}

function rmsOf(frame: Float32Array): number {
  let s = 0
  for (let i = 0; i < N; i += 1) s += frame[i]! * frame[i]!
  return Math.sqrt(s / N)
}

function loadPcm(slug: string): Float32Array {
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  return new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
}

function toSamples(rows: any[]): HitSample[] {
  return rows.map((r) => {
    const cents = r.midiF !== null ? r.midiF * 100 : (r.midi !== null ? r.midi * 100 : null)
    const conf = r.midi !== null ? Math.max(0.05, Math.min(1, 1 - r.depth)) : 0
    return {
      frame: {
        tContent: r.t, f0Cents: cents,
        source: cents === null ? 'none' : 'ref',
        unconfirmed: false, conf, depth: r.depth, rms: r.rms,
        octUp: false, kStar: null, vetoReason: null, creak: false, residue: false,
      } as Frame,
      targetCents: r.refCents,
    }
  })
}

const out: string[] = []
out.push('slug,voicedFrames,voicedShare,judgedLayerOn,voiced_and_judged,judged_not_voiced,judged_not_voiced_share,voiced_not_judged,rho_p50_voiced,rho_p10_all')
for (const slug of process.argv.slice(2)) {
  const pcm = loadPcm(slug)
  const rows: any[] = fs.readFileSync(path.join(DIR, slug + '.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l))
  const nFrames = Math.floor((pcm.length - N) / HOP) + 1
  if (nFrames !== rows.length) throw new Error(`${slug}: кадров ${nFrames}, строк ${rows.length}`)
  const v: boolean[] = new Array(nFrames)
  const rhos: number[] = new Array(nFrames)
  let voiced = 0
  for (let i = 0; i < nFrames; i += 1) {
    const o = i * HOP
    const fr = pcm.subarray(o, o + N)
    const rho = rhoOf(fr)
    rhos[i] = rho
    const ok = rmsOf(fr) > RMS_FLOOR && rho > RHO_MIN
    v[i] = ok
    if (ok) voiced += 1
  }
  const verdict = hitTrack(toSamples(rows), P)
  let judged = 0, vj = 0, jnv = 0, vnj = 0
  for (let i = 0; i < nFrames; i += 1) {
    const j = verdict[i]!.reason === 'ok'
    if (j) judged += 1
    if (j && v[i]) vj += 1
    if (j && !v[i]) jnv += 1
    if (!j && v[i]) vnj += 1
  }
  const rv = rhos.filter((_, i) => v[i]).sort((a, b) => a - b)
  const ra = [...rhos].sort((a, b) => a - b)
  const q = (a: number[], p: number) => a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))]!.toFixed(4) : 'na'
  const band = ra.filter((x) => x >= 0.45 && x <= 0.55).length
  console.error(`  rho all p10/p50/p90 = ${q(ra,0.1)}/${q(ra,0.5)}/${q(ra,0.9)} · в полосе 0.45..0.55: ${((band/ra.length)*100).toFixed(2)}%`)
  out.push([slug, voiced, ((voiced / nFrames) * 100).toFixed(2), judged, vj, jnv,
    ((jnv / judged) * 100).toFixed(2), vnj, q(rv, 0.5), q(ra, 0.1)].join(','))
  console.error(`${slug}: voiced ${voiced}/${nFrames} (${((voiced / nFrames) * 100).toFixed(2)}%) judged ${judged} j&!v ${jnv} (${((jnv / judged) * 100).toFixed(2)}%) v&!j ${vnj} rho_p50_voiced ${q(rv, 0.5)}`)
}
console.log(out.join('\n'))
