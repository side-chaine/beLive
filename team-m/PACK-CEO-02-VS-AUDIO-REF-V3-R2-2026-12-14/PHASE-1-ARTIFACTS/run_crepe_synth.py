import numpy as np, torch, torchcrepe, json, math
sr=16000; y=np.load('synth_full.npy')
man=json.load(open('synth_manifest.json'))
f0,pd=torchcrepe.predict(torch.tensor(y).unsqueeze(0), sr, hop_length=80, fmin=65.4, fmax=2093.0, model='full', batch_size=512, device='cpu', return_periodicity=True, decoder=torchcrepe.decode.argmax)
f0=f0.numpy()[0]; pd=pd.numpy()[0]; times=np.arange(len(f0))*0.005
print('=== CREPE on synth (pd>0.5 voiced)')
for seg in man:
    t0,t1=seg['t0'],seg['t1']; truth=np.array(seg['truth'])
    m=(times>=t0+0.05)&(times<=t1-0.05); tt=times[m]; ff=f0[m]; pp=pd[m]
    idx=np.clip((tt*sr).astype(int)-int(t0*sr),0,len(truth)-1); tr=truth[idx]
    if np.isnan(tr).all():
        print('%-16s voiced_rate=%.2f'%(seg['name'],float(np.mean(pp>0.5)))); continue
    ok=(pp>0.5)&(~np.isnan(tr))
    if ok.sum()==0: print(seg['name'],'no frames'); continue
    fm=69+12*np.log2(ff[ok]/440); tm=69+12*np.log2(tr[ok]/440); e=fm-tm
    print('%-16s n=%4d med_err=%+7.1fc |oct_err|=%.2f voiced=%.2f'%(seg['name'],ok.sum(),np.median(e)*100,np.mean(np.abs(e)>6),np.mean(pp>0.5)))
