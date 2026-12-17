#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""VJ metric on stab rows: a run of equal pitch (|Δ|<=1) short (<=16 frames) whose adjacent runs on both sides
agree (|prev-next|<=2) and whose pitch differs from their mean by >=9 semitones (octave-ish jump)."""
import json,os,importlib.util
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
    cases.append({'case':w['id'],'ds':'BTH9','t0':w['time_s'],'s0':w['slice']['start_s'],'dur':w['slice']['dur_s'],'ref':ref_bth,'time':w['time']})
cases.append({'case':'BTH-2M10','ds':'BTH-2M10','t0':130.0,'s0':125.0,'dur':10.0,'ref':ref_bth,'time':'2:10'})
for w in pre['selection']['windows']:
    sm=json.load(open(os.path.join(E3,'out/slices',w['adj'],'slice-meta.json')))
    cases.append({'case':w['adj'],'ds':'A-15','t0':w['time_start_s'],'s0':sm['slice_start_s'],'dur':sm['slice_dur_s'],'ref':refs[w['track_code']],'time':w['timecode'],'track':w['track_code']})
OWN=['BTH-FULL-01','BTH-FULL-02','BTH-FULL-03','BTH-FULL-04','BTH-FULL-05','BTH-2M10']
def runs_of(rows):
    runs=[]; i=0; n=len(rows)
    while i<n:
        if rows[i]['midi'] is None: i+=1; continue
        base=rows[i]['midi']; j=i
        while j+1<n and rows[j+1]['midi'] is not None and abs(rows[j+1]['midi']-base)<=1: j+=1
        runs.append((i,j)); i=j+1
    return runs
def vj_events(rows,s0,minjump=9,maxlen=16,ctx_agree=2):
    rr=runs_of(rows); out=[]
    for k,(i,j) in enumerate(rr):
        L=j-i+1
        if L>maxlen: continue
        if k==0 or k+1>=len(rr): continue
        prev=rows[rr[k-1][0]]['midi']; nxt=rows[rr[k+1][0]]['midi']; base=rows[i]['midi']
        if abs(prev-nxt)>ctx_agree: continue
        d=(prev+nxt)/2.0
        if d-base>=minjump: dr='lower'
        elif base-d>=minjump: dr='upper'
        else: continue
        out.append({'t':round(s0+rows[i]['timeSec'],3),'tEnd':round(s0+rows[j]['timeSec'],3),'n':L,'midi':base,'dir':dr,'ctx':[prev,nxt]})
    return out
def cnt_vj(rows,s0):
    ev=vj_events(rows,s0)
    return len(ev), sum(1 for e in ev if e['n']>=2), sum(1 for e in ev if e['n']>=3)
def total_for(vid='base',scope='stab'):
    res={}
    for c in cases:
        rows=json.load(open(f'out/{vid}/{c["ds"]}/{c["case"]}/{scope}-rows.json'))
        res[c['case']]=cnt_vj(rows,c['s0'])
    return res
if __name__=='__main__':
    for vid in ['base']:
        r=total_for(vid,'stab')
        print(vid,'stab VJ total OWNER:',sum(r[c][0] for c in OWN),{c:r[c] for c in OWN})
        print(' BTH9 other:',{c['case']:r[c['case']] for c in cases if c['ds']=='BTH9'})
        print(' A15:',{c['case']:r[c['case']] for c in cases if c['ds']=='A-15'})
