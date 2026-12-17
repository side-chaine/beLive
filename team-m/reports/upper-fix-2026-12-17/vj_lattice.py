#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""UPPER-FIX-8: peak-lattice octave selection (scores from out/feat-lattice.json)."""
import json
import vj_metric as V
import vj_eval as E
import vj_seg as VS
LAT=json.load(open('out/feat-lattice.json'))
def _pcd(a,b):
    d=(round(a)-round(b))%12
    return min(d,12-d)
def lattice_fold(rows, lat, pc_tol=1, gap_max=2, margin=0.2, min_seg=3):
    out=[dict(r) for r in rows]
    segs=VS.segments(out, pc_tol=pc_tol, gap_max=gap_max)
    for sg in segs:
        idx=[i for i in sg['idx'] if lat[i] is not None]
        if len(idx)<min_seg: continue
        pcs={round(out[i]['midiF'] if out[i].get('midiF') is not None else out[i]['midi']) for i in idx}
        if len(pcs)==1: continue  # no octave mixing -> skip
        # candidates: T = all distinct rounded p ±12 (i.e. include octave neighbours)
        cands=set()
        for p in pcs:
            cands.update([p-12,p,p+12])
        sc={}
        for T in cands:
            s=0.0
            for i in idx:
                p=round(out[i]['midiF'] if out[i].get('midiF') is not None else out[i]['midi'])
                d=T-p
                if d==0: s+=lat[i][1]
                elif d==12: s+=lat[i][2]
                elif d==-12: s+=lat[i][0]
            sc[T]=s
        best=max(sc, key=lambda T: sc[T]); bsc=sc[best]
        others=[sc[T] for T in sc if T!=best]
        second=max(others) if others else -9e9
        if bsc - second < margin: continue
        for i in idx:
            p=round(out[i]['midiF'] if out[i].get('midiF') is not None else out[i]['midi'])
            d=best-p
            if d!=0 and abs(d)==12:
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
        lat=LAT[c['case']]['feats']
        bu=len(vj_oct_classify(rows,c['s0'],c['ref']))
        r2=rule_fn(rows,lat); au=len(vj_oct_classify(r2,c['s0'],c['ref']))
        ch=sum(1 for a,b in zip(rows,r2) if a!=b); changed+=ch
        per[c['case']]=(bu,au,ch)
        if c['case'] in V.OWN: tot_b+=bu; tot_a+=au
        if au>bu: new.append((c['case'],bu,au))
    print('==',name,'OWNER VJ_oct',tot_b,'->',tot_a,'new',new,'changed',changed,'| OWNER',{c:per[c][1] for c in V.OWN})
    return per
if __name__=='__main__':
    for pc in (1,2):
        for margin in (0.0,0.1,0.2,0.4):
            eval_rule(lambda r,l,pc=pc,m=margin: lattice_fold(r,l,pc_tol=pc,margin=m), f'lat pc{pc} margin{margin}')
