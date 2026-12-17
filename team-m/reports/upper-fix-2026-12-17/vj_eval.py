#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import json,os,subprocess,tempfile
import vj_metric as V

def vj_classify(rows,s0,ref):
    ev=V.vj_events(rows,s0)
    out=[]
    for e in ev:
        rm=(e['t']+e['tEnd'])/2
        rn=ref.at(rm)
        refmid=rn['midi'] if rn else None
        ctxm=(e['ctx'][0]+e['ctx'][1])/2.0
        e2=dict(e); e2['ref']=refmid
        if refmid is None:
            e2['kind']='ref_gap'
        elif abs(refmid-e['midi'])<=1:
            e2['kind']='ref_run'   # ref confirms run -> normal melodic jump (not VJ)
        elif abs(refmid-ctxm)<=2:
            e2['kind']='VJ'        # ref confirms context -> spurious octave excursion
        else:
            e2['kind']='other'
        out.append(e2)
    return out

def summarize(tag, get_rows):
    tot={'VJ':0,'ref_gap':0,'ref_run':0,'other':0}
    per={}
    for c in V.cases:
        rows=get_rows(c)
        ev=vj_classify(rows,c['s0'],c['ref'])
        cnt={k:sum(1 for e in ev if e['kind']==k) for k in ('VJ','ref_gap','ref_run','other')}
        per[c['case']]=cnt
        for k in tot: tot[k]+=cnt[k]
    owner_vj={c:per[c]['VJ'] for c in V.OWN}
    bth9_other=[c['case'] for c in V.cases if c['ds']=='BTH9']
    a15=[c['case'] for c in V.cases if c['ds']=='A-15']
    print(tag,'TOTAL',tot,'| OWNER VJ',owner_vj)
    return per,tot

if __name__=='__main__':
    def base_rows(c): return json.load(open(f'out/base/{c["ds"]}/{c["case"]}/stab-rows.json'))
    bper,btot=summarize('BASE',base_rows)
    # fold_raw → stabilize
    import importlib.util
    spec=importlib.util.spec_from_file_location('sim3mod','sim3.py')
    # cannot import due to top-level sim runs; replicate fold_notes here
    import statistics
    def fold_notes(rows, max_run=8, min_ctx_run=3, max_neigh_diff=3):
        out=[dict(r) for r in rows]; n=len(out)
        runs=[]; i=0
        while i<n:
            if out[i]['midi'] is None: i+=1; continue
            base=out[i]['midi']; j=i
            while j+1<n and out[j+1]['midi'] is not None and abs(out[j+1]['midi']-base)<=1: j+=1
            runs.append((i,j)); i=j+1
        ctxlen=[b-a+1 for a,b in runs]
        for k,(i,j) in enumerate(runs):
            runlen=j-i+1
            if runlen>max_run: continue
            if k-1<0 or k+1>=len(runs): continue
            pi,pj=runs[k-1]; ni,nj=runs[k+1]
            if ctxlen[k-1]<min_ctx_run or ctxlen[k+1]<min_ctx_run: continue
            if i-pj-1>2 or ni-j-1>2: continue
            pm=statistics.median([out[q]['midi'] for q in range(pi,pj+1)])
            nm=statistics.median([out[q]['midi'] for q in range(ni,nj+1)])
            base=out[i]['midi']
            if abs(pm-nm)<=max_neigh_diff and abs(base-pm)>=11 and abs(base-nm)>=11:
                delta=int(round((pm+nm)/2.0))-base
                if abs(delta)>=11:
                    for q in range(i,j+1):
                        if out[q]['midi'] is not None: out[q]['midi']=out[q]['midi']+delta
                        if out[q].get('midiF') is not None: out[q]['midiF']=out[q]['midiF']+delta
        return out
    def stab_from_raw(rawrows):
        fd,tmp=tempfile.mkstemp(suffix='.json',dir='out'); os.close(fd)
        open(tmp,'w').write(json.dumps(rawrows))
        outtmp=tmp+'.stab'
        subprocess.run(['node','stabilize_json.mjs',tmp,outtmp],check=True)
        r=json.load(open(outtmp)); os.remove(tmp); os.remove(outtmp); return r
    cache={}
    def fold_rows(c):
        key=(c['ds'],c['case'])
        if key in cache: return cache[key]
        raw=json.load(open(f'out/base/{c["ds"]}/{c["case"]}/raw-rows.json'))
        f2=fold_notes(raw)
        st=stab_from_raw(f2)
        cache[key]=st; return st
    fper,ftot=summarize('FOLD_RAW(mr8)->stab', fold_rows)
    def gu_rows(c):
        return json.load(open(f'out/guardup/{c["ds"]}/{c["case"]}/stab-rows.json'))
    gper,gtot=summarize('GUARDUP->stab', gu_rows)
    json.dump({'base':bper,'fold':fper,'guardup':gper},open('out/vj-eval.json','w'),ensure_ascii=False,indent=1)
