#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""UPPER-FIX-7: harmonic-evidence octave selection per segment (features from out/feat-stab-harm.json)."""
import json,os,importlib.util,statistics
from collections import Counter
import vj_metric as V
import vj_eval as E
import vj_seg as VS

FEAT=json.load(open('out/feat-stab-harm.json'))

def _pcd(a,b):
    d=(round(a)-round(b))%12
    return min(d,12-d)

def seg_octave_harm(rows, feats, pc_tol=1, gap_max=2, Lmax=7, margin=1.5, mode='sum', only_mixed=True):
    """For each segment: score T for candidate octave; pick T* argmax; shift frames to T* (only ±12)."""
    out=[dict(r) for r in rows]
    segs=VS.segments(out, pc_tol=pc_tol, gap_max=gap_max)
    for sg in segs:
        idx=sg['idx']
        if len(idx)<3: continue
        # collect candidate pitches (rounded midiF) and their scores
        cand=Counter()
        for i in idx:
            if feats[i] is None: continue
            cand[round(out[i]['midiF'] if out[i].get('midiF') is not None else out[i]['midi'])]+=1
        if not cand: continue
        # if only one pitch (no octave mixing) -> skip
        if only_mixed and len(cand)<2: continue
        # candidate targets: all distinct rounded midi present (plus neighbors?) - use present values
        # aggregate score for target T: for frame i with pitch p: score of candidate T is oU if T==p+12, oF if T==p, oH if T==p-12 else 0
        scores={}
        for T in cand:
            sc=0.0; cnt=0
            for i in idx:
                f=feats[i]
                if f is None: continue
                p=round(out[i]['midiF'] if out[i].get('midiF') is not None else out[i]['midi'])
                if T==p: sc+=f[0]; cnt+=1
                elif T==p+12: sc+=f[2]; cnt+=1
                elif T==p-12: sc+=f[1]; cnt+=1
            scores[T]=(sc,cnt)
        if not scores: continue
        best=max(scores, key=lambda T: scores[T][0])
        bestsc=scores[best][0]
        rest=[scores[T][0] for T in scores if T!=best]
        second=max(rest) if rest else 0
        if bestsc < margin*max(second,1e-9): continue
        for i in idx:
            f=feats[i]
            p=round(out[i]['midiF'] if out[i].get('midiF') is not None else out[i]['midi'])
            d=best-p
            if d==0: continue
            if abs(d)!=12: continue
            if out[i]['midi'] is not None: out[i]['midi']=out[i]['midi']+d
            if out[i].get('midiF') is not None: out[i]['midiF']=out[i]['midiF']+d
    return out

def vj_oct_classify(rows,s0,ref):
    ev=E.vj_classify(rows,s0,ref)
    return [e for e in ev if e['kind']=='VJ' and _pcd(e['midi'],(e['ctx'][0]+e['ctx'][1])/2.0)<=2]


def eval_rule(rule_fn,name):
    tot_b=tot_a=0; new=[]; changed=0; per={}
    for c in V.cases:
        rows=json.load(open(f'out/base/{c["ds"]}/{c["case"]}/stab-rows.json'))
        feats=FEAT[c['case']]['feats']
        bu=len(vj_oct_classify(rows,c['s0'],c['ref']))
        r2=rule_fn(rows,feats); au=len(vj_oct_classify(r2,c['s0'],c['ref']))
        ch=sum(1 for a,b in zip(rows,r2) if a!=b); changed+=ch
        per[c['case']]=(bu,au,ch)
        if c['case'] in V.OWN: tot_b+=bu; tot_a+=au
        if au>bu: new.append((c['case'],bu,au))
    print('==',name,'OWNER VJ_oct',tot_b,'->',tot_a,'new',new,'changed',changed,'| OWNER',{c:per[c][1] for c in V.OWN})
    return per

if __name__=='__main__':
    for pc in (1,2):
        for margin in (1.0,1.5,2.0):
            eval_rule(lambda r,f,pc=pc,m=margin: seg_octave_harm(r,f,pc_tol=pc,margin=m), f'harm pc{pc} margin{margin}')
