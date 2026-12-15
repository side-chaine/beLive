import sys, csv, math
import numpy as np, torch, torchcrepe
raw=np.fromfile('/tmp/opencode/audio/full16k.raw', dtype=np.int16).astype(np.float32)/32768.0
sr=16000; t0=float(sys.argv[1]) if len(sys.argv)>1 else 210.0; t1=float(sys.argv[2]) if len(sys.argv)>2 else 235.0
out=sys.argv[3] if len(sys.argv)>3 else 'crepe-win.csv'
n0=int(t0*sr); n1=int(t1*sr); y=raw[n0:n1]
audio=torch.tensor(y).unsqueeze(0)
hop=160
f0,pd=torchcrepe.predict(audio, sr, hop_length=hop, fmin=65.4, fmax=2093.0, model='full', batch_size=512, device='cpu', return_periodicity=True, decoder=torchcrepe.decode.argmax)
f0=f0.squeeze(0).numpy(); pd=pd.squeeze(0).numpy()
n=len(f0)
times=t0+np.arange(n)*hop/sr
with open(out,'w',newline='') as f:
    w=csv.writer(f); w.writerow(['t','f0','midi','voiced','prob'])
    for t,fi,pi in zip(times,f0,pd):
        if pi>0.5 and fi>0:
            w.writerow(['%.4f'%t,'%.2f'%fi,'%.3f'%(69+12*math.log2(fi/440)),1,'%.3f'%pi])
        else:
            w.writerow(['%.4f'%t,'','',0,'%.3f'%pi])
print('frames',n,'voiced',int((pd>0.5).sum()),'->',out)
