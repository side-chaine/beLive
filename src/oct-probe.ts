/**
 * 902 · 01.12 · oct-probe — браузерный стенд пост-слоя D.
 *
 * Тот же детектор, что в песке (`detectFrameMidi`), плюс слой
 * `pitch/octave-evidence.ts` (Gwen_iss_2, T1-D). Стенд читает только PCM:
 * ни треков, ни auth, ни записи в кэши приложения.
 *
 * Что показывает:
 *  - синтетические канарейки (E, скрим-модель, реальная субгармоника, чистая нота,
 *    K2, MOVE) — до/после с текущим π;
 *  - любой локальный файл: контур до/после на канве + счётчики подъёмов и причин.
 */
import { detectFrameMidi } from './sandbox702/upcoming-notes'
import { applyOctaveEvidence, peakProminence, hannCopy, PI_DEFAULT } from './sandbox702/pitch/octave-evidence'

const SR = 44100
const FRAME = 2048
const HOP = 1024

interface Row { timeSec: number; midi: number | null; midiF?: number; depth: number; amb: number; octFlag?: 0 | 1 | 2 }

const root = document.getElementById('root') as HTMLElement
root.innerHTML = `
  <section>
    <h2>Настройка</h2>
    <div class="row">
      <label>π (порог prominence): <b id="piVal">${PI_DEFAULT}</b></label>
      <input type="range" id="pi" min="1" max="40" step="0.2" value="${PI_DEFAULT}">
      <span class="small">ниже порога = «пика нет» → кадр может подняться на октаву</span>
    </div>
    <div class="row">
      <label>Файл (wav/mp3): <input type="file" id="file" accept="audio/*"></label>
      <span class="small" id="fileStatus"></span>
    </div>
  </section>
  <section>
    <h2>Канарейки (синтез на месте, 44.1 кГц / 2048 / 1024)</h2>
    <div id="canned"></div>
  </section>
  <section>
    <h2>Файл: контур до / после</h2>
    <canvas id="curve" width="1200" height="260" style="width:100%;height:260px;background:#0c0e13;border-radius:8px"></canvas>
    <div id="fileTable" class="small" style="margin-top:8px">файл не загружен</div>
  </section>
`

const piInput = document.getElementById('pi') as HTMLInputElement
const piVal = document.getElementById('piVal') as HTMLElement
const cannedEl = document.getElementById('canned') as HTMLElement
const fileTable = document.getElementById('fileTable') as HTMLElement
const fileStatus = document.getElementById('fileStatus') as HTMLElement
const canvas = document.getElementById('curve') as HTMLCanvasElement

function tone(parts: Array<[number, number]>, sec: number, sr = SR): Float32Array {
  const n = Math.floor(sr * sec)
  const out = new Float32Array(n)
  for (const [f, a] of parts) {
    for (let i = 0; i < n; i++) {out[i] += a * Math.sin((2 * Math.PI * f * i) / sr)}
  }
  return out
}

function harm(f: number, amps: number[]): Array<[number, number]> {
  return amps.map((a, k) => [f * (k + 1), a])
}

/** Кадры + слой D. Возвращает и «до», и «после». */
function analyse(pcm: Float32Array, sr: number, pi: number) {
  const rows: Row[] = []
  const frames: Float32Array[] = []
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const fr = pcm.subarray(off, off + FRAME)
    const d = detectFrameMidi(fr, sr)
    if (d.midi === null) {continue}
    rows.push({ timeSec: (off + FRAME / 2) / sr, midi: d.midi, midiF: d.midiF, depth: d.depth, amb: d.amb, octFlag: d.octFlag })
    frames.push(fr)
  }
  const res = applyOctaveEvidence(rows, pcm, sr, FRAME, { pi })
  // P(f0) на исходной (до слоя) высоте — чтобы видеть, ПОЧЕМУ слой сработал
  const prom = rows.map((r, i) => peakProminence(hannCopy(frames[i]), sr, 440 * Math.pow(2, ((r.midi as number) - 69) / 12)))
  return { rows, res, prom }
}

const hist = (rows: Row[]) => {
  const h: Record<number, number> = {}
  for (const r of rows) {if (r.midi !== null) {h[r.midi] = (h[r.midi] ?? 0) + 1}}
  return Object.entries(h).sort((a, b) => b[1] - a[1]).slice(0, 4)
    .map(([m, n]) => `${m}×${n}`).join(' · ')
}

interface Canary { name: string; pcm: Float32Array; truth: number; note: string }
const canaries: Canary[] = [
  { name: 'E · субгармоническая каша', pcm: tone([[196, 0.60], [392, 0.85], [783.99, 0.15]], 1.2), truth: 55, note: 'истина G3 (55). Детектор уезжает в 43' },
  { name: 'SCR · модель скрима', pcm: tone([[370, 0.0943], [740, 2.5436], [1110, 0.4243]], 1.0), truth: 66, note: 'истина выбранного пика 66 (подъём не нужен)' },
  { name: 'ADV · реальная субгармоника', pcm: tone([[98, 0.9], [196, 0.7], [294, 0.5], [392, 0.45], [490, 0.25], [588, 0.2]], 1.0), truth: 43, note: 'низ настоящий: поднимать нельзя' },
  { name: '09 · чистая нота C4', pcm: tone([[261.63, 0.30], [523.25, 0.66]], 1.2), truth: 60, note: 'не трогать' },
  { name: 'K2 · высокий суп', pcm: tone([[783.99, 0.6], [1567.98, 0.85], [3135.96, 0.15]], 1.2), truth: 79, note: 'не трогать' },
  {
    name: 'MOVE · 79→55→79',
    pcm: new Float32Array([
      ...tone(harm(783.99, [0.8, 0.25, 0.12, 0.06]), 0.35),
      ...tone(harm(196, [0.8, 0.25, 0.12, 0.06]), 0.35),
      ...tone(harm(783.99, [0.8, 0.25, 0.12, 0.06]), 0.35),
    ]),
    truth: -1, note: 'скачок на две октавы: подъёмов быть не должно',
  },
]

function renderCanned(pi: number): void {
  const rowsHtml = canaries.map((c) => {
    const { rows, res } = analyse(c.pcm, SR, pi)
    const before = hist(rows)
    const after = hist(res.rows)
    const same = before === after
    return `<tr>
      <td>${c.name}<div class="small">${c.note}</div></td>
      <td>${rows.length}</td>
      <td>${before || '—'}</td>
      <td>${after || '—'}</td>
      <td class="${res.lifted > 0 ? 'ok' : ''}">${res.lifted}</td>
      <td class="small">${Object.entries(res.reasons).map(([k, v]) => `${k}:${v}`).join(' ')}</td>
      <td class="${same ? 'ok' : 'warn'}">${same ? 'без изменений' : 'изменено'}</td>
    </tr>`
  }).join('')
  cannedEl.innerHTML = `
    <table>
      <tr><th>стимул</th><th>кадров</th><th>до (midi×кадры)</th><th>после</th><th>подъёмов</th><th>причины</th><th>итог</th></tr>
      ${rowsHtml}
    </table>
    <p class="small">Ожидание: E поднимается (29 из 50 кадров), ADV/09/K2/MOVE — ноль подъёмов,
      SCR — ноль подъёмов (истина уже на выбранном пике).</p>`
}

function drawCurve(before: Row[], after: Row[], sr: number): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) {return}
  const W = canvas.width, H = canvas.height
  ctx.clearRect(0, 0, W, H)
  const dur = Math.max(0.001, (before[before.length - 1]?.timeSec ?? 1))
  const midis = before.map(r => r.midi).filter((m): m is number => m !== null)
  const lo = Math.min(...midis) - 2, hi = Math.max(...midis) + 2
  const x = (t: number) => (t / dur) * (W - 20) + 10
  const y = (m: number) => H - 10 - ((m - lo) / Math.max(1, hi - lo)) * (H - 20)
  // сетка по октавам
  ctx.strokeStyle = '#1b1f28'
  for (let m = Math.ceil(lo / 12) * 12; m <= hi; m += 12) {
    ctx.beginPath(); ctx.moveTo(10, y(m)); ctx.lineTo(W - 10, y(m)); ctx.stroke()
    ctx.fillStyle = '#4a5060'; ctx.font = '11px system-ui'; ctx.fillText(`midi ${m}`, 12, y(m) - 3)
  }
  const line = (rows: Row[], color: string, width: number) => {
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath()
    let started = false
    for (const r of rows) {
      if (r.midi === null) {started = false; continue}
      const px = x(r.timeSec), py = y(r.midi)
      if (!started) {ctx.moveTo(px, py); started = true} else {ctx.lineTo(px, py)}
    }
    ctx.stroke()
  }
  line(before, '#3f4552', 1.2)
  line(after, '#5dd39e', 1.6)
  ctx.fillStyle = '#8b8f9a'; ctx.font = '11px system-ui'
  ctx.fillText(`серый — до слоя D, зелёный — после · ${dur.toFixed(1)} с · ${before.length} кадров`, 12, 16)
  void sr
}

let filePcm: Float32Array | null = null
let fileSr = SR

async function renderFile(pi: number): Promise<void> {
  if (!filePcm) {return}
  fileTable.textContent = 'считаю…'
  const pcm = filePcm
  const { rows, res } = await new Promise<ReturnType<typeof analyse>>((resolve) => {
    // без таймеров: просто синхронно, но с уступкой кадру, чтобы строка «считаю…» успела встать
    requestAnimationFrame(() => resolve(analyse(pcm, fileSr, pi)))
  })
  drawCurve(rows, res.rows, fileSr)
  const dur = (pcm.length / fileSr).toFixed(1)
  const changed = rows.filter((r, i) => res.rows[i].midi !== r.midi)
  const sample = changed.slice(0, 12).map((r) => {
    const i = rows.indexOf(r)
    return `${r.timeSec.toFixed(2)}с: ${r.midi}→${res.rows[i].midi}`
  }).join(' · ')
  fileTable.innerHTML = `
    <b>${dur} с · ${fileSr} Гц · ${rows.length} кадров</b><br>
    подъёмов: <b>${res.lifted}</b> &nbsp; воздержаний: ${res.abstained}<br>
    причины: ${Object.entries(res.reasons).map(([k, v]) => `${k}: ${v}`).join(' · ')}<br>
    примеры: ${sample || '—'}`
}

piInput.addEventListener('input', () => {
  const pi = Number(piInput.value)
  piVal.textContent = String(pi)
  renderCanned(pi)
  if (filePcm) {void renderFile(pi)}
})

const fileInput = document.getElementById('file') as HTMLInputElement
fileInput.addEventListener('change', async () => {
  const f = fileInput.files?.[0]
  if (!f) {return}
  fileStatus.textContent = 'декодирую…'
  const buf = await f.arrayBuffer()
  const Ctx = (window as any).OfflineAudioContext || (window as any).webkitOfflineAudioContext
  const ctx = new Ctx(1, 1, SR)
  const audio = await ctx.decodeAudioData(buf)
  filePcm = audio.getChannelData(0)
  fileSr = audio.sampleRate
  fileStatus.textContent = `${f.name} · ${(f.size / 1024 / 1024).toFixed(1)} МБ`
  await renderFile(Number(piInput.value))
})

renderCanned(PI_DEFAULT)
