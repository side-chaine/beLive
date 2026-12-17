#!/usr/bin/env python3
# -*- coding: utf-8 -*-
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
    cases.append({'case':w['adj'],'ds':'A-15','t0':w['time_start_s'],'s0':sm['slice_start_s'],'dur':sm['slice_dur_s'],'ref':refs[w['track_code']]})
OWN=['BTH-FULL-01','BTH-FULL-02','BTH-FULL-03','BTH-FULL-04','BTH-FULL-05','BTH-2M10']
def rows_of(c,scope): return json.load(open(f'out/base/{c["ds"]}/{c["case"]}/{scope}-rows.json'))
def mkfr(rows,c):
    return [{'timeSec':r['timeSec'],'tAbs':round(c['s0']+r['timeSec'],6),'midi':r.get('midi'),'midiF':r.get('midiF'),'rms':r.get('rms'),'depth':r.get('depth'),'amb':r.get('amb',0),'octFlag':r.get('octFlag',0),'tauPick':None,'probeHarm':{},'probeTol0':{}} for r in rows]
def classify(fr,ref):
    of=[]
    for i,f in enumerate(fr):
        rn=ref.at(f['tAbs']); nb=any((fr[k].get('rms') is not None and fr[k]['rms']<0.012) for k in (i-1,i+1) if 0<=k<len(fr))
        of.append(H.classify_frame(f,rn,None,nb_quiet=nb))
    return of
def octcounts(of,idx):
    idx=sorted(idx)
    up=[i for i in idx if of[i]['class']=='octave_up']; dn=[i for i in idx if of[i]['class']=='octave_down']
    return len(up),len(dn)
def runs_of(rows):
    runs=[]; i=0; n=len(rows)
    while i<n:
        if rows[i]['midi'] is None: i+=1; continue
        base=rows[i]['midi']; j=i
        while j+1<n and rows[j+1]['midi'] is not None and abs(rows[j+1]['midi']-base)<=1: j+=1
        runs.append((i,j)); i=j+1
    return runs
def fold_notes(rows, max_run=12, min_ctx_run=3, min_jump=11, max_neigh_diff=3):
    out=[dict(r) for r in rows]; runs=runs_of(out); n=len(out)
    ctxlen=[b-a+1 for a,b in runs]
    for k,(i,j) in enumerate(runs):
        runlen=j-i+1
        if runlen>max_run: continue
        if k-1<0 or k+1>=len(runs): continue
        pi,pj=runs[k-1]; ni,nj=runs[k+1]
        if ctxlen[k-1]<min_ctx_run or ctxlen[k+1]<min_ctx_run: continue
        # require temporal adjacency: previous run ends before current starts? check gap of non-voiced frames <= 2
        if i-pj-1>2 or ni-j-1>2: continue
        pm=statistics.median([out[q]['midi'] for q in range(pi,pj+1)])
        nm=statistics.median([out[q]['midi'] for q in range(ni,nj+1)])
        base=out[i]['midi']
        if abs(pm-nm)<=max_neigh_diff and abs(base-pm)>=min_jump and abs(base-nm)>=min_jump:
            delta=int(round((pm+nm)/2.0))-base
            if abs(delta)>=min_jump:
                for q in range(i,j+1):
                    if out[q]['midi'] is not None: out[q]['midi']=out[q]['midi']+delta
                    if out[q].get('midiF') is not None: out[q]['midiF']=out[q]['midiF']+delta
    return out
def evalv(name, fn, scope):
    tot={'Pfix':0,'Pwor':[],'Sfix':0,'Swor':[]}; own={}
    changed=0
    for c in cases:
        rows=rows_of(c,scope); fr=mkfr(rows,c); ofb=classify(fr,c['ref'])
        prim=[i for i,f in enumerate(fr) if c['t0']-0.5-1e-9<=f['tAbs']<=c['t0']+0.5+1e-9]
        inner=[i for i,f in enumerate(fr) if c['s0']+0.5-1e-9<=f['tAbs']<=c['s0']+c['dur']-0.5+1e-9]
        r2=fn(rows); fr2=mkfr(r2,c); ofa=classify(fr2,c['ref'])
        changed+=sum(1 for a,b in zip(rows,r2) if a!=b)
        for scopeKey,idx in (('P',prim),('S',inner)):
            bu,bd=octcounts(ofb,idx); au,ad=octcounts(ofa,idx)
            if au+ad<bu+bd: tot[scopeKey+'fix']+=1
            elif au+ad>bu+bd: tot[scopeKey+'wor'].append(c['case'])
            if c['case'] in OWN:
                own.setdefault(c['case'],{})[scopeKey]=[bu,bd,au,ad]
    print('==',name,scope,'changed',changed,'P fix',tot['Pfix'],'wor',tot['Pwor'],'S fix',tot['Sfix'],'wor',tot['Swor'])
    for cid in OWN:
        d=own[cid]; print('   ',cid,'P',d['P'],'S',d['S'])
for maxrun in (4,6,8,10,12):
    evalv(f'fold_notes mr={maxrun}', lambda r,mr=maxrun: fold_notes(r,max_run=mr), 'raw')

def fold_iter(rows, iters=2, **kw):
    out=rows
    for _ in range(iters):
        out=fold_notes(out, **kw)
    return out
print('--- iterations / stab scope ---')
for it in (2,3):
    evalv(f'fold_notes mr=8 it={it}', lambda r,i=it: fold_iter(r,iters=i,max_run=8), 'raw')
evalv('fold_notes mr=8 (stab input)', lambda r: fold_notes(r,max_run=8), 'stab')
