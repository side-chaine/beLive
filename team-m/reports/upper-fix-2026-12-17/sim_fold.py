import json,os,importlib.util,statistics
ROOT='/home/nikit/projects/beLive'
spec=importlib.util.spec_from_file_location('e3',os.path.join(ROOT,'team-m/reports/research-detector-2026-12-17/e3e5/e3e5_analyze.py')); H=importlib.util.module_from_spec(spec); spec.loader.exec_module(H)
info,bn=H.smf_notes('/mnt/c/Users/nikit/Desktop/Референсы/Linkin Park - Breaking the Habit_vocals Melody - Linkin Park - Breaking the Habit_vocals Melody.mid'); ref_bth=H.Ref(bn)
E3=os.path.join(ROOT,'team-m/reports/research-detector-2026-12-17/e3e5')
pre=json.load(open(os.path.join(E3,'E3-E5-PREREG-2026-12-17.json')))
refs={}
for tr,inf in pre['tracks'].items():
    _,notes=H.smf_notes(os.path.join('/mnt/c/Users/nikit/Desktop/Референсы',inf['midi'])); refs[tr]=H.Ref(notes)
cases=[]
man=json.load(open(os.path.join(ROOT,'team-m/reports/bug-profiles/bth-full-2026-12-17/manifest.json')))
for w in man['windows']:
    cases.append({'case':w['id'],'ds':'BTH9','t0':w['time_s'],'s0':w['slice']['start_s'],'dur':w['slice']['dur_s'],'ref':ref_bth})
cases.append({'case':'BTH-2M10','ds':'BTH-2M10','t0':130.0,'s0':125.0,'dur':10.0,'ref':ref_bth})
for w in pre['selection']['windows']:
    sm=json.load(open(os.path.join(E3,'out/slices',w['adj'],'slice-meta.json')))
    cases.append({'case':w['adj'],'ds':'A-15','t0':w['time_start_s'],'s0':sm['slice_start_s'],'dur':sm['slice_dur_s'],'ref':refs[w['track_code']],'track':w['track_code'],'direction':w['direction']})

def load(vid,c,scope):
    rows=json.load(open(f'out/{vid}/{c["ds"]}/{c["case"]}/{scope}-rows.json'))
    fr=[{'timeSec':r.get('timeSec'),'tAbs':round(c['s0']+r.get('timeSec',0),6),'midi':r.get('midi'),'midiF':r.get('midiF'),'rms':r.get('rms'),'depth':r.get('depth'),'amb':r.get('amb',0),'octFlag':r.get('octFlag',0),'tauPick':None,'probeHarm':{},'probeTol0':{}} for r in rows]
    return rows,fr

def classify(fr,ref):
    of=[]
    for i,f in enumerate(fr):
        rn=ref.at(f['tAbs']); nb=any((fr[k].get('rms') is not None and fr[k]['rms']<0.012) for k in (i-1,i+1) if 0<=k<len(fr))
        of.append(H.classify_frame(f,rn,None,nb_quiet=nb))
    return of

def fold(rows, minJump=11, maxNeighborDiff=3, maxLenFrames=12):
    """octave spike fold on rows (midi/midiF). Mirrors suppressOctaveSpikesDelete defaults (11/0.25s/3) at frame level."""
    out=[dict(r) for r in rows]
    n=len(out)
    i=0
    while i<n:
        if out[i]['midi'] is None: i+=1; continue
        # find run of same pitch (|midi - start| <=1)
        base=out[i]['midi']; j=i
        while j+1<n and out[j+1]['midi'] is not None and abs(out[j+1]['midi']-base)<=1: j+=1
        # neighbors
        prev=None; k=i-1
        while k>=0 and out[k]['midi'] is None: k-=1
        if k>=0: prev=out[k]['midi']
        nxt=None; m=j+1
        while m<n and out[m]['midi'] is None: m+=1
        if m<n: nxt=out[m]['midi']
        runlen=j-i+1
        if prev is not None and nxt is not None and abs(prev-nxt)<=maxNeighborDiff and runlen<=maxLenFrames:
            target=(prev+nxt)/2.0
            if minJump <= abs(base-target) <= 14:
                delta=round(target)-base
                # only fold exact octave (+-12)
                if abs(abs(delta)-12)==0:
                    for q in range(i,j+1):
                        out[q]['midi']=out[q]['midi']+delta
                        if out[q].get('midiF') is not None: out[q]['midiF']=out[q]['midiF']+delta
        i=j+1
    return out

def scope(of,idx):
    idx=sorted(idx); C={}
    for i in idx: C[of[i]['class']]=C.get(of[i]['class'],0)+1
    up=[i for i in idx if of[i]['class']=='octave_up']; dn=[i for i in idx if of[i]['class']=='octave_down']
    def runs(lst):
        rr=[];cur=None
        for i in lst:
            if cur and cur[-1]==i-1: cur.append(i)
            else:
                if cur: rr.append(cur)
                cur=[i]
        if cur: rr.append(cur)
        return rr
    return C.get('octave_up',0),C.get('octave_down',0),len([r for r in runs(up) if len(r)>=2]),len([r for r in runs(dn) if len(r)>=2])

for scope_name in ['raw','stab']:
    print('===== SCOPE',scope_name)
    tot_b={'up':0,'dn':0}; tot_a={'up':0,'dn':0}
    for c in cases:
        rows,fr=load('base',c,scope_name)
        of_b=classify(fr,c['ref'])
        rows2=fold(rows)
        fr2=[dict(f) for f in fr]
        for i in range(len(fr2)):
            fr2[i]['midi']=rows2[i]['midi']; fr2[i]['midiF']=rows2[i]['midiF']
        of_a=classify(fr2,c['ref'])
        prim=[i for i,f in enumerate(fr) if c['t0']-0.5-1e-9<=f['tAbs']<=c['t0']+0.5+1e-9]
        inner=[i for i,f in enumerate(fr) if c['s0']+0.5-1e-9<=f['tAbs']<=c['s0']+c['dur']-0.5+1e-9]
        bup,bdn,_,_=scope(of_b,inner); aup,adn,_,_=scope(of_a,inner)
        bpu,bpd,_,_=scope(of_b,prim); apu,apd,_,_=scope(of_a,prim)
        if c['ds'] in ('BTH9','BTH-2M10') and (bup or aup or bdn!=adn or bpu or apu):
            print(f"  {c['case']} ({c['ds']}) slice up {bup}->{aup} dn {bdn}->{adn} | prim up {bpu}->{apu} dn {bpd}->{apd}")
