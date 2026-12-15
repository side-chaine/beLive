# 007 · Пич_оп · 30.11.2026 · 4 стресс-стимула для бенчмарка MorningDAW vs наша цепочка
# 44.1 кГц, mono, 16-bit. Фаза интегрируется (не f*t), иначе вибрато/глисс получаются кривыми.
import wave, math, struct, sys

SR = 44100
DT = 1024 / SR                     # длина кадра нашей цепочки
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def frames(n): return round(n * DT * SR)
def secs(nframes): return nframes * DT

def render(dur_sec, f_of_t, h=(1.0, 0.35, 0.15), amp=1.0):
    n = int(SR * dur_sec); out = []; ph = 0.0
    for i in range(n):
        t = i / SR
        ph += 2 * math.pi * f_of_t(t) / SR
        v = sum(a * math.sin((k + 1) * ph) for k, a in enumerate(h))
        out.append(amp * v / sum(h))
    return out

def write(name, xs):
    with wave.open(name, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, x)) * 30000)) for x in xs))
    print(f'{name}: {len(xs)/SR:.3f} s, {len(xs)/SR/DT:.1f} кадров')

# A. near-octave 1900 ¢ (19 полутонов): C4 → G5
write('A-near-octave-1900c.wav', render(1.0, lambda t: hz(60)) + render(1.0, lambda t: hz(79)))

# B. lock: два стабильных регистра, жёсткая смена без перехода: G5 → G4
write('B-lock-79-67.wav', render(0.9, lambda t: hz(79)) + render(0.9, lambda t: hz(67)))

# C. глиссандо 0.5 полутона в секунду: C4 + 2 st за 4 с
def gl(t): return hz(60) * 2 ** ((0.5 * t) / 12)
write('C-gliss-05stps.wav', render(4.0, gl))

# D. больной паттерн 79→67→55→79: 8 / 6 / 6 / 8 кадров
segs = [(79, 8), (67, 6), (55, 6), (79, 8)]
xs = []
for m, nf in segs:
    xs += render(secs(nf), lambda t, m=m: hz(m))
write('D-pattern-79-67-55-79.wav', xs)

# E (бонус). «F0 физически не видна»: G5 слабая, субгармоники G4/G3 сильные
def soup(t):
    a = 0.15 * math.sin(2 * math.pi * hz(79) * t)
    b = 0.85 * math.sin(2 * math.pi * hz(67) * t)
    c = 0.60 * math.sin(2 * math.pi * hz(55) * t)
    return (a + b + c) / 1.6
n = int(SR * 1.2); ph = 0.0; out = []
for i in range(n):
    t = i / SR
    out.append(soup(t))
write('E-subharmonic-soup.wav', out)
