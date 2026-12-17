// 006 · UPPER-FIX variant builder (scratch copies only; src/ untouched).
// Each variant = copy of scratch/srcbase + string patches → esbuild bundle scratch/build/<id>.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..', '..', '..');
const SRCBASE = path.join(HERE, 'scratch', 'srcbase');
const VARDIR = path.join(HERE, 'scratch', 'variants');
const BUILD = path.join(HERE, 'scratch', 'build');
const ESRUN = path.join(ROOT, 'node_modules/.bin/esbuild');

function rep(src, from, to, label) {
  const n = src.split(from).length - 1;
  if (n !== 1) throw new Error(`patch ${label}: expected 1 occurrence, got ${n}`);
  return src.replace(from, to);
}
const HARM_BLOCK = `  if ((opts.preferHarmonicOctave ?? true) && picked && picked.tau * 2 < tauMax && cmnd[picked.tau * 2] <= depthMin + tolerance) {
    const fa = fundamentalAbsent(frame, sampleRate, sampleRate / picked.tau, 'both');
    if (fa.absent) {picked = { tau: picked.tau * 2, depth: cmnd[picked.tau * 2] };}
  }`;

const PATCHES = {
  importLengthen: (f) => { f['upcoming-notes.ts'] = rep(f['upcoming-notes.ts'], `import { fundamentalAbsent, type ResidueMode } from './pitch/odd-comb';`, `import { fundamentalAbsent, lengthenAllowed, type ResidueMode } from './pitch/odd-comb';`, 'importLengthen'); },
  // «глубокий 2τ»: если на двойном лаге минимум строго глубже — взять 2τ (только для оценки).
  deep2tau: (f) => { f['upcoming-notes.ts'] = rep(f['upcoming-notes.ts'], HARM_BLOCK, HARM_BLOCK + `
  if (picked && picked.tau * 2 < tauMax && cmnd[picked.tau * 2] < cmnd[picked.tau]) {
    picked = { tau: picked.tau * 2, depth: cmnd[picked.tau * 2] };
  }`, 'deep2tau'); },
  // tolerance-обход: первый локальный минимум строго по depthMin.
  tol0pick: (f) => { f['upcoming-notes.ts'] = rep(f['upcoming-notes.ts'], `      if (cmnd[t] <= depthMin + tolerance && cmnd[t] < maxDepth) {picked = { tau: t, depth: cmnd[t] }; break;}`, `      if (cmnd[t] <= depthMin && cmnd[t] < maxDepth) {picked = { tau: t, depth: cmnd[t] }; break;}`, 'tol0pick'); },
  // Симметрия к subharmonicLift: если у нижней гипотезы (f/2) реальный нечётный ряд (odd-comb), а 2τ — валидный период в допуске, взять 2τ.
  oddlen: (f) => {
    PATCHES.importLengthen(f);
    f['upcoming-notes.ts'] = rep(f['upcoming-notes.ts'], HARM_BLOCK, HARM_BLOCK + `
  // 006 UPPER-FIX prototype: lower-octave hypothesis carries real odd series (odd-comb) -> take 2τ
  if (picked && picked.tau * 2 < tauMax && cmnd[picked.tau * 2] <= depthMin + tolerance) {
    if (lengthenAllowed(frame, sampleRate, sampleRate / picked.tau).allow) {
      picked = { tau: picked.tau * 2, depth: cmnd[picked.tau * 2] };
    }
  }`, 'oddlen');
  },
  oddlen_nocond: (f) => {
    PATCHES.importLengthen(f);
    f['upcoming-notes.ts'] = rep(f['upcoming-notes.ts'], HARM_BLOCK, HARM_BLOCK + `
  if (picked && picked.tau * 2 < tauMax) {
    if (lengthenAllowed(frame, sampleRate, sampleRate / picked.tau).allow) {
      picked = { tau: picked.tau * 2, depth: cmnd[picked.tau * 2] };
    }
  }`, 'oddlen_nocond');
  },

  // peakProminence at f/2: peak evidence of lower, double-lag hypothesis (uses existing PI_DEFAULT from octave-evidence)
  lowprom: (f) => {
    f['upcoming-notes.ts'] = rep(f['upcoming-notes.ts'], `import { applyOctaveEvidence } from './pitch/octave-evidence';`, `import { applyOctaveEvidence, hannCopy, peakProminence, PI_DEFAULT } from './pitch/octave-evidence';`, 'importLowprom');
    f['upcoming-notes.ts'] = rep(f['upcoming-notes.ts'], HARM_BLOCK, HARM_BLOCK + `
  // 006 UPPER-FIX prototype: lower-octave hypothesis has a real spectral peak (prominence >= PI_DEFAULT) -> take 2τ
  if (picked && picked.tau * 2 < tauMax && cmnd[picked.tau * 2] <= depthMin + tolerance) {
    const pLow = peakProminence(hannCopy(frame), sampleRate, sampleRate / (picked.tau * 2));
    if (pLow >= PI_DEFAULT) {
      picked = { tau: picked.tau * 2, depth: cmnd[picked.tau * 2] };
    }
  }`, 'lowprom');
  },
  lowprom_shallow: (f) => {
    f['upcoming-notes.ts'] = rep(f['upcoming-notes.ts'], `import { applyOctaveEvidence } from './pitch/octave-evidence';`, `import { applyOctaveEvidence, hannCopy, peakProminence, PI_DEFAULT } from './pitch/octave-evidence';`, 'importLowprom2');
    f['upcoming-notes.ts'] = rep(f['upcoming-notes.ts'], HARM_BLOCK, HARM_BLOCK + `
  // 006 UPPER-FIX prototype: tolerance-picked shallow candidate (depth > depthMin), lower octave has a real peak
  if (picked && picked.depth > depthMin && picked.tau * 2 < tauMax && cmnd[picked.tau * 2] <= depthMin + tolerance) {
    const pLow = peakProminence(hannCopy(frame), sampleRate, sampleRate / (picked.tau * 2));
    if (pLow >= PI_DEFAULT) {
      picked = { tau: picked.tau * 2, depth: cmnd[picked.tau * 2] };
    }
  }`, 'lowprom_shallow');
  },

  guardup_k2: (f) => {
    f['upcoming-notes.ts'] = rep(f['upcoming-notes.ts'], `import { fundamentalAbsent, type ResidueMode } from './pitch/odd-comb';`, `import { fundamentalAbsent, guardUp, type ResidueMode } from './pitch/odd-comb';`, 'importGuardK2');
    f['upcoming-notes.ts'] = rep(f['upcoming-notes.ts'], HARM_BLOCK, HARM_BLOCK + `
  // 006 UPPER-FIX prototype: guardUp octave-only guard (k=2), candidate must stay within tolerance band
  if (picked && picked.tau > tauMin + 1) {
    const g = sampleRate / picked.tau;
    const gu = guardUp(frame, sampleRate, g);
    if (gu.veto && gu.bestK === 2) {
      const h = Math.round(picked.tau * 2);
      if (h > tauMin + 1 && h < tauMax && cmnd[h] <= depthMin + tolerance) {picked = { tau: h, depth: cmnd[h] };}
    }
  }`, 'guardup_k2');
  },
  // guardUp (existing odd-comb): если под выбранной частотой есть гипотеза с нечётным рядом — спустить на k (2/3/4/5/7).
  guardup: (f) => {
    f['upcoming-notes.ts'] = rep(f['upcoming-notes.ts'], `import { fundamentalAbsent, type ResidueMode } from './pitch/odd-comb';`, `import { fundamentalAbsent, guardUp, type ResidueMode } from './pitch/odd-comb';`, 'importGuard');
    f['upcoming-notes.ts'] = rep(f['upcoming-notes.ts'], HARM_BLOCK, HARM_BLOCK + `
  // 006 UPPER-FIX prototype: guardUp — under picked g there is a real odd series (harmonic guard)
  if (picked && picked.tau > tauMin + 1) {
    const g = sampleRate / picked.tau;
    const gu = guardUp(frame, sampleRate, g);
    if (gu.veto && gu.bestK >= 2) {
      const h = Math.round(picked.tau * gu.bestK);
      if (h > tauMin + 1 && h < tauMax) {picked = { tau: h, depth: cmnd[h] };}
    }
  }`, 'guardup');
  },
};

const VARIANTS = JSON.parse(process.env.UPPER_VARIANTS || 'null') || [
  { id: 'base', opts: {}, patches: [] },
  { id: 'tol0', opts: { tolerance: 0 }, patches: [] },
  { id: 'tol0pick', opts: {}, patches: ['tol0pick'] },
  { id: 'deep2tau', opts: {}, patches: ['deep2tau'] },
  { id: 'maxdepth05', opts: { maxDepth: 0.5 }, patches: [] },
  { id: 'oddlen', opts: {}, patches: ['oddlen'] },
  { id: 'oddlen_nocond', opts: {}, patches: ['oddlen_nocond'] },
  { id: 'guardup', opts: {}, patches: ['guardup'] },
];

fs.mkdirSync(VARDIR, { recursive: true });
fs.mkdirSync(BUILD, { recursive: true });
const baseFiles = () => {
  const files = {};
  files['upcoming-notes.ts'] = fs.readFileSync(path.join(SRCBASE, 'upcoming-notes.ts'), 'utf8');
  for (const f of fs.readdirSync(path.join(SRCBASE, 'pitch'))) files['pitch/' + f] = fs.readFileSync(path.join(SRCBASE, 'pitch', f), 'utf8');
  return files;
};
const out = [];
const PREV = fs.existsSync(path.join(HERE, 'variants.json')) ? JSON.parse(fs.readFileSync(path.join(HERE, 'variants.json'), 'utf8')) : [];
for (const v of VARIANTS) {
  const files = baseFiles();
  for (const p of v.patches || []) {
    if (!PATCHES[p]) throw new Error('unknown patch ' + p);
    PATCHES[p](files);
  }
  const dir = path.join(VARDIR, v.id);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(path.join(dir, 'pitch'), { recursive: true });
  for (const [rel, txt] of Object.entries(files)) {
    const p = path.join(dir, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, txt);
  }
  const bundle = path.join(BUILD, v.id + '.mjs');
  execFileSync(ESRUN, [path.join(dir, 'upcoming-notes.ts'), '--bundle', '--format=esm', '--platform=node', '--outfile=' + bundle, '--log-level=warning'], { cwd: ROOT });
  out.push({ id: v.id, opts: v.opts || {}, patches: v.patches || [], desc: v.desc || '', bundle: path.relative(ROOT, bundle) });
  console.log('built', v.id, 'opts', JSON.stringify(v.opts || {}), 'patches', (v.patches || []).join(',') || '-');
}
// merge with previous variants.json (keep entries not rebuilt)
const merged = {};
for (const v of [...PREV, ...out]) merged[v.id] = v;
fs.writeFileSync(path.join(HERE, 'variants.json'), JSON.stringify(Object.values(merged), null, 1) + '\n');
