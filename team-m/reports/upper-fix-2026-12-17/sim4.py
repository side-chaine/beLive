import json,os,importlib.util,statistics
exec(open('scan2.py').read().split("for cfg in")[0])

def fold_multi(rows, max_len=8, jump=11, tol=1, window=2, passes=1):
    """octave-consensus repair via sliding window (excluding run): for each voiced frame i compute
    local pitch median over ±window voiced neighbours excluding run containing i; if |midi_i - med| in [jump, jump+3] and same pitch class (|Δ mod 12|<=1) -> shift toward med."""
    out=[dict(r) for r in rows]
    for _ in range(passes):
        n=len(out); ch=0
        for i in range(n):
            if out[i]['midi'] is None: continue
            base=out[i]['midi']
            vals=[]
            for k in range(i-window, i+window+1):
                if 0<=k<n and k!=i and out[k]['midi'] is not None:
                    if abs(out[k]['midi']-base)>2: vals.append(out[k]['midi'])
            if len(vals)<2: continue
            med=statistics.median(vals)
            d=abs(base-med)
            if jump<=d<=jump+3 and abs(abs(base-med)-12)<=1:
                delta=int(round(med))-int(round(base))
                if abs(abs(delta)-12)<=1:
                    out[i]['midi']=out[i]['midi']+delta
                    if out[i].get('midiF') is not None: out[i]['midiF']+=delta
                    ch+=1
        if ch==0: break
    return out

def ev(rule, scope='raw'):
    worsened=[]; fixed=0; own={}
    ch_total=0
    for c in cases:
        rows=json.load(open(f'out/base/{c["ds"]}/{c["case"]}/{scope}-rows.json'))
        fr=mkfr(rows,c); ofb=classify(fr,c['ref'])
        prim=[i for i,f in enumerate(fr) if c['t0']-0.5-1e-9<=f['tAbs']<=c['t0']+0.5+1e-9]
        inner=[i for i,f in enumerate(fr) if c['s0']+0.5-1e-9<=f['tAbs']<=c['s0']+c['dur']-0.5+1e-9]
        bu,bd=octcounts(ofb,inner); bpu,bpd=octcounts(ofb,prim)
        r2=rule(rows); fr2=mkfr(r2,c); ofa=classify(fr2,c['ref'])
        ch_total+=sum(1 for a,b in zip(rows,r2) if a!=b)
        au,ad=octcounts(ofa,inner); apu,apd=octcounts(ofa,prim)
        if au+ad>bu+bd: worsened.append(c['case'])
        elif au+ad<bu+bd: fixed+=1
        if c['case'] in OWN: own[c['case']]=[bu,bd,au,ad,bpu,bpd,apu,apd]
    return fixed,worsened,own,ch_total

for cfg in [dict(max_len=8,window=2,passes=1),dict(max_len=8,window=2,passes=2),dict(max_len=8,window=3,passes=1)]:
    fx,wo,own,ch=ev(lambda r,c=cfg: fold_multi(r,**c))
    print('fold_multi',cfg,'fix',fx,'wor',wo,'changed',ch)
    for cid in OWN: print('   ',cid,own[cid])
