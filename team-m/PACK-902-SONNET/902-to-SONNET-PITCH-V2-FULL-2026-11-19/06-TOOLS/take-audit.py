#!/usr/bin/env python3
"""902 · аудит живых тейков голоса (приёмка без MIDI).

Вход: один или несколько аудиофайлов (webm/opus, m4a, wav — что даст ffmpeg).
Что делает: декодирует в 44.1k моно, гоняет НАШ анализатор (tools/contour-export.ts),
и печатает по каждому тейку то, без чего нельзя судить:

  длительность · кадры · озвучено % · отказы %  (наш же предикат refusedAt)
  высота: p5/p25/p50/p75/p95 в центах и нотах
  громкость: rms p5/p50/p95  +  «сколько выживет при −6/−12/−18 дБ»
             (это ответ на вопрос про домашнее тихое пение: абсолютный гейт 0.05)
  сколько кадров выше A4 / C5 — насколько трек/тейк высокий и нужна ли октава вниз

Опции:
  --ref <contour.json> --phrase <N>   сравнить тейк с эталонной фразой №N (1-based)
        считает: сдвиг по времени (мс), попадания по классу ±50 ¢, попадания ±25 ¢,
        и «куда ты поёшь» (выше/ниже эталона в полутонах, по медиане класса).

Запуск:
  python3 team-m/BRIEFS-902/tools/take-audit.py "C:/Users/nikit/Downloads/A1.webm" ...
  python3 team-m/BRIEFS-902/tools/take-audit.py --ref .../bth-contour-902.json --phrase 3 D1.webm
"""
import json
import os
import subprocess
import sys
import tempfile

HOP = 1024 / 44100
SR = 44100
NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
EXPORT = os.path.join(REPO, 'team-m', 'BRIEFS-902', 'tools', 'contour-export.ts')
GATE = 0.05


def nm(cents):
    m = cents / 100.0
    r = int(round(m))
    return '%s%d' % (NOTE[r % 12], r // 12 - 1)


def pct(a, q):
    if not a:
        return float('nan')
    return a[min(len(a) - 1, max(0, int(len(a) * q)))]


def refused(f):
    """тот же предикат, что в студии: отказ считается только из признаков кадра"""
    if not (f['flags'] & 1):
        return 'silence'
    if f['flags'] & 16:
        return 'octave-outlier'
    if f['flags'] & 2:
        return 'residue'
    if f['flags'] & 8:
        return 'mix'
    if f['flags'] & 4:
        return 'aperiodic'
    if f['depth'] >= 0.5:
        return 'depth'
    return None


def decode(path, out_raw):
    cmd = ['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR),
           '-f', 's16le', '-y', out_raw]
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError('ffmpeg: ' + (r.stderr or '').strip()[:300])
    return out_raw


def analyze(path):
    tmp = tempfile.mkdtemp(prefix='take-')
    raw = decode(path, os.path.join(tmp, 'a.raw'))
    out = os.path.join(tmp, 'c.json')
    env = dict(os.environ, PCM=raw, OUT=out, SR=str(SR))
    r = subprocess.run(['npx', 'tsx', EXPORT], cwd=REPO, env=env, capture_output=True, text=True)
    if r.returncode != 0 or not os.path.exists(out):
        raise RuntimeError('export: ' + (r.stderr or r.stdout or '')[-400:])
    d = json.load(open(out, encoding='utf-8'))
    return d['reference']


def stats(name, ref):
    voiced = [f for f in ref if f['flags'] & 1]
    refd = [f for f in voiced if refused(f)]
    ok = [f for f in voiced if not refused(f)]
    cents = sorted(f['f0Cents'] for f in ok if f['f0Cents'])
    rs = sorted(f['rms'] for f in voiced)
    out = {
        'take': name,
        'sec': round(len(ref) * HOP, 2),
        'frames': len(ref),
        'voiced': len(voiced),
        'voiced_pct': round(100 * len(voiced) / max(1, len(ref)), 1),
        'refused': len(refd),
        'refused_pct_of_voiced': round(100 * len(refd) / max(1, len(voiced)), 1),
        'reasons': {},
        'cents': [round(pct(cents, q), 0) for q in (.05, .25, .5, .75, .95)] if cents else None,
        'notes': [nm(pct(cents, q)) for q in (.05, .25, .5, .75, .95)] if cents else None,
        'above_A4_pct': round(100 * sum(1 for c in cents if c > 6900) / max(1, len(cents)), 1) if cents else None,
        'above_C5_pct': round(100 * sum(1 for c in cents if c > 7200) / max(1, len(cents)), 1) if cents else None,
        'rms': [round(pct(rs, q), 4) for q in (.05, .5, .95)] if rs else None,
        'quiet_gate': {},
        'judged_pct': round(100 * len(ok) / max(1, len(voiced)), 1),
    }
    for db, k in ((6, 0.501), (12, 0.251), (18, 0.126)):
        keep = sum(1 for r in rs if r * k >= GATE)
        out['quiet_gate']['-%ddB' % db] = round(100 * keep / max(1, len(rs)), 1)
    for f in refd:
        r = refused(f)
        out['reasons'][r] = out['reasons'].get(r, 0) + 1
    return out


def cmp_phrase(take_ref, phrase_ref, tol=50):
    """сравнение тейка с эталонной фразой: сдвиг + попадания по классу"""
    t = [f for f in take_ref if (f['flags'] & 1) and not refused(f) and f['f0Cents']]
    r = [f for f in phrase_ref if (f['flags'] & 1) and not refused(f) and f['f0Cents']]
    if not t or not r:
        return None
    best = None
    span = int(2.0 / HOP)  # ищем сдвиг в пределах ±2 с
    for off in range(-span, span + 1):
        hits = 0
        n = 0
        errs = []
        for i, fr in enumerate(r):
            j = i + off
            if j < 0 or j >= len(t):
                continue
            n += 1
            e = t[j]['f0Cents'] - fr['f0Cents']
            e = ((e % 1200) + 1200) % 1200
            if e > 600:
                e -= 1200
            errs.append(e)
            if abs(e) <= tol:
                hits += 1
        if n >= 8:
            rate = hits / n
            if best is None or rate > best['rate']:
                best = {'rate': rate, 'hits': hits, 'n': n, 'offMs': round(off * HOP * 1000)}
                best['medErrCents'] = round(sorted(errs)[len(errs) // 2]) if errs else None
    if best:
        best['hit_pct_50'] = round(100 * best['rate'], 1)
    return best


def main():
    args = sys.argv[1:]
    ref_path = None
    phrase_idx = None
    files = []
    i = 0
    while i < len(args):
        a = args[i]
        if a == '--ref':
            ref_path = args[i + 1]
            i += 2
        elif a == '--phrase':
            phrase_idx = int(args[i + 1])
            i += 2
        else:
            files.append(a)
            i += 1
    if not files:
        print(__doc__)
        return 2
    phrase_ref = None
    if ref_path and phrase_idx:
        d = json.load(open(ref_path, encoding='utf-8'))
        ref = d['reference']
        # фразы по тому же правилу, что в студии: непрерывное пение, дырки ≤0.35 с склеиваются
        runs = []
        st = None
        for k, f in enumerate(ref):
            v = bool(f['flags'] & 1)
            if v and st is None:
                st = k
            if not v and st is not None:
                runs.append([st, k - 1])
                st = None
        if st is not None:
            runs.append([st, len(ref) - 1])
        merged = []
        for a, b in runs:
            if merged and (a - merged[-1][1] - 1) * HOP <= 0.35:
                merged[-1][1] = b
            else:
                merged.append([a, b])
        merged = [m for m in merged if (m[1] - m[0] + 1) * HOP >= 0.45]
        if 1 <= phrase_idx <= len(merged):
            a, b = merged[phrase_idx - 1]
            phrase_ref = ref[a:b + 1]
        else:
            print('фраз всего %d, запрошена %d' % (len(merged), phrase_idx))

    rows = []
    for f in files:
        try:
            ref = analyze(f)
        except Exception as e:  # noqa: BLE001
            print('!! %s: %s' % (os.path.basename(f), e))
            continue
        s = stats(os.path.basename(f), ref)
        if phrase_ref:
            s['vs_phrase'] = cmp_phrase(ref, phrase_ref)
        rows.append(s)
    print(json.dumps(rows, ensure_ascii=False, indent=1))
    return 0


if __name__ == '__main__':
    sys.exit(main())
