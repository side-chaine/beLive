// 006 · автономный A-оконный пробник (read-only диагностика, без правок продукта).
// Заготовка для ночного стенда: по A-окнам из adjudicated-real (только FTI/ITE/BTH; held-out HARD-BLOCK) делает срез ±5 с
// из mp3 через ffmpeg (tmp в out dir; НЕ в подписанные каталоги), прогоняет raw-путь analyzeVocalsFrames + detectFrameMidi(octDebug)
// на тех же кадрах + stabilizeFrames/контур Y, считает классы по MIDI-эталону и пишет NDJSON + summary в team-m/reports/auto-tests/<date>/.
// Лимиты: ≤45 мин, stop-on-failure, без новых параметров; НЕ трогает e3e5/e2e7/e8e9/src/golden.
// Запуск (после GO): node team-m/reports/auto-tests/acorpus_probe.mjs --out team-m/reports/auto-tests/2026-12-18 [--max-windows N]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const ADJ = path.join(ROOT, 'team-m/reports/quality-gate/adjudicated-real');
const REFS = '/mnt/c/Users/nikit/Desktop/Референсы';
const BASE = 'http://localhost:3000';
const BLOCKED = new Set(['CRA', 'OSC', 'PAP', 'POA', 'WYU']);
const ALLOWED = new Set(['FTI', 'ITE', 'BTH']); // MET legacy без case JSON
const PAD = 5.0;
const arg = (name, def) => { const i = process.argv.indexOf(name); return i >= 0 ? process.argv[i + 1] : def; };
const OUT = path.resolve(arg('--out', path.join(HERE, new Date().toISOString().slice(0, 10))));
const MAXW = Number(arg('--max-windows', '1000'));
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const shaFile = (p) => sha(fs.readFileSync(p));
function sh(cmd, args) { return execFileSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }); }

fs.mkdirSync(OUT, { recursive: true });
const tmp = path.join(OUT, 'tmp'); fs.mkdirSync(tmp, { recursive: true });
const cases = fs.readdirSync(path.join(ADJ, 'cases')).filter((f) => f.startsWith('ADJ-') && f.endsWith('.json')).sort()
  .map((f) => JSON.parse(fs.readFileSync(path.join(ADJ, 'cases', f), 'utf8')))
  .filter((c) => !c.legacy && ALLOWED.has(c.track_code));
const blockedHits = cases.filter((c) => BLOCKED.has(c.track_code));
if (blockedHits.length) { console.error('HARD BLOCK: held-out track in battery'); process.exit(2); }
const useCases = cases.slice(0, MAXW);
const tree = { branch: sh('git', ['-C', ROOT, 'rev-parse', '--abbrev-ref', 'HEAD']).trim(), head: sh('git', ['-C', ROOT, 'rev-parse', '--short', 'HEAD']).trim() };
const summary = { at: new Date().toISOString(), tree, windows: useCases.length, tracks: {}, errs: [], scriptSha: shaFile(fileURLToPath(import.meta.url)) };
const byTrack = {};
for (const c of useCases) (byTrack[c.track_code] ||= []).push(c);
for (const [code, list] of Object.entries(byTrack)) {
  const mp3 = path.join(REFS, list[0].track_file);
  const mp3sha = shaFile(mp3);
  if (mp3sha !== list[0].track_sha256) { summary.errs.push(`${code}: mp3 sha mismatch`); continue; }
  const dur = parseFloat(sh('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=nw=1:nk=1', mp3]).trim());
  const browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  summary.tracks[code] = { mp3: path.basename(mp3), mp3Sha256: mp3sha, durationSec: Number(dur.toFixed(3)), windows: 0, results: [] };
  for (const c of list) {
    const t0 = Number(c.time_start_s);
    const start = Math.max(0, t0 - PAD);
    const d = Math.min(10.0, dur - start);
    if (d < 2.0) { summary.tracks[code].results.push({ adj: c.id, skipped: 'slice too short' }); continue; }
    const wav = path.join(tmp, `${c.id}.wav`);
    try {
      sh('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', mp3, '-ss', start.toFixed(6), '-t', d.toFixed(6), '-vn', '-map', '0:a:0', '-ac', '1', '-ar', '48000', '-c:a', 'pcm_f32le', wav]);
    } catch (e) { summary.errs.push(`${c.id}: ffmpeg ${String(e).slice(0, 120)}`); continue; }
    const wavB64 = fs.readFileSync(wav).toString('base64');
    const ctx = await browser.newContext(); const page = await ctx.newPage();
    const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
    try {
      await page.goto(`${BASE}/beLive/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForTimeout(250);
      const res = await page.evaluate(async ({ wavB64 }) => {
        const up = await import('/beLive/src/sandbox702/upcoming-notes.ts');
        up.clearVocalsFramesCache(); up.clearDecodedCache();
        const bytes = Uint8Array.from(atob(wavB64), (ch) => ch.charCodeAt(0));
        const blobUrl = URL.createObjectURL(new Blob([bytes], { type: 'audio/wav' }));
        const opts = { chunkSec: 0.25, octMode: 'off', octaveDipLift: false };
        const rows = await up.analyzeVocalsFrames(blobUrl, opts);
        const octx = new OfflineAudioContext(1, 1, 48000);
        const audio = await octx.decodeAudioData(bytes.buffer.slice(0));
        const pcm = audio.getChannelData(0);
        const direct = [];
        for (let off = 0; off + 2048 <= pcm.length; off += 1024) {
          const fr = pcm.subarray(off, off + 2048);
          const b = up.detectFrameMidi(fr, 48000, { octMode: 'off', octaveDipLift: false, octDebug: true });
          const ph = up.detectFrameMidi(fr, 48000, { octMode: 'off', octaveDipLift: false, octDebug: true, preferHarmonicOctave: false });
          const pt = up.detectFrameMidi(fr, 48000, { octMode: 'off', octaveDipLift: false, octDebug: true, tolerance: 0 });
          direct.push({ timeSec: (off + 1024) / 48000, midi: b.midi, midiF: b.midiF ?? null, rms: b.rms ?? null, depth: b.depth, amb: b.amb, octFlag: b.octFlag ?? null, tauPick: b.tauPick ?? null,
            probeHarm: ph.midiF ?? null, probeTol0: pt.midiF ?? null });
        }
        const stab = up.stabilizeFrames(rows, { octaveDipLift: false }).map((r) => ({ midi: r.midi, midiF: r.midiF ?? null, depth: r.depth }));
        const cont = (await import('/beLive/src/sandbox702/pitchline/buildContour.ts')).buildContour(
          (await import('/beLive/src/sandbox702/pitchline/f1-source.ts')).f1RowsToFrames(rows, 48000),
          (await import('/beLive/src/sandbox702/pitchline/ab-variant.ts')).variantContourParams(
            (await import('/beLive/src/sandbox702/pitchline/f1-source.ts')).f1Params(48000, 1024), 'Y'));
        return { direct, stab, contour: cont.points.map((p) => ({ cents: p.cents, conf: p.conf, voiced: p.voiced })),
          optionsKey: up.analyzeOptionsKey(opts) };
      }, { wavB64 });
      const rec = { adj: c.id, seq: c.seq, timeStart: t0, direction: c.direction, windowClass: c.window_class, cluster: c.cluster,
        slice: { start, dur: d, wavSha256: shaFile(wav) },
        parity: { frames: res.direct.length, rows: (JSON.parse(JSON.stringify(res.direct))).length },
        optionsKey: res.optionsKey, frames: res.direct, stab: res.stab, contour: res.contour, pageErrors: errs.length };
      fs.writeFileSync(path.join(OUT, `acorpus-${c.id}.json`), JSON.stringify(rec));
      summary.tracks[code].windows++; summary.tracks[code].results.push({ adj: c.id, t: t0, dir: c.direction, frames: res.direct.length, err: errs.length });
      fs.unlinkSync(wav);
    } catch (e) {
      summary.errs.push(`${c.id}: ${String(e).slice(0, 160)}`);
      if (summary.errs.length > 3) { console.error('stop-on-failure: >3 errors'); await browser.close(); process.exit(3); }
    }
    await ctx.close().catch(() => {});
  }
  await browser.close().catch(() => {});
}
fs.rmSync(tmp, { recursive: true, force: true });
fs.writeFileSync(path.join(OUT, 'acorpus-summary.json'), JSON.stringify(summary, null, 1) + '\n');
console.log('acorpus done', JSON.stringify({ windows: summary.windows, tracks: Object.fromEntries(Object.entries(summary.tracks).map(([k, v]) => [k, v.windows])), errs: summary.errs.length }));
