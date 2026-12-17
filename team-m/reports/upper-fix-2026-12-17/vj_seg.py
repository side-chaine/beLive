#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""UPPER-FIX-6: note-segment majority unify (pitch-class segments on stab rows)."""
import json
from collections import Counter
import vj_metric as V
import vj_eval as E

def _pcd(a,b):
    d=(round(a)-round(b))%12
    return min(d,12-d)

def segments(rows, pc_tol=2, gap_max=2):
    """consecutive voiced frames (null gap <= gap_max) where pc within pc_tol of segment canonical pc (mode)."""
    segs=[]; cur=None; gap=0
    for i,r in enumerate(rows):
        if r['midi'] is None:
            gap+=1
            if cur is not None and gap>gap_max:
                segs.append(cur); cur=None
            continue
        mid=r['midi']
        pc=round(mid)%12
        if cur is None:
            cur={'idx':[i], 'pcs':[pc], 'canon':pc, 'gap':gap}
        else:
            # compute min pc distance to any observed pc in segment (or canonical)
            d=min(_pcd(pc,p) for p in set(cur['pcs'])) if cur['pcs'] else 99
            if d<=pc_tol:
                cur['idx'].append(i); cur['pcs'].append(pc); cur['gap']=0
                # update canon = most frequent pc
                cur['canon']=Counter(cur['pcs']).most_common(1)[0][0]
            else:
                segs.append(cur)
                cur={'idx':[i], 'pcs':[pc], 'canon':pc, 'gap':gap}
        gap=0
    if cur is not None: segs.append(cur)
    return segs

def fold_seg_major(rows, pc_tol=2, gap_max=2, Lmax=7, thresh=0.66, by='frames', min_seg=6):
    out=[dict(r) for r in rows]
    segs=segments(out,pc_tol=pc_tol,gap_max=gap_max)
    for sg in segs:
        idx=sg['idx']
        if len(idx)<min_seg: continue
        canon=sg['canon']
        # octave cluster for each frame: (midi - canon) rounded to nearest 12
        buckets=Counter(); runs=[]
        cur=None
        for i in idx:
            m=round(out[i]['midi'])
            d=m-canon
            k=round(d/12.0)
            buckets[k]+=1
            if cur is not None and cur['k']==k and cur['last']==i-1:
                cur['last']=i; cur['n']+=1
            else:
                if cur: runs.append(cur)
                cur={'k':k,'first':i,'last':i,'n':1}
        if cur: runs.append(cur)
        if by=='runs':
            rcount=Counter()
            for r in runs: rcount[r['k']]+=r['n']
            # use runs count instead of frames? keep simple: not used
        if not buckets: continue
        top,topc=buckets.most_common(1)[0]
        total=sum(buckets.values())
        if topc < thresh*total: continue
        # minority runs must all be short (<= Lmax)
        if any(r['n']>Lmax for r in runs if r['k']!=top): continue
        for r in runs:
            if r['k']==top: continue
            delta=12*(top-r['k'])
            for q in range(r['first'],r['last']+1):
                if out[q]['midi'] is not None: out[q]['midi']+=delta
                if out[q].get('midiF') is not None: out[q]['midiF']+=delta
    return out

def vj_oct_classify(rows,s0,ref):
    ev=E.vj_classify(rows,s0,ref)
    return [e for e in ev if e['kind']=='VJ' and _pcd(e['midi'],(e['ctx'][0]+e['ctx'][1])/2.0)<=2]

def eval_rule(rule,name):
    tot_b=tot_a=0; new=[]; changed=0; per={}
    for c in V.cases:
        rows=json.load(open(f'out/base/{c["ds"]}/{c["case"]}/stab-rows.json'))
        bu=len(vj_oct_classify(rows,c['s0'],c['ref']))
        r2=rule(rows); au=len(vj_oct_classify(r2,c['s0'],c['ref']))
        ch=sum(1 for a,b in zip(rows,r2) if a!=b); changed+=ch
        per[c['case']]=(bu,au,ch)
        if c['case'] in V.OWN: tot_b+=bu; tot_a+=au
        if au>bu: new.append((c['case'],bu,au))
    print('==',name,'OWNER VJ_oct',tot_b,'->',tot_a,'new',new,'changed',changed,'| OWNER',{c:per[c][1] for c in V.OWN})
    return per

if __name__=='__main__':
    for th in (0.55,0.66,0.75):
        for L in (7,10):
            eval_rule(lambda r,th=th,L=L: fold_seg_major(r,thresh=th,Lmax=L), f'seg_major th{th} L{L}')
