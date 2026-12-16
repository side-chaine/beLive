#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""006 · QG F1 · SYN-01..12 generator (spec 702_1-QG-F1-SYN-GENERATOR-SPEC-2026-12-16).

Pure Python 3 stdlib (numpy is NOT installed in this env — no dependency on it).
Deterministic: single seed 20261216, no wall-clock, no os.urandom.

Outputs (in this folder):
  SYN-01.wav .. SYN-12.wav    48 kHz mono WAV IEEE float32 (format tag 3), peak <= 0.25
  truth/SYN-xx.truth.json     exact per-frame truth on hop-1024 grid
  manifest.json               per-case metadata + sha256
  SHA256SUMS.txt              sha256sum -c compatible list
"""

import array
import hashlib
import json
import math
import os
import struct
import sys

SR = 48000
HOP = 1024
FRAME = 2048
SEED_BASE = 20261216
HERE = os.path.dirname(os.path.abspath(__file__))
TRUTH_DIR = os.path.join(HERE, "truth")


def smp(sec):
    """seconds -> integer sample index (round)."""
    return int(round(sec * SR))


# --------------------------------------------------------------------------- PRNG
class Rng:
    """xorshift32 (seed = 20261216 ^ caseIndex); uniform -> Box-Muller gaussian."""

    def __init__(self, seed):
        s = seed & 0xFFFFFFFF
        if s == 0:
            s = 0x9E3779B9
        self.s = s

    def next_u32(self):
        x = self.s
        x ^= (x << 13) & 0xFFFFFFFF
        x ^= x >> 17
        x ^= (x << 5) & 0xFFFFFFFF
        x &= 0xFFFFFFFF
        self.s = x
        return x

    def uniform(self):
        return (self.next_u32() + 0.5) / 4294967296.0

    def gauss(self):
        u1 = self.uniform()
        u2 = self.uniform()
        return math.sqrt(-2.0 * math.log(u1)) * math.cos(2.0 * math.pi * u2)

    def white(self, n):
        return [self.gauss() for _ in range(n)]

    def pink(self, n):
        """Paul Kellet pink filter over gaussian white (spec formula, per-sample)."""
        b0 = b1 = b2 = 0.0
        out = [0.0] * n
        for i in range(n):
            w = self.gauss()
            b0 = 0.99765 * b0 + 0.0990460 * w
            b1 = 0.96300 * b1 + 0.2965164 * w
            b2 = 0.57000 * b2 + 1.0526913 * w
            out[i] = b0 + b1 + b2 + 0.1848 * w
        return out


# --------------------------------------------------------------------------- synth primitives
def env_at(n, L, a, d):
    """linear attack (a samples) / decay (d samples); 1.0 on sustain."""
    if a > 0 and n < a:
        return n / a
    if d > 0 and n > L - 1 - d:
        return (L - 1 - n) / d
    return 1.0


def static_segment(L, comps, attack_ms, decay_ms):
    """Sum of sines with phase 0 at segment start: comps = [(freqHz, amp), ...]."""
    a = int(round(attack_ms * SR / 1000.0))
    d = int(round(decay_ms * SR / 1000.0))
    ws = [(2.0 * math.pi * f / SR, amp) for f, amp in comps if amp != 0.0]
    out = [0.0] * L
    for n in range(L):
        v = 0.0
        for w, amp in ws:
            v += amp * math.sin(w * n)
        out[n] = v * env_at(n, L, a, d)
    return out


def swept_segment(L, f_of_t, attack_ms, decay_ms):
    """Instantaneous-frequency sweep, phase 0 at sample 0 (midpoint-rule integration)."""
    a = int(round(attack_ms * SR / 1000.0))
    d = int(round(decay_ms * SR / 1000.0))
    out = [0.0] * L
    phi = 0.0
    tw = 2.0 * math.pi / SR
    for n in range(L):
        out[n] = math.sin(phi) * env_at(n, L, a, d)
        phi += tw * f_of_t((n + 0.5) / SR)
    return out


def add_into(buf, off, seg):
    for i, v in enumerate(seg):
        buf[off + i] += v


def midi_of(f):
    return 69.0 + 12.0 * math.log(f / 440.0) / math.log(2.0)


def db2lin(db):
    return 10.0 ** (db / 20.0)


def r9(x):
    return round(x, 9)


def seg_entry(seg_id, kind, t0, t1, f0s, f0e, atk, dec, **extra):
    d = {
        "id": seg_id,
        "kind": kind,
        "t0": r9(t0),
        "t1": r9(t1),
        "f0StartHz": f0s,
        "f0EndHz": f0e,
        "attackMs": atk,
        "decayMs": dec,
    }
    for k, v in extra.items():
        d[k] = v
    return d


# --------------------------------------------------------------------------- truth frames
def f0_at(seg, t):
    kind = seg["kind"]
    if kind == "vibrato":
        tl = t - seg["t0"]
        c = seg["depthCents"] * math.sin(2.0 * math.pi * seg["rateHz"] * tl)
        return seg["f0StartHz"] * (2.0 ** (c / 1200.0))
    if kind == "glissando":
        T = seg["t1"] - seg["t0"]
        ratio = seg["f0EndHz"] / seg["f0StartHz"]
        return seg["f0StartHz"] * (ratio ** ((t - seg["t0"]) / T))
    return seg["f0StartHz"]


def compute_frames(total_samples, segments):
    """Truth per frame on the analysis grid: timeSec=(i+1)*1024/48000."""
    nf = (total_samples - FRAME) // HOP + 1
    frames = []
    si = 0
    ns = len(segments)
    for i in range(nf):
        t = (i + 1) * HOP / SR
        while si < ns and segments[si]["t1"] <= t:
            si += 1
        seg = None
        if si < ns and segments[si]["t0"] <= t < segments[si]["t1"]:
            seg = segments[si]
        if seg is None:
            frames.append({"timeSec": t, "f0Hz": None, "midi": None, "voiced": False})
        else:
            f = f0_at(seg, t)
            frames.append({"timeSec": t, "f0Hz": round(f, 6), "midi": round(midi_of(f), 6), "voiced": True})
    return frames


# --------------------------------------------------------------------------- cases
def case_01():
    idx = 1
    freqs = [58, 65.4, 82.4, 110, 146.8, 196, 261.6, 329.6, 440, 523.25, 659.3, 880, 1046.5, 1080]
    tone_s, gap_s = 2.0, 0.25
    total = smp(len(freqs) * (tone_s + gap_s))
    buf = [0.0] * total
    segs = []
    for j, f in enumerate(freqs):
        t0 = j * (tone_s + gap_s)
        t1 = t0 + tone_s
        add_into(buf, smp(t0), static_segment(smp(tone_s), [(f, 1.0)], 20, 20))
        segs.append(seg_entry("s%02d" % (j + 1), "tone", t0, t1, f, f, 20, 20))
    formula = {
        "kind": "pure_tones", "tonesHz": freqs, "harmonics": 1,
        "toneSec": tone_s, "gapSec": gap_s, "attackMs": 20, "decayMs": 20,
        "phase": "0 at each segment start (sin(2*pi*f*n/sr))",
    }
    expectation = "|e|<=10 c on all tones; 0 octave frames; voiced>=95% of interior (edges 50 ms excluded)"
    return idx, buf, segs, formula, expectation


def case_02():
    idx = 2
    rate = 5.5
    variants = [(220, 25), (220, 50), (440, 25), (440, 50)]
    tone_s, gap_s = 3.0, 0.25
    total = smp(len(variants) * (tone_s + gap_s))
    buf = [0.0] * total
    segs = []
    for j, (f0, depth) in enumerate(variants):
        t0 = j * (tone_s + gap_s)
        t1 = t0 + tone_s

        def f_of_t(tl, f0=f0, depth=depth):
            c = depth * math.sin(2.0 * math.pi * rate * tl)
            return f0 * (2.0 ** (c / 1200.0))

        add_into(buf, smp(t0), swept_segment(smp(tone_s), f_of_t, 20, 20))
        segs.append(seg_entry("s%02d" % (j + 1), "vibrato", t0, t1, f0, f0, 20, 20,
                              depthCents=depth, rateHz=rate))
    formula = {
        "kind": "vibrato", "f0Hz": [220, 440], "depthCents": [25, 50], "rateHz": rate,
        "centsFormula": "cents(t_local)=A*sin(2*pi*5.5*t_local); f(t)=f0*2^(cents/1200)",
        "variants": [{"f0Hz": a, "depthCents": b} for a, b in variants],
        "toneSec": tone_s, "gapSec": gap_s, "attackMs": 20, "decayMs": 20,
    }
    expectation = "p95 |e|<=35 c over interior (edges 100 ms excluded); truth = instantaneous f0"
    return idx, buf, segs, formula, expectation


def case_03():
    idx = 3
    tone_s, gap_s = 1.0, 0.25
    variants = [(200.0, 400.0), (400.0, 200.0)]
    total = smp(len(variants) * (tone_s + gap_s))
    buf = [0.0] * total
    segs = []
    for j, (fs, fe) in enumerate(variants):
        t0 = j * (tone_s + gap_s)
        t1 = t0 + tone_s
        ratio = fe / fs

        def f_of_t(tl, fs=fs, ratio=ratio):
            return fs * (ratio ** (tl / tone_s))

        add_into(buf, smp(t0), swept_segment(smp(tone_s), f_of_t, 20, 20))
        segs.append(seg_entry("s%02d" % (j + 1), "glissando", t0, t1, fs, fe, 20, 20))
    formula = {
        "kind": "glissando_exponential_pitch", "1harmonic": True,
        "segments": [{"f0StartHz": a, "f0EndHz": b} for a, b in variants],
        "f0(t_local)": "f0Start*(f0End/f0Start)^(t_local/T)", "T": tone_s,
        "gapSec": gap_s, "attackMs": 20, "decayMs": 20,
    }
    expectation = "gross non-octave 2<|e|<9.5 st <=5% frames; 0 sustained octave events (n>=3)"
    return idx, buf, segs, formula, expectation


def case_04():
    idx = 4
    f0s = [110, 220]
    tone_s, gap_s = 2.0, 0.25
    total = smp(len(f0s) * (tone_s + gap_s))
    buf = [0.0] * total
    segs = []
    for j, f0 in enumerate(f0s):
        t0 = j * (tone_s + gap_s)
        t1 = t0 + tone_s
        comps = [(k * f0, 1.0) for k in range(2, 9)]  # H1=0, H2..H8 equal amplitude
        add_into(buf, smp(t0), static_segment(smp(tone_s), comps, 20, 20))
        segs.append(seg_entry("s%02d" % (j + 1), "missing_fundamental", t0, t1, f0, f0, 20, 20))
    formula = {
        "kind": "missing_fundamental", "f0Hz": f0s, "harmonics": "k=2..8 equal amplitude (H1=0)",
        "phases": "0", "toneSec": tone_s, "gapSec": gap_s, "attackMs": 20, "decayMs": 20,
    }
    expectation = "0 sustained octave-up (n>=3); short n=1 allowed"
    return idx, buf, segs, formula, expectation


def case_05():
    idx = 5
    variants = [(110, -12), (110, -20), (220, -12), (220, -20)]
    tone_s, gap_s = 2.0, 0.25
    total = smp(len(variants) * (tone_s + gap_s))
    buf = [0.0] * total
    segs = []
    for j, (f0, h1db) in enumerate(variants):
        t0 = j * (tone_s + gap_s)
        t1 = t0 + tone_s
        comps = [(1 * f0, db2lin(h1db)), (2 * f0, 1.0)] + [(k * f0, db2lin(-6)) for k in range(3, 9)]
        add_into(buf, smp(t0), static_segment(smp(tone_s), comps, 20, 20))
        segs.append(seg_entry("s%02d" % (j + 1), "weak_fundamental", t0, t1, f0, f0, 20, 20,
                              h1DB=h1db))
    formula = {
        "kind": "weak_fundamental", "f0Hz": [110, 220], "h1DB": [-12, -20],
        "h2DB": 0, "h3to8DB": -6,
        "variants": [{"f0Hz": a, "h1DB": b} for a, b in variants],
        "toneSec": tone_s, "gapSec": gap_s, "attackMs": 20, "decayMs": 20,
    }
    expectation = "0 sustained octave-up (class 230.3)"
    return idx, buf, segs, formula, expectation


def case_06():
    idx = 6
    variants = [(110, 6), (110, 12), (220, 6), (220, 12)]
    tone_s, gap_s = 2.0, 0.25
    total = smp(len(variants) * (tone_s + gap_s))
    buf = [0.0] * total
    segs = []
    for j, (f0, h2db) in enumerate(variants):
        t0 = j * (tone_s + gap_s)
        t1 = t0 + tone_s
        comps = [(1 * f0, 1.0), (2 * f0, db2lin(h2db))] + [(k * f0, db2lin(-6)) for k in range(3, 9)]
        add_into(buf, smp(t0), static_segment(smp(tone_s), comps, 20, 20))
        segs.append(seg_entry("s%02d" % (j + 1), "strong_second_harmonic", t0, t1, f0, f0, 20, 20,
                              h2DB=h2db))
    formula = {
        "kind": "strong_second_harmonic", "f0Hz": [110, 220], "h2DB": [6, 12],
        "h1DB": 0, "h3to8DB": -6,
        "variants": [{"f0Hz": a, "h2DB": b} for a, b in variants],
        "toneSec": tone_s, "gapSec": gap_s, "attackMs": 20, "decayMs": 20,
    }
    expectation = "0 sustained octave-up"
    return idx, buf, segs, formula, expectation


def case_07():
    idx = 7
    variants = [(220, -6), (220, -12), (311, -6), (311, -12)]
    tone_s, gap_s = 2.0, 0.25
    total = smp(len(variants) * (tone_s + gap_s))
    buf = [0.0] * total
    segs = []
    for j, (f0, subdb) in enumerate(variants):
        t0 = j * (tone_s + gap_s)
        t1 = t0 + tone_s
        comps = [(1 * f0, 1.0)] + [(k * f0, db2lin(-6)) for k in range(2, 7)] + [(f0 / 2.0, db2lin(subdb))]
        add_into(buf, smp(t0), static_segment(smp(tone_s), comps, 20, 20))
        segs.append(seg_entry("s%02d" % (j + 1), "subharmonic", t0, t1, f0, f0, 20, 20,
                              subDB=subdb))
    formula = {
        "kind": "subharmonic", "f0Hz": [220, 311], "subDB": [-6, -12],
        "h1DB": 0, "h2to6DB": -6,
        "variants": [{"f0Hz": a, "subDB": b} for a, b in variants],
        "toneSec": tone_s, "gapSec": gap_s, "attackMs": 20, "decayMs": 20,
    }
    expectation = "0 sustained octave-down (class 212.2/223.66); |e|<=25 c on stable part (interior, 50 ms edges excluded)"
    return idx, buf, segs, formula, expectation


def case_08():
    idx = 8
    attacks = [30, 80, 150, 30, 80]
    f0 = 220.0
    sil_s, tone_s = 0.5, 1.0
    total = smp(len(attacks) * (sil_s + tone_s))
    buf = [0.0] * total
    segs = []
    for j, atk in enumerate(attacks):
        t0 = j * (sil_s + tone_s) + sil_s
        t1 = t0 + tone_s
        add_into(buf, smp(t0), static_segment(smp(tone_s), [(f0, 1.0)], atk, 30))
        segs.append(seg_entry("s%02d" % (j + 1), "silence_attack", t0, t1, f0, f0, atk, 30))
    formula = {
        "kind": "silence_to_attack", "f0Hz": f0, "repeats": 5,
        "silenceSec": sil_s, "toneSec": tone_s,
        "attackMsCycle": attacks, "decayMs": 30,
    }
    expectation = ("after silence first voiced frame |e|<=25 c; 0 frames inherited from previous phrase "
                   "(first 2 frames after silence)")
    return idx, buf, segs, formula, expectation


def case_09():
    idx = 9
    f0 = 220.0
    tone_s, gap_s = 2.0, 0.25
    variants = [("white", 20), ("white", 10), ("white", 0), ("pink", 20), ("pink", 10), ("pink", 0)]
    total = smp(len(variants) * (tone_s + gap_s))
    buf = [0.0] * total
    segs = []
    rng = Rng(SEED_BASE ^ idx)
    rms_tone = 0.0
    for j, (ntype, snr) in enumerate(variants):
        t0 = j * (tone_s + gap_s)
        t1 = t0 + tone_s
        L = smp(tone_s)
        tone = static_segment(L, [(f0, 1.0)], 20, 20)
        # RMS of the tone over the 2.0 s segment (incl. ramps)
        e2 = 0.0
        for v in tone:
            e2 += v * v
        trms = math.sqrt(e2 / L)
        rms_tone = trms
        nz = rng.white(L) if ntype == "white" else rng.pink(L)
        e2n = 0.0
        for v in nz:
            e2n += v * v
        nrms = math.sqrt(e2n / L)
        target = trms / (10.0 ** (snr / 20.0))
        scale = target / nrms if nrms > 0 else 0.0
        off = smp(t0)
        for i in range(L):
            buf[off + i] += tone[i] + nz[i] * scale
        segs.append(seg_entry("s%02d" % (j + 1), "tone_plus_noise", t0, t1, f0, f0, 20, 20,
                              noiseType=ntype, snrDB=snr))
    formula = {
        "kind": "tone_plus_noise", "f0Hz": f0, "harmonics": 1,
        "noise": {"prng": "xorshift32", "seed": SEED_BASE ^ idx, "white": "uniform->Box-Muller gaussian",
                  "pink": "Paul Kellet (b0=.99765;b1=.96300;b2=.57000;+.1848w)"},
        "snrDefinition": "RMS(tone over the 2.0 s segment incl. ramps) / RMS(noise vector); noise only inside segment",
        "variants": [{"noiseType": a, "snrDB": b} for a, b in variants],
        "toneSec": tone_s, "gapSec": gap_s, "attackMs": 20, "decayMs": 20,
        "rmsToneInSegment": round(rms_tone, 6),
    }
    expectation = "SNR20: p95 |e|<=50 c; SNR10: p95 |e|<=100 c; SNR0: INCONCLUSIVE (report-only)"
    return idx, buf, segs, formula, expectation


def case_10():
    idx = 10
    total = smp(2.0)
    buf = [0.0] * total
    formula = {"kind": "silence", "durationSec": 2.0, "exactZeros": True}
    expectation = "false voiced <=1% frames (truth all unvoiced)"
    return idx, buf, [], formula, expectation


def case_11():
    idx = 11
    f0 = 220.0
    durs_ms = [40, 60, 80, 120]
    repeats = 10
    pause_s = 0.08
    segs = []
    # sample offsets accumulated in integers to stay exact
    off = 0
    buf = []
    per_dur = {}
    for dur_ms in durs_ms:
        L = int(round(dur_ms * SR / 1000.0))  # exact (40 ms = 1920 smp)
        P = smp(pause_s)
        atk_ms = min(5.0, 0.10 * dur_ms)
        a = int(round(atk_ms * SR / 1000.0))
        for r in range(repeats):
            tone = static_segment(L, [(f0, 1.0)], atk_ms, atk_ms)
            buf.extend(tone)
            buf.extend([0.0] * P)
            t0 = off / SR
            t1 = (off + L) / SR
            segs.append(seg_entry("d%d_r%02d" % (dur_ms, r + 1), "short_note", t0, t1, f0, f0,
                                  atk_ms, atk_ms))
            off += L + P
        per_dur[str(dur_ms)] = {"notes": repeats, "noteLenSamples": L, "attackMs": atk_ms}
    formula = {
        "kind": "short_notes", "f0Hz": f0, "durationsMs": durs_ms, "repeatsPerDuration": repeats,
        "pauseMs": 80, "attackDecayMs": "min(5 ms, 10% dur)",
        "perDuration": per_dur,
    }
    expectation = "notes >=80 ms: detected >=90%; 40 ms: INCONCLUSIVE; 60 ms: report-only (no gate)"
    return idx, buf, segs, formula, expectation


def case_12():
    idx = 12
    gap_s = 0.25
    # seq1: semitone steps 220 -> 233.08 -> 246.94 -> 220, 0.5 s each
    # seq2: real octave jumps 220 -> 110 -> 220, 0.75 s each
    seq1 = ([220.0, 233.08, 246.94, 220.0], 0.5, "step_semitone")
    seq2 = ([220.0, 110.0, 220.0], 0.75, "octave_jump")
    entries = []
    for freqs, dur, kind in (seq1, seq2):
        for k, f0 in enumerate(freqs):
            entries.append((f0, dur, kind, k + 1))
    buf = []
    off = 0
    segs = []
    for f0, dur, kind, kno in entries:
        L = smp(dur)
        G = smp(gap_s)
        buf.extend(static_segment(L, [(f0, 1.0)], 20, 20))
        buf.extend([0.0] * G)
        t0 = off / SR
        t1 = (off + L) / SR
        segs.append(seg_entry("s%02d" % (len(segs) + 1), kind, t0, t1, f0, f0, 20, 20))
        off += L + G
    formula = {
        "kind": "steps_and_octave_jumps",
        "semitoneStepsHz": seq1[0], "semitoneStepSec": 0.5,
        "octaveJumpsHz": seq2[0], "octaveJumpSec": 0.75,
        "gapSec": gap_s, "attackMs": 20, "decayMs": 20,
        "note": "each step is its own segment (0.25 s silence after it), single harmonic",
    }
    expectation = ("real octave jump recognised within 2 steps (<=42.67 ms): first frame of new octave "
                   "not later than 2 frames after the step; no sustained error >2 frames")
    return idx, buf, segs, formula, expectation


CASES = [case_01, case_02, case_03, case_04, case_05, case_06,
         case_07, case_08, case_09, case_10, case_11, case_12]


# --------------------------------------------------------------------------- io
def write_wav_float32(path, samples):
    """48 kHz mono WAV IEEE float32 (format tag 3) + fact chunk. Peak already normalised."""
    n = len(samples)
    data = array.array("f", samples)
    if sys.byteorder != "little":
        data.byteswap()
    raw = data.tobytes()
    fmt_payload = struct.pack("<HHIIHH", 3, 1, SR, SR * 4, 4, 32) + struct.pack("<H", 0)
    fmt_chunk = b"fmt " + struct.pack("<I", len(fmt_payload)) + fmt_payload
    fact_chunk = b"fact" + struct.pack("<I", 4) + struct.pack("<I", n)
    data_chunk = b"data" + struct.pack("<I", len(raw)) + raw
    riff_payload = b"WAVE" + fmt_chunk + fact_chunk + data_chunk
    header = b"RIFF" + struct.pack("<I", len(riff_payload)) + riff_payload
    with open(path, "wb") as fh:
        fh.write(header)


def sha256_of_file(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def main():
    os.makedirs(TRUTH_DIR, exist_ok=True)
    manifest_cases = []
    sums = {}
    for builder in CASES:
        idx, buf, segs, formula, expectation = builder()
        case_id = "SYN-%02d" % idx
        # normalise the case: linear scale to peak 0.25 (-12 dBFS); exact zeros stay zeros
        peak = 0.0
        for v in buf:
            av = abs(v)
            if av > peak:
                peak = av
        gain = 1.0
        if peak > 0.0:
            gain = 0.25 / peak
            buf = [v * gain for v in buf]
        # float32 view (what actually lands in the WAV)
        f32 = array.array("f", buf)
        peak32 = 0.0
        for v in f32:
            av = abs(v)
            if av > peak32:
                peak32 = av
        wav_name = "%s.wav" % case_id
        wav_path = os.path.join(HERE, wav_name)
        write_wav_float32(wav_path, buf)
        total = len(buf)
        frames = compute_frames(total, segs)
        truth = {
            "case": case_id,
            "seed": SEED_BASE ^ idx,
            "sr": SR,
            "durationSec": total / SR,
            "formula": formula,
            "segments": segs,
            "frames": frames,
        }
        truth_rel = "truth/%s.truth.json" % case_id
        truth_path = os.path.join(HERE, truth_rel)
        with open(truth_path, "w", encoding="utf-8") as fh:
            json.dump(truth, fh, ensure_ascii=False, separators=(",", ":"))
            fh.write("\n")
        wav_sha = sha256_of_file(wav_path)
        truth_sha = sha256_of_file(truth_path)
        sums[wav_name] = wav_sha
        sums[truth_rel] = truth_sha
        manifest_cases.append({
            "id": case_id,
            "caseIndex": idx,
            "seed": SEED_BASE ^ idx,
            "file": wav_name,
            "samples": total,
            "durationSec": total / SR,
            "frames": len(frames),
            "segments": len(segs),
            "format": "wav-float32-48k-mono (format tag 3)",
            "peakFloat32": peak32,
            "gainApplied": gain,
            "wavSha256": wav_sha,
            "truthFile": truth_rel,
            "truthSha256": truth_sha,
            "expectation": expectation,
            "formula": formula,
        })
        print("%s  samples=%d  dur=%.3fs  frames=%d  segs=%d  peak32=%.6f  wav=%s"
              % (case_id, total, total / SR, len(frames), len(segs), peak32, wav_sha[:16]))
    gen_sha = sha256_of_file(os.path.abspath(__file__))
    manifest = {
        "probe": "SYN-GENERATOR",
        "author": "006",
        "date": "2026-12-16",
        "spec": "702_1-QG-F1-SYN-GENERATOR-SPEC-2026-12-16 sha256 4dd367a9e89d97bc2d462c3509b55135db8112d22fd6e0a464dd504fd498c5c2e",
        "generator": "gen_syn.py",
        "generatorSha256": gen_sha,
        "seedBase": SEED_BASE,
        "sr": SR,
        "hop": HOP,
        "frameSize": FRAME,
        "cases": manifest_cases,
    }
    man_path = os.path.join(HERE, "manifest.json")
    with open(man_path, "w", encoding="utf-8") as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=1)
        fh.write("\n")
    sums["gen_syn.py"] = gen_sha
    sums["manifest.json"] = sha256_of_file(man_path)
    lines = ["%s  %s" % (sums[k], k) for k in sorted(sums.keys())]
    with open(os.path.join(HERE, "SHA256SUMS.txt"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n")
    print("manifest.json sha256=%s" % sums["manifest.json"])
    print("gen_syn.py   sha256=%s" % gen_sha)


if __name__ == "__main__":
    main()
