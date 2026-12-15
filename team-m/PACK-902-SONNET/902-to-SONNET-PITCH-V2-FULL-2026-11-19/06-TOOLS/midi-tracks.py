"""902 · нарезка истины из мультитрека: показать дорожки и вынуть ОДНУ (голос) в Format 0.
Зачем: 702 режет тем же способом; мультитрек с гитарами как истина не годится."""
import struct, sys, json

def varlen(b, i):
    v = 0
    while True:
        c = b[i]; i += 1; v = (v << 7) | (c & 0x7f)
        if not (c & 0x80): return v, i

def parse(path):
    b = open(path, 'rb').read()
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
                if typ == 0x51 and l == 3: tempos.append(struct.unpack('>I', b'\x00' + b[i:i+3])[0])
                if typ == 0x03: name = b[i:i+l].decode('utf-8', 'replace')
                i += l; run = 0 if st == 0xff else run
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
        tracks.append({'name': name, 'notes': notes, 'len': ln})
        p = end
    return div, tempos, tracks

def write_format0(path, div, tempos, notes):
    us = tempos[0] if tempos else 500000
    evs = []
    for s, e, m in notes:
        evs.append((s, 1, m)); evs.append((e, 0, m))
    evs.sort(key=lambda x: (x[0], x[1]))
    out = bytearray()
    def push(*b): out.extend(b)
    def var(v):
        o = [v & 0x7f]; v >>= 7
        while v: o.insert(0, (v & 0x7f) | 0x80); v >>= 7
        for x in o: out.append(x)
    var(0); push(0xff, 0x51, 0x03, (us >> 16) & 0xff, (us >> 8) & 0xff, us & 0xff)
    last = 0
    for t, is_on, m in evs:
        var(t - last); last = t
        push(0x90 if is_on else 0x80, m, 100 if is_on else 0)
    var(0); push(0xff, 0x2f, 0x00)
    hdr = struct.pack('>4sIHHH', b'MThd', 6, 0, 1, div)
    open(path, 'wb').write(hdr + struct.pack('>4sI', b'MTrk', len(out)) + bytes(out))

if __name__ == '__main__':
    src = sys.argv[1]
    div, tempos, tracks = parse(src)
    us = tempos[0] if tempos else 500000
    spq = us / 1e6
    print(f'# {src.split("/")[-1]} · division {div} · tempo {60e6/us:.1f} BPM · дорожек {len(tracks)}')
    for k, tr in enumerate(tracks):
        n = tr['notes']
        if n:
            span = f'{min(x[0] for x in n)/div*spq:.1f}–{max(x[1] for x in n)/div*spq:.1f} с'
            pr = f'{min(x[2] for x in n)}–{max(x[2] for x in n)}'
        else:
            span = pr = '—'
        print(f'  [{k}] "{tr["name"]}" нот {len(n):4d} · {span} · midi {pr}')
    want = sys.argv[2] if len(sys.argv) > 2 else None
    if want is not None:
        tr = tracks[int(want)]
        out = sys.argv[3] if len(sys.argv) > 3 else 'truth-voice.mid'
        write_format0(out, div, tempos, tr['notes'])
        print(f'→ {out}: {len(tr["notes"])} нот из дорожки [{want}] "{tr["name"]}"')
