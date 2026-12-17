import json,os,importlib.util,statistics
exec(open('sim3.py').read().split("for maxrun in")[0])

def fold_notes2(rows, max_run=8, min_ctx_run=3, max_neigh_diff=3, exact12=True, both_sides=True):
    out=[dict(r) for r in rows]; runs=runs_of(out); n=len(out)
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
            if exact12 and abs(abs(delta)-12)!=0: continue
            if abs(delta)<11: continue
            for q in range(i,j+1):
                if out[q]['midi'] is not None: out[q]['midi']=out[q]['midi']+delta
                if out[q].get('midiF') is not None: out[q]['midiF']=out[q]['midiF']+delta
    return out

def ev(rule, scope='raw'):
    worsened=[]; fixed=0; own={}; changed=0
    for c in cases:
        rows=json.load(open(f'out/base/{c["ds"]}/{c["case"]}/{scope}-rows.json'))
        fr=mkfr(rows,c); ofb=classify(fr,c['ref'])
        prim=[i for i,f in enumerate(fr) if c['t0']-0.5-1e-9<=f['tAbs']<=c['t0']+0.5+1e-9]
        inner=[i for i,f in enumerate(fr) if c['s0']+0.5-1e-9<=f['tAbs']<=c['s0']+c['dur']-0.5+1e-9]
        bu,bd=octcounts(ofb,inner); bpu,bpd=octcounts(ofb,prim)
        r2=rule(rows); fr2=mkfr(r2,c); ofa=classify(fr2,c['ref'])
        changed+=sum(1 for a,b in zip(rows,r2) if a!=b)
        au,ad=octcounts(ofa,inner); apu,apd=octcounts(ofa,prim)
        if au+ad>bu+bd: worsened.append(c['case'])
        elif au+ad<bu+bd: fixed+=1
        if c['case'] in OWN: own[c['case']]=[bu,bd,au,ad,bpu,bpd,apu,apd]
    return fixed,worsened,own,changed

for cfg in [dict(max_run=8,exact12=True),dict(max_run=8,exact12=False),dict(max_run=6,exact12=True)]:
    fx,wo,own,ch=ev(lambda r,c=cfg: fold_notes2(r,**c))
    print('fold2',cfg,'fix',fx,'wor',wo,'changed',ch)
    for cid in OWN: print('   ',cid,own[cid])
