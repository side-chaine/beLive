import json, statistics
from collections import Counter, defaultdict

def q(a,p):
    a=sorted(a); return a[min(len(a)-1,int(p*len(a)))]

out={}
for n,l in (('bth','BTH'),('crawling','Crawling')):
    d=json.load(open(f'/mnt/c/Users/nikit/Downloads/{n}-pitchviz-v1.json'))
    m=d['meta']; ref=d['ref']; sr=m['sr']; step=m['hopSamples']/sr; dur=ref[-1]['tContent']/sr
    R={}
    R['frames']=len(ref); R['dur']=round(dur,2)
    # A. состояния
    ac=Counter(f['acoustic'] for f in ref)
    R['acoustic']={k:(v, round(v*step,2)) for k,v in ac.items()}
    R['acoustic_sum']=sum(ac.values()); R['acoustic_sec']=round(sum(v*step for v in ac.values()),2)
    R['acoustic_pct']={k: round(100*v/len(ref),2) for k,v in ac.items()}
    # B. швы
    seams=d['seams']
    byr=defaultdict(list)
    for s in seams: byr[s['reason']].append(s)
    R['seams_total']=len(seams)
    R['seams_meta']={'reasons':dict(Counter(s['reason'] for s in seams)),
                     'refused':sum(1 for s in seams if s['refused']),
                     'soft':sum(1 for s in seams if not s['refused'])}
    sec_merged={r:round(sum((s['t1']-s['t0'])/sr for s in v),2) for r,v in byr.items()}
    sec_frames={r:round(sum(s['framesSec'] for s in v),2) for r,v in byr.items()}
    R['seam_merged_sec']=sec_merged; R['seam_frames_sec']=sec_frames
    R['seam_overshoot_pct']={r:(round(100*(sec_merged[r]-sec_frames[r])/sec_frames[r],1) if sec_frames[r] else None) for r in sec_merged}
    durs=sorted((s['t1']-s['t0'])/sr for s in seams)
    R['seam_median_s']=round(statistics.median(durs),4)
    R['seam_at_1900px']=round(statistics.median(durs)*1900/dur,2)
    R['seams_ge1s']=sum(1 for x in durs if x>=1.0)
    R['seams_ge1s_pct']=round(100*R['seams_ge1s']/len(seams),1)
    R['seam_meta_frames']=m['seamReasonsFrames']
    # C. фразы
    fps=d['overview']['phrases']; R['phrase_fields']=len(fps[0]); R['phrase_field_names']=sorted(fps[0].keys())
    L=[p['t1']-p['t0'] for p in fps]
    R['n_phrases']=len(fps); R['median_len']=round(statistics.median(L),2); R['max_len']=round(max(L),2); R['min_len']=round(min(L),2)
    cov=sum(L); R['coverage_s']=round(cov,2); R['coverage_pct']=round(100*cov/dur,1)
    R['head_s']=round(fps[0]['t0'],2); R['tail_s']=round(dur-fps[-1]['t1'],2)
    gaps=[fps[i+1]['t0']-fps[i]['t1'] for i in range(len(fps)-1)]
    R['gaps_s']=round(sum(gaps),2); R['gaps_pct']=round(100*sum(gaps)/dur,1)
    for th in (0.25,0.5,0.75):
        R[f'judge_ge{th}']=sum(1 for p in fps if p['judgeShare'] is not None and p['judgeShare']>=th)
        R[f'settled_ge{th}']=sum(1 for p in fps if p['settledShare'] is not None and p['settledShare']>=th)
    R['oct_mode']=sum(1 for p in fps if p['octSpread'] is not None and p['octSpread']>=0.2 and p['octPairs']>=8)
    R['oct_spread_gt0']=sum(1 for p in fps if p['octSpread'] and p['octSpread']>0)
    R['oct_spread_ge02_nopairs']=sum(1 for p in fps if p['octSpread'] is not None and p['octSpread']>=0.2)
    gaps2=[p['judgeShare']-p['settledShare'] for p in fps if p['judgeShare'] is not None and p['settledShare'] is not None]
    R['gap_max']=round(max(gaps2),3); R['gap_median']=round(statistics.median(gaps2),3)
    # D. центы / voice / octUp
    c=[f['f0Cents'] for f in ref if f['f0Cents'] is not None]
    R['cents_median']=round(statistics.median(c),1); R['cents_p10']=round(q(c,0.1),1); R['cents_p90']=round(q(c,0.9),1)
    R['voice_len']=len(d.get('voice') or []); R['octUp_true']=sum(1 for f in ref if f.get('octUp')); R['kStar_nonzero']=sum(1 for f in ref if f.get('kStar'))
    R['widths']=m.get('widths'); R['octUnreadable']=m['draw'].get('octUnreadable')
    # E. px/с
    R['px_per_s']={'median_phrase_930':round(930/R['median_len'],0),'max_phrase_930':round(930/R['max_len'],0),'track_1900':round(1900/dur,1)}
    out[l]=R

for l,R in out.items():
    print('='*10,l)
    for k,v in R.items():
        if k=='phrase_field_names': print(f'  {k}: {v}'); continue
        print(f'  {k}: {v}')
json.dump(out,open('/tmp/verify902.json','w'),ensure_ascii=False,indent=1)
