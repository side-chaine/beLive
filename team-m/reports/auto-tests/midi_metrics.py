#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""006 · nightly MIDI-reference metrics (read-only; writes only into the nightly out dir).
Parses the A-corpus MIDI melody files (FTI/ITE/BTH; MET legacy has no mp3 case) with the stdlib SMF parser
(same as E3/E5) and computes per-window ref coverage (refActive frames of 47 ±0.5 s) for the A windows
listed in the E3/E5 pre-reg. No audio decoded, no product calls."""
import argparse, json, os, sys

ROOT = '/home/nikit/projects/beLive'
REFS = '/mnt/c/Users/nikit/Desktop/Референсы'
BASE = os.path.join(ROOT, 'team-m/reports/research-detector-2026-12-17')
MIDI = {
 'FTI': '10-from-the-inside._bs6stem_mt_0_vocals Melody - 10-from-the-inside._bs6stem_mt_0_vocals Melody.mid',
 'ITE': 'in-the-end._bs6stem_mt_0_vocals_[mvsep.com] Melody.mid',
 'BTH': 'Linkin Park - Breaking the Habit_vocals Melody - Linkin Park - Breaking the Habit_vocals Melody.mid',
}


def vlq(d, i):
    v = 0
    while True:
        b = d[i]; i += 1; v = (v << 7) | (b & 0x7f)
        if not (b & 0x80):
            return v, i


def parse_smf(path):
    d = open(path, 'rb').read()
    if d[:4] != b'MThd':
        raise ValueError('no MThd')
    hlen = int.from_bytes(d[4:8], 'big')
    fmt = int.from_bytes(d[8:10], 'big'); ntrks = int.from_bytes(d[10:12], 'big'); div = int.from_bytes(d[12:14], 'big')
    i = 8 + hlen; tracks = []
    for _ in range(ntrks):
        if d[i:i+4] != b'MTrk':
            raise ValueError('no MTrk')
        ln = int.from_bytes(d[i+4:i+8], 'big'); t = d[i+8:i+8+ln]; i += 8 + ln
        j = 0; tick = 0; run = None; evs = []; tempos = []
        while j < len(t):
            dt, j = vlq(t, j); tick += dt
            if j >= len(t): break
            b = t[j]
            if b == 0xFF:
                j += 1; typ = t[j]; j += 1; ln2, j = vlq(t, j); data = t[j:j+ln2]; j += ln2
                if typ == 0x51: tempos.append((tick, int.from_bytes(data, 'big')))
                if typ == 0x2F: break
                continue
            if b in (0xF0, 0xF7):
                j += 1; ln2, j = vlq(t, j); j += ln2; continue
            if b & 0x80: run = b; j += 1
            st = run; hi = st & 0xF0
            if hi in (0x80, 0x90, 0xA0, 0xB0, 0xE0): d1 = t[j]; d2 = t[j+1]; j += 2
            elif hi in (0xC0, 0xD0): d1 = t[j]; d2 = 0; j += 1
            else: j += 1; continue
            if hi in (0x80, 0x90): evs.append((tick, hi, d1, d2))
        tracks.append({'events': evs, 'tempos': tempos})
    return {'format': fmt, 'ntrks': ntrks, 'division': div, 'tracks': tracks}


def notes_of(info):
    div = info['division']
    tempos = sorted({(tk, tp) for tr in info['tracks'] for (tk, tp) in tr['tempos']})
    if not tempos or tempos[0][0] > 0: tempos = [(0, 500000)] + [x for x in tempos if x[0] > 0]
    tmap = []
    for tk, tp in tempos:
        if tmap and tmap[-1][0] == tk: tmap[-1] = (tk, tp)
        else: tmap.append((tk, tp))
    def tick2sec(tick):
        sec = 0.0; pt = 0; pv = tmap[0][1]
        for tk, tp in tmap:
            if tk >= tick: break
            sec += (tk - pt) * pv / div / 1e6; pt = tk; pv = tp
        return sec + (tick - pt) * pv / div / 1e6
    counts = [sum(1 for e in tr['events'] if e[1] == 0x90 and e[3] > 0) for tr in info['tracks']]
    mi = max(range(len(counts)), key=lambda k: counts[k]) if counts else -1
    notes = []
    if mi >= 0:
        active = {}
        for (tick, hi, p, v) in sorted(info['tracks'][mi]['events'], key=lambda x: x[0]):
            if hi == 0x90 and v > 0: active.setdefault(p, []).append(tick)
            elif (hi == 0x80) or (hi == 0x90 and v == 0):
                if active.get(p):
                    st = active[p].pop(); s, e = tick2sec(st), tick2sec(tick)
                    if e > s: notes.append((s, e, p))
    notes.sort()
    return mi, notes, counts


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--out', required=True); a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    pre = json.load(open(os.path.join(BASE, 'e3e5/E3-E5-PREREG-2026-12-17.json'), encoding='utf-8'))
    windows = pre['selection']['windows']
    doc = {'at': __import__('datetime').datetime.now().astimezone().isoformat(timespec='seconds'), 'tracks': {}, 'windows': {}, 'errors': []}
    refs = {}
    for code, fn in MIDI.items():
        p = os.path.join(REFS, fn)
        try:
            info = parse_smf(p)
            mi, notes, counts = notes_of(info)
            refs[code] = notes
            doc['tracks'][code] = {'file': fn, 'sha256': __import__('hashlib').sha256(open(p, 'rb').read()).hexdigest(),
                                   'format': info['format'], 'ntrks': info['ntrks'], 'division': info['division'],
                                   'note_on_counts': counts, 'melody_track': mi, 'notes': len(notes)}
        except Exception as e:
            doc['errors'].append(f'{code}: {e}')
    for w in windows:
        aid = w['adj']; code = w['track_code']; t0 = float(w['time_start_s'])
        if code not in refs: continue
        notes = refs[code]
        frames = [t0 - 0.5 + 21.3333e-3 * k for k in range(47)]
        act = sum(1 for t in frames if any(s <= t < e for (s, e, p) in notes))
        doc['windows'][aid] = {'track': code, 't0': t0, 'frames': 47, 'refActive': act, 'refActPct': round(100.0 * act / 47, 1), 'refUncovered': 47 - act}
    p = os.path.join(a.out, 'midi-metrics.json')
    open(p, 'w', encoding='utf-8').write(json.dumps(doc, ensure_ascii=False, indent=1) + '\n')
    print('midi-metrics', len(doc['windows']), 'windows', 'errors', len(doc['errors']))
    if doc['errors']:
        sys.exit(1)


if __name__ == '__main__':
    main()
