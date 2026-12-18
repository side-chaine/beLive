// team-m/reports/upper-fix-2026-12-17/scratch/variants/base/pitch/yin-core.ts
var FLOOR_0 = 1e-4;
function computeCmnd(frame, tauMax, tauMin = 1) {
  const N = frame.length;
  const T = Math.min(tauMax, N - 1);
  const d = new Float32Array(T + 1);
  const W = N - T;
  for (let tau = 1; tau <= T; tau++) {
    let sum = 0;
    for (let i = 0; i < W; i++) {
      const diff = frame[i] - frame[i + tau];
      sum += diff * diff;
    }
    d[tau] = sum;
  }
  const cmnd = new Float32Array(T + 1);
  let run = 0;
  cmnd[0] = 1;
  for (let tau = 1; tau <= T; tau++) {
    const safe = Math.max(d[tau], FLOOR_0);
    run += safe;
    cmnd[tau] = run > 0 ? safe * tau / run : 1;
  }
  return { cmnd, tauMin, tauMax: T };
}
function parabolicTau(cmnd, tau) {
  if (tau <= 1 || tau >= cmnd.length - 1) {
    return tau;
  }
  const s0 = cmnd[tau - 1], s1 = cmnd[tau], s2 = cmnd[tau + 1];
  const denom = 2 * (2 * s1 - s2 - s0);
  if (denom === 0) {
    return tau;
  }
  const delta = (s2 - s0) / denom;
  return tau + Math.max(-1, Math.min(1, delta));
}
function rms(frame) {
  let s = 0;
  for (let i = 0; i < frame.length; i++) {
    s += frame[i] * frame[i];
  }
  return Math.sqrt(s / frame.length);
}

// team-m/reports/upper-fix-2026-12-17/scratch/variants/base/pitch/octave-evidence.ts
var PROBES = [-2.25, -1.75, -1.25, 1.25, 1.75, 2.25];
var PI_DEFAULT = 6.6;
var WINDOW_DEFAULT = 8;
var hzOf = (m) => 440 * Math.pow(2, (m - 69) / 12);
function hannCopy(frame) {
  const n = frame.length;
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    out[i] = frame[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / n));
  }
  return out;
}
function goertzel(x, sampleRate, hz) {
  if (!(hz > 20) || hz > sampleRate / 2.2) {
    return 0;
  }
  const c = 2 * Math.cos(2 * Math.PI * hz / sampleRate);
  let s1 = 0, s2 = 0;
  for (let i = 0; i < x.length; i++) {
    const s0 = x[i] + c * s1 - s2;
    s2 = s1;
    s1 = s0;
  }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / x.length;
}
function peakProminence(win, sampleRate, hz) {
  const bin = sampleRate / win.length;
  const p = [];
  for (const m of PROBES) {
    p.push(goertzel(win, sampleRate, hz + m * bin));
  }
  p.sort((a, b) => a - b);
  const floor = (p[2] + p[3]) / 2;
  return goertzel(win, sampleRate, hz) / Math.max(floor, 1e-12);
}
function octaveEvidenceAt(frame, rows, index, sampleRate, opts = {}) {
  const pi = opts.pi ?? PI_DEFAULT;
  const win = Math.max(0, Math.round(opts.window ?? WINDOW_DEFAULT));
  const maxSteps = Math.max(1, Math.min(2, Math.round(opts.maxSteps ?? 1)));
  const src = index >= 0 && index < rows.length ? rows[index] : void 0;
  const base = src && src.midi !== null ? src.midi : null;
  if (base === null) {
    return { verdict: "keep", midi: 0, steps: 0, prominence: 0, reason: "no-candidate" };
  }
  if (!(sampleRate > 0) || frame.length < 256) {
    return { verdict: "keep", midi: base, steps: 0, prominence: 0, reason: "bad-input" };
  }
  const bin = sampleRate / frame.length;
  if (hzOf(base) < 3 * bin) {
    return { verdict: "abstain", midi: base, steps: 0, prominence: 0, reason: "probes-out-of-band" };
  }
  const w = hannCopy(frame);
  let m = base, steps = 0, p = 0;
  for (; ; ) {
    p = peakProminence(w, sampleRate, hzOf(m));
    if (p >= pi) {
      break;
    }
    if (steps >= maxSteps) {
      return { verdict: "abstain", midi: base, steps: 0, prominence: p, reason: "no-evidence-at-target" };
    }
    let sup = false;
    for (let j = Math.max(0, index - win); j <= Math.min(rows.length - 1, index + win); j++) {
      if (j === index) {
        continue;
      }
      const mj = rows[j].midi;
      if (mj !== null && Math.abs(mj - (m + 12)) <= 1) {
        sup = true;
        break;
      }
    }
    if (!sup) {
      return { verdict: "abstain", midi: base, steps: 0, prominence: p, reason: "no-octave-support" };
    }
    m += 12;
    steps++;
  }
  if (steps === 0) {
    return { verdict: "keep", midi: base, steps: 0, prominence: p, reason: "fundamental-present" };
  }
  return { verdict: "lift", midi: m, steps, prominence: p, reason: "absent-and-supported" };
}
function applyOctaveEvidence(rows, pcm, sampleRate, frameSize = 2048, opts = {}) {
  const out = [];
  let lifted = 0, abstained = 0;
  const reasons = {};
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r.midi === null) {
      out.push({ ...r });
      continue;
    }
    const off = Math.round(r.timeSec * sampleRate - frameSize / 2);
    if (off < 0 || off + frameSize > pcm.length) {
      out.push({ ...r });
      continue;
    }
    const res = octaveEvidenceAt(pcm.subarray(off, off + frameSize), rows, i, sampleRate, opts);
    reasons[res.reason] = (reasons[res.reason] ?? 0) + 1;
    if (res.verdict === "lift") {
      lifted++;
      out.push({
        ...r,
        midi: res.midi,
        midiF: typeof r.midiF === "number" ? r.midiF + 12 * res.steps : r.midiF,
        octLifted: true
      });
    } else {
      if (res.verdict === "abstain") {
        abstained++;
      }
      out.push({ ...r });
    }
  }
  return { rows: out, lifted, abstained, reasons };
}

// team-m/reports/upper-fix-2026-12-17/scratch/variants/base/pitch/subharmonic-lift.ts
var THETA_DEFAULT = 0.02;
var F0_MIN = 60;
var F0_MAX = 1200;
var DEPTH_MAX = 0.5;
var WINDOW_DEFAULT2 = 2;
var DESPIKE_WINDOW_DEFAULT = 5;
var MIN_SAME = 3;
var SAME_PITCH_ST = 1;
var hzOf2 = (m) => 440 * Math.pow(2, (m - 69) / 12);
var median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};
function rCAt(frame, row, sampleRate) {
  const base = row.midi;
  if (base === null || base === void 0) {
    return { rC: NaN, reason: "no-candidate" };
  }
  if (!(sampleRate > 0) || frame.length < 256) {
    return { rC: NaN, reason: "bad-input" };
  }
  const g = hzOf2(typeof row.midiF === "number" ? row.midiF : base);
  const w = hannCopy(frame);
  const e = [1, 2, 3, 4, 5, 6].map((k) => goertzel(w, sampleRate, k * g));
  const eOdd = e[0] + e[2] + e[4];
  const eEven = e[1] + e[3] + e[5];
  if (!(eEven > 0)) {
    return { rC: NaN, reason: "no-even-energy" };
  }
  return { rC: eOdd / eEven, reason: "measured" };
}
function applySubharmonicLift(rows, pcm, sampleRate, frameSize = 2048, opts = {}) {
  const theta = opts.theta ?? THETA_DEFAULT;
  const win = Math.max(0, Math.round(opts.window ?? WINDOW_DEFAULT2));
  const dwin = Math.max(0, Math.round(opts.despikeWindow ?? DESPIKE_WINDOW_DEFAULT));
  const n = rows.length;
  const rc = new Float64Array(n).fill(NaN);
  const reasons = {};
  const offs = new Int32Array(n).fill(-1);
  for (let i = 0; i < n; i++) {
    const r = rows[i];
    if (r.midi === null || r.midi === void 0) {
      continue;
    }
    const dcell = r;
    if (typeof dcell.depth === "number" && dcell.depth > DEPTH_MAX) {
      reasons["aperiodic"] = (reasons["aperiodic"] ?? 0) + 1;
      continue;
    }
    const off = Math.round(r.timeSec * sampleRate - frameSize / 2);
    if (off < 0 || off + frameSize > pcm.length) {
      reasons["out-of-pcm"] = (reasons["out-of-pcm"] ?? 0) + 1;
      continue;
    }
    offs[i] = off;
    const res = rCAt(pcm.subarray(off, off + frameSize), r, sampleRate);
    rc[i] = res.rC;
    if (Number.isNaN(res.rC)) {
      reasons[res.reason] = (reasons[res.reason] ?? 0) + 1;
    }
  }
  const out = [];
  let lifted = 0;
  let abstained = 0;
  for (let i = 0; i < n; i++) {
    const r = rows[i];
    if (r.midi === null || r.midi === void 0) {
      out.push({ ...r });
      continue;
    }
    if (Number.isNaN(rc[i])) {
      abstained++;
      out.push({ ...r });
      continue;
    }
    const same = [];
    for (let j = Math.max(0, i - win); j <= Math.min(n - 1, i + win); j++) {
      if (j === i || rows[j].midi === null || rows[j].midi === void 0) {
        continue;
      }
      if (Number.isNaN(rc[j])) {
        continue;
      }
      if (Math.abs(rows[j].midi - r.midi) <= SAME_PITCH_ST) {
        same.push(rc[j]);
      }
    }
    const rBar = same.length + 1 >= MIN_SAME ? median([...same, rc[i]]) : rc[i];
    const g = hzOf2(typeof r.midiF === "number" ? r.midiF : r.midi);
    const targetOk = 2 * g >= F0_MIN && 2 * g <= F0_MAX;
    if (rBar < theta && targetOk) {
      lifted++;
      reasons["odd-series-absent"] = (reasons["odd-series-absent"] ?? 0) + 1;
      out.push({
        ...r,
        midi: r.midi + 12,
        midiF: typeof r.midiF === "number" ? r.midiF + 12 : r.midiF,
        octLifted: true
      });
    } else {
      reasons["odd-series-present"] = (reasons["odd-series-present"] ?? 0) + 1;
      out.push({ ...r, octLifted: true });
    }
  }
  const vals = out.map((r) => {
    if (r.midi === null || r.midi === void 0) {
      return null;
    }
    const cell = r;
    return typeof cell.midiF === "number" ? cell.midiF : r.midi;
  });
  let despiked = 0;
  for (let i = 0; i < out.length; i++) {
    if (out[i].octLifted !== true) {
      continue;
    }
    const winV = [];
    for (let k = i - dwin; k <= i + dwin; k++) {
      const v2 = vals[k];
      if (v2 !== null && v2 !== void 0) {
        winV.push(v2);
      }
    }
    if (winV.length < 3) {
      continue;
    }
    const med = median(winV);
    const v = vals[i];
    if (Math.abs(v - med) > 3) {
      despiked++;
      const cell = out[i];
      cell.midiF = med;
      cell.midi = Math.round(med);
    }
  }
  reasons["despiked"] = despiked;
  return { rows: out, lifted, abstained, reasons };
}

// team-m/reports/upper-fix-2026-12-17/scratch/variants/base/pitch/period-gain.ts
var DELTA_GAIN = 0.01;
var F0_MIN2 = 60;
function evalLagAt(cmnd, lag, tauMin, tauMax) {
  const h = Math.round(lag);
  if (h <= tauMin + 1 || h >= tauMax) {
    return null;
  }
  let hm = h;
  for (let t = Math.max(tauMin + 1, h - 2); t <= Math.min(tauMax - 1, h + 2); t++) {
    if (cmnd[t] < cmnd[hm]) {
      hm = t;
    }
  }
  return Number.isFinite(cmnd[hm]) ? hm : null;
}
function periodGain(cmnd, tauPick, sampleRate, k = 2, delta = DELTA_GAIN) {
  const tauMin = Math.max(2, Math.floor(sampleRate / 1050));
  const tauMax = Math.min(Math.floor(sampleRate / 65), cmnd.length - 2);
  const base = {
    k,
    tauLong: -1,
    cmndPick: cmnd[tauPick] ?? 1,
    cmndLong: 1,
    gain: 0,
    allow: false,
    reason: ""
  };
  if (!(tauPick > 0) || !(sampleRate > 0)) {
    return { ...base, reason: "bad-input" };
  }
  if (sampleRate / (tauPick * k) < F0_MIN2) {
    return { ...base, reason: "lower-candidate-too-low" };
  }
  const h = evalLagAt(cmnd, tauPick * k, tauMin, tauMax);
  if (h === null) {
    return { ...base, reason: "long-lag-out-of-range" };
  }
  const cp = cmnd[tauPick];
  const cl = cmnd[h];
  const gain = cp - cl;
  const allow = gain >= delta;
  return {
    k,
    tauLong: h,
    cmndPick: cp,
    cmndLong: cl,
    gain,
    allow,
    reason: allow ? "longer-period-strictly-better" : "no-strict-improvement"
  };
}
function descentByPeriodGain(cmnd, tauPick, sampleRate, ks = [2], delta = DELTA_GAIN) {
  let best = null;
  for (const k of ks) {
    const g = periodGain(cmnd, tauPick, sampleRate, k, delta);
    if (!g.allow) {
      continue;
    }
    if (!best || g.gain > best.gain) {
      best = { k, semitones: -12 * Math.log2(k), gain: g.gain };
    }
  }
  return best;
}

// team-m/reports/upper-fix-2026-12-17/scratch/variants/base/pitch/odd-comb.ts
var KAPPA_HANN = 9.97;
function fundamentalAbsent(frame, sampleRate, f0, mode = "legacy", kappa = KAPPA_HANN) {
  const eP = goertzel(frame, sampleRate, f0);
  const eL = goertzel(frame, sampleRate, f0 / 2);
  const e3 = goertzel(frame, sampleRate, 1.5 * f0);
  const ratio = e3 / Math.max(eP, 1e-12);
  const lowerGate = eL < 0.2 * Math.max(eP, 1e-12);
  if (mode === "legacy") {
    const ratioGate2 = ratio > 0.01;
    return {
      absent: ratioGate2 && lowerGate,
      ePicked: eP,
      eLower: eL,
      eThird: e3,
      ratio,
      prominence: 0,
      ratioGate: ratioGate2,
      promGate: true,
      lowerGate
    };
  }
  const w = hannCopy(frame);
  const hP = goertzel(w, sampleRate, f0);
  const hL = goertzel(w, sampleRate, f0 / 2);
  const h3 = goertzel(w, sampleRate, 1.5 * f0);
  const hRatio = h3 / Math.max(hP, 1e-12);
  const prominence = peakProminence(w, sampleRate, 1.5 * f0);
  const ratioGate = hRatio > 0.01;
  const promGate = h3 > kappa * Math.max(
    (() => {
      const bin = sampleRate / frame.length, p = [];
      for (const m of [-2.25, -1.75, -1.25, 1.25, 1.75, 2.25]) {
        p.push(goertzel(w, sampleRate, 1.5 * f0 + m * bin));
      }
      p.sort((a, b) => a - b);
      return (p[2] + p[3]) / 2;
    })(),
    1e-12
  );
  const hLower = hL < 0.2 * Math.max(hP, 1e-12);
  return {
    absent: ratioGate && promGate && hLower,
    ePicked: hP,
    eLower: hL,
    eThird: h3,
    ratio: hRatio,
    prominence,
    ratioGate,
    promGate,
    lowerGate: hLower
  };
}

// team-m/reports/upper-fix-2026-12-17/scratch/variants/base/upcoming-notes.ts
var NOTE_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
function midiToName(midi) {
  return `${NOTE_NAMES[(midi % 12 + 12) % 12]}${Math.floor(midi / 12) - 1}`;
}
function framesToNotes(frames, minLenSec = 0.1) {
  const acc = [];
  let cur = null;
  for (const f of frames) {
    if (f.midi === null) {
      cur = null;
      continue;
    }
    if (cur && cur.note.midi === f.midi) {
      cur.note.endSec = f.timeSec;
      cur.depthSum += f.depth;
      cur.n++;
      cur.ambMax = Math.max(cur.ambMax, f.amb ?? 0);
    } else {
      const note = {
        startSec: f.timeSec,
        endSec: f.timeSec,
        midi: f.midi,
        note: midiToName(f.midi),
        depth: f.depth
      };
      cur = { note, depthSum: f.depth, n: 1, ambMax: f.amb ?? 0 };
      acc.push(cur);
    }
  }
  const out = [];
  for (const a of acc) {
    const span = a.note.endSec - a.note.startSec;
    const step = a.n > 1 ? span / (a.n - 1) : 0.02322;
    const dur = span + step;
    if (dur < minLenSec) {
      continue;
    }
    const depth = a.depthSum / a.n;
    const amb = a.ambMax;
    a.note.depth = depth;
    a.note.amb = amb;
    const depthScore = Math.min(1, Math.max(0, (depth - 0.15) / 0.65));
    a.note.aperiodicity = +depthScore.toFixed(3);
    a.note.split = a.note.aperiodicity;
    out.push(a.note);
  }
  return out;
}
function energyAt(frame, sampleRate, hz) {
  if (!(hz > 20) || hz > sampleRate / 2.2) {
    return 0;
  }
  const w = 2 * Math.PI * hz / sampleRate;
  const c = 2 * Math.cos(w);
  let s1 = 0, s2 = 0;
  for (let i = 0; i < frame.length; i++) {
    const s0 = frame[i] + c * s1 - s2;
    s2 = s1;
    s1 = s0;
  }
  return Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2) / frame.length;
}
function detectFrameMidi(frame, sampleRate, opts = {}) {
  const minRms = opts.minRms ?? 0.012;
  const maxDepth = opts.maxDepth ?? 0.8;
  const frameRms = rms(frame);
  if (frameRms < minRms) {
    return { midi: null, rms: frameRms, depth: 1, amb: 0, octFlag: 0 };
  }
  const tauMax = Math.min(Math.floor(sampleRate / 65), frame.length - 2);
  const tauMin = Math.max(2, Math.floor(sampleRate / 1050));
  const { cmnd } = computeCmnd(frame, tauMax, tauMin);
  let depthMin = Infinity;
  for (let t = tauMin; t <= tauMax; t++) {
    if (cmnd[t] < depthMin) {
      depthMin = cmnd[t];
    }
  }
  const tolerance = opts.tolerance ?? 0.1;
  let picked = null;
  for (let t = tauMin + 1; t < tauMax; t++) {
    if (cmnd[t] <= cmnd[t - 1] && cmnd[t] <= cmnd[t + 1]) {
      if (cmnd[t] <= depthMin + tolerance && cmnd[t] < maxDepth) {
        picked = { tau: t, depth: cmnd[t] };
        break;
      }
    }
  }
  if ((opts.preferHarmonicOctave ?? true) && picked && picked.tau * 2 < tauMax && cmnd[picked.tau * 2] <= depthMin + tolerance) {
    const fa = fundamentalAbsent(frame, sampleRate, sampleRate / picked.tau, "both");
    if (fa.absent) {
      picked = { tau: picked.tau * 2, depth: cmnd[picked.tau * 2] };
    }
  }
  let secondDepth = 1;
  for (let t = tauMin + 1; t < tauMax; t++) {
    if (cmnd[t] <= cmnd[t - 1] && cmnd[t] <= cmnd[t + 1] && picked && Math.abs(t - picked.tau) > 3) {
      if (cmnd[t] < secondDepth) {
        secondDepth = cmnd[t];
      }
    }
  }
  let octFlag = 0;
  let tauPreLengthen = null;
  const OCT_MARGIN = opts.octMargin ?? 0.15;
  const octMode = opts.octMode ?? "off";
  if (picked) {
    tauPreLengthen = picked.tau;
  }
  if (picked && octMode !== "off") {
    const evalLag = (lag) => {
      const h = Math.round(lag);
      if (h <= tauMin + 1 || h >= tauMax) {
        return null;
      }
      let hm = h;
      for (let t = Math.max(tauMin + 1, h - 2); t <= Math.min(tauMax - 1, h + 2); t++) {
        if (cmnd[t] < cmnd[hm]) {
          hm = t;
        }
      }
      return isFinite(cmnd[hm]) ? hm : null;
    };
    const consider = (lag) => {
      const h = evalLag(lag);
      if (h === null) {
        return null;
      }
      const d = cmnd[h];
      if (d <= cmnd[picked.tau] + OCT_MARGIN && d < maxDepth) {
        return { tau: h, depth: d };
      }
      return null;
    };
    if (octMode === "fundamental") {
      const best = descentByPeriodGain(cmnd, picked.tau, sampleRate, [2, 3]);
      if (best) {
        const h = Math.round(picked.tau * best.k);
        if (h > tauMin + 1 && h < tauMax) {
          picked = { tau: h, depth: cmnd[h] };
          octFlag = 1;
        }
      }
    }
    if (octMode === "shorten" || octMode === "both") {
      const sh = consider(picked.tau / 2);
      if (sh) {
        const delta = Math.abs(sh.depth - picked.depth);
        picked = sh;
        octFlag = delta < 0.05 ? 2 : 1;
      }
    }
    if (octMode === "lengthen" || octMode === "both") {
      tauPreLengthen = picked.tau;
      const f02 = sampleRate / picked.tau;
      const ePicked = energyAt(frame, sampleRate, f02);
      const eLowerFund = energyAt(frame, sampleRate, f02 / 2);
      const eThirdOfLower = energyAt(frame, sampleRate, 1.5 * f02);
      const residue = opts.residueMode === "both" ? fundamentalAbsent(frame, sampleRate, f02, "both").absent : eThirdOfLower > 0.01 * Math.max(ePicked, 1e-12) && eLowerFund < 0.2 * Math.max(ePicked, 1e-12);
      const lg = residue ? consider(picked.tau * 2) : null;
      if (lg) {
        const delta = Math.abs(lg.depth - picked.depth);
        picked = lg;
        octFlag = delta < 0.05 ? 2 : 1;
      }
    }
  }
  const bestDepth = picked ? picked.depth : depthMin;
  const amb = bestDepth > 1e-4 ? Math.min(9, secondDepth / bestDepth) : 0;
  if (!picked) {
    return { midi: null, rms: frameRms, depth: Number.isFinite(depthMin) ? depthMin : 1, amb, octFlag };
  }
  const f0 = sampleRate / parabolicTau(cmnd, picked.tau);
  if (!Number.isFinite(f0) || f0 < 60 || f0 > 1200) {
    return { midi: null, rms: frameRms, depth: picked.depth, amb };
  }
  const midiF = 69 + 12 * Math.log2(f0 / 440);
  const proven = opts.octProvenMode === "verdict" ? octMode !== "off" : opts.octProvenMode === "moved" ? octMode !== "off" && octFlag !== 0 : false;
  return {
    midi: Math.round(midiF),
    midiF,
    rms: frameRms,
    depth: picked.depth,
    amb,
    octFlag,
    ...proven ? { octProven: true } : {},
    ...opts.octDebug && tauPreLengthen !== null ? { tauPick: tauPreLengthen } : {}
  };
}
function stabilizeFrames(frames, opts = {}) {
  const out = frames.map((f) => ({ ...f }));
  const mids = out.map((f) => f.midi);
  for (let i = 0; i < out.length; i++) {
    const win = [];
    for (let k = i - 2; k <= i + 2; k++) {
      const m = mids[k];
      if (m !== null && m !== void 0) {
        win.push(m);
      }
    }
    if (win.length >= 3) {
      win.sort((a, b) => a - b);
      out[i].midi = win[Math.floor(win.length / 2)];
    }
  }
  for (const f of out) {
    const cell = f;
    if (f.midi === null || f.midi === void 0 || typeof cell.midiF !== "number") {
      continue;
    }
    let d = cell.midiF - f.midi;
    while (d > 6) {
      d -= 12;
    }
    while (d < -6) {
      d += 12;
    }
    cell.midiF = f.midi + d;
  }
  for (let i = 0; i < out.length; i++) {
    if (out[i].midi !== null) {
      continue;
    }
    let j = i + 1;
    while (j < out.length && out[j].midi === null) {
      j++;
    }
    const gap = j - i;
    const before = i > 0 ? out[i - 1].midi : null;
    const after = j < out.length ? out[j].midi : null;
    if (gap <= 2 && before !== null && before === after) {
      for (let k = i; k < j; k++) {
        out[k].midi = before;
      }
    }
    i = j;
  }
  if (opts.octaveDipLift) {
    const midiOf = (f) => f.midi === null || f.midi === void 0 ? null : f.midi;
    for (let i = 0; i < out.length; ) {
      const base = midiOf(out[i]);
      if (base === null) {
        i++;
        continue;
      }
      let j = i;
      while (j + 1 < out.length) {
        const next = midiOf(out[j + 1]);
        if (next === null || Math.abs(next - base) > 1) {
          break;
        }
        j++;
      }
      const run = j - i + 1;
      const before = i > 0 ? midiOf(out[i - 1]) : null;
      const after = j + 1 < out.length ? midiOf(out[j + 1]) : null;
      if (run <= 8 && before !== null && after !== null) {
        const rb = Math.round(before);
        const ra = Math.round(after);
        const rx = Math.round(base);
        let target = null;
        if (Math.abs(rb - ra) <= 1 && ra - rx >= 23 && ra - rx <= 25) {
          target = ra;
        } else if (ra - rb >= 11 && ra - rb <= 13 && rb - rx >= 11 && rb - rx <= 13) {
          target = ra - 12;
        }
        if (target !== null && target > base) {
          const delta = target - base;
          for (let k = i; k <= j; k++) {
            out[k].midi = target;
            const cell = out[k];
            if (typeof cell.midiF === "number") {
              cell.midiF = cell.midiF + delta;
            }
            cell.octLifted = true;
          }
        }
      }
      i = j + 1;
    }
  }
  return out;
}
function segmentByHysteresis(frames, opts = {}) {
  const hyst = opts.hystCents ?? 70;
  const confirm = Math.max(1, opts.confirmFrames ?? 2);
  const bridge = Math.max(0, opts.bridgeFrames ?? 4);
  const minLen = opts.minLenSec ?? 0.1;
  const displayMin = opts.displayMinLenSec ?? 0.07;
  const steps = [];
  for (let k = 1; k < frames.length; k += 1) {
    const d = frames[k].timeSec - frames[k - 1].timeSec;
    if (d > 0) {
      steps.push(d);
    }
  }
  steps.sort((x, y) => x - y);
  const dtSec = steps.length > 0 ? steps.length % 2 ? steps[Math.floor(steps.length / 2)] : (steps[steps.length / 2 - 1] + steps[steps.length / 2]) / 2 : 0.02322;
  const out = [];
  let cur = null;
  const close = (c) => {
    const dur = c.last - c.start + dtSec;
    if (dur + 1e-9 < displayMin) {
      return;
    }
    const s = c.midis.slice().sort((a, b) => a - b);
    const mean = s.reduce((x, y) => x + y, 0) / s.length;
    const midi = Math.round(mean);
    out.push({
      startSec: c.start,
      endSec: c.last,
      midi,
      note: midiToName(midi),
      depth: c.depthSum / Math.max(1, c.midis.length),
      amb: c.ambMax,
      aperiodicity: +Math.min(1, Math.max(0, (c.depthSum / Math.max(1, c.midis.length) - 0.15) / 0.65)).toFixed(3),
      weak: dur < minLen
    });
  };
  for (const f of frames) {
    if (f.midi === null) {
      if (cur) {
        cur.miss++;
        if (cur.miss > bridge) {
          close(cur);
          cur = null;
        }
      }
      continue;
    }
    if (!cur) {
      cur = { midis: [f.midi], start: f.timeSec, last: f.timeSec, depthSum: f.depth, ambMax: f.amb ?? 0, miss: 0 };
      continue;
    }
    const med = cur.midis.slice().sort((a, b) => a - b)[Math.floor(cur.midis.length / 2)];
    const devCents = Math.abs((f.midi - med) * 100);
    if (devCents > hyst) {
      cur.miss++;
      if (cur.miss >= confirm) {
        close(cur);
        cur = { midis: [f.midi], start: f.timeSec, last: f.timeSec, depthSum: f.depth, ambMax: f.amb ?? 0, miss: 0 };
        continue;
      }
    } else {
      cur.miss = 0;
      cur.midis.push(f.midi);
      if (cur.midis.length > 40) {
        cur.midis.shift();
      }
      cur.last = f.timeSec;
      cur.depthSum += f.depth;
      cur.ambMax = Math.max(cur.ambMax, f.amb ?? 0);
    }
  }
  if (cur) {
    close(cur);
  }
  return out;
}
function markOctaveAmbiguity(notes, opts = {}) {
  const minJump = opts.minJumpSemis ?? 12;
  const maxLen = opts.maxLenSec ?? 0.25;
  const maxNeighborDiff = opts.maxNeighborDiffSemis ?? 3;
  return notes.map((cur, i) => {
    const prev = notes[i - 1];
    const next = notes[i + 1];
    const away = !!prev && !!next && Math.abs(cur.midi - prev.midi) >= minJump && Math.abs(cur.midi - next.midi) >= minJump && Math.abs(prev.midi - next.midi) <= maxNeighborDiff && cur.endSec - cur.startSec <= maxLen;
    if (!away) {
      return cur;
    }
    return { ...cur, weak: true };
  });
}
function suppressOctaveSpikesDelete(notes, opts = {}) {
  const minJump = opts.minJumpSemis ?? 11;
  const maxLen = opts.maxLenSec ?? 0.25;
  const maxNeighborDiff = opts.maxNeighborDiffSemis ?? 3;
  const out = [];
  for (const cur of notes) {
    const prev = out[out.length - 1];
    const idx = notes.indexOf(cur);
    const next = notes[idx + 1];
    const isolated = !!prev && !!next && Math.abs(cur.midi - prev.midi) >= minJump && Math.abs(cur.midi - next.midi) >= minJump && Math.abs(prev.midi - next.midi) <= maxNeighborDiff && cur.endSec - cur.startSec <= maxLen;
    if (isolated) {
      out[out.length - 1] = { ...prev, endSec: Math.max(prev.endSec, next.startSec) };
      continue;
    }
    out.push(cur);
  }
  return out;
}
function* frameStream(pcm, sampleRate, opts = {}) {
  const frameSize = opts.frameSize ?? 2048;
  const hopSize = opts.hopSize ?? 1024;
  for (let off = 0; off + frameSize <= pcm.length; off += hopSize) {
    const frame = pcm.subarray(off, off + frameSize);
    const { midi, midiF, rms: frameRms, depth, amb, octFlag, octProven } = detectFrameMidi(frame, sampleRate, opts);
    yield {
      timeSec: (off + frameSize / 2) / sampleRate,
      midi,
      midiF,
      rms: frameRms,
      depth,
      amb,
      octFlag,
      ...octProven ? { octProven: true } : {}
    };
  }
}
function evidencePass(frames, pcm, sampleRate, opts) {
  if (frames.length === 0) {
    return frames;
  }
  let out = frames;
  if (opts.octaveEvidence) {
    out = applyOctaveEvidence(out, pcm, sampleRate, opts.frameSize ?? 2048, {
      pi: opts.octEvidencePi,
      window: opts.octEvidenceWindow
    }).rows;
  }
  if (opts.subharmonicLift) {
    out = applySubharmonicLift(
      out,
      pcm,
      sampleRate,
      opts.frameSize ?? 2048,
      opts.subLiftTheta === void 0 ? {} : { theta: opts.subLiftTheta }
    ).rows;
  }
  return out;
}
function analyzePcm(pcm, sampleRate, opts = {}) {
  const rawFrames = [...frameStream(pcm, sampleRate, opts)];
  const frames = stabilizeFrames(evidencePass(rawFrames, pcm, sampleRate, opts), { octaveDipLift: opts.octaveDipLift });
  if (opts.legacySegmentation) {
    return framesToNotes(frames, opts.minLenSec ?? 0.1);
  }
  const seg = segmentByHysteresis(frames, {
    minLenSec: opts.minLenSec ?? 0.1,
    hystCents: opts.hystCents,
    confirmFrames: opts.confirmFrames,
    bridgeFrames: opts.bridgeFrames
  });
  return opts.keepSpikes ? seg : markOctaveAmbiguity(seg);
}
async function analyzePcmChunked(pcm, sampleRate, opts = {}, onProgress, signal) {
  const hopSize = opts.hopSize ?? 1024;
  const chunkSec = opts.chunkSec ?? 2;
  const chunkFrames = Math.max(8, Math.round(chunkSec * sampleRate / hopSize));
  const frames = [];
  let inChunk = 0;
  for (const f of frameStream(pcm, sampleRate, opts)) {
    if (signal?.aborted) {
      throw new DOMException("aborted", "AbortError");
    }
    frames.push(f);
    if (++inChunk >= chunkFrames) {
      inChunk = 0;
      const done = frames[frames.length - 1].timeSec;
      const total = pcm.length / sampleRate;
      onProgress?.(total > 0 ? Math.min(99, done / total * 100) : 0);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }
  if (signal?.aborted) {
    throw new DOMException("aborted", "AbortError");
  }
  onProgress?.(100);
  const stab = stabilizeFrames(evidencePass(frames, pcm, sampleRate, opts), { octaveDipLift: opts.octaveDipLift });
  if (opts.legacySegmentation) {
    return framesToNotes(stab, opts.minLenSec ?? 0.1);
  }
  const seg = segmentByHysteresis(stab, {
    minLenSec: opts.minLenSec ?? 0.1,
    hystCents: opts.hystCents,
    confirmFrames: opts.confirmFrames,
    bridgeFrames: opts.bridgeFrames
  });
  return opts.keepSpikes ? seg : markOctaveAmbiguity(seg);
}
async function analyzeAudioRange(pcm, sampleRate, fromSec, toSec, opts = {}, padSec = 0.35, signal) {
  const a = Math.max(0, Math.floor((fromSec - padSec) * sampleRate));
  const b = Math.min(pcm.length, Math.ceil((toSec + padSec) * sampleRate));
  if (b - a < 4096) {
    return [];
  }
  const slice = pcm.subarray(a, b);
  const part = await analyzePcmChunked(slice, sampleRate, { ...opts, chunkSec: opts.chunkSec ?? 0.25 }, void 0, signal);
  const shift = a / sampleRate;
  return part.map((n) => ({ ...n, startSec: n.startSec + shift, endSec: n.endSec + shift })).filter((n) => n.endSec >= fromSec && n.startSec <= toSec);
}
function optsKey(opts) {
  return [
    opts.sampleRate ?? 48e3,
    opts.frameSize ?? 2048,
    opts.hopSize ?? 1024,
    opts.octMode ?? "off",
    opts.preferHarmonicOctave === false ? "harm0" : "harm1",
    opts.residueMode === "both" ? "res2" : "res0",
    opts.octProvenMode ?? "off",
    opts.octDebug ? "dbg1" : "dbg0",
    opts.octMargin ?? 0.15,
    opts.minRms ?? 0.012,
    opts.maxDepth ?? 0.8,
    opts.tolerance ?? 0.1,
    opts.minLenSec ?? 0.1,
    opts.hystCents ?? 70,
    Math.max(1, opts.confirmFrames ?? 2),
    Math.max(0, opts.bridgeFrames ?? 4),
    opts.displayMinLenSec ?? 0.07,
    opts.octaveEvidence ? `oct1:${opts.octEvidencePi ?? ""}:${opts.octEvidenceWindow ?? ""}` : "oct0",
    opts.subharmonicLift ? `sub1:${opts.subLiftTheta ?? ""}` : "sub0",
    opts.legacySegmentation ? "leg1" : "leg0",
    opts.octaveDipLift ? "dip1" : "dip0",
    opts.keepSpikes ? "spk1" : "spk0"
  ].join("|");
}
function analyzeOptionsKey(opts) {
  return optsKey(opts);
}
var pcmCache = /* @__PURE__ */ new Map();
var vocalsFrameCache = /* @__PURE__ */ new Map();
function clearDecodedCache(url) {
  if (!url) {
    pcmCache.clear();
    return;
  }
  for (const k of [...pcmCache.keys()]) {
    if (k === url || k.startsWith(`${url}|`)) {
      pcmCache.delete(k);
    }
  }
}
async function decodeVocals(url, opts = {}) {
  const cacheKey = `${url}|sr:${opts.sampleRate ?? 48e3}`;
  const cached = pcmCache.get(cacheKey);
  if (cached) {
    return cached;
  }
  const res = await fetch(url);
  const buf = await res.arrayBuffer();
  const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Ctx) {
    return null;
  }
  const ctx = new Ctx(1, 1, opts.sampleRate ?? 48e3);
  const audio = await ctx.decodeAudioData(buf);
  const value = { pcm: audio.getChannelData(0), sampleRate: audio.sampleRate };
  pcmCache.set(cacheKey, value);
  return value;
}
var vocalsCache = /* @__PURE__ */ new Map();
function clearVocalsCache(url) {
  if (url) {
    vocalsCache.delete(url);
  } else {
    vocalsCache.clear();
  }
}
function getCachedVocals(url) {
  return vocalsCache.get(url)?.notes;
}
async function analyzeVocalsFrames(url, opts = {}, onProgress, signal) {
  const key = optsKey(opts);
  const cached = vocalsFrameCache.get(url);
  if (cached && cached.key === key) {
    onProgress?.(100);
    return cached.frames;
  }
  const dec = await decodeVocals(url, opts);
  if (!dec) {
    return [];
  }
  const frames = [];
  const hop = opts.hopSize ?? 1024;
  const chunkFrames = Math.max(8, Math.round((opts.chunkSec ?? 0.25) * dec.sampleRate / hop));
  let inChunk = 0;
  for (const f of frameStream(dec.pcm, dec.sampleRate, opts)) {
    if (signal?.aborted) {
      throw new DOMException("aborted", "AbortError");
    }
    frames.push(f);
    if (++inChunk >= chunkFrames) {
      inChunk = 0;
      const total = dec.pcm.length / dec.sampleRate;
      onProgress?.(total > 0 ? Math.min(99, f.timeSec / total * 100) : 0);
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }
  if (signal?.aborted) {
    throw new DOMException("aborted", "AbortError");
  }
  onProgress?.(100);
  const withEvidence = evidencePass(frames, dec.pcm, dec.sampleRate, opts);
  vocalsFrameCache.set(url, { key, frames: withEvidence });
  return withEvidence;
}
function clearVocalsFramesCache(url) {
  if (url) {
    vocalsFrameCache.delete(url);
  } else {
    vocalsFrameCache.clear();
  }
}
async function analyzeVocalsUrl(url, opts = {}, onProgress, signal) {
  const key = optsKey(opts);
  const cached = vocalsCache.get(url);
  if (cached && cached.key === key) {
    onProgress?.(100);
    return cached.notes;
  }
  const res = await fetch(url);
  const buf = await res.arrayBuffer();
  const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!Ctx) {
    return [];
  }
  const ctx = new Ctx(1, 1, opts.sampleRate ?? 48e3);
  const audio = await ctx.decodeAudioData(buf);
  if (signal?.aborted) {
    throw new DOMException("aborted", "AbortError");
  }
  const pcm = audio.getChannelData(0);
  const notes = await analyzePcmChunked(pcm, audio.sampleRate, opts, onProgress, signal);
  vocalsCache.set(url, { key, notes });
  return notes;
}
function getVocalsUrl() {
  if (typeof window === "undefined") {
    return null;
  }
  const w = window;
  const candidates = [
    w.__belive?.trackUrls?.vocalsUrl,
    w.__belive?.hybridEngine?.vocalsUrl,
    w.__belive?.pipeline?.vocalsUrl
  ];
  for (const c of candidates) {
    if (typeof c === "string" && c.length > 0) {
      return c;
    }
  }
  return null;
}
export {
  analyzeAudioRange,
  analyzeOptionsKey,
  analyzePcm,
  analyzePcmChunked,
  analyzeVocalsFrames,
  analyzeVocalsUrl,
  clearDecodedCache,
  clearVocalsCache,
  clearVocalsFramesCache,
  decodeVocals,
  detectFrameMidi,
  framesToNotes,
  getCachedVocals,
  getVocalsUrl,
  markOctaveAmbiguity,
  midiToName,
  segmentByHysteresis,
  stabilizeFrames,
  suppressOctaveSpikesDelete
};
