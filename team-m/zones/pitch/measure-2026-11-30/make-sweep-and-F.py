# 007 · Пич_оп · 30.11.2026 · (1) фазовый свип стимула D 0..23 мс по 1 мс, (2) стимул F под реальные тайминги BTH
import wave, math, struct, os
SR=44100; DT=1024/SR
def hz(m): return 440.0*2**((m-69)/12)
def render_nframes(nf, m):
    n=round(nf*DT*SR); ph=0.0; out=[]
    f=hz(m)
    for i in range(n):
        ph += 2*math.pi*f/SR
        out.append((math.sin(ph)+0.35*math.sin(2*ph)+0.15*math.sin(3*ph))/1.5)
    return out
def write(name, xs):
    with wave.open(name,'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1,min(1,x))*30000)) for x in xs))

# D как в прошлом стенде: 8/6/6/8
D=[]
for m,nf in [(79,8),(67,6),(55,6),(79,8)]: D+=render_nframes(nf,m)
write('D-pattern-79-67-55-79.wav', D)

# (1) свип: сдвиг сетки анализа = префикс тишины 0..23 мс шагом 1 мс
for ms in range(0,24):
    pad=[0.0]*round(ms*SR/1000)
    write(f'sweep/D-shift-{ms:02d}ms.wav', pad+D)

# (2) F: реальные тайминги BTH t=120.87 → 79×8, 67×2, 55×6, 79×8
F=[]
for m,nf in [(79,8),(67,2),(55,6),(79,8)]: F+=render_nframes(nf,m)
write('F-bth-8-2-6-8.wav', F)
print('F:', len(F)/SR, 's =', len(F)/SR/DT, 'кадров')
print('D:', len(D)/SR, 's')
