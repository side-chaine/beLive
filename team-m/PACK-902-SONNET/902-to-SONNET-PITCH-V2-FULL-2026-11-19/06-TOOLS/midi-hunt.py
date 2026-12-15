"""902 · ищейка MIDI-истины: сканирует папку и говорит, есть ли в файле ВОКАЛЬНАЯ дорожка.

Ищем не «любой трек», а голос: по имени дорожки (voice/vocal/vox/melody/lead/choir/solo/sing),
а если имена бессмысленные — по форме: монофоническая дорожка (ноты почти не перекрываются),
диапазон мужского/женского голоса, плотность 1–6 нот/с.

Использование: python3 midi-hunt.py <папка> [<папка> ...]
"""
import struct, sys, os, collections

def varlen(b, i):
    v = 0
    while True:
        c = b[i]; i += 1
        v = (v << 7) | (c & 0x7f)
        if not (c & 0x80): return v, i

def parse(path):
    b = open(path, 'rb').read()
    if b[:4] != b'MThd': return None
    hlen = struct.unpack('>I', b[4:8])[0]
    ntr = struct.unpack('>H', b[10:12])[0]
    div = struct.unpack('>H', b[12:14])[0]
    p = 8 + hlen; tracks = []; tempos = []
    for _ in range(ntr):
        if b[p:p+4] != b'MTrk': break
        ln = struct.unpack('>I', b[p+4:p+8])[0]; i = p + 8; end = i + ln
        tick = 0; run = 0; name = ''; open_ = {}; notes = []
        while i < end:
            dt, i = varlen(b, i); tick += dt
            st = b[i]
            if st & 0x80:
                i += 1
                if st < 0xf0: run = st
            else: st = run
            if st == 0xff:
                typ = b[i]; i += 1; l, i = varlen(b, i)
                if typ == 0x03: name = b[i:i+l].decode('utf-8', 'replace')
                if typ == 0x51 and l == 3: tempos.append(struct.unpack('>I', b'\x00' + b[i:i+3])[0])
                i += l; run = 0
            elif st in (0xf0, 0xf7):
                l, i = varlen(b, i); i += l; run = 0
            else:
                cmd = st & 0xf0; ch = st & 0x0f
                a = b[i]; i += 1
                if cmd in (0xc0, 0xd0): continue
                vel = b[i]; i += 1
                if cmd == 0x90 and vel > 0: open_[(ch, a)] = tick
                elif cmd == 0x80 or (cmd == 0x90 and vel == 0):
                    s = open_.pop((ch, a), None)
                    if s is not None: notes.append((s, tick, a))
        tracks.append({'name': name, 'notes': notes})
        p = end
    upq = tempos[0] if tempos else 500000
    spq = upq / 1e6
    md = div or 1
    for t in tracks:
        t['sec'] = [(s/md*spq, e/md*spq, m) for s, e, m in t['notes']]
    return {'div': div, 'tempo': 60e6/upq, 'tracks': tracks}

VOCAL_WORDS = ('voice', 'vocal', 'vox', 'melody', 'lead', 'choir', 'solo', 'sing', 'voc', 'main')
def looks_vocal(name, sec):
    nm = name.lower()
    if any(w in nm for w in VOCAL_WORDS): return True, 'имя'
    if len(sec) < 12: return False, ''
    starts = sorted(s for s, _, _ in sec)
    # монофония: доля стартов, совпадающих с уже звучащей нотой
    busy = 0
    for s in starts:
        if any(s0 < s < e0 - 0.02 for s0, e0, _ in sec): busy += 1
    mono = 1 - busy/len(starts)
    pitches = [m for _, _, m in sec]
    span = os.path.getsize  # noqa
    lo, hi = min(pitches), max(pitches)
    dens = len(sec) / max(1e-6, (max(e for _, e, _ in sec) - min(s for s, _, _ in sec)))
    # мелодия ДОЛЖНА быть мелодией: разные высоты, а не долбёжка одной ноты (ловил ложняк на табулатуре)
    distinct = len(set(pitches))
    mean = sum(pitches)/len(pitches)
    sd = (sum((p-mean)**2 for p in pitches)/len(pitches)) ** 0.5
    ok = mono > 0.85 and 40 <= lo and hi <= 84 and dens >= 0.7 and distinct >= 5 and sd >= 1.5
    why = f'форма: моно {100*mono:.0f}%, {lo}–{hi}, {dens:.1f} нот/с, высот {distinct}, σ {sd:.1f}'
    if not ok and distinct < 5:
        why += ' — похоже на ритм/табулатуру, не голос'
    return ok, why

def main(paths):
    rows = []
    for root in paths:
        files = []
        if os.path.isdir(root):
            for dp, _, fs in os.walk(root):
                files += [os.path.join(dp, f) for f in fs if f.lower().endswith(('.mid', '.kar'))]
        else:
            files = [root]
        for f in files:
            try:
                d = parse(f)
            except Exception:
                continue
            if not d: continue
            found = []
            for k, t in enumerate(d['tracks']):
                ok, why = looks_vocal(t['name'], t['sec'])
                if ok and len(t['sec']) >= 12:
                    found.append((k, t['name'] or '(без имени)', len(t['sec']), why))
            rows.append((f, d['tempo'], len(d['tracks']), found))
    print(f'{"файл":<52} {"BPM":>5} {"тр":>3}  вердикт')
    for f, bpm, ntr, found in rows:
        name = os.path.basename(f)[:50]
        if found:
            k, nm, cnt, why = found[0]
            print(f'{name:<52} {bpm:>5.0f} {ntr:>3}  **ЕСТЬ ГОЛОС** [{k}] "{nm}" нот {cnt} ({why})')
        else:
            print(f'{name:<52} {bpm:>5.0f} {ntr:>3}  голоса не видно')
    if not rows: print('MIDI не найдено')

if __name__ == '__main__':
    main(sys.argv[1:] or ['.'])
