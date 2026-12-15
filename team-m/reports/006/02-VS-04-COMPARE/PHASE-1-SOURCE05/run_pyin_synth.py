import numpy as np, librosa, json, sys
sr=16000
y=np.load('synth_full.npy')
man=json.load(open('synth_manifest.json'))
out=[]
for fl in (1024,512):
    f0,vf,vp=librosa.pyin(y.astype(np.float32), fmin=librosa.note_to_hz('C2'), fmax=librosa.note_to_hz('C7'),
                          sr=sr, frame_length=fl, hop_length=80, center=True, fill_na=np.nan)
    times=librosa.times_like(f0, sr=sr, hop_length=80)
    med=librosa.hz_to_midi(f0) if False else None
    print('=== frame_length',fl)
    for seg in man:
        t0,t1=seg['t0'],seg['t1']; truth=np.array(seg['truth'])
        mask=(times>=t0+0.05)&(times<=t1-0.05)
        tt=times[mask]; f=f0[mask]; v=vf[mask]; p=vp[mask]
        # truth at frame
        idx=np.clip((tt*sr).astype(int)-int(t0*sr),0,len(truth)-1)
        tr=truth[idx]
        if seg['name'].startswith('octup'):
            chall=np.where(np.abs(truth-truth[0])>1)[0]
            if len(chall):
                a,b=chall[0],chall[-1]
                inside=(idx>=a)&(idx<=b)
                fmidi=librosa.hz_to_midi(f)
                frac=np.nanmean(np.abs(fmidi[inside]-librosa.hz_to_midi(truth[idx[inside]]))<1.0) if inside.any() else float('nan')
                print('%-16s inside frames=%d, match_truth=%.2f'%(seg['name'],inside.sum(),frac))
            continue
        if np.isnan(tr).all():
            print('%-16s voiced_rate=%.2f (no truth; skip)'%(seg['name'],np.mean(v)))
            continue
        m=(~np.isnan(f)) & (~np.isnan(tr))
        if len(tr)==0:
            print('%-16s voiced_rate=%.2f (expect 0)'%(seg['name'],np.mean(v)))
            continue
        if m.sum()==0:
            print('%-16s no voiced frames'%seg['name']); continue
        err=librosa.hz_to_midi(f[m])-librosa.hz_to_midi(tr[m])
        octer=np.mean(np.abs(err)>6)
        print('%-16s n=%4d med_err=%+6.1fc  p90=%5.1fc  octave_err=%.2f  voiced=%.2f'%(
            seg['name'], m.sum(), np.median(err)*100, np.percentile(np.abs(err),90)*100, octer, np.mean(v)))
