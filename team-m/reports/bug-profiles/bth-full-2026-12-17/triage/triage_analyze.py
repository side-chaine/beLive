#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""006 · BTH-FULL TRIAGE analyzer (read-only; OWNER GO 21:00).
Reads triage/out/<BTH-FULL-xx>/{frames.ndjson,call-meta.json} + manifest + BTH MIDI SMF (stdlib parser reused read-only from
e3e5_analyze.py via importlib) and computes per-window classes/branches/coverage/direction events/columns + 3:00 end-slice
energy/FFT facts. No product edits, no new thresholds/arms — classes/branches exactly as E3/E5 (MIN_RMS=0.012, |e| bands)."""
import json, os, math, bisect, hashlib, statistics, importlib.util, cmath, array, struct
from collections import Counter, OrderedDict

HERE = os.path.dirname(os.path.abspath(__file__))
BASE = os.path.normpath(os.path.join(HERE, '..'))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..', '..'))
OUT = os.path.join(HERE, 'out')
RUN_ID = '20261217a'
MANIFEST = os.path.join(BASE, 'manifest.json')
RUN_META = os.path.join(OUT, f'run-triage-{RUN_ID}.json')
MIDI_PATH = '/mnt/c/Users/nikit/Desktop/Референсы/Linkin Park - Breaking the Habit_vocals Melody - Linkin Park - Breaking the Habit_vocals Melody.mid'
MIDI_SHA_EXPECTED = '938050d28d34add696aba48e54b134c658bc57042035f1b2402f96bc606477b1'
MIN_RMS = 0.012


def sha(p):
    h = hashlib.sha256()
    with open(p, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()


def r2(x): return None if x is None else round(x, 2)
def r4(x): return None if x is None else round(x, 4)


def load_helpers():
    p = os.path.join(ROOT, 'team-m/reports/research-detector-2026-12-17/e3e5/e3e5_analyze.py')
    spec = importlib.util.spec_from_file_location('e3e5_analyze_ro', p)
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m, p


def alt_columns(of, idx, refvals):
    """Contour + stabilize columns on idx (same definitions as E3/E5 alt_columns)."""
    def col_stats(getv):
        oct_dn = oct_up = gross = far = missed = depth_supp = okc = 0
        for i in idx:
            f = of[i]; ref = refvals[i]
            go = getv(f)
            if go is None: continue
            if ref is None: continue
            if go['midiF'] is None or go.get('midi') is None:
                if f['rms'] is not None and f['rms'] >= MIN_RMS: missed += 1
                continue
            e = go['midiF'] * 100.0 - ref * 100.0; a = abs(e)
            if 950 <= a <= 1450:
                if e < 0: oct_dn += 1
                else: oct_up += 1
            elif 200 < a < 950: gross += 1
            elif a >= 950: far += 1
            elif a <= 50: okc += 1
            if go.get('depth') is not None and go['depth'] > 0.5: depth_supp += 1
        return {'octaveDown': oct_dn, 'octaveUp': oct_up, 'gross': gross, 'far': far, 'missed': missed, 'ok': okc, 'depth_gt_0.5': depth_supp}
    def get_stab(f):
        st = f.get('stab')
        if not st: return None
        return {'midi': st.get('midi') if 'midi' in st else None, 'midiF': st.get('midiF'), 'depth': st.get('depth')}
    def get_contour(f):
        c = f.get('contour')
        if not c: return None
        return {'midi': 0 if c.get('voiced') else None, 'midiF': (c.get('cents') / 100.0) if (c.get('voiced') and c.get('cents') is not None) else None, 'depth': None}
    return {'contour': col_stats(get_contour), 'stab': col_stats(get_stab)}


def raw_stats(of, idx):
    C = Counter(of[i]['class'] for i in idx)
    A = Counter(of[i]['branch'] for i in idx if of[i]['anomaly'])
    Es = [of[i]['e'] for i in idx if of[i]['paired'] and of[i]['e'] is not None]
    refAct = [i for i in idx if of[i]['refActive']]
    paired = [i for i in idx if of[i]['paired']]
    miss = [i for i in idx if of[i]['class'] == 'missed']
    gap = [i for i in idx if of[i]['class'] == 'out_while_ref_gap']
    sil = [i for i in idx if of[i]['class'] == 'silence']
    return {
        'n': len(idx), 'refActive': len(refAct), 'paired': len(paired),
        'refUncov': len(miss), 'outWhileRefGap': len(gap), 'silence': len(sil),
        'classes': dict(C), 'anomalyCount': sum(1 for i in idx if of[i]['anomaly']),
        'branchCounts': {k: v for k, v in A.items() if k is not None},
        'e_stats': {'n': len(Es), 'maxAbs': r2(max(abs(x) for x in Es)) if Es else None,
                    'medianAbs': r2(statistics.median(abs(x) for x in Es)) if Es else None},
    }


def direction_eval(of, primary_idx, inner_idx, direction):
    ps = set(primary_idx)
    def hit(f):
        e = f.get('e')
        if not (f.get('paired') and e is not None): return False
        return 950 <= abs(e) <= 1450 and ((e > 0) if direction == 'up' else (e < 0))
    prim_hits = [i for i in primary_idx if hit(of[i])]
    all_idx = sorted(inner_idx)
    # runs over consecutive frame indices in inner slice
    runs = []; cur = None
    for i in all_idx:
        if hit(of[i]):
            if cur is not None and cur['last_i'] == i - 1:
                cur['last_i'] = i; cur['n'] += 1; cur['idxs'].append(i)
            else:
                if cur: runs.append(cur)
                cur = {'first_i': i, 'last_i': i, 'n': 1, 'idxs': [i]}
        else:
            if cur: runs.append(cur); cur = None
    if cur: runs.append(cur)
    out_runs = []
    for r in runs:
        seg = [of[i] for i in r['idxs']]
        es = [f['e'] for f in seg if f['e'] is not None]
        out_runs.append({
            'kind': 'octdir', 'dir': direction, 'start_i': r['first_i'], 'end_i': r['last_i'], 'n': r['n'],
            'tStart': r4(seg[0]['tAbs']), 'tEnd': r4(seg[-1]['tAbs']),
            'durFrameMs': round(((r['n'] - 1) * 1024 + 2048) / 48000 * 1000.0, 1),
            'medianE': r2(statistics.median(es)) if es else None,
            'maxAbsE': r2(max(abs(x) for x in es)) if es else None,
            'inPrimary': any(i in ps for i in r['idxs']),
        })
    in_prim_runs = [r for r in out_runs if r['inPrimary']]
    # nearest hit (by first hit time) in slice
    nearest = None
    if out_runs:
        best = min(out_runs, key=lambda r: abs(r['tStart'] - of[primary_idx[len(primary_idx)//2]]['tAbs']))
        t0 = of[primary_idx[len(primary_idx)//2]]['tAbs']
        nearest = dict(best); nearest['deltaStart'] = round(best['tStart'] - t0, 4)
    status = 'hit_in_window' if prim_hits else ('hit_only_in_slice' if out_runs else 'no_hit')
    return {
        'direction': direction, 'status': status,
        'primaryHitFrames': len(prim_hits),
        'primaryHits': [{'i': i, 'tAbs': r4(of[i]['tAbs']), 'e': of[i]['e'], 'midiF': r2(of[i]['midiF']), 'refMidi': of[i]['refMidi'], 'depth': r4(of[i]['depth']), 'rms': r4(of[i]['rms'])} for i in prim_hits[:20]],
        'maxConsecutivePrimary': consec(primary_idx, hit, of),
        'sliceHitFrames': sum(1 for i in inner_idx if hit(of[i])),
        'sliceRuns': out_runs,
        'sliceRunsInWindow': in_prim_runs,
        'nearest': nearest,
    }


def consec(idx, hit, of):
    best = 0; cur = 0; last = None
    for i in sorted(idx):
        if hit(of[i]):
            cur = 1 if (last is None or last != i - 1) else cur + 1
            if cur > best: best = cur
            last = i
        else:
            cur = 0; last = None
    return best


def fft_radix2(x):
    n = len(x)
    j = 0
    x = list(x)
    for i in range(1, n):
        bit = n >> 1
        while j & bit:
            j ^= bit; bit >>= 1
        j ^= bit
        if i < j: x[i], x[j] = x[j], x[i]
    length = 2
    while length <= n:
        ang = -2 * math.pi / length
        wlen = cmath.exp(1j * ang)
        half = length // 2
        for i in range(0, n, length):
            w = 1 + 0j
            for k in range(half):
                u = x[i + k]; v = x[i + k + half] * w
                x[i + k] = u + v; x[i + k + half] = u - v
                w *= wlen
        length <<= 1
    return x


def spectral_probe(pcm, sr, t_rel, t_abs=None, N=4096):
    start = int(round(t_rel * sr)) - N // 2
    if start < 0: start = 0
    if start + N > len(pcm): start = max(0, len(pcm) - N)
    seg = [pcm[start + i] * (0.5 - 0.5 * math.cos(2 * math.pi * i / (N - 1))) for i in range(N)]
    sp = fft_radix2([complex(v, 0) for v in seg])
    mags = [abs(sp[k]) for k in range(N // 2)]
    freqs = [k * sr / N for k in range(N // 2)]
    # only 40..4000 Hz
    lo = next(k for k in range(len(freqs)) if freqs[k] >= 40)
    hi = next(k for k in range(len(freqs)) if freqs[k] > 4000)
    band = mags[lo:hi]
    rms = math.sqrt(sum(v * v for v in pcm[max(0, start):start + N]) / N)
    s = sum(v * v for v in band) or 1e-30
    centroid = sum(freqs[lo + k] * (band[k] ** 2) for k in range(len(band))) / s
    # peaks: top local maxima
    peaks = []
    for k in range(1, len(band) - 1):
        if band[k] > band[k - 1] and band[k] >= band[k + 1]:
            peaks.append((band[k], freqs[lo + k]))
    peaks.sort(reverse=True)
    top = []
    for m, f in peaks:
        if all(abs(f - tf) > 35 for _, tf in top):
            top.append((m, f))
        if len(top) >= 3: break
    # spectral flatness (power) in 40..4000 Hz (geometric/arith mean)
    pows = [b * b + 1e-30 for b in band]
    ar = sum(pows) / len(pows)
    geo = math.exp(sum(math.log(v) for v in pows) / len(pows))
    flat = math.sqrt(geo / ar) if ar > 0 else None
    peak_ratio = (max(band) / (statistics.median(band) + 1e-12)) if band else None
    return {
        'tAbs': r4(t_abs if t_abs is not None else t_rel), 'rms': round(rms, 6),
        'topPeaksHz': [round(f, 1) for _, f in top], 'topPeakMag': [round(m, 1) for m, _ in top],
        'centroidHz': round(centroid, 1), 'flatness': round(flat, 4) if flat is not None else None,
        'peakToMedian': round(peak_ratio, 2) if peak_ratio is not None else None,
    }


def end_analysis(w, frames, of, refvals, refnotes):
    """BTH-FULL-09 (3:00 end): energy/RMS timeline, spectral probe, voicing/octave facts."""
    f32 = os.path.join(BASE, w['slice']['files']['f32'])
    pcm = array.array('f')
    with open(f32, 'rb') as f: pcm.frombytes(f.read())
    sr = 48000
    s0 = w['slice']['start_s']; dur = w['slice']['dur_s']
    # per-0.5s energy from raw pcm
    step = 0.5
    timeline = []
    n_half = int(math.ceil(len(pcm) / sr / step))
    for k in range(n_half):
        a = int(k * step * sr); b = min(len(pcm), int((k + 1) * step * sr))
        if b <= a: break
        ch = pcm[a:b]
        rms = math.sqrt(sum(v * v for v in ch) / len(ch))
        peak = max(abs(v) for v in ch)
        zcr = sum(1 for i in range(1, len(ch)) if (ch[i] >= 0) != (ch[i - 1] >= 0)) / max(1, len(ch) - 1) * sr / 2
        t_abs = s0 + k * step
        fi = [i for i, fr in enumerate(frames) if t_abs <= fr['tAbs'] < t_abs + step]
        voiced = sum(1 for i in fi if of[i]['midi'] is not None)
        refact = sum(1 for i in fi if of[i]['refActive'])
        anom = sum(1 for i in fi if of[i]['anomaly'])
        timeline.append({'t': round(t_abs, 2), 'rms': round(rms, 5), 'peak': round(peak, 4),
                         'zcrHz': round(zcr, 1), 'frames': len(fi), 'voiced': voiced,
                         'refActive': refact, 'anomaly': anom})
    # spectral probes at each integer second from s0 to s0+dur (and at 180.0)
    probes = []
    for k in range(int(dur) + 1):
        t = s0 + k
        if t > s0 + dur: break
        probes.append(spectral_probe(pcm, sr, t - s0, t))
    # key facts
    thr = 0.002
    active = [x for x in timeline if x['rms'] >= thr]
    last_active = active[-1]['t'] if active else None
    first_active = active[0]['t'] if active else None
    last_loud = [x for x in timeline if x['rms'] >= MIN_RMS]
    # voiced after MIDI ends
    midi_last = max([rn['end'] for rn in refnotes if rn] or [0])
    idx_end = list(range(len(frames)))
    voiced_frames = [i for i in idx_end if frames[i]['midi'] is not None]
    out_gap = [i for i in idx_end if of[i]['class'] == 'out_while_ref_gap']
    prim_idx = [i for i, fr in enumerate(frames) if w['time_s'] - 0.5 - 1e-9 <= fr['tAbs'] <= w['time_s'] + 0.5 + 1e-9]
    prim = raw_stats(of, prim_idx)
    inner_all = list(range(len(frames)))
    whole = raw_stats(of, inner_all)
    # anomalies list (all slice)
    anoms = [{'i': i, 'tAbs': r4(of[i]['tAbs']), 'class': of[i]['class'], 'e': of[i]['e'], 'branch': of[i]['branch'],
              'midiF': r2(of[i]['midiF']), 'refMidi': of[i]['refMidi'], 'rms': r4(of[i]['rms']), 'depth': r4(of[i]['depth'])}
             for i in inner_all if of[i]['anomaly']]
    # voiced in last part (after last note)
    after_midi = [i for i in voiced_frames if frames[i]['tAbs'] > midi_last]
    # primary-window (3:00 ±0.5 c) voicing/pitch facts
    pfr = [frames[i] for i in prim_idx]
    pv = [f['midi'] for f in pfr if f['midi'] is not None]
    pseq = [f['midi'] for f in pfr if f['midi'] is not None]
    prim_voicing = {
        'frames': len(pfr), 'voiced': len(pv), 'midiDistinct': len(set(pv)),
        'midiMin': min(pv) if pv else None, 'midiMax': max(pv) if pv else None,
        'midiChangesPerFrame': sum(1 for a, b in zip(pseq, pseq[1:]) if a != b),
        'midiBigJumpsGE6': sum(1 for a, b in zip(pseq, pseq[1:]) if abs(a - b) >= 6),
        'midiSeq': pseq,
        'rmsMin': round(min(f['rms'] for f in pfr), 6), 'rmsMax': round(max(f['rms'] for f in pfr), 6),
        'rmsMean': round(sum(f['rms'] for f in pfr) / len(pfr), 6),
        'depthMean': round(sum(f['depth'] for f in pfr) / len(pfr), 4), 'depthMax': round(max(f['depth'] for f in pfr), 4),
        'rmsGE0012Frames': sum(1 for f in pfr if f['rms'] is not None and f['rms'] >= MIN_RMS),
        'refActive': sum(1 for i in prim_idx if of[i]['refActive']),
        'classes': dict(Counter(of[i]['class'] for i in prim_idx)),
        'anomalyCount': sum(1 for i in prim_idx if of[i]['anomaly']),
        'contourVoiced': sum(1 for f in pfr if isinstance(f.get('contour'), dict) and f['contour'].get('voiced')),
    }
    return {
        'window': w['id'], 'slice': {'start_s': s0, 'dur_s': dur, 'f32File': w['slice']['files']['f32']},
        'midiLastNoteEnd_s': r4(midi_last),
        'timeline_0p5s': timeline,
        'spectral_probes_1s': probes,
        'primaryVoicing': prim_voicing,
        'facts': {
            'firstRms>=0.002_s': first_active, 'lastRms>=0.002_s': last_active,
            'lastRms>=0.012_s': last_loud[-1]['t'] if last_loud else None,
            'maxRms': max(x['rms'] for x in timeline), 'maxPeak': max(x['peak'] for x in timeline),
            'timelineRmsAfter190s': [x['rms'] for x in timeline if x['t'] >= 190.0],
            'voicedFramesWhole': len(voiced_frames), 'framesWhole': len(frames),
            'voicedFramesAfterLastRefNote': len(after_midi),
            'lastVoicedT': r4(frames[voiced_frames[-1]]['tAbs']) if voiced_frames else None,
            'outWhileRefGapWhole': len(out_gap),
            'anomaliesWhole': len(anoms), 'anomaliesPrimary': prim['anomalyCount'],
            'primary': prim, 'whole': whole,
            'anomalyListHead': anoms[:25],
        },
    }


def main():
    manifest = json.load(open(MANIFEST, encoding='utf-8'))
    manifest_sha = sha(MANIFEST)
    run_meta = json.load(open(RUN_META, encoding='utf-8'))
    run_meta_sha = sha(RUN_META)
    H, e3_path = load_helpers()
    smf_notes, Ref, classify_frame = H.smf_notes, H.Ref, H.classify_frame
    midi_sha = sha(MIDI_PATH)
    info, notes = smf_notes(MIDI_PATH)
    ref = Ref(notes)
    midi_ok = (midi_sha == MIDI_SHA_EXPECTED)
    result = {
        'triage_id': 'BTH-FULL-TRIAGE-2026-12-17', 'author': '006 (Диагност, WSL/Linux)', 'to': '007 / OWNER',
        'runId': RUN_ID, 'basis': 'OWNER GO 17.12 ~21:00 «работаем с результатом / по конкретике» через 007; manifest BTH-FULL-WINDOWS-2026-12-17',
        'manifest': {'path': 'team-m/reports/bug-profiles/bth-full-2026-12-17/manifest.json', 'sha256': manifest_sha},
        'run_meta': {'path': 'team-m/reports/bug-profiles/bth-full-2026-12-17/triage/out/run-triage-20261217a.json', 'sha256': run_meta_sha,
                     'cases': len(run_meta.get('cases', {})), 'errors': len(run_meta.get('errors', [])),
                     'assertFailures': run_meta.get('asserts', {}).get('failures', []),
                     'parityAllZero': run_meta.get('asserts', {}).get('parityAllZero'), 'sliceAllOk': run_meta.get('asserts', {}).get('sliceAllOk'),
                     'scriptSha': run_meta.get('scriptSha')},
        'scripts': {'triage_runner.mjs': sha(os.path.join(HERE, 'triage_runner.mjs')),
                    'triage_analyze.py': sha(os.path.join(HERE, 'triage_analyze.py')),
                    'triage_end_probe.mjs': sha(os.path.join(HERE, 'triage_end_probe.mjs')),
                    'e3e5_analyze.py (helpers, read-only)': sha(e3_path)},
        'tree': run_meta.get('tree'),
        'tech': {
            'optionsRequested': run_meta.get('optionsRequested'),
            'freshBrowserPerWindow': run_meta.get('freshBrowserPerWindow'), 'freshContextPerWindow': run_meta.get('freshContextPerWindow'),
            'clears': {cid: c.get('clears') for cid, c in run_meta.get('cases', {}).items()},
            'urlFlags': {cid: {'search': None} for cid in run_meta.get('cases', {})},
            'algorithmVersion': run_meta.get('cases', {}).get('BTH-FULL-01', {}).get('algorithmVersion'),
            'optionsKeyRaw': run_meta.get('cases', {}).get('BTH-FULL-01', {}).get('optsKeyRaw'),
            'optionsKeyDbg': run_meta.get('cases', {}).get('BTH-FULL-01', {}).get('optionsKeyDbg'),
            'variant': run_meta.get('cases', {}).get('BTH-FULL-01', {}).get('variant'),
            'octFlagValuesAll': sorted({str(x) for c in run_meta.get('cases', {}).values() for x in c.get('octFlagValues', [])}),
            'note': 'URL flags пусты в каждом окне (call-meta.json urlFlags.search=="" и assertFails не содержит search); clears=true; свежий browser+context на окно.',
        },
        'midi_reference': {'path': MIDI_PATH, 'sha256': midi_sha, 'shaExpected': MIDI_SHA_EXPECTED, 'shaOk': midi_ok, 'info': info},
        'windows': OrderedDict(),
    }
    # re-capture per-window urlFlags & clears from call-meta directly
    url_flags = {}; clears = {}; tech_per = {}
    for w in manifest['windows']:
        cid = w['id']
        cm = json.load(open(os.path.join(OUT, cid, 'call-meta.json'), encoding='utf-8'))
        url_flags[cid] = cm.get('urlFlags', {}).get('search')
        clears[cid] = cm.get('clears')
        tech_per[cid] = {'identity': cm.get('identity'), 'algorithmVersion': cm.get('algorithmVersion'), 'variant': cm.get('variant'),
                         'freshBrowserPerWindow': cm.get('freshBrowserPerWindow'), 'freshContextPerWindow': cm.get('freshContextPerWindow'),
                         'sliceShaOk': cm.get('slice', {}).get('sliceShaOk'), 'parity': cm.get('parity', {}).get('mismatch'),
                         'pageErrors': len(cm.get('pageErrors', [])), 'consoleErrors': len(cm.get('consoleErrors', []))}
    result['tech']['urlFlagsSearchPerWindow'] = url_flags
    result['tech']['clearsPerWindow'] = clears
    result['tech']['perWindow'] = tech_per

    OWNER_DIRS = {
        'BTH-FULL-01': ['down'], 'BTH-FULL-02': ['up'], 'BTH-FULL-03': ['up'], 'BTH-FULL-04': ['up'],
        'BTH-FULL-05': ['down', 'up'], 'BTH-FULL-06': ['up'], 'BTH-FULL-07': ['up'], 'BTH-FULL-08': ['down'],
        'BTH-FULL-09': [],
    }
    OWNER_DESC = {
        'BTH-FULL-01': '«нижние отскоки — 3 подряд»', 'BTH-FULL-02': '«верхний отскок»',
        'BTH-FULL-03': '«верхний отскок»', 'BTH-FULL-04': '«верхний отскок»',
        'BTH-FULL-05': '«нижний отскок» + «верхний отскок» (два скрина, один тайм-код)',
        'BTH-FULL-06': '«верхний»', 'BTH-FULL-07': '«верхний»', 'BTH-FULL-08': '«на октаву ниже»',
        'BTH-FULL-09': '«вот тут в конце шум !»',
    }
    for w in manifest['windows']:
        cid = w['id']
        frames = [json.loads(l) for l in open(os.path.join(OUT, cid, 'frames.ndjson'), encoding='utf-8') if l.strip()]
        cm = json.load(open(os.path.join(OUT, cid, 'call-meta.json'), encoding='utf-8'))
        refnotes = [ref.at(fr['tAbs']) for fr in frames]
        refvals = [rn['midi'] if rn else None for rn in refnotes]
        of = []
        for i, (fr, rn) in enumerate(zip(frames, refnotes)):
            nb_quiet = any((frames[k].get('rms') is not None and frames[k]['rms'] < MIN_RMS) for k in (i - 1, i + 1) if 0 <= k < len(frames))
            of.append(classify_frame(fr, rn, None, nb_quiet=nb_quiet))
        t0 = w['time_s']; s0 = w['slice']['start_s']; sdur = w['slice']['dur_s']
        primary_idx = [i for i, f in enumerate(frames) if t0 - 0.5 - 1e-9 <= f['tAbs'] <= t0 + 0.5 + 1e-9]
        inner_idx = [i for i, f in enumerate(frames) if s0 + 0.5 - 1e-9 <= f['tAbs'] <= s0 + sdur - 0.5 + 1e-9]
        # E3-like window branch from primary anomalies
        ev = [i for i in primary_idx if of[i]['anomaly']]
        bc = Counter(of[i]['branch'] for i in ev)
        if not ev:
            wbranch = 'fundamental_ok'; dominant = None; share = None; unambiguous = True
        else:
            top, cnt = bc.most_common(1)[0]
            share = round(cnt / len(ev), 4); dominant = top
            if top in ('ambiguous_probes_both', 'other_or_ambiguous'):
                wbranch = 'AMBIGUOUS'; unambiguous = False
            elif share >= 0.5:
                wbranch = top; unambiguous = True
            else:
                wbranch = 'AMBIGUOUS'; unambiguous = False
        dirs = OWNER_DIRS.get(cid, [])
        dir_results = {d: direction_eval(of, primary_idx, inner_idx, d) for d in dirs}
        prim_stats = raw_stats(of, primary_idx)
        inner_stats = raw_stats(of, inner_idx)
        columns_primary = alt_columns(of, primary_idx, refvals)
        columns_inner = alt_columns(of, inner_idx, refvals)
        # 3 подряд (BTH-FULL-01) — runs of octave-down frames primary/slice from dir eval
        oct_down_info = None
        if cid == 'BTH-FULL-01':
            de = dir_results.get('down', {})
            oct_down_info = {
                'primaryHitFrames': de.get('primaryHitFrames'), 'maxConsecutivePrimary': de.get('maxConsecutivePrimary'),
                'sliceRuns': de.get('sliceRuns'), 'sliceRunsInWindow': de.get('sliceRunsInWindow'),
                'countRunsInWindow': len(de.get('sliceRunsInWindow', [])),
                'note': '«3 подряд» = число подряд идущих oct-down кадров/эпизодов в ±0.5 c; см. sliceRuns',
            }
        # owner compare with explicit facts
        match_parts = []
        if dirs:
            statuses = {d: dir_results[d]['status'] for d in dirs}
            for d in dirs:
                r = dir_results[d]
                ph = r['primaryHits']
                if ph:
                    es = [h['e'] for h in ph if h['e'] is not None]
                    ts = [h['tAbs'] for h in ph]
                    match_parts.append(f"{d}: в ±0.5 c {len(ph)} кадр(ов) ({min(ts)}–{max(ts)} c, e={min(es):.2f}…{max(es):.2f}¢, consec<= {r['maxConsecutivePrimary']})")
                else:
                    runs = r['sliceRuns']
                    if runs:
                        near = r.get('nearest')
                        up_to = runs[:4]
                        sm = '; '.join(f"{x['tStart']}–{x['tEnd']} (n={x['n']}, medE={x['medianE']}¢)" for x in up_to)
                        more = f" (+ещё {len(runs)-len(up_to)} серий)" if len(runs) > len(up_to) else ''
                        match_parts.append(f"{d}: в ±0.5 c 0; серии в срезе: {sm}{more}; ближайшая Δ={near['deltaStart']} c" if near else f"{d}: в ±0.5 c 0")
                    else:
                        match_parts.append(f"{d}: в ±0.5 c 0; octave-серий в срезе нет")
            if all(v == 'hit_in_window' for v in statuses.values()):
                owner_match = 'совпало'
            elif any(v == 'hit_in_window' for v in statuses.values()):
                owner_match = 'частично'
            elif any(v == 'hit_only_in_slice' for v in statuses.values()):
                owner_match = 'частично (событие в срезе вне ±0.5 c)'
            else:
                owner_match = 'не совпало (в raw нет octave-события по этому направлению)'
        else:
            owner_match = 'см. 3:00 end-анализ (шум/энергия/спектр)'
        owner_match_detail = '; '.join(match_parts) if match_parts else None
        # events detail in primary anomalies (like E3)
        event_detail = [{'i': i, 'tAbs': r4(of[i]['tAbs']), 'class': of[i]['class'], 'e': of[i]['e'],
                         'midiF': r2(of[i]['midiF']), 'refMidi': of[i]['refMidi'], 'depth': r4(of[i]['depth']),
                         'rms': r4(of[i]['rms']), 'tauPick': of[i]['tauPick'], 'branch': of[i]['branch'],
                         'eProbeHarm': of[i]['flags'].get('e_probe_harm'), 'eProbeTol0': of[i]['flags'].get('e_probe_tol0')}
                        for i in ev[:20]]
        # all anomaly/event runs in inner slice (same class grouping as E3 derive_runs)
        runs = []
        cur = None
        for i in inner_idx:
            f = of[i]
            if not f['anomaly']:
                if cur: runs.append(cur); cur = None
                continue
            if f['class'] in ('octave_down', 'octave_up'): grp = f['class']
            elif f['class'] == 'missed': grp = 'missed'
            elif f['class'] == 'gross': grp = 'gross'
            elif f['class'] == 'far': grp = 'far'
            else: grp = 'depth_or_other'
            if cur and cur['grp'] == grp and cur['end_i'] == i - 1:
                cur['end_i'] = i; cur['n'] += 1
            else:
                if cur: runs.append(cur)
                cur = {'start_i': i, 'end_i': i, 'n': 1, 'grp': grp}
        if cur: runs.append(cur)
        runs_out = []
        for r in runs:
            seg = [of[i] for i in range(r['start_i'], r['end_i'] + 1)]
            es = [f['e'] for f in seg if f['e'] is not None]
            runs_out.append({'class': r['grp'], 'start_i': r['start_i'], 'end_i': r['end_i'], 'n': r['n'],
                             'tStart': r4(seg[0]['tAbs']), 'tEnd': r4(seg[-1]['tAbs']),
                             'maxAbsE': r2(max(abs(x) for x in es)) if es else None,
                             'DcovMs': round(((r['n'] - 1) * 1024 + 2048) / 48000 * 1000.0, 1)})
        rec = {
            'id': cid, 'time': w['time'], 'time_s': t0, 'section': w['section'], 'bp': w['bp'],
            'status': w['status'], 'owner_comments': w['owner_comments'], 'owner_dirs': dirs, 'owner_desc': OWNER_DESC.get(cid),
            'owner_match': owner_match, 'owner_match_detail': owner_match_detail,
            'slice': {'start_s': s0, 'dur_s': sdur, 'wavFile': w['slice']['files']['wav'], 'f32File': w['slice']['files']['f32'],
                      'wavSha256': w['slice']['sha256']['wav'], 'f32Sha256': w['slice']['sha256']['f32'],
                      'sliceShaOk': tech_per[cid]['sliceShaOk']},
            'call_meta_sha256': cm.get('sha256', {}) and sha(os.path.join(OUT, cid, 'call-meta.json')),
            'parityMismatch': cm['parity']['mismatch'], 'rowsLen': cm['rowsLen'],
            'primary': prim_stats, 'inner': inner_stats,
            'e3': {'windowBranch': wbranch, 'unambiguous': unambiguous, 'dominantRaw': dominant, 'dominantShare': share,
                   'eventFrames': len(ev), 'branchCounts': dict(bc), 'eventDetail': event_detail},
            'directionResults': dir_results, 'runsInner': runs_out,
            'columns': {'primary': columns_primary, 'inner': columns_inner},
            'coverage': {'primary': {'refActive': prim_stats['refActive'], 'n': prim_stats['n'],
                                     'refActivePct': round(100.0 * prim_stats['refActive'] / max(1, prim_stats['n']), 1),
                                     'paired': prim_stats['paired'], 'refUncov': prim_stats['refUncov']},
                         'inner': {'refActive': inner_stats['refActive'], 'n': inner_stats['n'],
                                   'refActivePct': round(100.0 * inner_stats['refActive'] / max(1, inner_stats['n']), 1),
                                   'paired': inner_stats['paired'], 'refUncov': inner_stats['refUncov']}},
            'tech': tech_per[cid],
        }
        if oct_down_info: rec['octDown3InRow'] = oct_down_info
        # annotated ndjson for evidence
        ann = []
        for i, (f, rn) in enumerate(zip(frames, refnotes)):
            ann.append(json.dumps({
                'i': i, 'timeSec': f['timeSec'], 'tAbs': f['tAbs'], 'midi': f['midi'], 'midiF': f['midiF'],
                'rms': f['rms'], 'depth': f['depth'], 'amb': f['amb'], 'octFlag': f['octFlag'], 'tauPick': f['tauPick'],
                'probeHarm': f['probeHarm'], 'probeTol0': f['probeTol0'],
                'refMidi': refvals[i], 'refActive': of[i]['refActive'], 'e': of[i]['e'], 'class': of[i]['class'],
                'anomaly': of[i]['anomaly'], 'branch': of[i]['branch'], 'flags': of[i]['flags'],
                'stab': f.get('stab'), 'contour': f.get('contour'),
            }, ensure_ascii=False))
        ap = os.path.join(OUT, cid, 'frames-annotated.ndjson')
        open(ap, 'w', encoding='utf-8').write('\n'.join(ann) + '\n')
        rec['framesAnnotatedSha256'] = sha(ap)
        result['windows'][cid] = rec
        print(cid, w['time'], 'branch', wbranch, 'ev', len(ev), 'owner', owner_match,
              'dirs', {d: dir_results[d]['status'] for d in dirs}, 'prim', prim_stats['classes'], 'anom', prim_stats['anomalyCount'])
    # 3:00 end analysis
    w9 = [w for w in manifest['windows'] if w['id'] == 'BTH-FULL-09'][0]
    fr9 = [json.loads(l) for l in open(os.path.join(OUT, 'BTH-FULL-09', 'frames.ndjson'), encoding='utf-8') if l.strip()]
    rn9 = [ref.at(fr['tAbs']) for fr in fr9]
    of9 = [classify_frame(fr, rn, None, nb_quiet=False) for fr, rn in zip(fr9, rn9)]
    result['end_3m00'] = end_analysis(w9, fr9, of9, [rn['midi'] if rn else None for rn in rn9], rn9)
    esp = os.path.join(OUT, 'end-spectrum.json')
    if os.path.exists(esp):
        eo = json.load(open(esp, encoding='utf-8'))
        result['end_3m00']['node_spectrum_artifact'] = {'path': 'team-m/reports/bug-profiles/bth-full-2026-12-17/triage/out/end-spectrum.json', 'sha256': sha(esp),
            'summary': eo.get('summary'), 'scriptSha': eo.get('scriptSha')}
    # fresh observation candidates — by facts (will be reviewed; list computed: hit_in_window & owner_match совпало & refActive>0)
    candidates = []
    for cid, rec in result['windows'].items():
        if cid == 'BTH-FULL-09': continue
        if rec['owner_dirs'] and all(rec['directionResults'][d]['status'] == 'hit_in_window' for d in rec['owner_dirs']):
            candidates.append({'id': cid, 'time': rec['time'], 'bp': rec['bp'], 'owner_desc': rec['owner_desc'],
                               'dirsHit': {d: rec['directionResults'][d]['primaryHitFrames'] for d in rec['owner_dirs']},
                               'branch': rec['e3']['windowBranch'], 'note': 'совпало: octave-событие по знаку в ±0.5 c (raw)'})
    result['fresh_observation_candidates'] = candidates
    out_path = os.path.join(BASE, 'TRIAGE-2026-12-17.json')
    open(out_path, 'w', encoding='utf-8').write(json.dumps(result, ensure_ascii=False, indent=1) + '\n')
    print('WROTE', out_path, os.path.getsize(out_path), 'sha', sha(out_path))
    print('candidates', [(c['id'], c['time'], c['owner_desc']) for c in candidates])


if __name__ == '__main__':
    main()
