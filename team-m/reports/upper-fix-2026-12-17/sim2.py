#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Post-processing octave-repair prototypes on base rows (scratch; no src edits).
Rules: fold short pitch-runs that are ~octave away from agreeing neighbors -> neighbor pitch."""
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
    cases.append({'case':w['adj'],'ds':'A-15','t0':w['time_start_s'],'s0':sm['slice_start_s'],'dur':sm['slice_dur_s'],'ref':refs[w['track_code']],'track':w['track_code']})

def load_rows(vid,c,scope):
    return json.load(open(f'out/{vid}/{c["ds"]}/{c["case"]}/{scope}-rows.json'))

def mk_frames(rows,c):
    return [{'timeSec':r['timeSec'],'tAbs':round(c['s0']+r['timeSec'],6),'midi':r.get('midi'),'midiF':r.get('midiF'),'rms':r.get('rms'),'depth':r.get('depth'),'amb':r.get('amb',0),'octFlag':r.get('octFlag',0),'tauPick':None,'probeHarm':{},'probeTol0':{}} for r in rows]

def classify(fr,ref):
    of=[]
    for i,f in enumerate(fr):
        rn=ref.at(f['tAbs']); nb=any((fr[k].get('rms') is not None and fr[k]['rms']<0.012) for k in (i-1,i+1) if 0<=k<len(fr))
        of.append(H.classify_frame(f,rn,None,nb_quiet=nb))
    return of

def metrics(of,idx):
    idx=sorted(idx)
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
    ur=runs(up); dr=runs(dn)
    return {'up':len(up),'dn':len(dn),'oct':len(up)+len(dn),'up_r2':len([r for r in ur if len(r)>=2]),'up_r3':len([r for r in ur if len(r)>=3]),'dn_r2':len([r for r in dr if len(r)>=2]),'dn_r3':len([r for r in dr if len(r)>=3]),'up_runs':ur,'dn_runs':dr}

def fold_runs(rows, max_len_frames=12, min_jump=11, max_neighbor_diff=3, pitch_tol=1, allow_single_side=False, both_sides=True):
    out=[dict(r) for r in rows]
    n=len(out)
    # build runs of consecutive voiced frames with same pitch (+-pitch_tol from run start)
    runs=[]; i=0
    while i<n:
        if out[i]['midi'] is None: i+=1; continue
        base=out[i]['midi']; j=i
        while j+1<n and out[j+1]['midi'] is not None and abs(out[j+1]['midi']-base)<=pitch_tol: j+=1
        runs.append((i,j)); i=j+1
    changed=0
    for (i,j) in runs:
        runlen=j-i+1
        if runlen>max_len_frames: continue
        base=out[i]['midi']
        # neighbors: adjacent runs (immediately before/after in runs list)
        # find via index
        pass
    # do with list index
    ridx={ (r[0]):k for k,r in enumerate(runs) }
    for k,(i,j) in enumerate(runs):
        runlen=j-i+1
        if runlen>max_len_frames: continue
        base=out[i]['midi']
        prev=out[runs[k-1][0]]['midi'] if k-1>=0 else None
        nxt=out[runs[k+1][0]]['midi'] if k+1<len(runs) else None
        # only adjacent in time? require no gap? try both
        ok=False; target=None
        if prev is not None and nxt is not None:
            if abs(prev-nxt)<=max_neighbor_diff and abs(base-prev)>=min_jump and abs(base-nxt)>=min_jump:
                ok=True; target=round((prev+nxt)/2.0)
        if not ok and allow_single_side:
            if prev is not None and abs(base-prev)>=min_jump: ok=True; target=prev
            elif nxt is not None and abs(base-nxt)>=min_jump: ok=True; target=nxt
        if ok:
            delta=target-base
            if abs(delta) >= min_jump-1 and abs(abs(delta)-12)<=2:
                for q in range(i,j+1):
                    if out[q]['midi'] is not None: out[q]['midi']=out[q]['midi']+delta
                    if out[q].get('midiF') is not None: out[q]['midiF']=out[q]['midiF']+delta
                changed+=runlen
    return out,changed

def eval_rule(name, fn, scope):
    own=['BTH-FULL-01','BTH-FULL-02','BTH-FULL-03','BTH-FULL-04','BTH-FULL-05','BTH-2M10']
    res={'name':name,'scope':scope,'own':{},'sum':{},'changes':0}
    counts={'rawP':{'fix':0,'wors':[]},'rawS':{'fix':0,'wors':[]},'stabP':{'fix':0,'wors':[]},'stabS':{'fix':0,'wors':[]}}
    for c in cases:
        rows=load_rows('base',c,scope)
        of_b=classify(mk_frames(rows,c),c['ref'])
        rows2,nch=fn(rows); res['changes']+=nch
        fr2=mk_frames(rows2,c)
        of_a=classify(fr2,c['ref'])
        prim=[i for i,f in enumerate(fr2) if c['t0']-0.5-1e-9<=f['tAbs']<=c['t0']+0.5+1e-9]
        inner=[i for i,f in enumerate(fr2) if c['s0']+0.5-1e-9<=f['tAbs']<=c['s0']+c['dur']-0.5+1e-9]
        for key,idx in (('P',prim),('S',inner)):
            mb=metrics(of_b,idx); ma=metrics(of_a,idx)
            verdict='fixed' if ma['oct']<mb['oct'] else ('worsened' if ma['oct']>mb['oct'] else 'unchanged')
            k=('raw' if scope=='raw' else 'stab')+key
            if verdict=='fixed': counts[k]['fix']+=1
            elif verdict=='worsened': counts[k]['wors'].append(c['case'])
        if c['case'] in own or c['ds']=='BTH9' or c['ds']=='A-15':
            prim_b=metrics(of_b,prim); prim_a=metrics(of_a,prim); sl_b=metrics(of_b,inner); sl_a=metrics(of_a,inner)
            res['own'][c['case']]={'rawP_b':[prim_b['up'],prim_b['dn']],'rawP_a':[prim_a['up'],prim_a['dn']],'rawS_b':[sl_b['up'],sl_b['dn']],'rawS_a':[sl_a['up'],sl_a['dn']],'up_r2':[sl_b['up_r2'],sl_a['up_r2']],'up_r3':[sl_b['up_r3'],sl_a['up_r3']],'dn_r2':[sl_b['dn_r2'],sl_a['dn_r2']],'dn_r3':[sl_b['dn_r3'],sl_a['dn_r3']]}
    res['sum']=counts
    return res
if __name__=='__main__':
    out={}
    for scope in ['raw','stab']:
        r=eval_rule('fold_runs', lambda rows: fold_runs(rows), scope)
        out[scope]=r
        s=r['sum']
        print('==',scope,'changes',r['changes'],'| rawP fix',s['rawP']['fix'],'wors',s['rawP']['wors'],'| rawS',s['rawS']['fix'],'wors',s['rawS']['wors'],'| stabP',s['stabP']['fix'],'wors',s['stabP']['wors'],'| stabS',s['stabS']['fix'],'wors',s['stabS']['wors'])
        for cid in ['BTH-FULL-01','BTH-FULL-02','BTH-FULL-03','BTH-FULL-04','BTH-FULL-05','BTH-2M10']:
            o=r['own'][cid]; print('  ',cid,'rawP',o['rawP_b'],'->',o['rawP_a'],'rawS',o['rawS_b'],'->',o['rawS_a'],'upRuns',o['up_r2'],o['up_r3'],'dnRuns',o['dn_r2'],o['dn_r3'])
    json.dump(out,open('/tmp/sim2_out.json','w'),ensure_ascii=False)
