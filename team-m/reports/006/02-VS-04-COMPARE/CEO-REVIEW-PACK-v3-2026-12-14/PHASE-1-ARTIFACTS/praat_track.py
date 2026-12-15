#!/usr/bin/env python3
"""
006 · 2026-12-14 · Source 05a — Praat autocorrelation pitch (parselmouth), independent family from YIN.
Env (isolated): uv run --with numpy --with praat-parselmouth python praat_track.py <raw_s16le> <sr> <t0> <t1> <out.csv>
raw: ffmpeg -i vocals.mp3 -ac 1 -ar 16000 -f s16le full16k.raw
"""
import sys, csv, math
import numpy as np, parselmouth
raw_path=sys.argv[1]; sr=int(sys.argv[2]); t0=float(sys.argv[3]); t1=float(sys.argv[4]); out=sys.argv[5]
raw=np.fromfile(raw_path, dtype=np.int16).astype(np.float64)/32768.0
n0=int(t0*sr); n1=min(len(raw),int(t1*sr)); y=raw[n0:n1]
snd=parselmouth.Sound(y, sampling_frequency=sr)
pitch=snd.to_pitch_ac(time_step=0.01, pitch_floor=65.4, pitch_ceiling=2093.0, very_accurate=True,
                      silence_threshold=0.03, voicing_threshold=0.45,
                      octave_cost=0.055, octave_jump_cost=0.35, voiced_unvoiced_cost=0.14)
f0=pitch.selected_array['frequency']; t=pitch.xs()
with open(out,'w',newline='') as f:
    w=csv.writer(f); w.writerow(['t','f0','midi','voiced','prob'])
    for ti,fi in zip(t,f0):
        tt=n0/sr+ti
        if fi>0:
            w.writerow(['%.4f'%tt,'%.2f'%fi,'%.3f'%(69+12*math.log2(fi/440)),1,''])
        else:
            w.writerow(['%.4f'%tt,'','',0,''])
print('frames',len(f0),'voiced',int((f0>0).sum()),'->',out)
