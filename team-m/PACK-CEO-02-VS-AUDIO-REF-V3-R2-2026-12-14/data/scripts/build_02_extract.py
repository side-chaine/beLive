#!/usr/bin/env python3
"""
006 · 2026-12-14 · 02 clip-editor PNG screenshots -> numeric contour, read-only.

Что делает:
 1) PNG (1920x1020) декодируется ffmpeg в raw rgb24 (внешних python-библиотек нет).
 2) Геометрия сетки 02: полутоновые линии -> линейная ось Y->MIDI (least squares).
    Калибровка подтверждена собственным MIDI-экспортом 02 (см. 02-Txq-notes-vs-midi.csv).
 3) Горизонтальные бары линий тактов -> ось X->время (60.75 px/s; шаг 243 px = 2 такта = 4 с).
 4) Розовые плашки + белая кривая -> ноты и вертикальные выбросы (connectors).
 5) Все числа пишутся в CSV рядом со скриптом.

Вход: 9 PNG из ../OWNER-SIDE-02/ + MIDI из папки референсов (только чтение).
Выход: 02-windows-map.csv, 02-anomalies.csv, 02-Txq-notes-vs-midi.csv,
       02-Txq-contour.csv, 02-Txq-midi-window.csv.

Запуск: python3 build_02_extract.py
"""
import subprocess, struct, statistics, json, os, sys

W, H = 1920, 1020
NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
X0, X1 = 15, 1468
Y_C6 = 236.5            # центр строки C6 (подтверждено MIDI 02: residual <= 0.16 st)
PX_PER_SEMI = 14.7241   # fit 49 линий, rms 0.91 px
PX_PER_S = 60.75        # такт 107 при x=109 = 212.000 s; 243 px / 2 такта
CURSOR_BOX = (940, 975, 825, 855)   # стрелка мыши на скриншоте: не сигнал

HERE = os.path.dirname(os.path.abspath(__file__))
PNG_DIR = os.path.join(HERE, '..', 'OWNER-SIDE-02')
MIDI = '/mnt/c/Users/nikit/Desktop/Референсы/Metallica - The Unforgiven II/Metallica - The Unforgiven II_vocals Melody - Metallica - The Unforgiven II_vocals Melody.mid'

# offset (t при x=0) из slide-match по MIDI, уточняется ниже по стартам нот
SLIDE = {
    'FTVZaSaWRA': 35.72, 'AbrbLxSMrZ': 50.34, 'DdxB31ziFG': 80.20,
    'eMIB9sfOCm': 102.12, 'p427ai1XGr': 127.95, 'BX5xi1Phf6': 161.71,
    'bYV6ewBb4u': 184.23, 'Cno9Xd4gtP': 204.02, 'TxcqoxyiMB': 210.11,
}


def y2pitch(y):
    return 84.0 - (y - Y_C6) / PX_PER_SEMI


def midi2hz(m):
    return 440.0 * 2 ** ((m - 69) / 12.0)


def nm(p):
    r = int(round(p))
    return '%s%d' % (NAMES[r % 12], r // 12 - 1)


def load_png_raw(png):
    out = '/tmp/_ext_raw.rgb'
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', png,
                    '-f', 'rawvideo', '-pix_fmt', 'rgb24', out], check=True)
    return open(out, 'rb').read()


def in_cursor(x, y):
    return CURSOR_BOX[0] <= x <= CURSOR_BOX[1] and CURSOR_BOX[2] <= y <= CURSOR_BOX[3]


def analyze(path):
    d = load_png_raw(path)

    def px(x, y):
        i = (y * W + x) * 3
        return d[i], d[i + 1], d[i + 2]

    # вертикальные линии сетки тактов (ряд y=220)
    vlines = []
    inrun = False
    for x in range(15, 1470):
        i = (220 * W + x) * 3
        v = (d[i] + d[i + 1] + d[i + 2]) / 3
        if v > 50.5:
            if not inrun:
                s = x
                inrun = True
        else:
            if inrun:
                vlines.append((s + x - 1) / 2)
                inrun = False

    cols = {}
    white = {}
    for x in range(X0, X1 + 1):
        ys = []
        wy = []
        for y in range(200, 990):
            if in_cursor(x, y):
                continue
            r, g, b = px(x, y)
            core = (r >= 150 and (r - g) >= 50) or (r >= 200 and g >= 180 and b >= 180)
            if core:
                ys.append(y)
            if min(r, g, b) >= 170 and max(r, g, b) - min(r, g, b) <= 25:
                wy.append(y)
        if ys:
            cols[x] = (min(ys), max(ys), max(ys) - min(ys) + 1, (min(ys) + max(ys)) / 2.0)
        if wy:
            white[x] = (min(wy) + max(wy)) / 2.0

    # ноты: колонки без вертикального выброса, сгруппированные по lane
    notes = []
    cur = None
    for x in range(X0, X1 + 1):
        if x in cols and cols[x][2] <= 25:
            c = cols[x][3]
            p = y2pitch(c)
            lane = round(p)
            if cur is None:
                cur = dict(x0=x, x1=x, ps=[p], cs=[c], lane=lane)
            elif lane == cur['lane'] and x - cur['x1'] <= 2 and abs(p - cur['ps'][-1]) <= 0.9:
                cur['x1'] = x
                cur['ps'].append(p)
                cur['cs'].append(c)
            else:
                notes.append(cur)
                cur = dict(x0=x, x1=x, ps=[p], cs=[c], lane=lane)
        elif x in cols and cols[x][2] > 25:
            if cur:
                notes.append(cur)
                cur = None
    if cur:
        notes.append(cur)
    note_out = []
    for n in notes:
        if n['x1'] - n['x0'] + 1 < 3:
            continue
        note_out.append(dict(x0=n['x0'], x1=n['x1'], lane=n['lane'],
                             pitch=round(statistics.median(n['ps']), 2),
                             y=statistics.median(n['cs']),
                             npx=n['x1'] - n['x0'] + 1))

    conn = [x for x in sorted(cols) if cols[x][2] > 25]
    groups = []
    if conn:
        c = [conn[0]]
        for x in conn[1:]:
            if x - c[-1] <= 4:
                c.append(x)
            else:
                groups.append(c)
                c = [x]
        groups.append(c)
    conn_out = []
    for g in groups:
        y0 = min(cols[x][0] for x in g)
        y1 = max(cols[x][1] for x in g)
        conn_out.append(dict(x0=g[0], x1=g[-1], y0=y0, y1=y1,
                             p0=round(y2pitch(y0), 2), p1=round(y2pitch(y1), 2),
                             w=g[-1] - g[0] + 1))
    return dict(vlines=vlines, cols=cols, white=white, notes=note_out, connectors=conn_out)


def parse_midi(path):
    d = open(path, 'rb').read()
    hlen = struct.unpack('>I', d[4:8])[0]
    fmt, ntrk, div = struct.unpack('>HHH', d[8:14])
    pos = 8 + hlen
    tempos = []
    raw_notes = []
    for ti in range(ntrk):
        ln = struct.unpack('>I', d[pos + 4:pos + 8])[0]
        trk = d[pos + 8:pos + 8 + ln]
        pos += 8 + ln
        i = 0
        t = 0
        running = None
        on = {}
        while i < len(trk):
            v = 0
            while True:
                b = trk[i]
                i += 1
                v = (v << 7) | (b & 0x7f)
                if not b & 0x80:
                    break
            t += v
            b = trk[i]
            if b < 0x80:
                status = running
            else:
                status = b
                i += 1
                if status < 0xf0:
                    running = status
            if status == 0xff:
                typ = trk[i]
                i += 1
                l = 0
                while True:
                    b = trk[i]
                    i += 1
                    l = (l << 7) | (b & 0x7f)
                    if not b & 0x80:
                        break
                data = trk[i:i + l]
                i += l
                if typ == 0x51 and l == 3:
                    tempos.append((t, (data[0] << 16) | (data[1] << 8) | data[2]))
            elif status in (0xf0, 0xf7):
                l = 0
                while True:
                    b = trk[i]
                    i += 1
                    l = (l << 7) | (b & 0x7f)
                    if not b & 0x80:
                        break
                i += l
            else:
                hi = status & 0xf0
                ch = status & 0x0f
                if hi in (0xc0, 0xd0):
                    i += 1
                else:
                    a = trk[i]
                    b = trk[i + 1]
                    i += 2
                    if hi == 0x90 and b > 0:
                        on.setdefault((ch, a), []).append((t, b))
                    elif hi == 0x80 or (hi == 0x90 and b == 0):
                        lst = on.get((ch, a))
                        if lst:
                            st, vel = lst.pop(0)
                            raw_notes.append((st, t, a, vel))
    raw_notes.sort()

    def tick2sec(tick):
        us = 500000
        last = 0
        sec = 0.0
        for tt, mpq in tempos:
            if tt <= tick:
                sec += (tt - last) * us / div / 1e6
                last = tt
                us = mpq
            else:
                break
        return sec + (tick - last) * us / div / 1e6

    return [(tick2sec(a), tick2sec(b), pp, v) for a, b, pp, v in raw_notes]


def main():
    midi = parse_midi(MIDI)
    midi_n = [(a, b, pp) for a, b, pp, v in midi]

    results = {}
    for name, slide_t0 in sorted(SLIDE.items()):
        png = os.path.join(PNG_DIR, 'MorningDaw_%s.png' % name)
        r = analyze(png)
        notes = [n for n in r['notes'] if n['npx'] >= 3]
        ds = []
        for n in notes:
            ta = n['x0'] / PX_PER_S + slide_t0
            cand = [m for m in midi_n if m[2] == n['lane'] and abs(m[0] - ta) < 0.4]
            if not cand:
                continue
            m = min(cand, key=lambda m: abs(m[0] - ta))
            ds.append(m[0] - ta)
        dcorr = statistics.median(ds) if ds else 0.0
        t_start = slide_t0 + dcorr
        results[name] = dict(r=r, notes=notes, t_start=t_start,
                             matches=len(ds), delta=dcorr,
                             t_end=t_start + (X1 - X0) / PX_PER_S)

    # --- windows map
    with open(os.path.join(HERE, '02-windows-map.csv'), 'w') as f:
        f.write('image,t_start_s,t_end_s,width_s,note_count,midi_match_count,delta_corr_s\n')
        for name in sorted(results, key=lambda n: results[n]['t_start']):
            v = results[name]
            f.write('%s,%.3f,%.3f,%.2f,%d,%d,%.3f\n' % (
                name, v['t_start'], v['t_end'], v['t_end'] - v['t_start'],
                len(v['notes']), v['matches'], v['delta']))

    # --- anomalies (vertical excursions of the rendered curve), all windows
    with open(os.path.join(HERE, '02-anomalies.csv'), 'w') as f:
        f.write('image,t_start_s,t_end_s,dur_ms,from_lane,to_midi,from_note,to_note,span_st,octave_like,width_px\n')
        for name in sorted(results, key=lambda n: results[n]['t_start']):
            v = results[name]
            for c in v['r']['connectors']:
                ta = c['x0'] / PX_PER_S + v['t_start']
                tb = c['x1'] / PX_PER_S + v['t_start']
                # ближайшая нота (её lane = центр плашки, калиброван по MIDI)
                near = [n for n in v['notes']
                        if (abs(n['x1'] - c['x0']) <= 40 or abs(n['x0'] - c['x1']) <= 40)
                        and abs(n['lane'] - c['p0']) <= 1.6]
                near.sort(key=lambda n: min(abs(n['x1'] - c['x0']), abs(n['x0'] - c['x1'])))
                fl = near[0]['lane'] if near else round(c['p0'])
                to_m = round(c['p1'])
                span = abs(fl - c['p1'])
                octl = 'YES' if 10.5 <= span <= 13.5 else 'no'
                f.write('%s,%.3f,%.3f,%d,%d,%.2f,%s,%s,%.2f,%s,%d\n' % (
                    name, ta, tb, round((tb - ta) * 1000), fl, c['p1'],
                    nm(fl), nm(c['p1']), span, octl, c['w']))

    # --- Txq (309) full detail: notes vs MIDI
    txq = results['TxcqoxyiMB']
    tst = txq['t_start']
    with open(os.path.join(HERE, '02-Txq-notes-vs-midi.csv'), 'w') as f:
        f.write('px_t0,px_t1,px_lane,px_pitch,midi_t0,midi_t1,d_start_ms,d_end_ms\n')
        for n in txq['notes']:
            t0 = n['x0'] / PX_PER_S + tst
            t1 = n['x1'] / PX_PER_S + tst
            cand = [m for m in midi_n if m[2] == n['lane'] and
                    (min(t1, m[1]) - max(t0, m[0])) > -0.3]
            m = min(cand, key=lambda m: abs(m[0] - t0)) if cand else None
            if m:
                f.write('%.3f,%.3f,%d,%.2f,%.3f,%.3f,%+.0f,%+.0f\n' % (
                    t0, t1, n['lane'], n['pitch'], m[0], m[1],
                    (t0 - m[0]) * 1000, (t1 - m[1]) * 1000))
            else:
                f.write('%.3f,%.3f,%d,%.2f,,,,,,\n' % (t0, t1, n['lane'], n['pitch']))

    # --- Txq per-column contour (white curve + bar)
    with open(os.path.join(HERE, '02-Txq-contour.csv'), 'w') as f:
        f.write('x,t_abs_s,t_from_212_s,y_min,y_max,span_px,y_center,midi_meas,note,hz_meas,white_center,white_midi\n')
        for x in range(X0, X1 + 1):
            if x not in txq['r']['cols']:
                continue
            ymin, ymax, span, yc = txq['r']['cols'][x]
            t_abs = x / PX_PER_S + tst
            p = y2pitch(yc)
            wc = txq['r']['white'].get(x)
            wm = y2pitch(wc) if wc is not None else None
            f.write('%d,%.3f,%.3f,%d,%d,%d,%.1f,%.2f,%s,%.1f,%s,%s\n' % (
                x, t_abs, t_abs - 212.0, ymin, ymax, span, yc, p, nm(p),
                midi2hz(p),
                ('%.1f' % wc) if wc is not None else '',
                ('%.2f' % wm) if wm is not None else ''))

    # --- 02 MIDI notes in the Txq window
    with open(os.path.join(HERE, '02-Txq-midi-window.csv'), 'w') as f:
        f.write('t0,t1,dur_s,midi,note\n')
        for a, b, pp, v in midi:
            if txq['t_start'] - 0.5 <= a <= txq['t_end'] + 0.5:
                f.write('%.3f,%.3f,%.2f,%d,%s\n' % (a, b, b - a, pp, nm(pp)))

    print('done; windows=%d' % len(results))
    for name in ('TxcqoxyiMB', 'Cno9Xd4gtP'):
        v = results[name]
        print(name, 'window %.2f..%.2f delta %.3f matches %d' % (
            v['t_start'], v['t_end'], v['delta'], v['matches']))


if __name__ == '__main__':
    main()
