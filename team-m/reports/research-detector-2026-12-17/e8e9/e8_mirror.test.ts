// 006 · E8 mirror (offline JS/Node on product exports) — pre-reg E8-E9-PREREG-2026-12-17 (SHA b4997781…/0ed1e247…).
// READ-ONLY diagnostics: reads signed slices e3e5/out/slices/ADJ-xx/slice.f32 (SHA from slice-meta) and signed
// e3e5/out/e3/ADJ-xx/direct-frames.json as product parity reference. No product analyze/detect calls; no new probes.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { computeCmnd, parabolicTau, rms } from '../../../../src/sandbox702/pitch/yin-core';
import { fundamentalAbsent } from '../../../../src/sandbox702/pitch/odd-comb';

const ROOT = process.cwd();
const BASE = path.resolve(ROOT, 'team-m/reports/research-detector-2026-12-17');
const E3E5 = path.resolve(BASE, 'e3e5');
const HERE = path.resolve(BASE, 'e8e9');
const OUT = path.resolve(HERE, 'out');
const SR = 48000, FRAME = 2048, HOP = 1024, MIN_RMS = 0.012, MAX_DEPTH = 0.8, TOL = 0.10;
const SEL = ['ADJ-11','ADJ-26','ADJ-27','ADJ-28','ADJ-29','ADJ-33','ADJ-38','ADJ-55','ADJ-59','ADJ-71','ADJ-75','ADJ-76','ADJ-80','ADJ-92','ADJ-93'];
const sha = (b: Buffer) => crypto.createHash('sha256').update(b).digest('hex');

type PR = { tau: number; depth: number } | null;
function mirrorFrame(frame: Float32Array, tolerance: number, preferHarmonicOctave = true) {
  const frameRms = rms(frame);
  const base = { rms: frameRms };
  if (frameRms < MIN_RMS) return { ...base, null_reason: 'rms', branch: null, midi: null, midiF: null, tauPick: null, picked_preH_tau: null, argmin_tau: null, depthMin: null, H_cond: false, fa_absent: null, H_fired: false, H_cond_fa_false: false, tol0: null as any };
  const tauMax = Math.min(Math.floor(SR / 65), frame.length - 2);
  const tauMin = Math.max(2, Math.floor(SR / 1050));
  const { cmnd } = computeCmnd(frame, tauMax, tauMin);
  let depthMin = Infinity;
  for (let t = tauMin; t <= tauMax; t++) if (cmnd[t] < depthMin) depthMin = cmnd[t];
  let picked: PR = null;
  for (let t = tauMin + 1; t < tauMax; t++) {
    if (cmnd[t] <= cmnd[t - 1] && cmnd[t] <= cmnd[t + 1]) {
      if (cmnd[t] <= depthMin + tolerance && cmnd[t] < MAX_DEPTH) { picked = { tau: t, depth: cmnd[t] }; break; }
    }
  }
  let pickedPreH: number | null = picked ? picked.tau : null;
  let H_cond = false, faAbsent: boolean | null = null, H_fired = false, H_cond_fa_false = false;
  if (picked && preferHarmonicOctave && picked.tau * 2 < tauMax && cmnd[picked.tau * 2] <= depthMin + tolerance) {
    H_cond = true;
    const fa = fundamentalAbsent(frame, SR, SR / picked.tau, 'both');
    faAbsent = fa.absent;
    if (fa.absent) { picked = { tau: picked.tau * 2, depth: cmnd[picked.tau * 2] }; H_fired = true; }
    else H_cond_fa_false = true;
  }
  // argmin over local-min candidates [tauMin+1,tauMax) with cmnd[t]<maxDepth; tie smallest tau
  let argmin: number | null = null; let best = Infinity;
  for (let t = tauMin + 1; t < tauMax; t++) {
    if (cmnd[t] <= cmnd[t - 1] && cmnd[t] <= cmnd[t + 1] && cmnd[t] < MAX_DEPTH) {
      if (cmnd[t] < best) { best = cmnd[t]; argmin = t; }
    }
  }
  if (!picked) return { ...base, null_reason: 'pick_none', branch: null, midi: null, midiF: null, tauPick: null, picked_preH_tau: pickedPreH, argmin_tau: argmin, depthMin, H_cond, fa_absent: faAbsent, H_fired, H_cond_fa_false, tol0: null as any };
  const f0 = SR / parabolicTau(cmnd, picked.tau);
  if (!Number.isFinite(f0) || f0 < 60 || f0 > 1200) return { ...base, null_reason: 'f0_gate', branch: null, midi: null, midiF: null, tauPick: null, picked_preH_tau: pickedPreH, argmin_tau: argmin, depthMin, H_cond, fa_absent: faAbsent, H_fired, H_cond_fa_false, tol0: null as any };
  const midiF = 69 + 12 * Math.log2(f0 / 440);
  const midi = Math.round(midiF);
  let branch: string;
  if (H_fired) branch = 'H_fired';
  else if (H_cond_fa_false) branch = 'H_cond_fa_false';
  else branch = (picked.tau !== argmin) ? 'deepest_diff' : 'basal_argmin';
  return { ...base, null_reason: null as string | null, branch, midi, midiF, tauPick: picked.tau, picked_preH_tau: pickedPreH, argmin_tau: argmin, depthMin, H_cond, fa_absent: faAbsent, H_fired, H_cond_fa_false };
}

describe('E8 mirror parity gate C4 + mirror frames', () => {
  it('computes mirror on 15 signed slices and checks parity vs signed product 7005 frames', () => {
    fs.mkdirSync(path.join(OUT, 'e8'), { recursive: true });
    const summary: any = { runner: 'e8_mirror.test.ts', frames_total: 0, midi_mismatch: 0, tauPick_mismatch: 0, midiF_mismatch: 0, nullReason_mismatch: 0, coverage_fail: 0, null_counts: {}, branch_counts: {}, per_case: {}, tol0: null };
    const nullCounts: Record<string, number> = {}; const branchCounts: Record<string, number> = {};
    for (const aid of SEL) {
      const sm = JSON.parse(fs.readFileSync(path.join(E3E5, 'out/slices', aid, 'slice-meta.json'), 'utf8'));
      const f32buf = fs.readFileSync(path.join(E3E5, 'out/slices', aid, 'slice.f32'));
      const f32sha = sha(f32buf);
      expect(f32sha, aid + ' slice.f32 sha').toBe(sm.slice_sha256['slice.f32']);
      const ab = new ArrayBuffer(f32buf.length); new Uint8Array(ab).set(f32buf); const pcm = new Float32Array(ab);
      const prod = JSON.parse(fs.readFileSync(path.join(E3E5, 'out/e3', aid, 'direct-frames.json'), 'utf8'));
      expect(prod.length, aid + ' prod len').toBe(467);
      const lines: string[] = [];
      const per: any = { frames: 0, midi_ms: 0, tau_ms: 0, midiF_ms: 0, null_ms: 0, cov: 0 };
      let idx = 0;
      for (let off = 0; off + FRAME <= pcm.length; off += HOP, idx++) {
        const frame = pcm.subarray(off, off + FRAME);
        const m = mirrorFrame(frame, TOL, true);
        const t0 = mirrorFrame(frame, 0, true);
        const p = prod[idx];
        const timeSec = (off + FRAME / 2) / SR;
        const tAbs = Number((sm.slice_start_s + timeSec).toFixed(6));
        // coverage check: exactly one of null_reason or branch
        const covOk = (m.null_reason !== null) !== (m.branch !== null);
        if (!covOk) { summary.coverage_fail++; per.cov++; }
        let parityOk = true;
        if (m.midi !== p.midi) { summary.midi_mismatch++; per.midi_ms++; parityOk = false; }
        if (p.midi !== null) {
          if (m.tauPick !== p.tauPick) { summary.tauPick_mismatch++; per.tau_ms++; parityOk = false; }
          if (m.midiF !== p.midiF) { summary.midiF_mismatch++; per.midiF_ms++; parityOk = false; }
        } else {
          let pr: string;
          if (p.rms !== null && p.rms < MIN_RMS) pr = 'rms';
          else if (p.octFlag === null || p.octFlag === undefined) pr = 'f0_gate';
          else pr = 'pick_none';
          if (m.null_reason !== pr) { summary.nullReason_mismatch++; per.null_ms++; parityOk = false; }
        }
        if (m.null_reason) nullCounts[m.null_reason] = (nullCounts[m.null_reason] || 0) + 1;
        if (m.branch) branchCounts[m.branch] = (branchCounts[m.branch] || 0) + 1;
        summary.frames_total++; per.frames++;
        lines.push(JSON.stringify({
          i: idx, timeSec, tAbs, rms: m.rms,
          mirror_midi: m.midi, mirror_midiF: m.midiF, mirror_tauPick: m.tauPick,
          argmin_tau: m.argmin_tau, picked_preH_tau: m.picked_preH_tau, depthMin: m.depthMin,
          H_cond: m.H_cond, fa_absent: m.fa_absent, H_fired: m.H_fired, H_cond_fa_false: m.H_cond_fa_false,
          null_reason: m.null_reason, branch: m.branch,
          tol0_midi: t0.midi, tol0_midiF: t0.midiF, tol0_tauPick: t0.tauPick, tol0_argmin: t0.argmin_tau,
          product_midi: p.midi, product_midiF: p.midiF, product_tauPick: p.tauPick, product_rms: p.rms, product_depth: p.depth, product_octFlag: p.octFlag,
          parity_ok: parityOk,
        }));
      }
      summary.per_case[aid] = per;
      fs.mkdirSync(path.join(OUT, 'e8', aid), { recursive: true });
      fs.writeFileSync(path.join(OUT, 'e8', aid, 'mirror-frames.ndjson'), lines.join('\n') + '\n');
    }
    summary.null_counts = nullCounts; summary.branch_counts = branchCounts;
    summary.parity_pass = summary.midi_mismatch === 0 && summary.tauPick_mismatch === 0 && summary.midiF_mismatch === 0 && summary.nullReason_mismatch === 0 && summary.coverage_fail === 0;
    fs.writeFileSync(path.join(OUT, 'e8-mirror-summary.json'), JSON.stringify(summary, null, 1) + '\n');
    console.log('E8 mirror summary:', JSON.stringify({ frames: summary.frames_total, midiMM: summary.midi_mismatch, tauMM: summary.tauPick_mismatch, midiFMM: summary.midiF_mismatch, nullMM: summary.nullReason_mismatch, covFail: summary.coverage_fail, nulls: nullCounts, branches: branchCounts, parity_pass: summary.parity_pass }));
    expect(summary.parity_pass).toBe(true);
  });
});
