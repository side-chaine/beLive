import csv, statistics, os, sys
W,H=1920,1020
PX_PER_S=60.75; Y_C6=236.5; PX_PER_SEMI=14.7241
IMG='/home/nikit/projects/beLive/team-m/reports/006/02-VS-04-COMPARE/OWNER-SIDE-02'
RAW='/tmp/opencode/p02'
def load_white(image):
    path=os.path.join(RAW,'all-MorningDaw_%s.raw'%image)
    d=open(path,'rb').read()
    res={}
    for x in range(15,1469):
        ys=[]
        for y in range(200,990):
            if 940<=x<=975 and 825<=y<=855: continue   # OS mouse cursor mask
            i=(y*W+x)*3; r,g,b=d[i],d[i+1],d[i+2]
            if min(r,g,b)>=170 and max(r,g,b)-min(r,g,b)<=25: ys.append(y)
        if ys: res[x]=84.0-((min(ys)+max(ys))/2.0-Y_C6)/PX_PER_SEMI
    return res
def main():
    wmap=list(csv.DictReader(open('/home/nikit/projects/beLive/team-m/reports/006/02-VS-04-COMPARE/02-PIXEL-EXTRACT/02-windows-map.csv')))
    py=[(float(r['t']),float(r['midi'])) for r in csv.DictReader(open('/tmp/opencode/audio/pyin_full.csv')) if r['voiced']=='1' and r['midi']]
    pys=sorted(py); pts=[p[0] for p in pys]
    import bisect
    def py_at(t):
        i=bisect.bisect_left(pts,t); best=None
        for j in (i-1,i):
            if 0<=j<len(pys) and abs(pys[j][0]-t)<=0.012:
                if best is None or abs(pys[j][0]-t)<abs(best[0]-t): best=pys[j]
        return best[1] if best else None
    out=[]; allrows=[]
    for wm in wmap:
        img=wm['image']; tstart=float(wm['t_start_s'])
        white=load_white(img)
        cols=[]
        for x in sorted(white):
            t=x/PX_PER_S + tstart
            q=py_at(t)
            if q is None: continue
            cols.append((t,white[x],q,white[x]-q))
        # group |delta|>4 st with gap <= 60 ms (~3.65 columns; 1 col = 16.46 ms)
        groups=[]; cur=[]
        for r in cols:
            if abs(r[3])>4.0:
                if cur and r[0]-cur[-1][0]<=0.06: cur.append(r)
                else:
                    if cur: groups.append(cur)
                    cur=[r]
            else:
                if cur: groups.append(cur); cur=[]
        if cur: groups.append(cur)
        for g in groups:
            if len(g)<1: continue
            t0=g[0][0]; t1=g[-1][0]
            d02=statistics.median(x[1] for x in g); dpy=statistics.median(x[2] for x in g)
            dmax=max(g, key=lambda x: abs(x[3]))[3]
            out.append(dict(image=img,t0=t0,t1=t1,dur_ms=round((t1-t0)*1000+16),ncols=len(g),
                            p02=round(d02,2),ppyin=round(dpy,2),delta=round(dmax,2),
                            dir='up' if dmax>0 else 'down'))
        for r in cols: allrows.append((img,)+r)
    out.sort(key=lambda r:r['t0'])
    # dedupe overlapping images: same event within 50ms
    uniq=[]
    for e in out:
        if uniq and abs(e['t0']-uniq[-1]['t0'])<0.05 and e['image']!=uniq[-1]['image']:
            # merge: record second image
            uniq[-1]['images']=uniq[-1].get('images',uniq[-1]['image'])+'|'+e['image']
            continue
        uniq.append(e)
    with open('/tmp/opencode/p02/curve-vs-pyin-mismatch.csv','w',newline='') as f:
        w=csv.writer(f); w.writerow(['t0','t1','dur_ms','ncols','p02_med','pyin_med','delta_max_st','dir','images'])
        for e in uniq:
            w.writerow(['%.3f'%e['t0'],'%.3f'%e['t1'],e['dur_ms'],e['ncols'],e['p02'],e['ppyin'],e['delta'],e['dir'],e.get('images',e['image'])])
    print('mismatch groups:',len(out),'unique:',len(uniq))
    for e in uniq:
        print('t=%7.3f..%7.3f %4dms n=%2d 02=%5.1f pYIN=%5.1f delta=%+5.1f %s  %s'%(e['t0'],e['t1'],e['dur_ms'],e['ncols'],e['p02'],e['ppyin'],e['delta'],e['dir'],e.get('images',e['image'])))
if __name__=='__main__': main()
