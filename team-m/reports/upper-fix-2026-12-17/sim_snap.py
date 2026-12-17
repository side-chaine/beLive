import json,os,importlib.util
ROOT='/home/nikit/projects/beLive'
spec=importlib.util.spec_from_file_location('e3',os.path.join(ROOT,'team-m/reports/research-detector-2026-12-17/e3e5/e3e5_analyze.py')); H=importlib.util.module_from_spec(spec); spec.loader.exec_module(H)
info,bn=H.smf_notes('/mnt/c/Users/nikit/Desktop/Референсы/Linkin Park - Breaking the Habit_vocals Melody - Linkin Park - Breaking the Habit_vocals Melody.mid'); ref=H.Ref(bn)
man=json.load(open(os.path.join(ROOT,'team-m/reports/bug-profiles/bth-full-2026-12-17/manifest.json')))
cases=[{'case':w['id'],'ds':'BTH9','t0':w['time_s'],'s0':w['slice']['start_s'],'dur':w['slice']['dur_s']} for w in man['windows']]+[{'case':'BTH-2M10','ds':'BTH-2M10','t0':130.0,'s0':125.0,'dur':10.0}]

def classify(rows,c):
    fr=[{'timeSec':r['timeSec'],'tAbs':round(c['s0']+r['timeSec'],6),'midi':r.get('midi'),'midiF':r.get('midiF'),'rms':r.get('rms'),'depth':r.get('depth'),'amb':r.get('amb',0),'octFlag':r.get('octFlag',0),'tauPick':None,'probeHarm':{},'probeTol0':{}} for r in rows]
    of=[]
    for i,f in enumerate(fr):
        rn=ref.at(f['tAbs']); nb=any((fr[k].get('rms') is not None and fr[k]['rms']<0.012) for k in (i-1,i+1) if 0<=k<len(fr))
        of.append(H.classify_frame(f,rn,None,nb_quiet=nb))
    return of

def snap(rows, maxrun=12, jump=11, ndiff=3):
    out=[dict(r) for r in rows]; n=len(out); i=0
    while i<n:
        if out[i]['midi'] is None: i+=1; continue
        base=out[i]['midi']; j=i
        while j+1<n and out[j+1]['midi'] is not None and abs(out[j+1]['midi']-base)<=1: j+=1
        runlen=j-i+1
        L=None; k=i-1
        while k>=0 and out[k]['midi'] is None: k-=1
        if k>=0: L=out[k]['midi']
        R=None; m=j+1
        while m<n and out[m]['midi'] is None: m+=1
        if m<n: R=out[m]['midi']
        if L is not None and R is not None and abs(L-R)<=ndiff and abs(base-L)>=jump and abs(base-R)>=jump and runlen<=maxrun:
            tgt=round((L+R)/2)
            d=tgt-base
            for q in range(i,j+1):
                if out[q].get('midi') is not None: out[q]['midi']=out[q]['midi']+d
                if out[q].get('midiF') is not None: out[q]['midiF']=out[q]['midiF']+d
        i=j+1
    return out
def cnt(of,c):
    inner=[i for i,f in enumerate(of) if c['s0']+0.5-1e-9<=f['tAbs']<=c['s0']+c['dur']-0.5+1e-9]
    prim=[i for i,f in enumerate(of) if c['t0']-0.5-1e-9<=f['tAbs']<=c['t0']+0.5+1e-9]
    def sc(idx):
        up=[i for i in idx if of[i]['class']=='octave_up']; dn=[i for i in idx if of[i]['class']=='octave_down']
        return len(up),len(dn)
    return sc(inner), sc(prim)
for scope in ['raw','stab']:
    print('=== SCOPE',scope)
    for c in cases:
        rows=json.load(open(f'out/base/{c["ds"]}/{c["case"]}/{scope}-rows.json'))
        ob=classify(rows,c); rows2=snap(rows); oa=classify(rows2,c)
        (bu,bd),(bpu,bpd)=cnt(ob,c); (au,ad),(apu,apd)=cnt(oa,c)
        if bu or au or bd!=ad or bpu or apu:
            print(f"  {c['case']} {c['ds']}: slice up {bu}->{au} dn {bd}->{ad} | prim up {bpu}->{apu} dn {bpd}->{apd}")
