// 006 · E8 mirror (in-page JS/Chromium on product exports) — pre-reg E8-E9-PREREG-2026-12-17 (b4997781…/0ed1e247…).
// READ-ONLY diagnostics: reads signed slices e3e5/out/slices/ADJ-xx/slice.wav (SHA slice-meta) and signed
// e3e5/out/e3/ADJ-xx/direct-frames.json as parity reference. Product NOT called: only exports
// computeCmnd/parabolicTau/rms (yin-core.ts) and fundamentalAbsent (odd-comb.ts) in page.evaluate.
// No new probes. Outputs under e8e9/out/e8/ + out/e8-parity.json + out/e8-run-meta.json.
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..', '..');
const E3E5 = path.resolve(ROOT, 'team-m/reports/research-detector-2026-12-17/e3e5');
const OUT = path.resolve(HERE, 'out');
const BASE = 'http://localhost:3000';
const SEL = ['ADJ-11','ADJ-26','ADJ-27','ADJ-28','ADJ-29','ADJ-33','ADJ-38','ADJ-55','ADJ-59','ADJ-71','ADJ-75','ADJ-76','ADJ-80','ADJ-92','ADJ-93'];
const MIN_RMS = 0.012;
const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
const shaFile = (p) => sha(fs.readFileSync(p));
function sh(cmd) { try { return execSync(cmd, { cwd: ROOT, encoding: 'utf8', shell: '/bin/sh' }).trim(); } catch { return null; } }
function treeSnap() {
  return { branch: sh('git rev-parse --abbrev-ref HEAD'), head: sh('git rev-parse --short HEAD'), headFull: sh('git rev-parse HEAD'),
    dirty: Number(sh('git status --porcelain | wc -l') || '0') || 0, srcPorcelain: Number(sh('git status --porcelain src/ | wc -l') || '0') || 0 };
}
const SCRIPT_SHA = shaFile(fileURLToPath(import.meta.url));
const RUN_ID = process.env.E8E9_RUN_ID || '20261217b';
const treeBefore = treeSnap();
fs.mkdirSync(path.join(OUT, 'e8'), { recursive: true });

const mirrorEval = async ({ wavB64 }) => {
  const yin = await import('/beLive/src/sandbox702/pitch/yin-core.ts');
  const odd = await import('/beLive/src/sandbox702/pitch/odd-comb.ts');
  const { computeCmnd, parabolicTau, rms } = yin;
  const { fundamentalAbsent } = odd;
  const SR = 48000, FRAME = 2048, HOP = 1024, MIN_RMS = 0.012, MAX_DEPTH = 0.8, TOL = 0.10;
  function mirrorFrame(frame, tolerance, preferHarmonicOctave = true) {
    const frameRms = rms(frame);
    if (frameRms < MIN_RMS) return { rms: frameRms, null_reason: 'rms', branch: null, midi: null, midiF: null, tauPick: null, picked_preH_tau: null, argmin_tau: null, depthMin: null, H_cond: false, fa_absent: null, H_fired: false, H_cond_fa_false: false };
    const tauMax = Math.min(Math.floor(SR / 65), frame.length - 2);
    const tauMin = Math.max(2, Math.floor(SR / 1050));
    const { cmnd } = computeCmnd(frame, tauMax, tauMin);
    let depthMin = Infinity;
    for (let t = tauMin; t <= tauMax; t++) if (cmnd[t] < depthMin) depthMin = cmnd[t];
    let picked = null;
    for (let t = tauMin + 1; t < tauMax; t++) {
      if (cmnd[t] <= cmnd[t - 1] && cmnd[t] <= cmnd[t + 1]) {
        if (cmnd[t] <= depthMin + tolerance && cmnd[t] < MAX_DEPTH) { picked = { tau: t, depth: cmnd[t] }; break; }
      }
    }
    const pickedPreH = picked ? picked.tau : null;
    let H_cond = false, faAbsent = null, H_fired = false, H_cond_fa_false = false;
    if (picked && preferHarmonicOctave && picked.tau * 2 < tauMax && cmnd[picked.tau * 2] <= depthMin + tolerance) {
      H_cond = true;
      const fa = fundamentalAbsent(frame, SR, SR / picked.tau, 'both');
      faAbsent = fa.absent;
      if (fa.absent) { picked = { tau: picked.tau * 2, depth: cmnd[picked.tau * 2] }; H_fired = true; }
      else H_cond_fa_false = true;
    }
    let argmin = null; let best = Infinity;
    for (let t = tauMin + 1; t < tauMax; t++) {
      if (cmnd[t] <= cmnd[t - 1] && cmnd[t] <= cmnd[t + 1] && cmnd[t] < MAX_DEPTH) {
        if (cmnd[t] < best) { best = cmnd[t]; argmin = t; }
      }
    }
    if (!picked) return { rms: frameRms, null_reason: 'pick_none', branch: null, midi: null, midiF: null, tauPick: null, picked_preH_tau: pickedPreH, argmin_tau: argmin, depthMin, H_cond, fa_absent: faAbsent, H_fired, H_cond_fa_false };
    const f0 = SR / parabolicTau(cmnd, picked.tau);
    if (!Number.isFinite(f0) || f0 < 60 || f0 > 1200) return { rms: frameRms, null_reason: 'f0_gate', branch: null, midi: null, midiF: null, tauPick: null, picked_preH_tau: pickedPreH, argmin_tau: argmin, depthMin, H_cond, fa_absent: faAbsent, H_fired, H_cond_fa_false };
    const midiF = 69 + 12 * Math.log2(f0 / 440);
    const midi = Math.round(midiF);
    let branch;
    if (H_fired) branch = 'H_fired';
    else if (H_cond_fa_false) branch = 'H_cond_fa_false';
    else branch = (picked.tau !== argmin) ? 'deepest_diff' : 'basal_argmin';
    return { rms: frameRms, null_reason: null, branch, midi, midiF, tauPick: picked.tau, picked_preH_tau: pickedPreH, argmin_tau: argmin, depthMin, H_cond, fa_absent: faAbsent, H_fired, H_cond_fa_false };
  }
  const bin = atob(wavB64); const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const octx = new OfflineAudioContext(1, 1, 48000);
  const audio = await octx.decodeAudioData(bytes.buffer.slice(0));
  const pcm = audio.getChannelData(0); const sr = audio.sampleRate;
  const out = [];
  for (let off = 0; off + FRAME <= pcm.length; off += HOP) {
    const frame = pcm.subarray(off, off + FRAME);
    const m = mirrorFrame(frame, TOL, true);
    const t0 = mirrorFrame(frame, 0, true);
    out.push({ timeSec: (off + FRAME / 2) / SR, ...m,
      tol0_midi: t0.midi, tol0_midiF: t0.midiF ?? null, tol0_tauPick: t0.tauPick ?? null, tol0_argmin: t0.argmin_tau, tol0_null_reason: t0.null_reason });
  }
  return { frames: out, pcmLen: pcm.length, sr };
};

const summary = { probe: 'E8', runId: RUN_ID, runner: 'e8_mirror.mjs', scriptSha: SCRIPT_SHA, prereg: { mdSha: 'b4997781381d9882762d721c08b0bc5052875d5303560d20b33367f3eb8cc3aa', jsonSha: '0ed1e2474f5ee897165a579148714301b640863b1547ab1f3dc5bc63bc450855' },
  tree: { before: treeBefore, after: null }, frames_total: 0, midi_mismatch: 0, tauPick_mismatch: 0, midiF_mismatch: 0, nullReason_mismatch: 0, coverage_fail: 0, null_counts: {}, branch_counts: {}, per_case: {}, parity_pass: false, slices: {}, sha256: {} };
for (const aid of SEL) {
  const sm = JSON.parse(fs.readFileSync(path.join(E3E5, 'out/slices', aid, 'slice-meta.json'), 'utf8'));
  const wavPath = path.join(E3E5, 'out/slices', aid, 'slice.wav');
  const wavBuf = fs.readFileSync(wavPath);
  const wavSha = sha(wavBuf);
  if (wavSha !== sm.slice_sha256['slice.wav']) { throw new Error(aid + ' slice.wav SHA mismatch'); }
  summary.slices[aid] = { wavSha256: wavSha, f32Sha256: sm.slice_sha256['slice.f32'] };
  const prod = JSON.parse(fs.readFileSync(path.join(E3E5, 'out/e3', aid, 'direct-frames.json'), 'utf8'));
  const browser = await chromium.launch({ headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext(); const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
  await page.goto(`${BASE}/beLive/`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(300);
  const res = await page.evaluate(mirrorEval, { wavB64: wavBuf.toString('base64') });
  await ctx.close().catch(() => {});
  await browser.close().catch(() => {});
  const frames = res.frames;
  if (frames.length !== 467) throw new Error(aid + ' mirror frames ' + frames.length);
  const lines = [];
  const per = { frames: 0, midi_ms: 0, tau_ms: 0, midiF_ms: 0, null_ms: 0, cov: 0 };
  for (let i = 0; i < frames.length; i++) {
    const m = frames[i]; const p = prod[i];
    const tAbs = Number((sm.slice_start_s + m.timeSec).toFixed(6));
    const covOk = (m.null_reason !== null) !== (m.branch !== null);
    if (!covOk) { summary.coverage_fail++; per.cov++; }
    let parityOk = true;
    if (m.midi !== p.midi) { summary.midi_mismatch++; per.midi_ms++; parityOk = false; }
    if (p.midi !== null) {
      if (m.tauPick !== p.tauPick) { summary.tauPick_mismatch++; per.tau_ms++; parityOk = false; }
      if (m.midiF !== p.midiF) { summary.midiF_mismatch++; per.midiF_ms++; parityOk = false; }
    } else {
      let pr;
      if (p.rms !== null && p.rms < MIN_RMS) pr = 'rms';
      else if (p.octFlag === null || p.octFlag === undefined) pr = 'f0_gate';
      else pr = 'pick_none';
      if (m.null_reason !== pr) { summary.nullReason_mismatch++; per.null_ms++; parityOk = false; }
    }
    if (m.null_reason) summary.null_counts[m.null_reason] = (summary.null_counts[m.null_reason] || 0) + 1;
    if (m.branch) summary.branch_counts[m.branch] = (summary.branch_counts[m.branch] || 0) + 1;
    summary.frames_total++; per.frames++;
    lines.push(JSON.stringify({
      i, timeSec: m.timeSec, tAbs, rms: m.rms,
      mirror_midi: m.midi, mirror_midiF: m.midiF, mirror_tauPick: m.tauPick, argmin_tau: m.argmin_tau,
      picked_preH_tau: m.picked_preH_tau, depthMin: m.depthMin, H_cond: m.H_cond, fa_absent: m.fa_absent,
      H_fired: m.H_fired, H_cond_fa_false: m.H_cond_fa_false, null_reason: m.null_reason, branch: m.branch,
      tol0_null_reason: m.tol0_null_reason, tol0_midi: m.tol0_midi, tol0_midiF: m.tol0_midiF, tol0_tauPick: m.tol0_tauPick, tol0_argmin: m.tol0_argmin,
      product_midi: p.midi, product_midiF: p.midiF, product_tauPick: p.tauPick, product_rms: p.rms, product_depth: p.depth, product_octFlag: p.octFlag,
      parity_ok: parityOk,
    }));
  }
  summary.per_case[aid] = { ...per, pcmLen: res.pcmLen, sr: res.sr, pageErrors: errs.length };
  const outD = path.join(OUT, 'e8', aid); fs.mkdirSync(outD, { recursive: true });
  fs.writeFileSync(path.join(outD, 'mirror-frames.ndjson'), lines.join('\n') + '\n');
  console.log(aid, 'frames', per.frames, 'midiMM', per.midi_ms, 'tauMM', per.tau_ms, 'midiFMM', per.midiF_ms, 'nullMM', per.null_ms, 'covFail', per.cov, 'err', errs.length);
}
summary.parity_pass = summary.midi_mismatch === 0 && summary.tauPick_mismatch === 0 && summary.midiF_mismatch === 0 && summary.nullReason_mismatch === 0 && summary.coverage_fail === 0;
summary.tree.after = treeSnap();
summary.sha256['out/e8-parity.json'] = '(self)';
fs.writeFileSync(path.join(OUT, 'e8-parity.json'), JSON.stringify(summary, null, 1) + '\n');
fs.writeFileSync(path.join(OUT, 'e8-run-meta.json'), JSON.stringify({ probe: 'E8', runId: RUN_ID, script: 'e8_mirror.mjs', scriptSha: SCRIPT_SHA, preregMdSha: summary.prereg.mdSha, preregJsonSha: summary.prereg.jsonSha, tree: summary.tree, slices: summary.slices, parity_pass: summary.parity_pass, framesTotal: summary.frames_total, nullCounts: summary.null_counts, branchCounts: summary.branch_counts, e8ParitySha256: shaFile(path.join(OUT, 'e8-parity.json')) }, null, 1) + '\n');
console.log('E8 mirror done; parity_pass=', summary.parity_pass, 'frames=', summary.frames_total, 'midiMM=', summary.midi_mismatch, 'tauMM=', summary.tauPick_mismatch, 'midiFMM=', summary.midiF_mismatch, 'nullMM=', summary.nullReason_mismatch, 'covFail=', summary.coverage_fail, 'branches=', summary.branch_counts);
if (!summary.parity_pass) process.exitCode = 2;
