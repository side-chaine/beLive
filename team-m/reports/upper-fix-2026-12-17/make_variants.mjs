// 006 · UPPER-FIX variant builder (READ-ONLY for src/: copies + patches only in scratch).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const SRCBASE = path.join(HERE, 'scratch', 'srcbase');
const VARDIR = path.join(HERE, 'scratch', 'variants');
const BUILDDIR = path.join(HERE, 'scratch', 'build');
const ESBUILD = path.join(ROOT, 'node_modules', '.bin', 'esbuild');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

// Each variant: patch = array of [oldText, newText, expectedCount?]; opts = detectFrameMidi opts; stabOpts = stabilizeFrames opts
const VARIANTS = [
  { id: 'base', opts: {}, stabOpts: {}, desc: 'baseline (post-revert): octMode off, harm1, octaveDipLift false, no layers' },
  { id: 'tol0', opts: { tolerance: 0 }, stabOpts: {}, desc: 'option tolerance:0 (first-local-min equals global min)' },
  {
    id: 'deep2tau', opts: {}, stabOpts: {}, desc: 'patch: after preferHarmonicOctave — if cmnd[2*tau] < cmnd[tau] take 2*tau',
    patch: [
      ["    if (fa.absent) {picked = { tau: picked.tau * 2, depth: cmnd[picked.tau * 2] };}\n  }\n",
       "    if (fa.absent) {picked = { tau: picked.tau * 2, depth: cmnd[picked.tau * 2] };}\n  }\n  // 006 UPPER-FIX prototype: strict deeper double-lag (same meaning as tolerance:0 probe)\n  if (picked && picked.tau * 2 < tauMax && cmnd[picked.tau * 2] < cmnd[picked.tau]) {\n    picked = { tau: picked.tau * 2, depth: cmnd[picked.tau * 2] };\n  }\n",
       1]
    ]
  },
  {
    id: 'tol0_pick', opts: {}, stabOpts: {}, desc: 'patch: first-local-min loop accepts only global-min candidates (depthMin, no tolerance); harm block keeps tolerance',
    patch: [
      ["      if (cmnd[t] <= depthMin + tolerance && cmnd[t] < maxDepth) {picked = { tau: t, depth: cmnd[t] }; break;}",
       "      if (cmnd[t] <= depthMin && cmnd[t] < maxDepth) {picked = { tau: t, depth: cmnd[t] }; break;}", 1]
    ]
  },
  { id: 'maxdepth05', opts: { maxDepth: 0.5 }, stabOpts: {}, desc: 'option maxDepth:0.5 (confidence gate: depth>=0.5 -> no pitch)' },
];

const only = process.env.UF_VARIANTS ? new Set(process.env.UF_VARIANTS.split(',').map((s) => s.trim()).filter(Boolean)) : null;
const list = only ? VARIANTS.filter((v) => only.has(v.id)) : VARIANTS;
fs.mkdirSync(BUILDDIR, { recursive: true });
const meta = { scriptSha: sha(fileURLToPath(import.meta.url)), variants: {} };
for (const v of list) {
  const dir = path.join(VARDIR, v.id);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.cpSync(SRCBASE, dir, { recursive: true });
  const upPath = path.join(dir, 'upcoming-notes.ts');
  let txt = fs.readFileSync(upPath, 'utf8');
  for (const [oldS, newS, exp = 1] of (v.patch || [])) {
    const cnt = txt.split(oldS).length - 1;
    if (cnt !== exp) throw new Error(`variant ${v.id}: pattern count ${cnt} != ${exp}: ${oldS.slice(0, 60)}`);
    txt = txt.split(oldS).join(newS);
  }
  fs.writeFileSync(upPath, txt);
  const outFile = path.join(BUILDDIR, `${v.id}.mjs`);
  execFileSync(ESBUILD, [upPath, '--bundle', '--format=esm', '--platform=node', `--outfile=${outFile}`, '--log-level=warning'], { cwd: ROOT, stdio: 'inherit' });
  meta.variants[v.id] = { id: v.id, desc: v.desc, opts: v.opts || {}, stabOpts: v.stabOpts || {}, patched: (v.patch || []).length > 0,
    upcomingNotesPatchedSha: sha(upPath), bundleSha: sha(outFile), srcBaseUpcomingSha: sha(path.join(SRCBASE, 'upcoming-notes.ts')) };
  console.log('built', v.id, 'patched', (v.patch || []).length > 0, 'bundle', meta.variants[v.id].bundleSha.slice(0, 12));
}
if (!only) fs.writeFileSync(path.join(HERE, 'scratch', 'build', 'variants-meta.json'), JSON.stringify(meta, null, 1) + '\n');
console.log('DONE build', list.map((v) => v.id).join(','));
