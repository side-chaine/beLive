#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""UPPER-FIX-5b: VJ fold by local pitch-class majority vote (window over stab)."""
import json,statistics
import vj_metric as V
import vj_eval as E

def _runs(rows):
    runs=[]; i=0; n=len(rows)
    while i<n:
        if rows[i]['midi'] is None: i+=1; continue
        base=rows[i]['midi']; j=i
        while j+1<n and rows[j+1]['midi'] is not None and abs(rows[j+1]['midi']-base)<=1: j+=1
        runs.append((i,j)); i=j+1
    return runs

def fold_major(rows, Lmax=8, W=14, min_ratio=1.5, min_votes=4, passes=1):
    out=[dict(r) for r in rows]
    for _ in range(passes):
        runs=_runs(out); n=len(out); changed=0
        for (i,j) in runs:
            if j-i+1>Lmax: continue
            base=out[i]['midi']
            # collect local votes for octaves of same pitch class
            votes={0:0,12:0,-12:0}
            lo=max(0,i-W); hi=min(n-1,j+W)
            for k in range(lo,hi+1):
                m=out[k]['midi']
                if m is None: continue
                # only same pitch class (timbre tolerant ±1 semitone)
                d=round(m)-round(base)
                # find nearest multiple of 12
                for sh in (-12,0,12):
                    if abs(d-sh)<=1: votes[sh]+=1
            cur=votes[0]
            best=max((sh for sh in (12,-12)), key=lambda s: votes[s])
            if votes[best]>=min_votes and votes[best]>=min_ratio*max(1,cur):
                sh=best
                for q in range(i,j+1):
                    if out[q]['midi'] is not None: out[q]['midi']+=sh
                    if out[q].get('midiF') is not None: out[q]['midiF']+=sh
                changed+=j-i+1
        if changed==0: break
    return out

def vj_oct_classify(rows,s0,ref):
    def pc_delta(a,b):
        d=(a-b)%12; return min(d,12-d)
    ev=E.vj_classify(rows,s0,ref)
    return [e for e in ev if e['kind']=='VJ' and pc_delta(round(e['midi']),round((e['ctx'][0]+e['ctx'][1])/2.0))<=2]

def eval(rule,name):
    tot_b=tot_a=0; new=[]; changed=0; per={}
    for c in V.cases:
        rows=json.load(open(f'out/base/{c["ds"]}/{c["case"]}/stab-rows.json'))
        bu=len(vj_oct_classify(rows,c['s0'],c['ref']))
        r2=rule(rows); au=len(vj_oct_classify(r2,c['s0'],c['ref']))
        ch=sum(1 for a,b in zip(rows,r2) if a!=b); changed+=ch
        per[c['case']]=(bu,au,ch)
        if c['case'] in V.OWN: tot_b+=bu; tot_a+=au
        if au>bu: new.append((c['case'],bu,au))
    print('==',name,'OWNER VJ_oct',tot_b,'->',tot_a,'new',new,'changed',changed,'| OWNER:',{c:per[c][1] for c in V.OWN})
    return per

if __name__=='__main__':
    for W in (8,12,16,20):
        for Lmax in (6,8):
            eval(lambda r,W=W,L=Lmax: fold_major(r,Lmax=L,W=W), f'major W{W} L{Lmax}')
