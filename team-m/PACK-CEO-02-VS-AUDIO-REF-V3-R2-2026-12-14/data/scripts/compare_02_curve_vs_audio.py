#!/usr/bin/env python3
"""
V3 reproducible comparison: MorningDaw 02 white pitch curve vs librosa.pyin (Source 03).

Self-contained: reads ONLY from the package ../data/ (PNG, pyin CSV, windows-map, source-matrix,
spectral table). No absolute paths. Produces 02-vs-audio-mismatch-v3.csv (V3 schema).
"""
import csv, hashlib, statistics, subprocess, sys
from bisect import bisect_left
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATA = HERE.parent
W, H = 1920, 1020
X0, X1 = 15, 1468
PX_PER_S = 60.75
Y_C6 = 236.5
PX_PER_SEMI = 14.7241
SAMPLING_MS = 1000.0 / PX_PER_S  # 16.4609 ms per column
CURSOR_BOX = (940, 975, 825, 855)

def decode_png(path):
    out = subprocess.check_output(
        ['ffmpeg', '-loglevel', 'error', '-i', str(path), '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'])
    if len(out) != W * H * 3:
        raise RuntimeError(f'unexpected raw size {len(out)} for {path}')
    return out

def white_curve(path):
    d = decode_png(path)
    white = {}
    cx0, cx1, cy0, cy1 = CURSOR_BOX
    for x in range(X0, X1 + 1):
        ys = []
        for y in range(200, 990):
            if cx0 <= x <= cx1 and cy0 <= y <= cy1:
                continue
            i = (y * W + x) * 3
            r, g, b = d[i], d[i + 1], d[i + 2]
            if min(r, g, b) >= 170 and max(r, g, b) - min(r, g, b) <= 25:
                ys.append(y)
        if ys:
            white[x] = 84.0 - ((min(ys) + max(ys)) / 2.0 - Y_C6) / PX_PER_SEMI
    return white

def main():
    # --- inputs
    wmap = list(csv.DictReader(open(DATA / '02-windows-map.csv')))
    py = [(float(r['t']), float(r['midi'])) for r in csv.DictReader(open(DATA / 'pyin-full-10ms.csv'))
          if r['voiced'] == '1' and r['midi']]
    pys = sorted(py)
    pts = [p[0] for p in pys]

    def py_at(t):
        i = bisect_left(pts, t)
        best = None
        for j in (i - 1, i):
            if 0 <= j < len(pys) and abs(pys[j][0] - t) <= 0.012:
                if best is None or abs(pys[j][0] - t) < abs(best[0] - t):
                    best = pys[j]
        return best[1] if best else None

    events = []
    for wm in wmap:
        image = wm['image']
        tstart = float(wm['t_start_s'])
        white = white_curve(DATA / 'png' / ('MorningDaw_%s.png' % image))
        cols = []
        for x in sorted(white):
            t = x / PX_PER_S + tstart
            q = py_at(t)
            if q is None:
                continue
            cols.append((t, white[x], q, white[x] - q))
        groups = []
        cur = []
        for r in cols:
            if abs(r[3]) > 4.0:
                if cur and r[0] - cur[-1][0] <= 0.06:
                    cur.append(r)
                else:
                    if cur:
                        groups.append(cur)
                    cur = [r]
            else:
                if cur:
                    groups.append(cur)
                    cur = []
        if cur:
            groups.append(cur)
        for g in groups:
            t0, t1 = g[0][0], g[-1][0]
            events.append(dict(image=image, t0=t0, t1=t1, ncols=len(g),
                               p02=statistics.median(x[1] for x in g),
                               pyin=statistics.median(x[2] for x in g),
                               dmax=max(g, key=lambda x: abs(x[3]))[3]))
    # sort by t0 (as in canonical), then dedupe overlapping screenshots (<=50 ms, different image)
    events.sort(key=lambda e: e['t0'])
    uniq = []
    for e in events:
        if uniq and abs(e['t0'] - uniq[-1]['t0']) < 0.05 and e['image'] != uniq[-1]['image']:
            uniq[-1]['images'] = uniq[-1].get('images', uniq[-1]['image']) + '|' + e['image']
            continue
        uniq.append(e)
    sm = {r['t0']: r for r in csv.DictReader(open(DATA / 'source-matrix-37.csv'))}
    sp = {r['t0']: r for r in csv.DictReader(open(DATA / 'spectral-v3-37.csv'))}

    def f(x):
        try:
            return float(x)
        except Exception:
            return float('nan')

    def near(a, b):
        return (a == a and b == b and abs(a - b) <= 1.5)

    out = []
    for e in uniq:
        k = '%.3f' % e['t0']
        r = sm[k]
        s = sp.get(k, {})
        ncols = e['ncols']
        span = round(ncols * SAMPLING_MS, 1)
        conf = 'LOW' if ncols <= 3 else ('MED' if ncols <= 9 else 'HIGH')
        kind = ('OCTAVE-UP' if e['dmax'] > 0 else 'OCTAVE-DOWN') if 10.5 <= abs(e['dmax']) <= 13.5 else 'OTHER'
        p02 = round(e['p02'], 2); pyin_v = round(e['pyin'], 2)
        pv = f(r['praat']); c = f(r['crepe'])
        vp = (near(pv, pyin_v), near(c, pyin_v))
        v02 = (near(pv, p02), near(c, p02))
        if all(vp):
            cat, sup = 'LIKELY_SOURCE01_GLITCH', 'PYIN 2/2'
        elif all(v02):
            cat, sup = 'AUDIO_SUPPORTED_EVENT', '02 2/2'
        elif any(vp) and any(v02):
            cat, sup = 'SOURCE_DISAGREEMENT', 'mixed'
        elif any(vp):
            cat, sup = 'LIKELY_SOURCE01_GLITCH', 'PYIN 1/2'
        elif any(v02):
            cat, sup = 'SOURCE_DISAGREEMENT', '02 1/2'
        else:
            cat, sup = 'UNCLEAR', 'none'
        out.append(dict(
            t0_s='%.3f' % e['t0'], t1_s='%.3f' % e['t1'], ncols=ncols,
            sampling_resolution_ms='16.46', observed_span_ms=span,
            duration_support_class=conf, kind=kind,
            p02=str(round(e['p02'],2)), pyin=str(round(e['pyin'],2)), praat=r['praat'], crepe=r['crepe'],
            support=sup, status_v3=cat,
            spec_E_ratio=s.get('ratio_E', ''), spec_H_ratio=s.get('ratio_H', ''),
            images=e.get('images', e['image'])))

    outpath = DATA / '02-vs-audio-mismatch-v3.csv'
    cols = ['t0_s', 't1_s', 'ncols', 'sampling_resolution_ms', 'observed_span_ms',
            'duration_support_class', 'kind', 'p02', 'pyin', 'praat', 'crepe', 'support',
            'status_v3', 'spec_E_ratio', 'spec_H_ratio', 'images']
    with open(outpath, 'w', newline='') as fh:
        w = csv.DictWriter(fh, fieldnames=cols)
        w.writeheader()
        w.writerows(out)
    from collections import Counter
    h = hashlib.sha256(outpath.read_bytes()).hexdigest()
    print('events:', len(out), dict(Counter(o['status_v3'] for o in out)))
    print('duration_support_class:', dict(Counter(o['duration_support_class'] for o in out)))
    print('output:', outpath.name, 'sha256:', h)

if __name__ == '__main__':
    main()
