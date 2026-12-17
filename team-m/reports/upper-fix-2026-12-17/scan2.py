import json,os,importlib.util,statistics
exec(open('sim3.py').read().split("for maxrun in")[0])

def fold2(rows, Lmax=8, ctx_min=3, gap_max=2, exact_neigh=True, jlo=11, jhi=14):
    out=[dict(r) for r in rows]; n=len(out)
    runs=[]; i=0
    while i<n:
        if out[i]['midi'] is None: i+=1; continue
        base=out[i]['midi']; j=i
        while j+1<n and out[j+1]['midi'] is not None and abs(out[j+1]['midi']-base)<=1: j+=1
        runs.append((i,j)); i=j+1
    lens=[b-a+1 for a,b in runs]
    changed=0
    for k,(i,j) in enumerate(runs):
        lam=j-i+1
        if lam>Lmax: continue
        if k==0 or k+1>=len(runs): continue
        pi,pj=runs[k-1]; ni,nj=runs[k+1]
        if lens[k-1]<ctx_min or lens[k+1]<ctx_min: continue
        if i-pj-1>gap_max or ni-j-1>gap_max: continue
        pm=statistics.median([out[q]['midi'] for q in range(pi,pj+1)])
        nm=statistics.median([out[q]['midi'] for q in range(ni,nj+1)])
        base=out[i]['midi']
        if exact_neigh:
            ok = abs(pm-nm)<=1
        else:
            ok = abs(pm-nm)<=3
        if not ok: continue
        if not (jlo<=abs(base-pm)<=jhi and jlo<=abs(base-nm)<=jhi): continue
        tgt=(pm+nm)/2.0
        d=int(round(tgt))-int(round(base))
        for q in range(i,j+1):
            if out[q]['midi'] is not None: out[q]['midi']+=d
            if out[q].get('midiF') is not None: out[q]['midiF']+=d
        changed+=lam
    return out,changed

def ev(cfg):
    res={}
    for scope in ['raw']:
        worsened=[]; fixed=0; own={}
        for c in cases:
            rows=json.load(open(f'out/base/{c["ds"]}/{c["case"]}/{scope}-rows.json'))
            fr=mkfr(rows,c); ofb=classify(fr,c['ref'])
            prim=[i for i,f in enumerate(fr) if c['t0']-0.5-1e-9<=f['tAbs']<=c['t0']+0.5+1e-9]
            inner=[i for i,f in enumerate(fr) if c['s0']+0.5-1e-9<=f['tAbs']<=c['s0']+c['dur']-0.5+1e-9]
            bu,bd=octcounts(ofb,inner); bpu,bpd=octcounts(ofb,prim)
            r2,ch=fold2(rows,**cfg); fr2=mkfr(r2,c); ofa=classify(fr2,c['ref'])
            au,ad=octcounts(ofa,inner); apu,apd=octcounts(ofa,prim)
            if au+ad>bu+bd: worsened.append(c['case'])
            elif au+ad<bu+bd: fixed+=1
            if c['case'] in OWN:
                own[c['case']]=[bu,bd,au,ad,bpu,bpd,apu,apd]
        res[scope]=(fixed,worsened,own)
    return res
for cfg in [{'Lmax':8,'ctx_min':3,'exact_neigh':True},{'Lmax':8,'ctx_min':5,'exact_neigh':True},
            {'Lmax':8,'ctx_min':3,'exact_neigh':False,'gap_max':1},{'Lmax':6,'ctx_min':4,'exact_neigh':True,'gap_max':1},
            {'Lmax':4,'ctx_min':3,'exact_neigh':True,'gap_max':1}]:
    fixed,wor,own=ev(cfg)['raw']
    print('cfg',cfg,'fix',fixed,'wor',wor)
    for cid in OWN: print('   ',cid,own[cid])
