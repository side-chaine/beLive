import numpy as np
sr=16000
rng=np.random.default_rng(42)
def t(d): return np.arange(int(sr*d))/sr
def sine(f,d=2.0,amp=0.25): return amp*np.sin(2*np.pi*f*t(d))
def saw(f,d=2.0,amp=0.25):
    x=2*(t(d)*f - np.floor(t(d)*f+0.5)); return amp*x
def vibrato(f,d=3.0,cents=50,rate=5.5):
    ph=2*np.pi*f*t(d) + (cents/1200*np.log(2))* (f/rate) * np.sin(2*np.pi*rate*t(d))
    # more standard: phase modulation with depth in radians for frequency deviation
    dev_ratio=2**(cents/1200)-1
    f_inst=f*(1+dev_ratio*np.sin(2*np.pi*rate*t(d)))
    ph=np.cumsum(2*np.pi*f_inst/sr); return 0.25*np.sin(ph)
def glide(f0,f1,d=2.0):
    n=int(sr*d); i=np.arange(n)/n
    f=f0*(f1/f0)**i
    ph=np.cumsum(2*np.pi*f/sr); return 0.25*np.sin(ph), f
def oct_jump(f=220,d=3.0,jump_ms=30,up=True):
    n=int(sr*d); x=np.zeros(n); f0=220.; f1=440. if up else 110.
    j=int(sr*jump_ms/1000); mid=n//2
    # baseline at f0; middle [mid,mid+j] at f1
    ph=2*np.pi*f0*np.arange(n)/sr
    xx=0.25*np.sin(ph)
    # replace middle by piecewise sine at f1 (keep phase continuous-ish)
    ph2=2*np.pi*f1*np.arange(j)/sr
    # to keep simple, generate whole signal by alternating phase continuous
    sig=np.zeros(n); phase=0.0
    for i in range(n):
        fq=f1 if mid<=i<mid+j else f0
        phase+=2*np.pi*fq/sr
        sig[i]=0.25*np.sin(phase)
    return sig, f0, f1, mid/sr, j/sr
segments=[]
def add(name,x,truth): segments.append((name,x,truth))
# name, signal, truth array (Hz, nan for unvoiced)
add('sine220', sine(220), np.full(len(sine(220)),220.0))
x=saw(110); add('saw110', x, np.full(len(x),110.0))
x=vibrato(220); add('vibrato220_50c', x, np.full(len(x),220.0))  # approx
x,f=glide(220,440,2.0); add('glide220-440', x, np.full(len(x), np.nan)) # truth per-sample stored separately
# octave jumps
for jms in (10,30,50,100,200):
    sig,f0,f1,mt,jt=oct_jump(220,3.0,jms,True)
    tr=np.full(len(sig),f0); tr[int(mt*sr):int((mt+jt)*sr)]=f1
    add('octup_%dms'%jms, sig, tr)
sig,f0,f1,mt,jt=oct_jump(440,3.0,50,False)  # placeholder baseline 220
# weak fundamental trap: harmonics [1:0.15,2:1.0,3:0.1,4:0.25,5:0.05,6:0.1] of 277 Hz
tt=t(3.0); sig=np.zeros(len(tt))
for k,a in ((1,0.15),(2,1.0),(3,0.10),(4,0.25),(5,0.05),(6,0.08)):
    sig+=0.2*a*np.sin(2*np.pi*277.18*k*tt)
add('weak_fund_277', sig, np.full(len(tt),277.18))
# subharmonic mix: 311 Hz + 0.35*155.5 Hz
tt=t(3.0); sig=0.25*np.sin(2*np.pi*311.13*tt)+0.09*np.sin(2*np.pi*155.56*tt)
add('submix_311_155', sig, np.full(len(tt),311.13))
add('noise', rng.normal(0,0.05,int(sr*2)), np.full(int(sr*2),np.nan))
add('silence', np.zeros(int(sr*1.5)), np.full(int(sr*1.5),np.nan))
# write segments with 0.25s silences between, keep manifest with global offsets & truth
gap=int(0.25*sr); parts=[]; offset=0; manifest=[]
for name,x,truth in segments:
    parts.append(x); off=offset/sr
    manifest.append((name,off,off+len(x)/sr,truth))
    parts.append(np.zeros(gap)); offset+=len(x)+gap
full=np.concatenate(parts)
np.save('synth_full.npy', full.astype(np.float32))
np.save('synth_truth.npy', np.concatenate([np.concatenate([tr, np.full(gap,np.nan)]) for _,_,_,tr in manifest]+[np.zeros(0)]).astype(np.float32) if False else None, allow_pickle=True)
import json
geo=[]
for name,off,end,truth in manifest:
    geo.append(dict(name=name,t0=off,t1=end,truth=truth.tolist()))
json.dump(geo, open('synth_manifest.json','w'))
print('segments:',[(m[0],round(m[1],2),round(m[2],2)) for m in manifest])
print('total seconds:',len(full)/sr)
