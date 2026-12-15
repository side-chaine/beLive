#!/usr/bin/env python3
"""
006 · 2026-12-14 · сравнение выбросов 02 (пиксели) с независимым аудио-эталоном (librosa.pyin).

Вход:  ../02-PIXEL-EXTRACT/02-anomalies.csv (59 строк / 9 скриншотов)
       pyin_full.csv (hop 10 ms, frame 64 ms) — трекер №3
Выход: 02-vs-audio-events.csv (уникальные события), сводка в stdout.
"""
import csv, statistics, os

HERE = os.path.dirname(os.path.abspath(__file__))
ANOM = os.path.join(HERE, '..', '02-PIXEL-EXTRACT', '02-anomalies.csv')
PYIN = os.path.join(HERE, 'pyin-full-10ms.csv')
OUT = os.path.join(HERE, '02-vs-audio-events.csv')

rows = list(csv.DictReader(open(ANOM)))
py = list(csv.DictReader(open(PYIN)))
frames = []
for r in py:
    if r['voiced'] == '1' and r['midi'] and r['f0']:
        frames.append((float(r['t']), float(r['midi']), float(r['prob']), float(r['f0'])))
frames.sort()

def stats_window(t0, t1, pad=0.025):
    sel = [f for f in frames if t0 - pad <= f[0] <= t1 + pad]
    if not sel:
        return None
    mid = [f[1] for f in sel]
    prob = [f[2] for f in sel]
    return dict(med=statistics.median(mid), mn=min(mid), mx=max(mid),
                prob=statistics.median(prob), n=len(sel))

# dedupe across overlapping screenshots (same event within 20 ms)
rows.sort(key=lambda r: float(r['t_start_s']))
events = []
for r in rows:
    t = float(r['t_start_s'])
    if events and abs(t - events[-1]['t']) <= 0.02:
        # same event seen in another screenshot (or same)
        if r['image'] not in events[-1]['images']:
            events[-1]['images'].add(r['image'])
            events[-1]['dup_times'].append(t)
        continue
    events.append(dict(t=t, row=r, images={r['image']}, dup_times=[]))

out = []
for e in events:
    r = e['row']
    t0 = float(r['t_start_s']); t1 = float(r['t_end_s'])
    to_m = float(r['to_midi']); from_l = int(r['from_lane']); span = float(r['span_st'])
    s = stats_window(t0, t1)
    if s is None:
        out.append(dict(t0=t0, t1=t1, dur=r['dur_ms'], from_lane=from_l, to_midi=to_m, span=span,
                        images='|'.join(sorted(e['images'])), octave=r['octave_like'],
                        pyin_med='', pyin_min='', pyin_prob='', delta_from='', delta_to='', verdict='NO-AUDIO-FRAMES'))
        continue
    delta_to = to_m - s['med']
    delta_from = from_l - s['med']
    if abs(delta_to) <= 1.5 and abs(delta_from) > 1.5:
        verdict = 'AUDIO-SUPPORTED'      # аудио реально ушло в этот питч
    elif abs(delta_from) <= 1.5 and abs(delta_to) > 3.0:
        verdict = '02-GLITCH'            # аудио осталось на from_lane — выброс только у 02
    elif abs(delta_to) <= 1.5:
        verdict = 'AUDIO-SUPPORTED'
    else:
        verdict = 'UNCLEAR'
    out.append(dict(t0=t0, t1=t1, dur=r['dur_ms'], from_lane=from_l, to_midi=to_m, span=span,
                    images='|'.join(sorted(e['images'])), octave=r['octave_like'],
                    pyin_med='%.2f' % s['med'], pyin_min='%.2f' % s['mn'], pyin_prob='%.3f' % s['prob'],
                    delta_from='%+.2f' % delta_from, delta_to='%+.2f' % delta_to,
                    verdict=verdict))

cols = ['t0','t1','dur_ms','from_lane','to_midi','span_st','octave_like','images',
        'pyin_med','pyin_min','pyin_prob','delta_from','delta_to','verdict']
with open(OUT, 'w', newline='') as f:
    w = csv.DictWriter(f, fieldnames=cols)
    w.writeheader()
    for o in out:
        w.writerow({'t0': '%.3f' % o['t0'], 't1': '%.3f' % o['t1'], 'dur_ms': o['dur'],
                    'from_lane': o['from_lane'], 'to_midi': o['to_midi'], 'span_st': o['span'],
                    'octave_like': o['octave'], 'images': o['images'],
                    'pyin_med': o['pyin_med'], 'pyin_min': o['pyin_min'], 'pyin_prob': o['pyin_prob'],
                    'delta_from': o['delta_from'], 'delta_to': o['delta_to'], 'verdict': o['verdict']})

print('unique events:', len(out), 'from rows:', len(rows))
for o in out:
    if o['octave'] == 'YES':
        print('OCT t=%.3f dur=%3s %s->%s span=%5.2f | pyin=%s (min %s) d_to=%s -> %s [%s]' % (
            o['t0'], o['dur'], o['from_lane'], o['to_midi'], o['span'],
            o['pyin_med'], o['pyin_min'], o['delta_to'], o['verdict'], o['images']))
print('--- verdict counts over all unique events:')
from collections import Counter
print(Counter(o['verdict'] for o in out))
