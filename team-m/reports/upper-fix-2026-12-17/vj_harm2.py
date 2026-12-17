#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""UPPER-FIX-7: harmonic-evidence check for VJ candidate runs (only fold run if audio evidence favours context octave)."""
import json,importlib.util
import vj_metric as V
import vj_eval as E
FEAT=json.load(open('out/feat-stab-harm.json'))

def _pcd(a,b):
    d=(round(a)-round(b))%12
    return min(d,12-d)

def harmonic_fold(rows, feats, s0, min_ratio=1.0, Lmax=16, maxlen=None):
    out=[dict(r) for r in rows]
    ev=E.vj_events(rows,s0) if hasattr(E,'vj_events') else None
    if ev is None:
        ev=V.vj_events(rows,s0)
    for e in ev:
        if e['n']>Lmax: continue
        p=round(e['midi']); c=(e['ctx'][0]+e['ctx'][1])/2.0
        # choose octave candidate matching run's pitch class, closest to context mean
        k=round((c-p)/12.0); d=12*k
        if abs(d)!=12: continue
        if abs(p+d-c)>2.0: continue
        # find frame indices for run by time
        # locate run start idx
        idxs=[i for i,r in enumerate(rows) if abs(round(s0+r['timeSec'],3)-e['t'])<0.002]
        if not idxs: continue
        i0=idxs[0]; i1=i0
        while i1+1<len(rows) and rows[i1+1]['midi'] is not None and abs(rows[i1+1]['midi']-rows[i0]['midi'])<=1 and (i1+1-i0)<e['n']:
            i1+=1
        sOwn=0.0; sCtx=0.0
        for i in range(i0,i1+1):
            f=feats[i]
            if f is None: continue
            sOwn+=f[0]
            sCtx += f[2] if d>0 else f[1]   # context = p+12 -> oU; p-12 -> oH
        if sCtx >= min_ratio*max(sOwn,1e-9) and sCtx>0:
            for i in range(i0,i1+1):
                if out[i]['midi'] is not None: out[i]['midi']+=d
                if out[i].get('midiF') is not None: out[i]['midiF']+=d
    return out

def vj_oct_classify(rows,s0,ref):
    ev=E.vj_classify(rows,s0,ref)
    return [e for e in ev if e['kind']=='VJ' and _pcd(e['midi'],(e['ctx'][0]+e['ctx'][1])/2.0)<=2]

def eval_rule(rule_fn,name):
    tot_b=tot_a=0; new=[]; changed=0; per={}
    for c in V.cases:
        rows=json.load(open(f'out/base/{c["ds"]}/{c["case"]}/stab-rows.json'))
        feats=FEAT[c['case']]['feats']; s0=c['s0']
        bu=len(vj_oct_classify(rows,s0,c['ref']))
        r2=rule_fn(rows,feats,s0); au=len(vj_oct_classify(r2,s0,c['ref']))
        ch=sum(1 for a,b in zip(rows,r2) if a!=b); changed+=ch
        per[c['case']]=(bu,au,ch)
        if c['case'] in V.OWN: tot_b+=bu; tot_a+=au
        if au>bu: new.append((c['case'],bu,au))
    print('==',name,'OWNER VJ_oct',tot_b,'->',tot_a,'new',new,'changed',changed,'| OWNER',{c:per[c][1] for c in V.OWN})
    return per

if __name__=='__main__':
    for mr in (0.8,1.0,1.5,2.0):
        eval_rule(lambda r,f,s,mr=mr: harmonic_fold(r,f,s,min_ratio=mr), f'harmfold ratio{mr}')
