#!/usr/bin/env python3
import json,os,importlib.util,statistics,sys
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
BASE={}
def get(vid,c,scope):
    key=(vid,c['ds'],c['case'],scope)
    if key not in BASE:
        rows=json.load(open(f'out/{vid}/{c["ds"]}/{c["case"]}/{scope}-rows.json'))
        BASE[key]=rows
    return BASE[key]
def mk_fr(rows,c):
    return [{'timeSec':r['timeSec'],'tAbs':round(c['s0']+r['timeSec'],6),'midi':r.get('midi'),'midiF':r.get('midiF'),'rms':r.get('rms'),'depth':r.get('depth'),'amb':r.get('amb',0),'octFlag':r.get('octFlag',0),'tauPick':None,'probeHarm':{},'probeTol0':{}} for r in rows]
def classify(fr,ref):
    of=[]
    for i,f in enumerate(fr):
        rn=ref.at(f['tAbs']); nb=any((fr[k].get('rms') is not None and fr[k]['rms']<0.012) for k in (i-1,i+1) if 0<=k<len(fr))
        of.append(H.classify_frame(f,rn,None,nb_quiet=nb))
    return of
def oct_tot(of,idx):
    idx=sorted(idx); u=sum(1 for i in idx if of[i]['class']=='octave_up'); d=sum(1 for i in idx if of[i]['class']=='octave_down')
    return u,d
def classify_base(c,scope):
    rows=get('base',c,scope); fr=mk_fr(rows,c); of=classify(fr,c['ref']); return rows,fr,of

def fold(rows, Lmax=6, jump_lo=11, jump_hi=14, need_adj=True, neighbor_minlen=2, both_sides=True):
    out=[dict(r) for r in rows]; n=len(out)
    # runs
    runs=[]; i=0
    while i<n:
        if out[i]['midi'] is None: i+=1; continue
        base=out[i]['midi']; j=i
        while j+1<n and out[j+1]['midi'] is not None and abs(out[j+1]['midi']-base)<=1: j+=1
        runs.append((i,j)); i=j+1
    changed=0; changes=[]
    for k,(i,j) in enumerate(runs):
        lam = j-i+1
        if lam>Lmax: continue
        base=out[i]['midi']
        # neighbor runs: only if adjacent (within gap tolerance)
        if k>0:
            pi,pj = runs[k-1]
            if need_adj and (i-pj) > 3: prev=None
            else: prev=out[pi]['midi'] if (pj-pi+1)>=neighbor_minlen else None
        else: prev=None
        if k+1<len(runs):
            ni,nj = runs[k+1]
            if need_adj and (ni-j) > 3: nxt=None
            else: nxt=out[ni]['midi'] if (nj-ni+1)>=neighbor_minlen else None
        else: nxt=None
        target=None
        if both_sides:
            if prev is not None and nxt is not None and abs(prev-nxt)<=2:
                if jump_lo<=abs(base-prev)<=jump_hi and jump_lo<=abs(base-nxt)<=jump_hi:
                    target=(prev+nxt)/2.0
        else:
            if prev is not None and jump_lo<=abs(base-prev)<=jump_hi: target=prev
            elif nxt is not None and jump_lo<=abs(base-nxt)<=jump_hi: target=nxt
        if target is not None:
            d=int(round(target))-int(round(base))
            if jump_lo<=abs(d)<=jump_hi:
                for q in range(i,j+1):
                    if out[q]['midi'] is not None: out[q]['midi']+=d
                    if out[q].get('midiF') is not None: out[q]['midiF']+=d
                changed+=lam; changes.append((round(out[i]['timeSec'],2),lam,d))
    return out,changed,changes

def evaluate(cfg):
    res={}
    for scope in ['raw','stab']:
        worsened=[]; fixed=0; own={}
        for c in cases:
            rows,fr,of_b=classify_base(c,scope)
            prim=[i for i,f in enumerate(fr) if c['t0']-0.5-1e-9<=f['tAbs']<=c['t0']+0.5+1e-9]
            inner=[i for i,f in enumerate(fr) if c['s0']+0.5-1e-9<=f['tAbs']<=c['s0']+c['dur']-0.5+1e-9]
            bu,bd=oct_tot(of_b,inner); bpu,bpd=oct_tot(of_b,prim)
            rows2,ch,chg=fold(rows,**cfg)
            fr2=mk_fr(rows2,c); of_a=classify(fr2,c['ref'])
            au,ad=oct_tot(of_a,inner); apu,apd=oct_tot(of_a,prim)
            if au+ad > bu+bd: worsened.append(c['case'])
            if au+ad < bu+bd: fixed+=1
            if c['case'] in OWN:
                own[c['case']]={'ub':[bu,bd],'ua':[au,ad],'pb':[bpu,bpd],'pa':[apu,apd]}
        res[scope]={'worsened':worsened,'fixed':fixed,'own':own}
    return res

if __name__=='__main__':
    grid=[]
    for Lmax in [3,5,8,12]:
        for adj in [True, False]:
            for nml in [2,3]:
                cfg={'Lmax':Lmax,'need_adj':adj,'neighbor_minlen':nml}
                r=evaluate(cfg)
                rw=r['raw']['worsened']; sw=r['stab']['worsened']
                print('Lmax',Lmax,'adj',adj,'nml',nml,'| raw wors',len(rw),rw[:5],'fix',r['raw']['fixed'],'| stab wors',len(sw),sw[:5],'fix',r['stab']['fixed'])
    # detail for best candidate
