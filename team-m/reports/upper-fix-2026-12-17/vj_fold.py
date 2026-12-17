#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""UPPER-FIX-5: VJ-oriented pitch-class/context-octave fold on stab rows."""
import json,os,importlib.util,statistics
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

def pc_delta(a,b):
    d=(a-b)%12
    return min(d,12-d)

def fold_pc(rows, Lmax=12, pctol=1, minjump=9, allow_one_side=True, gap_max=3, passes=1):
    out=[dict(r) for r in rows]
    for _ in range(passes):
        runs=_runs(out)
        changed=0
        for k,(i,j) in enumerate(runs):
            lam=j-i+1
            if lam>Lmax: continue
            base=out[i]['midi']
            prev=None; nxt=None
            if k>0 and (i - runs[k-1][1])<=gap_max:
                pi,pj=runs[k-1]; prev=statistics.median([out[q]['midi'] for q in range(pi,pj+1)])
            if k+1<len(runs) and (runs[k+1][0] - j)<=gap_max:
                ni,nj=runs[k+1]; nxt=statistics.median([out[q]['midi'] for q in range(ni,nj+1)])
            cands=[]
            for side,p in (('prev',prev),('next',nxt)):
                if p is None: continue
                if abs(base-p)>=minjump and pc_delta(round(base),round(p))<=pctol:
                    cands.append((side,p))
            if not cands: continue
            if not allow_one_side and len(cands)<2: continue
            # if both sides and they disagree on target octave, skip (ambiguous)
            targets=set(int(round(p))+ (12 if (base>p) else (-12 if base<p else 0))*0 - round(p) for _,p in cands)
            # target octave: pitch of context; shift = round((p-base)/12)*12
            shifts=set()
            for _,p in cands:
                sh=int(round((p-base)/12.0))*12
                shifts.add(sh)
            if len(shifts)!=1: continue
            sh=shifts.pop()
            if sh==0 or abs(sh)!=12: continue
            for q in range(i,j+1):
                if out[q]['midi'] is not None: out[q]['midi']+=sh
                if out[q].get('midiF') is not None: out[q]['midiF']+=sh
            changed+=lam
        if changed==0: break
    return out

def eval_all(rule, name):
    tot={'VJb':0,'VJa':0,'newVJ':[], 'changed':0}
    rows_vj=[]
    for c in V.cases:
        rows=json.load(open(f'out/base/{c["ds"]}/{c["case"]}/stab-rows.json'))
        evb=E.vj_classify(rows,c['s0'],c['ref']); bu=sum(1 for e in evb if e['kind']=='VJ')
        r2=rule(rows)
        eva=E.vj_classify(r2,c['s0'],c['ref']); au=sum(1 for e in eva if e['kind']=='VJ')
        ch=sum(1 for a,b in zip(rows,r2) if a!=b)
        tot['changed']+=ch
        v={'case':c['case'],'time':c['time'],'base':bu,'after':au,'changed':ch}
        rows_vj.append(v)
        if c['case'] in V.OWN:
            tot['VJb']+=bu; tot['VJa']+=au
        if au>bu: tot['newVJ'].append((c['case'],bu,au))
    print('==',name,'VJ owner',tot['VJb'],'->',tot['VJa'],'| newVJ',tot['newVJ'],'| changed',tot['changed'])
    print('   OWNER:',{v['case'][-2:]:v['after'] for v in rows_vj if v['case'] in V.OWN})
    return tot,rows_vj

if __name__=='__main__':
    for Lmax in (4,8,12,16):
        eval_all(lambda r,L=Lmax: fold_pc(r,Lmax=L,pctol=1), f'fold_pc stab Lmax={Lmax}')
