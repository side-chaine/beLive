// Кадровый дамп по стемам: детектор как есть (слой не применяется), референс из PITCH-BENCH/refs.
// Поля: i, t, midi, midiF, cents, rms, depth, amb, octFlag, octProven, refMidi, refCents, delta, conf.
// Приёмка: для BTH должно совпасть с team-m/zones/pitch/gwen3-2026-12-02/data/frames-r2.jsonl.
import fs from 'node:fs'
import path from 'node:path'
import { detectFrameMidi } from '/home/nikit/projects/beLive/src/sandbox702/upcoming-notes'

const ROOT = '/home/nikit/projects/beLive'
const SR = 48000, N = 2048, HOP = 1024

interface RefNote { t0: number; t1: number; midi: number; cents?: number }
interface RefFile { slug: string; notes: RefNote[] }

function loadPcm(slug: string): Float32Array {
  const b = fs.readFileSync(path.join(ROOT, 'team-m/PICHZ-RUN/pcm', slug + '.pcm'))
  return new Float32Array(b.buffer, b.byteOffset, Math.floor(b.byteLength / 4))
}

function refAt(notes: RefNote[], t: number): RefNote | null {
  // Канон BTH-дампа (воспроизведён побайтово): опорная нота = та, что покрывает t + 0.05 с,
  // при наложении выигрывает более поздняя. Проверено: 0 расхождений refMidi на 9191 кадре.
  const tt = t + 0.05
  let lo = 0, hi = notes.length - 1
  let best: RefNote | null = null
  while (lo <= hi) {
    const mid = (lo + hi) >> 1
    const n = notes[mid] as RefNote
    if (tt < n.t0) hi = mid - 1
    else if (tt >= n.t1) lo = mid + 1
    else { best = n; lo = mid + 1 }
  }
  return best
}

function dump(slug: string) {
  const pcm = loadPcm(slug)
  const ref: RefFile = JSON.parse(fs.readFileSync(path.join(ROOT, 'team-m/PITCH-BENCH/refs', slug + '.json'), 'utf8'))
  const notes = ref.notes.slice().sort((a, b) => a.t0 - b.t0)
  const rows: string[] = []
  const gaps: Array<[number, number]> = []
  let gapStart = -1
  const nFrames = Math.floor((pcm.length - N) / HOP) + 1
  for (let i = 0; i < nFrames; i += 1) {
    const o = i * HOP
    const t = (o + N / 2) / SR
    const d = detectFrameMidi(pcm.subarray(o, o + N), SR, { residueMode: 'both' } as never)
    const note = refAt(notes, t)
    const refMidi = note ? note.midi : null
    const refCents = note ? note.midi * 100 + (note.cents ?? 0) : null
    const centsFull = d.midiF !== undefined && d.midiF !== null ? d.midiF * 100 : (d.midi !== null ? d.midi * 100 : null)
    const cents = centsFull
    const delta = centsFull !== null && refCents !== null ? centsFull - refCents : null
    const hasPitch = d.midi !== null
    const conf = hasPitch ? +Math.max(0.05, Math.min(1, 1 - d.depth)).toFixed(3) : 0
    const gapNow = refMidi === null || !hasPitch
    if (gapNow && gapStart < 0) gapStart = i
    if (!gapNow && gapStart >= 0) { gaps.push([gapStart, i - 1]); gapStart = -1 }
    rows.push(JSON.stringify({
      i, t: +t.toFixed(4),
      midi: d.midi,
      midiF: d.midiF ?? null,
      cents: cents === null ? null : +cents.toFixed(2),
      rms: +((d.rms ?? 0)).toFixed(4),
      depth: +d.depth.toFixed(3),
      amb: d.amb ?? 0,
      octFlag: d.octFlag ?? 0,
      octProven: d.octProven === true,
      refMidi, refCents,
      delta,
      conf,
      kStar: null,
    }))
  }
  if (gapStart >= 0) gaps.push([gapStart, nFrames - 1])
  return { slug, nFrames, rows, gaps }
}

const targets = process.argv.slice(2)
const outDir = path.join(ROOT, 'team-m/zones/pitch/measure-2026-12-02/dumps')
fs.mkdirSync(outDir, { recursive: true })
const summary: string[] = ['stem,frames,hasPitch,with_ref,with_delta,delta_null,gamma_oct,gamma_aperiodic,gaps,gap_frames,sec']
for (const slug of targets) {
  const t0 = Date.now()
  const r = dump(slug)
  const fp = path.join(outDir, slug + '.jsonl')
  fs.writeFileSync(fp, r.rows.join('\n'))
  let hasPitch = 0, withRef = 0, withDelta = 0, oct = 0, aper = 0
  for (const line of r.rows) {
    const x = JSON.parse(line)
    if (x.midi !== null) hasPitch += 1
    if (x.refMidi !== null) withRef += 1
    if (x.delta !== null) {
      withDelta += 1
      if (Math.abs(x.delta) >= 600) oct += 1
      if (x.depth >= 0.5) aper += 1
    }
  }
  const gapFrames = r.gaps.reduce((a, [s, e]) => a + (e - s + 1), 0)
  const sec = +(r.nFrames * HOP / SR).toFixed(3)
  summary.push([slug, r.nFrames, hasPitch, withRef, withDelta, withDelta - withRef < 0 ? '' : r.nFrames - withDelta, oct, aper, r.gaps.length, gapFrames, sec].join(','))
  console.log(`${slug}: ${r.nFrames} кадров, hasPitch ${hasPitch}, с рефом ${withRef}, с delta ${withDelta}, гамма-октав ${oct}, depth>=0.5 ${aper}, зазоров ${r.gaps.length} (${gapFrames} кадров), ${((Date.now() - t0) / 1000).toFixed(1)} с`)
}
fs.writeFileSync(path.join(outDir, 'SUMMARY.csv'), summary.join('\n'))
console.log('\n' + summary.join('\n'))
