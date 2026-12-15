#!/usr/bin/env python3
"""
006 · 2026-12-14 · independent audio ground truth: librosa.pyin over the vocals stem.

Что делает:
  - читает raw s16le mono 16 kHz (декод: ffmpeg -i vocals.mp3 -ac 1 -ar 16000 -f s16le full16k.raw)
  - librosa.pyin (probabilistic YIN; de Cheveigné & Kawahara + HMM), fmin C2..fmax C7
  - пишет CSV: t, f0, midi, voiced, prob

Окружение (изолированное, не в репо): uv run --with numpy --with librosa python pyin_track.py ...
Требует: numpy + librosa 1.0.1 (uv), raw PCM 16 kHz mono s16le.
"""
import sys, csv
import numpy as np
import librosa

RAW = sys.argv[1] if len(sys.argv) > 1 else 'full16k.raw'
T0 = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0
T1 = float(sys.argv[3]) if len(sys.argv) > 3 else 1e9
FRAME = int(sys.argv[4]) if len(sys.argv) > 4 else 1024
HOP = int(sys.argv[5]) if len(sys.argv) > 5 else 80
OUT = sys.argv[6] if len(sys.argv) > 6 else 'pyin.csv'
SR = 16000

raw = np.fromfile(RAW, dtype=np.int16).astype(np.float32) / 32768.0
n0 = int(T0 * SR)
n1 = min(len(raw), int(T1 * SR))
y = raw[n0:n1]
f0, vf, vp = librosa.pyin(
    y,
    fmin=librosa.note_to_hz('C2'),
    fmax=librosa.note_to_hz('C7'),
    sr=SR, frame_length=FRAME, hop_length=HOP,
    center=True, fill_na=np.nan,
)
times = librosa.times_like(f0, sr=SR, hop_length=HOP) + n0 / SR
with open(OUT, 'w', newline='') as f:
    w = csv.writer(f)
    w.writerow(['t', 'f0', 'midi', 'voiced', 'prob'])
    for i in range(len(f0)):
        fv = float(f0[i])
        mid = float(librosa.hz_to_midi(fv)) if np.isfinite(fv) else float('nan')
        w.writerow(['%.4f' % times[i],
                    ('%.2f' % fv) if np.isfinite(fv) else '',
                    ('%.3f' % mid) if np.isfinite(mid) else '',
                    int(vf[i]), '%.3f' % vp[i]])
print('frames', len(f0), 'voiced', int(np.sum(vf)), '->', OUT)
