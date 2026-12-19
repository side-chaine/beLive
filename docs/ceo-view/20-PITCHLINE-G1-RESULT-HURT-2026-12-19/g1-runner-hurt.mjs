#!/usr/bin/env node
/*
 * 006 · G1-RUNNER-HURT · Johnny Cash — Hurt · Tier A parity smoke (G1) · EXECUTABLE
 *
 * ЗАПУСК: node g1prep/g1-runner-hurt.mjs --go   (ТОЛЬКО после отдельного OWNER GO)
 * Без --go runner печатает STOP и завершается (2), ничего не считает.
 *
 * Scope (CEO пакет 19, CONDITIONAL GO; OWNER GO REQUIRED): Hurt · Tier A · G1 parity smoke ONLY.
 * Вне scope: Levitating / Back To Black / Creep / ISKALA / Hallelujah; EXP-01R/01b/01c/02R/03R;
 *            любые изменения кода/F1/R2/параметров; D0/C1; A corpus и held-out.
 *
 * Runner — standalone Node ESM; НЕ импортирует product-код; читает только закреплённые пути
 * (PCM файл, F1 dump, base.mjs, snapshot MANIFEST), вызывает base.mjs (detectFrameMidi / stabilizeFrames /
 * analyzeOptionsKey) и пишет G1 RESULT (JSON + MD) в g1prep/.
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '../../../../..')
const OBS = path.join(ROOT, 'team-m/reports/observations/newtracks-2026-12-18')
const DATE = new Date().toISOString().slice(0, 10)

const FRAME = 2048
const HOP = 1024
const SR = 48000

/* ── pinned inputs (preregistration; любое расхождение = STOP) ─────────────────────────── */
const EXP = {
  pcm: {
    rel: 'pcm-tier-a/hurt_left48.f32',
    sha256: '5ae0aced48b8f006edc2b80c30cd107f1f626d2f4b957c81f51eeefaaaebcf26',
    bytes: 41578784,
    samples: 10394696,
    sampleRate: 48000,
    channels: 1,
    format: 'f32le raw (no header)',
    channel: 'LEFT',
  },
  dump: {
    rel: 'raw/f1-contour-JohnnyCash-Hurt.json',
    sha256: '849644abbdd07cc714a78ad63e686afa758acb92174d50e08f28b6a4c40522fc',
  },
  base: {
    rel: 'team-m/reports/upper-fix-2026-12-17/scratch/build/base.mjs',
    sha256: '5dcb1fe6ba236ef55093aaacee7d46e263382b6dcb0b79bdefa616d94138710b',
  },
  snapshotManifest: {
    rel: 'team-m/reports/quality-gate/octave-jumps-2026-12-18/CEO-F1-SNAPSHOT-2026-12-18-R2/MANIFEST.json',
    sha256: 'd5fbc0c67f618e8a5f33b5ed7994724aa995e554685b06af384cf61f95244066',
  },
  head: 'b3d125d86dcc770d276d03f6d5ba57a1dedd4ad7',
  branch: 'pitch-solutions-2026-12-10',
  algorithmVersion: 'f1-v2-2026-12-11-ab',
  optionsKey: '48000|2048|1024|off|harm1|res0|off|dbg0|0.15|0.012|0.8|0.1|0.1|70|2|4|0.07|oct0|sub0|leg0|dip0|spk0',
  options22Values: ['48000', '2048', '1024', 'off', 'harm1', 'res0', 'off', 'dbg0', '0.15', '0.012', '0.8', '0.1', '0.1', '70', '2', '4', '0.07', 'oct0', 'sub0', 'leg0', 'dip0', 'spk0'],
  expected: {
    frames: 10150,
    pointVoiced: 4415,
    frameVoiced: 4986,
    segments: 218,
    notes: 151,
    gapfillStabilized: { total: 70, unvoiced: 69, voiced: 1 },
    nullMidiNonnullMidiF: 0,
    centsTol: 1e-3,
  },
  chrome: '160.0.8195.19 (HeadlessChrome/160.0.0.0, X11 Linux x86_64)',
}

/* 22 фактических значения опций (порядок = порядок полей optionsKey) */
const OPTIONS22 = [
  ['sampleRate', 48000],
  ['frameSize', 2048],
  ['hopSize', 1024],
  ['octMode', 'off'],
  ['preferHarmonicOctave', true],
  ['residueMode', 'legacy'],
  ['octProvenMode', 'off'],
  ['octDebug', false],
  ['octMargin', 0.15],
  ['minRms', 0.012],
  ['maxDepth', 0.8],
  ['tolerance', 0.1],
  ['minLenSec', 0.1],
  ['hystCents', 70],
  ['confirmFrames', 2],
  ['bridgeFrames', 4],
  ['displayMinLenSec', 0.07],
  ['octaveEvidence', false],
  ['subharmonicLift', false],
  ['legacySegmentation', false],
  ['octaveDipLift', false],
  ['keepSpikes', false],
]
const OPTIONS = Object.fromEntries(OPTIONS22)

/* ── helpers ─────────────────────────────────────────────────────────────────────────── */
function sha256File(p) {
  const h = crypto.createHash('sha256')
  h.update(fs.readFileSync(p))
  return h.digest('hex')
}

function median(values) {
  const s = values.slice().sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  if (s.length % 2 === 1) return s[mid] ?? 0
  return ((s[mid - 1] ?? 0) + (s[mid] ?? 0)) / 2
}

function f1Params(sampleRateHz, hopSamples) {
  const hopMs = (hopSamples / sampleRateHz) * 1000
  return {
    sampleRateHz,
    hopSamples,
    confFloor: 0.12,
    lineConfFloor: 0.5,
    jumpCents: 300,
    confirmFrames: 2,
    gapBreakMs: hopMs * 1.5,
    minNoteMs: hopMs * 6,
    windowMs: hopMs * 7,
    depthScale: 1,
    transitionMs: 0,
  }
}

function paramsEqual(a, b) {
  if (!a || typeof a !== 'object') return false
  const ka = Object.keys(a).sort()
  const kb = Object.keys(b).sort()
  if (ka.length !== kb.length || ka.some((k, i) => k !== kb[i])) return false
  for (const k of kb) {
    const x = a[k]
    const y = b[k]
    if (typeof y === 'number') {
      if (typeof x !== 'number' || !Number.isFinite(x) || Math.abs(x - y) > 1e-9) return false
    } else if (x !== y) {
      return false
    }
  }
  return true
}

/* ── buildContour port (только для counts segments/notes; boundaries/times/pitch identity не заявляются) ── */
function confirmsJump(points, voicedIndices, position, params) {
  const needed = params.confirmFrames - 1
  if (needed <= 0) return true
  const firstIndex = voicedIndices[position]
  if (firstIndex === undefined) return false
  const firstCents = points[firstIndex] ? points[firstIndex].cents : null
  if (firstCents === null || firstCents === undefined) return false
  const maxGapSec = params.gapBreakMs / 1000
  let previousIndex = firstIndex
  let confirmed = 0
  for (let i = position + 1; i < voicedIndices.length && confirmed < needed; i += 1) {
    const index = voicedIndices[i]
    if (index === undefined) break
    const point = points[index]
    const previous = points[previousIndex]
    if (point === undefined || previous === undefined || point.cents === null) break
    if (point.tSec - previous.tSec > maxGapSec) return false
    if (Math.abs(point.cents - firstCents) >= params.jumpCents) return false
    confirmed += 1
    previousIndex = index
  }
  return confirmed === needed
}

function buildContourPort(points, params) {
  if (points.length === 0) return { points, segments: [], notes: [] }
  const voicedIndices = []
  for (let i = 0; i < points.length; i += 1) {
    if (points[i].voiced) voicedIndices.push(i)
  }
  if (voicedIndices.length === 0) return { points, segments: [], notes: [] }

  const maxGapSec = params.gapBreakMs / 1000
  const segments = []
  let runStart = voicedIndices[0] ?? 0
  let lastVoiced = runStart
  let anchorCents = points[runStart]?.cents ?? 0

  const closeRun = (pointIndexEndExclusive) => {
    if (pointIndexEndExclusive > runStart) {
      segments.push({ pointIndexStart: runStart, pointIndexEndExclusive })
    }
  }

  for (let pos = 1; pos < voicedIndices.length; pos += 1) {
    const index = voicedIndices[pos] ?? 0
    const point = points[index]
    const previous = points[lastVoiced]
    if (point === undefined || previous === undefined || point.cents === null) continue

    if (point.tSec - previous.tSec > maxGapSec) {
      closeRun(lastVoiced + 1)
      runStart = index
      lastVoiced = index
      anchorCents = point.cents
      continue
    }

    const isJump = Math.abs(point.cents - anchorCents) >= params.jumpCents
    if (isJump && confirmsJump(points, voicedIndices, pos, params)) {
      closeRun(index)
      runStart = index
      lastVoiced = index
      anchorCents = point.cents
      continue
    }

    lastVoiced = index
    if (!isJump) anchorCents = point.cents
  }
  closeRun(lastVoiced + 1)

  const hopSec = params.hopSamples / params.sampleRateHz
  const notes = []
  for (const segment of segments) {
    const tStartSec = points[segment.pointIndexStart]?.tSec ?? 0
    const next = points[segment.pointIndexEndExclusive]
    let tEndSec
    if (next !== undefined) tEndSec = next.tSec
    else {
      const last = points[segment.pointIndexEndExclusive - 1]
      tEndSec = last === undefined ? 0 : last.tSec + hopSec
    }
    const durationMs = (tEndSec - tStartSec) * 1000
    if (durationMs + 1e-9 < params.minNoteMs) continue

    const cs = []
    for (let i = segment.pointIndexStart; i < segment.pointIndexEndExclusive; i += 1) {
      const p = points[i]
      if (p !== undefined && p.voiced && p.cents !== null) cs.push(p.cents)
    }
    if (cs.length === 0) continue
    const pitchCents = median(cs)
    notes.push({
      noteId: 'n' + String(segment.pointIndexStart).padStart(6, '0'),
      tStartSec,
      tEndSec,
      pointIndexStart: segment.pointIndexStart,
      pointIndexEndExclusive: segment.pointIndexEndExclusive,
      pitchCents,
      targetMidi: Math.min(127, Math.max(0, Math.round(pitchCents / 100))),
    })
  }
  return { points, segments, notes }
}

/* ── STOP-ошибка ───────────────────────────────────────────────────────────────────────── */
function stopThrow(code, message) {
  const e = new Error(message)
  e.stopCode = code
  throw e
}

/* ── RESULT (заполняется по ходу; пишется всегда при --go) ─────────────────────────────── */
const result = {
  schema: 'g1-result-hurt-v1',
  id: 'G1-RESULT-Hurt-' + DATE,
  status: 'INIT',
  verdict: null,
  stop_condition: null,
  stop_reason: null,
  findings: [],
  identity: {},
  pcm: {},
  decoder: {
    chrome: EXP.chrome,
    provenance: 'Tier A PCM: decodeVocals Chrome 160.0.8195.19 → getChannelData(0) (OfflineAudioContext(1,1,48000), AudioBuffer numberOfChannels=2, LEFT), файл pcm-tier-a/hurt_left48.f32; повторное декодирование MP3 не выполняется.',
  },
  algorithm: {},
  options: {},
  params: {},
  counts: {},
  midi: {},
  timing: {},
  pitch: {},
  invalid_data: {},
  tier_b: { status: 'NOT_RUN', note: 'Tier B (CROSS_DECODER) в этот прогон не входит и в вердикт Tier A не входит' },
  runtime: {},
  provenance: {},
}

/* ── main ──────────────────────────────────────────────────────────────────────────────── */
async function main() {
  if (!process.argv.includes('--go')) {
    console.error('STOP: G1 parity smoke Hurt требует отдельного OWNER GO. Запуск: node g1prep/g1-runner-hurt.mjs --go (после OWNER GO). Ничего не запущено.')
    process.exit(2)
  }

  result.runtime = {
    node: process.version,
    platform: process.platform,
    arch: process.arch,
    endianness: os.endianness(),
    timestamp: new Date().toISOString(),
  }

  /* ============ A. FREEZE-CHECK (до всего) ============ */

  const snapPath = path.join(ROOT, EXP.snapshotManifest.rel)
  if (!fs.existsSync(snapPath)) stopThrow(11, 'Tier A недоступен: snapshot MANIFEST не найден: ' + EXP.snapshotManifest.rel)
  const snapSha = sha256File(snapPath)
  if (snapSha !== EXP.snapshotManifest.sha256) stopThrow(2, `snapshot MANIFEST sha mismatch: ${snapSha}`)

  const basePath = path.join(ROOT, EXP.base.rel)
  if (!fs.existsSync(basePath)) stopThrow(11, 'Tier A недоступен: base.mjs не найден: ' + EXP.base.rel)
  const baseSha = sha256File(basePath)
  if (baseSha !== EXP.base.sha256) stopThrow(2, `base.mjs sha mismatch: ${baseSha}`)

  let head = ''
  let branch = ''
  try {
    head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim()
    branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim()
  } catch (e) {
    stopThrow(2, 'git rev-parse failed: ' + String(e && e.message))
  }
  if (head !== EXP.head) stopThrow(2, `HEAD mismatch: ${head} != ${EXP.head}`)
  if (branch !== EXP.branch) stopThrow(2, `branch mismatch: ${branch} != ${EXP.branch}`)

  result.identity = {
    commit: head,
    branch,
    HEAD: head,
    snapshot: { path: EXP.snapshotManifest.rel, sha256: snapSha },
  }

  const dumpPath = path.join(OBS, EXP.dump.rel)
  if (!fs.existsSync(dumpPath)) stopThrow(11, 'Tier A недоступен: F1 dump не найден: ' + EXP.dump.rel)
  const dumpSha = sha256File(dumpPath)
  if (dumpSha !== EXP.dump.sha256) stopThrow(2, `F1 dump sha mismatch: ${dumpSha}`)
  const parsed = JSON.parse(fs.readFileSync(dumpPath, 'utf8'))
  const dv = parsed && parsed.value ? parsed.value : parsed
  const dc = dv && dv.contour
  if (!dc || !Array.isArray(dc.points) || !Array.isArray(dc.segments) || !Array.isArray(dc.notes)) {
    stopThrow(11, 'dump contour missing (Tier A unavailable)')
  }
  if (dv.algorithmVersion !== EXP.algorithmVersion) stopThrow(2, `algorithmVersion mismatch: ${dv.algorithmVersion}`)
  if (dv.optionsKey !== EXP.optionsKey) stopThrow(2, 'optionsKey mismatch')
  const keyParts = String(dv.optionsKey).split('|')
  if (keyParts.length !== 22 || keyParts.some((v, i) => v !== EXP.options22Values[i])) {
    stopThrow(2, 'options 22 fields mismatch')
  }

  const PARAMS = f1Params(SR, HOP)
  if (!paramsEqual(dv.params, PARAMS)) {
    stopThrow(2, 'f1Params mismatch: dump=' + JSON.stringify(dv.params))
  }
  if (
    !dv.identity ||
    dv.identity.sampleRateHz !== SR ||
    dv.identity.hopSamples !== HOP ||
    dv.identity.frameSize !== FRAME
  ) {
    stopThrow(2, 'identity (sampleRateHz/hopSamples/frameSize) mismatch')
  }

  const base = await import(pathToFileURL(basePath).href)
  for (const fn of ['detectFrameMidi', 'stabilizeFrames', 'analyzeOptionsKey']) {
    if (typeof base[fn] !== 'function') stopThrow(11, 'base.mjs export missing: ' + fn)
  }
  const keyFromOptions = base.analyzeOptionsKey(OPTIONS)
  if (keyFromOptions !== EXP.optionsKey) {
    stopThrow(2, 'analyzeOptionsKey(OPTIONS) mismatch: ' + keyFromOptions)
  }

  /* ============ B. PCM проверка до детектирования ============ */

  const pcmPath = path.join(OBS, EXP.pcm.rel)
  if (!fs.existsSync(pcmPath)) stopThrow(11, 'Tier A недоступен: PCM не найден: ' + EXP.pcm.rel)
  const pst = fs.statSync(pcmPath)
  if (os.endianness() !== 'LE') stopThrow(1, 'host is not little-endian: ' + os.endianness())
  if (pst.size !== EXP.pcm.bytes) stopThrow(1, `PCM size mismatch: ${pst.size} != ${EXP.pcm.bytes}`)
  const pcmSha = sha256File(pcmPath)
  if (pcmSha !== EXP.pcm.sha256) stopThrow(1, `PCM sha mismatch: ${pcmSha}`)
  const buf = fs.readFileSync(pcmPath)
  if (buf.length % 4 !== 0) stopThrow(1, 'PCM length is not multiple of 4')
  const samples = buf.length / 4
  if (samples !== EXP.pcm.samples) stopThrow(1, `PCM samples mismatch: ${samples} != ${EXP.pcm.samples}`)

  result.pcm = {
    path: EXP.pcm.rel,
    sha256: pcmSha,
    bytes: pst.size,
    samples,
    format: EXP.pcm.format,
    channel: EXP.pcm.channel,
    sampleRate: SR,
    endianness: os.endianness(),
  }
  result.algorithm = { basePath: EXP.base.rel, baseSha256: baseSha, algorithmVersion: dv.algorithmVersion }
  result.options = {
    optionsKey: dv.optionsKey,
    options22: OPTIONS22.map(([field, value], i) => ({ idx: i + 1, field, value })),
  }
  result.params = PARAMS
  result.provenance = {
    pcm_sha256: pcmSha,
    dump_sha256: dumpSha,
    base_sha256: baseSha,
    snapshot_manifest_sha256: snapSha,
    note: 'SHA отчётов G1-RESULT (.json/.md) фиксируются в 006-отчёте/outbox (self-referential поле в JSON не включается)',
  }

  /* ============ C/D. Детектирование, кадры, voiced, MIDI-счётчики ============ */

  const pcm = new Float32Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength))
  const rawRows = []
  for (let off = 0; off + FRAME <= samples; off += HOP) {
    const r = base.detectFrameMidi(pcm.subarray(off, off + FRAME), SR, OPTIONS)
    rawRows.push({
      timeSec: (off + HOP) / SR,
      midi: r.midi,
      midiF: r.midiF,
      rms: r.rms,
      depth: r.depth,
      amb: r.amb,
      octFlag: r.octFlag,
    })
  }
  result.counts = { frames: rawRows.length }
  if (rawRows.length !== EXP.expected.frames) {
    stopThrow(3, `frames=${rawRows.length} != ${EXP.expected.frames}`)
  }

  const invalidDepth = rawRows.filter((r) => typeof r.depth !== 'number' || !Number.isFinite(r.depth)).length
  result.invalid_data = { invalid_depth_count: invalidDepth, allowed_substitution: 'none (никакой авто-подстановки)' }
  if (invalidDepth !== 0) stopThrow(6, `invalid depth count=${invalidDepth}`)

  const rawNullMidiF = rawRows.filter((r) => r.midi == null && r.midiF != null).length
  const rawGapfill = rawRows.filter((r) => r.midi != null && r.midiF == null).length
  if (rawNullMidiF !== 0) stopThrow(7, `midi==null && midiF!=null (raw) = ${rawNullMidiF} != 0`)

  const st = base.stabilizeFrames(
    rawRows.map((r) => ({ ...r })),
    { octaveDipLift: false },
  )
  if (!Array.isArray(st) || st.length !== rawRows.length) {
    stopThrow(3, `stabilized length mismatch: ${st && st.length}`)
  }

  const stabNullMidiF = st.filter((r) => r.midi == null && r.midiF != null).length
  if (stabNullMidiF !== 0) stopThrow(7, `midi==null && midiF!=null (stabilized) = ${stabNullMidiF} != 0`)

  const frameVoiced = st.filter((r) => r.midi != null).length
  result.counts.frame_voiced = frameVoiced
  if (frameVoiced !== EXP.expected.frameVoiced) {
    stopThrow(5, `frame.voiced=${frameVoiced} != ${EXP.expected.frameVoiced}`)
  }

  /* F1 точки: cents=(midiF ?? midi)*100; conf=voiced?clamp(1-depth,0.05,1):0; tContent=round(timeSec*SR) */
  const f1frames = st.map((r) => {
    const voiced = r.midi != null
    const cents = voiced ? (r.midiF ?? r.midi) * 100 : null
    const conf = voiced ? Math.max(0.05, Math.min(1, 1 - r.depth)) : 0
    return { tContent: Math.round(r.timeSec * SR), f0Cents: cents, conf }
  })

  const points = f1frames.map((f) => ({
    tSec: f.tContent / PARAMS.sampleRateHz,
    cents: f.f0Cents,
    conf: f.conf,
    voiced: f.f0Cents !== null && f.conf >= PARAMS.lineConfFloor,
  }))

  const pointVoiced = points.filter((p) => p.voiced).length
  result.counts.point_voiced = pointVoiced
  if (pointVoiced !== EXP.expected.pointVoiced) {
    stopThrow(4, `point.voiced=${pointVoiced} != ${EXP.expected.pointVoiced}`)
  }

  /* gap-fill: midi != null && midiF == null — raw и stabilized раздельными счётчиками */
  const stabGapIdx = []
  st.forEach((r, i) => {
    if (r.midi != null && r.midiF == null) stabGapIdx.push(i)
  })
  const stabGapVoiced = stabGapIdx.filter((i) => points[i].voiced).length
  const stabGapfill = { total: stabGapIdx.length, unvoiced: stabGapIdx.length - stabGapVoiced, voiced: stabGapVoiced }
  result.midi = {
    midi_null_midiF_not_null: { raw: rawNullMidiF, stabilized: stabNullMidiF },
    gapfill_midi_not_null_midiF_null: { raw: rawGapfill, stabilized: stabGapfill },
    expected: { gapfill_stabilized: EXP.expected.gapfillStabilized },
  }
  const gapOk =
    stabGapfill.total === EXP.expected.gapfillStabilized.total &&
    stabGapfill.unvoiced === EXP.expected.gapfillStabilized.unvoiced &&
    stabGapfill.voiced === EXP.expected.gapfillStabilized.voiced
  if (!gapOk) {
    result.findings.push({
      check: 'C_gapfill_stabilized',
      message: `gap-fill stabilized != expected: ${JSON.stringify(stabGapfill)}`,
    })
  }

  /* ============ D. Время и pitch (по индексу, не nearest) ============ */

  let tMismatch = 0
  const tMismatchIdx = []
  for (let i = 0; i < points.length; i += 1) {
    const expectedT = (i * HOP + HOP) / SR
    if (Math.abs(points[i].tSec - expectedT) > 1e-12) {
      tMismatch += 1
      if (tMismatchIdx.length < 50) tMismatchIdx.push(i)
    }
  }
  result.timing = {
    expected_grid: 'tSec = (off + 1024) / 48000, off = i * 1024 (сравнение по индексу)',
    tsec_mismatch_count: tMismatch,
    tsec_mismatch_indices_first50: tMismatchIdx,
  }
  if (tMismatch !== 0) stopThrow(8, `tSec grid mismatches: ${tMismatch}`)

  const dpts = dc.points
  if (dpts.length !== points.length) {
    stopThrow(3, `dump points=${dpts.length} != computed=${points.length}`)
  }

  let nullMismatch = 0
  let voicedMismatch = 0
  const diffs = []
  const mismatchIdx = []
  for (let i = 0; i < points.length; i += 1) {
    const dCents = dpts[i] && dpts[i].cents !== undefined ? dpts[i].cents : null
    const oCents = points[i].cents
    if ((dCents === null) !== (oCents === null)) {
      nullMismatch += 1
      if (mismatchIdx.length < 200) mismatchIdx.push(i)
    } else if (dCents !== null && oCents !== null) {
      const d = Math.abs(oCents - dCents)
      diffs.push(d)
      if (d > EXP.expected.centsTol) {
        if (mismatchIdx.length < 200) mismatchIdx.push(i)
      }
    }
    if (Boolean(dpts[i] && dpts[i].voiced) !== Boolean(points[i].voiced)) voicedMismatch += 1
  }

  const maxAbs = diffs.length ? diffs.reduce((a, b) => (b > a ? b : a), 0) : 0
  const meanAbs = diffs.length ? diffs.reduce((a, b) => a + b, 0) / diffs.length : 0
  const sortedDiffs = diffs.slice().sort((a, b) => a - b)
  const p95 = sortedDiffs.length
    ? sortedDiffs[Math.min(sortedDiffs.length - 1, Math.floor(0.95 * (sortedDiffs.length - 1)))]
    : 0
  const mismatchCount = diffs.filter((d) => d > EXP.expected.centsTol).length + nullMismatch

  result.pitch = {
    tol_cents: EXP.expected.centsTol,
    compared_points: diffs.length,
    max_abs_delta_cents: maxAbs,
    mean_abs_delta_cents: meanAbs,
    p95_abs_delta_cents: p95,
    mismatch_count: mismatchCount,
    mismatch_indices_first200: mismatchIdx,
    null_cents_mismatch_count: nullMismatch,
    voiced_mismatch_count: voicedMismatch,
  }
  if (nullMismatch !== 0 || maxAbs > EXP.expected.centsTol) {
    stopThrow(9, `pitch mismatch: nullMismatch=${nullMismatch} max|Δcents|=${maxAbs}`)
  }
  if (voicedMismatch !== 0) {
    result.findings.push({ check: 'D_voiced_equality', message: `voiced mismatch count=${voicedMismatch}` })
  }

  /* ============ E. Segments / notes — ТОЛЬКО counts (границы/времена/pitch identity НЕ проверяются) ============ */

  const contour = buildContourPort(points, PARAMS)
  result.counts.segments = contour.segments.length
  result.counts.notes = contour.notes.length
  if (contour.segments.length !== EXP.expected.segments) {
    stopThrow(10, `segments=${contour.segments.length} != ${EXP.expected.segments}`)
  }
  if (contour.notes.length !== EXP.expected.notes) {
    stopThrow(10, `notes=${contour.notes.length} != ${EXP.expected.notes}`)
  }

  result.status = 'DONE'
  result.verdict = result.findings.length === 0 ? 'PASS' : 'FAIL'
}

/* ── RESULT writers ────────────────────────────────────────────────────────────────────── */
function mdReport(res) {
  const L = []
  L.push(`# G1-RESULT · Johnny Cash — Hurt · Tier A parity smoke (G1) · ${DATE}`)
  L.push('')
  L.push(`**verdict:** \`${res.verdict}\`${res.stop_condition !== null ? ` · **STOP ${res.stop_condition}**` : ''}${res.stop_reason ? ` — ${res.stop_reason}` : ''}`)
  L.push('')
  L.push('## identity')
  L.push('```json')
  L.push(JSON.stringify(res.identity, null, 1))
  L.push('```')
  L.push('## PCM')
  L.push('```json')
  L.push(JSON.stringify(res.pcm, null, 1))
  L.push('```')
  L.push('## decoder')
  L.push('```json')
  L.push(JSON.stringify(res.decoder, null, 1))
  L.push('```')
  L.push('## algorithm')
  L.push('```json')
  L.push(JSON.stringify(res.algorithm, null, 1))
  L.push('```')
  L.push('## options')
  L.push('`' + (res.options.optionsKey || '') + '`')
  L.push('```json')
  L.push(JSON.stringify(res.options.options22 || [], null, 1))
  L.push('```')
  L.push('## params')
  L.push('```json')
  L.push(JSON.stringify(res.params, null, 1))
  L.push('```')
  L.push('## counts')
  L.push('```json')
  L.push(JSON.stringify(res.counts, null, 1))
  L.push('```')
  L.push('## MIDI')
  L.push('```json')
  L.push(JSON.stringify(res.midi, null, 1))
  L.push('```')
  L.push('## timing')
  L.push('```json')
  L.push(JSON.stringify(res.timing, null, 1))
  L.push('```')
  L.push('## pitch')
  L.push('```json')
  L.push(JSON.stringify(res.pitch, null, 1))
  L.push('```')
  L.push('## invalid_data')
  L.push('```json')
  L.push(JSON.stringify(res.invalid_data, null, 1))
  L.push('```')
  L.push('## tier_b')
  L.push('```json')
  L.push(JSON.stringify(res.tier_b, null, 1))
  L.push('```')
  L.push('## runtime')
  L.push('```json')
  L.push(JSON.stringify(res.runtime, null, 1))
  L.push('```')
  L.push('## provenance')
  L.push('```json')
  L.push(JSON.stringify(res.provenance, null, 1))
  L.push('```')
  L.push('## findings')
  L.push('```json')
  L.push(JSON.stringify(res.findings, null, 1))
  L.push('```')
  L.push('')
  L.push('*006 · G1 runner · Hurt · Tier A · только counts segments/notes; границы/времена/pitch identity не проверяются и не заявляются.*')
  return L.join('\n') + '\n'
}

function finish() {
  result.finished_at = new Date().toISOString()
  const jp = path.join(HERE, `G1-RESULT-Hurt-${DATE}.json`)
  const mp = path.join(HERE, `G1-RESULT-Hurt-${DATE}.md`)
  fs.writeFileSync(jp, JSON.stringify(result, null, 1) + '\n')
  const jsonSha = sha256File(jp)
  fs.writeFileSync(mp, mdReport(result) + `\n<!-- json_sha256:${jsonSha} -->\n`)
  console.log(`G1-RESULT Hurt: verdict=${result.verdict}${result.stop_condition !== null ? ' STOP ' + result.stop_condition : ''} → ${path.basename(jp)} (${jsonSha.slice(0, 16)}…) / ${path.basename(mp)}`)
  process.exitCode = result.verdict === 'PASS' ? 0 : 1
}

main()
  .then(() => finish())
  .catch((err) => {
    const code = err && err.stopCode !== undefined ? err.stopCode : 'ERR'
    result.stop_condition = code
    result.stop_reason = String((err && err.message) || err)
    result.verdict = code === 11 ? 'NOT_VERIFIABLE' : 'FAIL'
    result.status = 'STOP'
    result.findings.push({ check: 'STOP', code, message: result.stop_reason })
    finish()
  })
