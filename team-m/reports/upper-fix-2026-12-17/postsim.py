import json,os,importlib.util,hashlib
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
    cases.append({'case':w['adj'],'ds':'A-15','t0':w['time_start_s'],'s0':sm['slice_start_s'],'dur':sm['slice_dur_s'],'ref':refs[w['track_code']]})
OWN=['BTH-FULL-01','BTH-FULL-02','BTH-FULL-03','BTH-FULL-04','BTH-FULL-05','BTH-2M10']

def load_rows(c,scope):
    return json.load(open(f'out/base/{c["ds"]}/{c["case"]}/{scope}-rows.json'))

def make_fr(rows,c):
    return [{'timeSec':r.get('timeSec'),'tAbs':round(c['s0']+r.get('timeSec',0),6),'midi':r.get('midi'),'midiF':r.get('midiF'),'rms':r.get('rms'),'depth':r.get('depth'),'amb':r.get('amb',0),'octFlag':r.get('octFlag',0),'tauPick':None,'probeHarm':{},'probeTol0':{}} for r in rows]

def classify(fr,ref):
    of=[]
    for i,f in enumerate(fr):
        rn=ref.at(f['tAbs']); nb=any((fr[k].get('rms') is not None and fr[k]['rms']<0.012) for k in (i-1,i+1) if 0<=k<len(fr))
        of.append(H.classify_frame(f,rn,None,nb_quiet=nb))
    return of

def scope_metrics(of,idx):
    idx=sorted(idx)
    up=sum(1 for i in idx if of[i]['class']=='octave_up'); dn=sum(1 for i in idx if of[i]['class']=='octave_down')
    def runs(cls):
        rr=[];cur=None
        for i in idx:
            if of[i]['class']==cls:
                if cur and cur[-1]==i-1: cur.append(i)
                else:
                    if cur: rr.append(cur)
                    cur=[i]
            else:
                if cur: rr.append(cur); cur=None
        if cur: rr.append(cur)
        return rr
    upr=runs('octave_up'); dnr=runs('octave_down')
    return up,dn,len([r for r in upr if len(r)>=2]),len([r for r in upr if len(r)>=3]),len([r for r in dnr if len(r)>=2]),len([r for r in dnr if len(r)>=3])

def fold_runs(rows, maxlen=12, minjump=11, maxndiff=3, ctx=2, both=False):
    """frame-level octave-continuity fold. Runs of same pitch <= maxlen frames; context before/after (up to ctx voiced frames); if |prev_next|<=maxndiff and |run-context|>=minjump -> shift run to context octave."""
    out=[dict(r) for r in rows]; n=len(out); i=0; changed=0
    def nearest_voiced(j,step):
        k=j
        while 0<=k<n and out[k]['midi'] is None: k+=step
        return k if 0<=k<n else None
    while i<n:
        if out[i]['midi'] is None: i+=1; continue
        base=out[i]['midi']; j=i
        while j+1<n and out[j+1]['midi'] is not None and abs(out[j+1]['midi']-base)<=1: j+=1
        runlen=j-i+1
        if runlen<=maxlen:
            # context frames before i and after j (voiced)
            bfr=[]; k=i-1
            while k>=0 and len(bfr)<ctx:
                if out[k]['midi'] is not None: bfr.append(out[k]['midi'])
                k-=1
            aft=[]; k=j+1
            while k<n and len(aft)<ctx:
                if out[k]['midi'] is not None: aft.append(out[k]['midi'])
                k+=1
            ctxv=bfr+aft
            if len(ctxv)>=2:
                # consensus: prev-side median and next-side median; if both exist require agree
                import statistics
                pm=statistics.median(bfr) if bfr else None
                nm=statistics.median(aft) if aft else None
                if pm is not None and nm is not None and abs(pm-nm)<=maxndiff:
                    cons=(pm+nm)/2
                else:
                    cons=statistics.median(ctxv)
                if minjump <= abs(base-cons):
                    delta=int(round(cons))-int(round(base))
                    if abs(delta)==12 or (minjump<=abs(delta)<=14 and not both):
                        d = 12 if delta>0 else -12
                        for q in range(i,j+1):
                            out[q]['midi']=out[q]['midi']+d
                            if out[q].get('midiF') is not None: out[q]['midiF']=out[q]['midiF']+d
                        changed+=runlen
        i=j+1
    return out, changed

def evaluate(fn, name):
    """fn(rows, c) -> new_rows"""
    tot={'raw':{'up':0,'dn':0},'stab':{'up':0,'dn':0}}
    upd_owner={}; own_rows={}
    worsened={'raw':set(),'stab':set()}
    changed_total=0
    for c in cases:
        for scope in ('raw','stab'):
            rows=load_rows(c,scope); fr=make_fr(rows,c); of_b=classify(fr,c['ref'])
            prim=[i for i,f in enumerate(fr) if c['t0']-0.5-1e-9<=f['tAbs']<=c['t0']+0.5+1e-9]
            inner=[i for i,f in enumerate(fr) if c['s0']+0.5-1e-9<=f['tAbs']<=c['s0']+c['dur']-0.5+1e-9]
            bu,bd,_,_,_,_=scope_metrics(of_b,inner); bpu,bpd,_,_,_,_=scope_metrics(of_b,prim)
            new_rows,ch=fn(rows,c)
            changed_total+=ch
            fr2=make_fr(new_rows,c); of_a=classify(fr2,c['ref'])
            au,ad,au2,au3,ad2,ad3=scope_metrics(of_a,inner); apu,apd,_,_,_,_=scope_metrics(of_a,prim)
            # verdict by oct total
            vb=bu+bd; va=au+ad
            if va>vb: worsened[scope].add(c['case'])
            if scope=='raw':
                upd_owner.setdefault(c['case'],{})['raw']=(bu,bd,au,ad,au2,au3,ad2,ad3,bpu,bpd,apu,apd)
            else:
                upd_owner.setdefault(c['case'],{})['stab']=(bu,bd,au,ad,au2,au3,ad2,ad3,bpu,bpd,apu,apd)
    print('=====',name,'changed frames',changed_total)
    print(' worsened raw:',sorted(worsened['raw']))
    print(' worsened stab:',sorted(worsened['stab']))
    for cid in OWN:
        d=upd_owner[cid]
        r=d['raw']; s=d['stab']
        print(f"  {cid}: raw up {r[0]}->{r[2]} dn {r[1]}->{r[3]} upruns {r[4]}/{r[5]} dnruns {r[6]}/{r[7]} | rawP up {r[8]}->{r[10]} dn {r[9]}->{r[11]} | stab up {s[0]}->{s[2]} dn {s[1]}->{s[3]} stabP up {s[8]}->{s[10]} dn {s[9]}->{s[11]}")
    return upd_owner

# evaluate several parameterizations
for maxlen in (4, 8, 12, 16):
    evaluate(lambda rows,c,ml=maxlen: fold_runs(rows,maxlen=ml), f'fold maxlen={maxlen}')
