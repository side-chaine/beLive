#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Candidate C (multi-candidate CMND + harmonic residual/odd-even/ACF + small classifier) — canonical simulation.
PRELIMINARY: training labels are OWNER-window directional provisional labels (OWNER-LABELS-PROPOSAL-2026-12-18)
+ A-15 ref-confirmed/ref_run_overlap (no ref artifacts). Not eligible for ACCEPT until OWNER confirms labels.
"""
import json
import math
import os
import struct
import sys
import time
import statistics

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import vj_metric_v2 as V
import candidate_eval as CE

SR = 48000
N = 2048
HOP = 1024
TAU_MAX = min(int(SR / 65), N - 2)
TAU_MIN = max(2, int(SR / 1050))
FLOOR0 = 1e-4

# ---------- audio helpers ----------

_PCM_CACHE = {}


def f32_path(case):
    cid = case['case']
    if case['ds'] == 'BTH9':
        man = json.load(open(os.path.join(V.BTH, 'manifest.json'), encoding='utf-8'))
        w = [x for x in man['windows'] if x['id'] == cid][0]
        return os.path.join(V.BTH, w['slice']['files']['f32'])
    if case['ds'] == 'BTH-2M10':
        return os.path.join(V.PILOT, 'bth-2m10/slices/BTH-2M10-slice.f32')
    return os.path.join(V.E3, 'out/slices', cid, 'slice.f32')


def load_pcm(case):
    cid = case['case']
    if cid not in _PCM_CACHE:
        b = open(f32_path(case), 'rb').read()
        _PCM_CACHE[cid] = struct.unpack('<%df' % (len(b) // 4), b)
    return _PCM_CACHE[cid]


def frame_at(pcm, row_idx):
    off = row_idx * HOP
    return [pcm[off + i] if 0 <= off + i < len(pcm) else 0.0 for i in range(N)]


def compute_cmnd_partial(frame, t_need):
    T = min(TAU_MAX, t_need, len(frame) - 1)
    W = len(frame) - min(TAU_MAX, len(frame) - 1)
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
    lo = max(TAU_MIN + 1, int(round(lag)) - r)
    hi = min(T - 1, int(round(lag)) + r)
    if hi < lo:
        return 1.0, int(round(lag))
    best = 1e9; bt = lo
    for t in range(lo, hi + 1):
        if cmnd[t] < best:
            best = cmnd[t]; bt = t
    return best, bt


def acf(x, lag):
    n = len(x)
    lag = int(round(lag))
    if lag <= 0 or lag >= n:
        return 0.0
    s = a = b = 0.0
    for i in range(n - lag):
        s += x[i] * x[i + lag]
        a += x[i] * x[i]
        b += x[i + lag] * x[i + lag]
    return s / math.sqrt(a * b + 1e-18)


def fft_mag(x):
    n = len(x)
    re = [x[i] * (0.5 - 0.5 * math.cos(2 * math.pi * i / n)) for i in range(n)]
    im = [0.0] * n
    j = 0
    for i in range(1, n):
        bit = n >> 1
        while j & bit:
            j ^= bit; bit >>= 1
        j ^= bit
        if i < j:
            re[i], re[j] = re[j], re[i]
            im[i], im[j] = im[j], im[i]
    length = 2
    while length <= n:
        ang = -2 * math.pi / length
        wr = math.cos(ang); wi = math.sin(ang)
        half = length // 2
        for i in range(0, n, length):
            cr = 1.0; ci = 0.0
            for k in range(half):
                ur = re[i + k]; ui = im[i + k]
                vr = re[i + k + half] * cr - im[i + k + half] * ci
                vi = re[i + k + half] * ci + im[i + k + half] * cr
                re[i + k] = ur + vr; im[i + k] = ui + vi
                re[i + k + half] = ur - vr; im[i + k + half] = ui - vi
                ncr = cr * wr - ci * wi
                ci = cr * wi + ci * wr
                cr = ncr
        length <<= 1
    return [math.hypot(re[i], im[i]) for i in range(n // 2)]


def energy_hz(mag, hz):
    b = int(round(hz * N / SR))
    lo = max(0, b - 1); hi = min(len(mag) - 1, b + 1)
    return max(mag[lo:hi + 1])


def features_for_event(case, rows, ev, pcm):
    row_idx = int(round((ev['t'] + ev['tEnd']) / 2.0 - case['s0'] - 0.0))
    # center frame index from event i..j
    idx = (ev['i'] + ev['j']) // 2
    row = rows[idx]
    frame = frame_at(pcm, idx)
    f = 440.0 * (2.0 ** ((ev['runMed'] - 69.0) / 12.0))
    tau = SR / f
    t_need = int(min(TAU_MAX, max(2 * tau + 6, tau + 6)))
    cmnd = compute_cmnd_partial(frame, t_need)
    c0, t0 = min_near(cmnd, tau)
    c2, t2 = min_near(cmnd, 2 * tau)
    ch, th = min_near(cmnd, tau / 2.0)
    a1 = acf(frame, t0)
    a2 = acf(frame, t2)
    mag = fft_mag(frame)
    e_f = energy_hz(mag, f)
    e_low = energy_hz(mag, f / 2.0)
    e_2f = energy_hz(mag, 2 * f)
    e_3f = energy_hz(mag, 3 * f)
    e_15 = energy_hz(mag, 1.5 * f)
    e_25 = energy_hz(mag, 2.5 * f)
    e_5f = energy_hz(mag, 5 * f)
    feats = {
        'e_lower_ratio': e_low / (e_f + 1e-9),
        'odd_even_lower': (e_low + e_15 + e_25) / (e_f + e_2f + e_3f + 1e-9),
        'odd_even_run': (e_f + e_3f + e_5f) / (e_2f + energy_hz(mag, 4 * f) + energy_hz(mag, 6 * f) + 1e-9),
        'acf_ratio_2tau': a2 / (a1 + 1e-9),
        'cmnd_ratio_2tau': c2 / (c0 + 1e-9),
        'cmnd_ratio_half': ch / (c0 + 1e-9),
        'depth': row.get('depth', 0.5),
        'rms': row.get('rms', 0.0),
    }
    return feats


# ---------- training labels ----------

OWNER_SEGMENTS = [
    # (id, t0, t1, proposed shift_for_overlapping_event, direction filter or None)
    ('S01', 62.84, 63.46, 1, 'lower'),
    ('S02', 63.779, 63.885, 0, None),
    ('S03', 66.125, 66.168, 0, None),
    ('S04', 68.600, 68.707, 0, None),
    ('S05', 79.032, 79.053, 1, None),
    ('S06', 91.237, 91.349, 1, None),
    ('S07', 93.099, 93.461, 1, None),
    ('S08', 118.453, 118.517, 1, None),
    ('S09', 121.397, 121.461, 1, None),
    ('S10', 125.789, 125.896, 1, None),
    ('S11', 126.195, 126.259, 1, None),
    ('S13', 133.384, 133.469, 1, None),
]
# 62.904/63.395 upper 79 inside S01 are real (ref_run_overlap) -> keep 0
OWNER_KEEP = [(62.904, 62.968), (63.395, 63.480)]


def owner_label(ev):
    mid = (ev['t'] + ev['tEnd']) / 2.0
    for a, b in OWNER_KEEP:
        if a - 0.02 <= mid <= b + 0.02:
            return 0
    for sid, a, b, lab, dirf in OWNER_SEGMENTS:
        if a - 0.03 <= mid <= b + 0.03:
            if dirf and ev['dir'] != dirf:
                continue
            return lab
    return None


def build_training(cases, mask):
    train = []
    for c in cases:
        rows = V.load_rows(c, 'stab')
        evs = V.vj_core(rows, c, mask=mask, with_ref=True)
        pcm = load_pcm(c)
        if c['case'] in V.OWNER:
            # use unique owner representatives later; here label per event and dedupe by time
            for e in evs:
                lab = owner_label(e)
                if lab is None:
                    continue
                train.append({'case': c['case'], 't': e['t'], 'midi': e['runMed'], 'label': lab,
                              'src': 'owner_provisional', 'features': features_for_event(c, rows, e, pcm)})
        elif c['ds'] == 'A-15':
            for e in evs:
                if e['ref_kind'] == 'VJ_confirmed':
                    lab = 1
                elif e['ref_kind'] == 'ref_run_overlap':
                    lab = 0
                else:
                    continue
                train.append({'case': c['case'], 't': e['t'], 'midi': e['runMed'], 'label': lab,
                              'src': 'A15_ref', 'features': features_for_event(c, rows, e, pcm)})
    # dedupe identical owner events across slices by (round(t,2), midi, label)
    seen = set(); out = []
    for x in train:
        key = (x['case'], round(x['t'], 3), round(x['midi']), x['label'])
        if key in seen:
            continue
        seen.add(key); out.append(x)
    return out


FEATURE_NAMES = ['e_lower_ratio', 'odd_even_lower', 'acf_ratio_2tau', 'cmnd_ratio_2tau', 'cmnd_ratio_half']


def standardize(train, names):
    means = [sum(x['features'][n] for x in train) / len(train) for n in names]
    stds = []
    for n, m in zip(names, means):
        v = sum((x['features'][n] - m) ** 2 for x in train) / len(train)
        stds.append(math.sqrt(v) + 1e-9)
    return means, stds


def fit_logreg(train, names, l2=0.05, lr=0.2, iters=1200):
    means, stds = standardize(train, names)
    X = [[(x['features'][n] - m) / s for n, m, s in zip(names, means, stds)] + [1.0] for x in train]
    y = [x['label'] for x in train]
    w = [0.0] * (len(names) + 1)
    for _ in range(iters):
        g = [0.0] * len(w)
        for xi, yi in zip(X, y):
            z = sum(wj * xj for wj, xj in zip(w, xi))
            p = 1.0 / (1.0 + math.exp(-max(-30.0, min(30.0, z))))
            err = p - yi
            for j in range(len(w)):
                g[j] += err * xi[j]
        for j in range(len(w) - 1):
            g[j] += l2 * w[j]
        n = len(X)
        for j in range(len(w)):
            w[j] -= lr * g[j] / n
    return {'w': w, 'means': means, 'stds': stds, 'names': names}


def predict(model, feats):
    x = [(feats[n] - m) / s for n, m, s in zip(model['names'], model['means'], model['stds'])] + [1.0]
    z = sum(wj * xj for wj, xj in zip(model['w'], x))
    p = 1.0 / (1.0 + math.exp(-max(-30.0, min(30.0, z))))
    return p


def loocv(train, names):
    ok = 0
    for i in range(len(train)):
        tr = train[:i] + train[i + 1:]
        m = fit_logreg(tr, names, iters=600)
        p = predict(m, train[i]['features'])
        if (p >= 0.5) == (train[i]['label'] == 1):
            ok += 1
    return ok, len(train)


_FEAT_CACHE = {}


def transform_C_factory(model):
    def transform(rows, case):
        mask = V.load_anomalies(V.DEFAULT_ANOM)
        evs = V.vj_core(rows, case, mask=mask, with_ref=True)
        pcm = load_pcm(case)
        out = [dict(r) for r in rows]
        for e in evs:
            key = (case['case'], round(e['t'], 3), e['midi'], e['runMed'])
            if key not in _FEAT_CACHE:
                _FEAT_CACHE[key] = features_for_event(case, rows, e, pcm)
            feats = _FEAT_CACHE[key]
            p = predict(model, feats)
            if p >= 0.5:
                shift = 12 if e['runMed'] < e['ctxmean'] else -12
                for i in range(e['i'], e['j'] + 1):
                    if out[i]['midi'] is not None:
                        out[i]['midi'] += shift
                    if out[i].get('midiF') is not None:
                        out[i]['midiF'] += shift
        return out
    return transform


if __name__ == '__main__':
    mask = V.load_anomalies(V.DEFAULT_ANOM)
    cases = V.load_cases()
    t0 = time.perf_counter()
    train = build_training(cases, mask)
    t_train_feat = time.perf_counter() - t0
    print('training events', len(train), 'labels', sum(x['label'] for x in train), 'feat_time_s', round(t_train_feat, 1))
    print('by src', {s: sum(1 for x in train if x['src'] == s) for s in ('owner_provisional', 'A15_ref')})
    model = fit_logreg(train, FEATURE_NAMES, iters=1500)
    train_ok = sum(1 for x in train if (predict(model, x['features']) >= 0.5) == (x['label'] == 1))
    loo_ok, loo_n = loocv(train, FEATURE_NAMES)
    print('weights', {n: round(w, 3) for n, w in zip(FEATURE_NAMES + ['bias'], model['w'])})
    print('train_acc', train_ok, '/', len(train), 'LOOCV', loo_ok, '/', loo_n)
    # feature table summary
    for x in train:
        print(' ', x['case'], x['t'], 'midi', x['midi'], 'label', x['label'], 'p', round(predict(model, x['features']), 2),
              {k: round(v, 2) for k, v in x['features'].items() if k in FEATURE_NAMES})
    t1 = time.perf_counter()
    resC = CE.eval_candidate('C_multi_candidate_classifier_PRELIMINARY', transform_C_factory(model), mask,
                             {'features': FEATURE_NAMES, 'train_n': len(train), 'loocv': [loo_ok, loo_n],
                              'labels': 'OWNER provisional + A15 ref (no artifacts); NOT confirmed'})
    t_eval = time.perf_counter() - t1
    CE.print_summary(resC)
    print('eval wall s', round(t_eval, 1), 'feature cache n', len(_FEAT_CACHE))
    resC['training'] = {'n': len(train), 'positives': sum(x['label'] for x in train), 'train_acc': [train_ok, len(train)],
                        'loocv': [loo_ok, loo_n], 'weights': dict(zip(FEATURE_NAMES + ['bias'], model['w'])),
                        'feature_time_s': round(t_train_feat, 2), 'eval_wall_s': round(t_eval, 1)}
    json.dump(resC, open(os.path.join(HERE, 'VJ-CANDIDATE-C-2026-12-18.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
