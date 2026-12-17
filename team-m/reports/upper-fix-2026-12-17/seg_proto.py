#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""UPPER-FIX-3: note/segment-level octave reassignment prototypes (scratch; features from out/feat-all.json)."""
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
FEAT=json.load(open('out/feat-all.json'))
PI_ODD=27.25

def load(vid_,c,scope='raw'):
    rows=json.load(open(f'out/{vid_}/{c["ds"]}/{c["case"]}/{scope}-rows.json'))
    feats=FEAT[c['case']]['feats']
    return rows,feats

def mkfr(rows,c):
    return [{'timeSec':r['timeSec'],'tAbs':round(c['s0']+r['timeSec'],6),'midi':r.get('midi'),'midiF':r.get('midiF'),'rms':r.get('rms'),'depth':r.get('depth'),'amb':r.get('amb',0),'octFlag':r.get('octFlag',0),'tauPick':None,'probeHarm':{},'probeTol0':{}} for r in rows]

def classify(fr,ref):
    of=[]
    for i,f in enumerate(fr):
        rn=ref.at(f['tAbs']); nb=any((fr[k].get('rms') is not None and fr[k]['rms']<0.012) for k in (i-1,i+1) if 0<=k<len(fr))
        of.append(H.classify_frame(f,rn,None,nb_quiet=nb))
    return of

def octcnt(of,idx):
    idx=sorted(idx); u=sum(1 for i in idx if of[i]['class']=='octave_up'); d=sum(1 for i in idx if of[i]['class']=='octave_down'); return u,d

def segments(rows, pc_tol=0, max_gap=2):
    """segments: consecutive voiced runs with same pitch class (midiF mod 12 rounded), null gaps <= max_gap allowed."""
    segs=[]; cur=None; gap=0
    for i,r in enumerate(rows):
        if r['midi'] is None: gap+=1
        else:
            pc=int(round(r['midiF'] if r.get('midiF') is not None else r['midi']))%12
            if cur is not None and gap<=max_gap and (min(abs(pc-cur['pc']),12-abs(pc-cur['pc']))<=pc_tol or pc==cur['pc']):
                cur['idx'].append(i); gap=0
            else:
                if cur: segs.append(cur)
                cur={'pc':pc,'idx':[i]}; gap=0
        if cur is not None and gap>max_gap:
            segs.append(cur); cur=None
    if cur: segs.append(cur)
    return segs

def apply_keep_evid(rows, feats, mode='seg_odd'):
    out=[dict(r) for r in rows]; segs=segments(rows)
    for sg in segs:
        idx=[i for i in sg['idx'] if feats[i] is not None]
        if len(idx)<2: continue
        oF=[feats[i][0] for i in idx]; oH=[feats[i][1] for i in idx]; oU=[feats[i][4] for i in idx]
        mF=sum(oF)/len(oF); mH=sum(oH)/len(oH); mU=sum(oU)/len(oU)
        delta=0
        if mode=='seg_odd':
            if mH>=PI_ODD and mF<PI_ODD: delta=-12
            elif mF<PI_ODD and mU>=PI_ODD: delta=12
        elif mode=='seg_ratio':
            if mH>=PI_ODD and mH>mF: delta=-12
            elif mU>=PI_ODD and mU>mF: delta=12
        if delta:
            for i in sg['idx']:
                if out[i]['midi'] is not None: out[i]['midi']+=delta
                if out[i].get('midiF') is not None: out[i]['midiF']+=delta
    return out

def ev(rule, name):
    worsened=[]; fixed=0; own={}; changed=0
    for c in cases:
        rows,feats=load('base',c,'raw')
        fr=mkfr(rows,c); ofb=classify(fr,c['ref'])
        prim=[i for i,f in enumerate(fr) if c['t0']-0.5-1e-9<=f['tAbs']<=c['t0']+0.5+1e-9]
        inner=[i for i,f in enumerate(fr) if c['s0']+0.5-1e-9<=f['tAbs']<=c['s0']+c['dur']-0.5+1e-9]
        bu,bd=octcnt(ofb,inner); bpu,bpd=octcnt(ofb,prim)
        r2=rule(rows,feats); fr2=mkfr(r2,c); ofa=classify(fr2,c['ref'])
        changed+=sum(1 for a,b in zip(rows,r2) if a!=b)
        au,ad=octcnt(ofa,inner); apu,apd=octcnt(ofa,prim)
        if au+ad>bu+bd: worsened.append(c['case'])
        elif au+ad<bu+bd: fixed+=1
        if c['case'] in OWN: own[c['case']]=[bu,bd,au,ad,bpu,bpd,apu,apd]
    print('==',name,'fixed',fixed,'worsened',worsened,'changed',changed)
    for cid in OWN: print('   ',cid,own[cid])
    return fixed,worsened,changed

if __name__=='__main__':
    ev(lambda r,f: apply_keep_evid(r,f,'seg_odd'), 'segment odd-evidence reassignment')
    ev(lambda r,f: apply_keep_evid(r,f,'seg_ratio'), 'segment odd-evidence (ratio)')
