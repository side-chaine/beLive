#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""702_1 · D0 prediction script (C2, SHA frozen before D0; read-only; NO resolver, NO D0 run).

Implements CEO REPLY-14 Q2 semantics:
  A = HIGH-period-consistent (hypothesis support only; NOT proof, NOT repair permission)
  B = period-doubling / subharmonic ambiguity -> abstain
  C = insufficient / conflicting evidence -> abstain
NEVER assigns TRUE_LOW (alt > 2*SE is only descriptive alternation evidence).
D0 result is always descriptive FINDING, never PASS/FAIL separation.
W per-run: M >= 8*T, N_eff >= 8; insufficient -> C; n_frames < 3 -> C (interior W too short).
Thresholds below are FROZEN pre-reg constants; changing them = new pre-reg SHA.
"""
import argparse
import json
import math
import os
import random
import sys

# ---- FROZEN pre-reg constants (do not tune after unblinding) ----
CONFIG = {
    "N_EFF_MIN": 8,
    "M_MIN_CYCLES": 8.0,
    "N_FRAMES_MIN": 3,
    "RHO_A_MIN": 0.55,
    "RHO_LOW": 0.30,
    "ALT_SE_MULT": 2.0,
    "T_TOL_REL": 0.03,
    "CMND_VALID_MAX": 0.50,
    "CMND_CONFLICT_DELTA": 0.05,
    "CYCLE_VECTOR_DISAGREE": 0.10,
    "ONSET_RMS_RATIO": 1.5,
    "ONSET_ABS": 0.05,
    "ONSET_FLUX_MULT": 3.0,
    "SE_Z": 1.96,
}

SR = 48000
N = 2048
FLOOR0 = 1e-4


def _norm_rho(x, lag):
    """Normalized cross-correlation at fractional lag (linear interpolation)."""
    if lag <= 1 or lag >= len(x) - 2:
        return 0.0
    m = int(math.floor(lag))
    frac = lag - m
    s = a = b = 0.0
    n = len(x) - m - 1
    for i in range(n):
        xv = x[i]
        yv = x[i + m] * (1.0 - frac) + x[i + m + 1] * frac
        s += xv * yv
        a += xv * xv
        b += yv * yv
    return s / math.sqrt(a * b + 1e-18)


def estimate_T_acf(x, sr, nominal_T):
    """Acoustic T from normalized ACF peak near nominal_T (parabolic refinement)."""
    lo = max(2, int(round(nominal_T * 0.85)))
    hi = min(len(x) - 2, int(round(nominal_T * 1.15)))
    best_lag = lo; best = -1e9
    vals = {}
    for lag in range(lo, hi + 1):
        v = _norm_rho(x, float(lag))
        vals[lag] = v
        if v > best:
            best = v; best_lag = lag
    s0 = vals.get(best_lag - 1, best)
    s1 = best
    s2 = vals.get(best_lag + 1, best)
    denom = 2 * (2 * s1 - s2 - s0)
    delta = 0.0 if abs(denom) < 1e-12 else (s2 - s0) / denom
    delta = max(-1.0, min(1.0, delta))
    return best_lag + delta, s1


def compute_cmnd(frame, t_need):
    tau_max = min(int(SR / 65), len(frame) - 2)
    T = min(tau_max, t_need)
    W = len(frame) - tau_max
    if W <= 0:
        return [1.0] * (T + 1)
    d = [0.0] * (T + 1)
    for tau in range(1, T + 1):
        s = 0.0
        for i in range(W):
            diff = frame[i] - frame[i + tau]
            s += diff * diff
        d[tau] = s
    cmnd = [1.0] * (T + 1)
    run = 0.0
    for tau in range(1, T + 1):
        safe = d[tau] if d[tau] > FLOOR0 else FLOOR0
        run += safe
        cmnd[tau] = (safe * tau) / run if run > 0 else 1.0
    return cmnd


def min_near(cmnd, lag, r=2):
    T = len(cmnd) - 1
    lo = max(2, int(round(lag)) - r)
    hi = min(T, int(round(lag)) + r)
    if hi < lo:
        return 1.0
    return min(cmnd[lo:hi + 1])


def se_rho(rho, n_eff):
    if n_eff <= 3:
        return float('nan')
    r = max(-0.999, min(0.999, rho))
    return (1.0 - r * r) / math.sqrt(n_eff - 3)


def analyze_signal(x, sr, nominal_fH, n_frames=10, onset_active=False, cycle_vector_alt=None):
    """Compute features on a stable window x (W per-run) for a nominal high hypothesis fH."""
    nominal_T = sr / nominal_fH
    T_hat, acf_peak = estimate_T_acf(x, sr, nominal_T)
    M = len(x)
    n_eff = int(math.floor(M / T_hat)) if T_hat > 0 else 0
    rho1 = _norm_rho(x, T_hat)
    rho2 = _norm_rho(x, 2.0 * T_hat)
    alt = rho2 - rho1
    sr1 = se_rho(rho1, n_eff)
    sr2 = se_rho(rho2, n_eff)
    se_alt = math.sqrt(sr1 * sr1 + sr2 * sr2) if (sr1 == sr1 and sr2 == sr2) else float('nan')
    t_need = int(min(int(sr / 65), max(2 * T_hat + 8, T_hat + 8)))
    frame = x[:N] if len(x) >= N else x + [0.0] * (N - len(x))
    cmnd = compute_cmnd(frame, t_need)
    tau = T_hat
    c_tau = min_near(cmnd, tau)
    c_2tau = min_near(cmnd, 2 * tau)
    c_half = min_near(cmnd, tau / 2.0)
    return {
        'T_nominal': nominal_T, 'T_hat': T_hat, 'acf_peak': acf_peak,
        'M': M, 'N_eff': n_eff, 'rho1': rho1, 'rho2': rho2, 'alt': alt,
        'se_rho1': sr1, 'se_rho2': sr2, 'se_alt': se_alt,
        'cmnd_tau': c_tau, 'cmnd_2tau': c_2tau, 'cmnd_half': c_half,
        'onset_active': bool(onset_active), 'n_frames': n_frames,
        'cycle_vector_alt': cycle_vector_alt,
    }


def classify_event(f):
    """CEO Q2 states: A/B/C; never TRUE_LOW; never repair permission."""
    reasons = []
    cfg = CONFIG
    n_eff = f.get('N_eff', 0) or 0
    M = f.get('M', 0) or 0
    T_hat = f.get('T_hat', 0) or 0
    T_nom = f.get('T_nominal', T_hat) or T_hat
    n_frames = f.get('n_frames', 99)
    rho1 = f.get('rho1', 0.0); rho2 = f.get('rho2', 0.0)
    alt = f.get('alt', rho2 - rho1)
    se_alt = f.get('se_alt', float('nan'))
    cmnd_tau = f.get('cmnd_tau', 1.0); cmnd_2tau = f.get('cmnd_2tau', 1.0)
    cmnd_half = f.get('cmnd_half', 1.0)
    # C: insufficient / conflicting
    if n_frames < cfg['N_FRAMES_MIN']:
        reasons.append('n_frames_lt_3')
    if n_eff < cfg['N_EFF_MIN']:
        reasons.append('N_eff_lt_8')
    if T_hat <= 0 or M < cfg['M_MIN_CYCLES'] * T_hat:
        reasons.append('M_lt_8T')
    if T_hat > 0 and abs(T_hat - T_nom) / T_nom > cfg['T_TOL_REL']:
        reasons.append('T_unstable')
    if f.get('onset_active'):
        reasons.append('onset_active')
    if rho1 < cfg['RHO_LOW'] and rho2 < cfg['RHO_LOW']:
        reasons.append('low_periodicity')
    if reasons:
        state = 'C'
    else:
        sig_alt = (se_alt == se_alt) and (alt > cfg['ALT_SE_MULT'] * se_alt) and (rho2 > rho1)
        competing = (cmnd_tau < cfg['CMND_VALID_MAX'] and cmnd_2tau < cfg['CMND_VALID_MAX']
                     and cmnd_2tau < cmnd_tau - cfg['CMND_CONFLICT_DELTA'])
        cv_dis = f.get('cycle_vector_alt')
        cv_conflict = (cv_dis is not None and abs(cv_dis - alt) > cfg['CYCLE_VECTOR_DISAGREE'])
        if sig_alt or competing or cv_conflict:
            state = 'B'
            if sig_alt: reasons.append('significant_alternation_2SE')
            if competing: reasons.append('competing_T_and_2T')
            if cv_conflict: reasons.append('cycle_vector_disagrees')
        elif (rho1 >= cfg['RHO_A_MIN'] and (se_alt != se_alt or abs(alt) <= cfg['ALT_SE_MULT'] * se_alt)
              and cmnd_tau < cfg['CMND_VALID_MAX']
              and not (cmnd_2tau < cmnd_tau - cfg['CMND_CONFLICT_DELTA'])):
            state = 'A'
            reasons.append('high_period_consistent_support_only')
        else:
            state = 'C'
            reasons.append('insufficient_or_conflicting')
    return {
        'state': state,
        'abstain': state in ('B', 'C'),
        'repair_allowed': False,
        'true_low_assigned': False,
        'descriptive_alternation_profile': bool((se_alt == se_alt) and alt > cfg['ALT_SE_MULT'] * se_alt and rho2 > rho1),
        'reasons': reasons,
    }


# ---------- synthetic generators ----------

def tone(f0, sr, dur, harmonics, noise=0.0, seed=1):
    rnd = random.Random(seed)
    n = int(sr * dur)
    x = []
    for i in range(n):
        t = i / sr
        v = 0.0
        for (k, a, ph) in harmonics:
            v += a * math.sin(2 * math.pi * k * f0 * t + ph)
        if noise:
            v += noise * (rnd.random() * 2.0 - 1.0)
        x.append(v)
    return x


def synth_cases():
    sr = SR
    dur = 0.12  # >= 8T at 392 Hz (T=122.4 -> 8T=979 samples=20ms); 0.12s = 5760 samples
    cases = []
    # A: high-period-consistent (784 Hz harmonics)
    h_high = [(1, 1.0, 0.0), (2, 0.5, 0.3), (3, 0.25, 0.7), (4, 0.15, 1.1)]
    cases.append(('A_high_period_consistent', tone(784.0, sr, dur, h_high, 0.02, 1), 784.0, 10, False, None, 'A'))
    # B: low odd-harmonic profile (392 Hz with odd harmonics) -> alternation, descriptive only
    h_low_odd = [(1, 0.6, 0.0), (2, 1.0, 0.2), (3, 0.5, 0.5), (4, 0.4, 0.8), (5, 0.2, 1.0)]
    cases.append(('B_low_odd_profile', tone(392.0, sr, dur, h_low_odd, 0.02, 2), 784.0, 10, False, None, 'B'))
    # B: period-doubling / subharmonic (784 with subharmonic 392 + odd components)
    h_pd = [(1, 0.35, 0.0), (2, 1.0, 0.2), (3, 0.25, 0.4), (4, 0.5, 0.7), (5, 0.15, 0.9)]
    cases.append(('B_period_doubling', tone(392.0, sr, dur, h_pd, 0.02, 3), 784.0, 10, False, None, 'B'))
    # physically indistinguishable: lower 392 with ONLY even harmonics = high 784 harmonics
    h_ind = [(2, 1.0, 0.0), (4, 0.5, 0.3), (6, 0.25, 0.7), (8, 0.15, 1.1)]
    cases.append(('physically_indistinguishable_even_only', tone(392.0, sr, dur, h_ind, 0.02, 4), 784.0, 10, False, None, 'NOT_REPAIR'))
    # C: onset / transition (forced onset flag; nonstationary tone also)
    cases.append(('C_onset_transition', tone(784.0, sr, dur, h_high, 0.05, 5), 784.0, 10, True, None, 'C'))
    # C: n=2 short run (interior W too short)
    cases.append(('C_n2_short_run', tone(784.0, sr, dur, h_high, 0.02, 6), 784.0, 2, False, None, 'C'))
    # C: low SNR / noise
    cases.append(('C_low_snr_noise', tone(784.0, sr, dur, [(1, 0.1, 0.0)], 1.0, 7), 784.0, 10, False, None, 'C'))
    # REAL_SHIFT control: high short note, no onset flag -> A or C, never repair
    cases.append(('REAL_SHIFT_high_short', tone(784.0, sr, dur, h_high, 0.02, 8), 784.0, 6, False, None, 'NOT_REPAIR'))
    out = []
    for name, x, fh, nf, onset, cv, expect in cases:
        f = analyze_signal(x, sr, fh, n_frames=nf, onset_active=onset, cycle_vector_alt=cv)
        c = classify_event(f)
        ok = False
        if expect == 'A':
            ok = c['state'] == 'A' and not c['repair_allowed'] and not c['true_low_assigned']
        elif expect == 'B':
            ok = c['state'] == 'B' and c['abstain'] and not c['repair_allowed'] and not c['true_low_assigned']
        elif expect == 'C':
            ok = c['state'] == 'C' and c['abstain'] and not c['repair_allowed'] and not c['true_low_assigned']
        elif expect == 'NOT_REPAIR':
            ok = (c['state'] in ('A', 'C')) and not c['repair_allowed'] and not c['true_low_assigned']
        out.append({'case': name, 'expected': expect, 'features': {k: (round(v, 4) if isinstance(v, float) else v) for k, v in f.items()},
                    'classification': c, 'pass': ok})
    return out


def evaluate_d0(d0_json, orchestration=None):
    """Consume 006 D0 JSON (no ref); compute states; descriptive power report; result always FINDING."""
    d = json.load(open(d0_json, encoding='utf-8')) if isinstance(d0_json, str) else d0_json
    events = d.get('events', [])
    rows = []
    for e in events:
        f = {
            'T_nominal': e.get('T_samples', e.get('T_nominal', 0.0)),
            'T_hat': e.get('T_hat', e.get('T_samples', 0.0)),
            'M': e.get('window', {}).get('length', e.get('M', 0)),
            'N_eff': e.get('N_eff', e.get('window', {}).get('n_eff', 0)),
            'rho1': e.get('rho1', 0.0), 'rho2': e.get('rho2', 0.0), 'alt': e.get('alt', 0.0),
            'se_alt': e.get('se_alt', float('nan')),
            'cmnd_tau': (e.get('cmnd') or {}).get('cmnd_tau', 1.0),
            'cmnd_2tau': (e.get('cmnd') or {}).get('cmnd_2tau', 1.0),
            'cmnd_half': (e.get('cmnd') or {}).get('cmnd_half', 1.0),
            'onset_active': bool((e.get('onset') or {}).get('onset_active', False)),
            'n_frames': e.get('frame_end', 0) - e.get('frame_start', 0) + 1,
            'cycle_vector_alt': e.get('cycle_vector_alt'),
        }
        c = classify_event(f)
        rows.append({'entry_id': e.get('entry_id', e.get('segment_id')), 'segment_id': e.get('segment_id'),
                     'state': c['state'], 'abstain': c['abstain'], 'reasons': c['reasons'],
                     'descriptive_alternation_profile': c['descriptive_alternation_profile'],
                     'rho1': f['rho1'], 'rho2': f['rho2'], 'alt': f['alt'], 'se_alt': f['se_alt'],
                     'N_eff': f['N_eff'], 'M': f['M']})
    n = len(rows)
    abst = sum(1 for r in rows if r['abstain'])
    states = {s: sum(1 for r in rows if r['state'] == s) for s in ('A', 'B', 'C')}
    report = {
        'schema': 'd0-power-report-v1',
        'result': 'FINDING (descriptive power measurement only; not PASS/FAIL separation)',
        'n_rows': n,
        'states': states,
        'abstain_fraction': (abst / n if n else None),
        'descriptive_alternation_fraction': (sum(1 for r in rows if r['descriptive_alternation_profile']) / n if n else None),
        'rows': rows,
        'notes': ['TRUE_LOW is never assigned', 'alt > 2*SE is descriptive alternation only, not proof of LOW',
                  'state A is HIGH-period-consistent hypothesis support only; repair_allowed=false everywhere',
                  'no thresholds tuned after unblinding; any change requires new pre-reg SHA']
    }
    return report


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--synthetic', action='store_true')
    ap.add_argument('--d0', default='')
    ap.add_argument('--json', default='')
    args = ap.parse_args()
    if args.synthetic:
        res = {'schema': 'd0-prediction-selftest-v1', 'config': CONFIG, 'cases': synth_cases()}
        res['all_pass'] = all(c['pass'] for c in res['cases'])
        out = res
    elif args.d0:
        out = evaluate_d0(args.d0)
    else:
        out = {'schema': 'd0-prediction-script-v1', 'config': CONFIG, 'note': 'use --synthetic or --d0 <006 D0 json>; D0 not run'}
    if args.json:
        json.dump(out, open(args.json, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(json.dumps(out, ensure_ascii=False, indent=1))


if __name__ == '__main__':
    main()
