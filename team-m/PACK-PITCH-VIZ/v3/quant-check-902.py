import json, statistics
def segment(cents, jump=300, confirm=2, nmin=6, step=0.02322):
    """квантователь: нота = плато после скачка > jump, подтверждённое confirm кадрами, длиной >= nmin"""
    segs=[]; cur=None; pending=[]
    for c in cents:
        if cur is None:
            cur={'lo':c, 'n':1}; continue
        if abs(c-cur['lo'])>jump:
            pending.append(c)
            if len(pending)>=confirm:
                segs.append(cur); cur={'lo':statistics.median(pending[-confirm:]),'n':1}; pending=[]
        else:
            if pending: pending=[]
            cur['n']+=1
    if cur: segs.append(cur)
    kept=[s for s in segs if s['n']>=nmin]
    return segs, kept
for n,l in (('bth','BTH'),('crawling','Crawling')):
    d=json.load(open(f'/mnt/c/Users/nikit/Downloads/{n}-pitchviz-v1.json'))
    for nm,fr in (('все суждённые',[f for f in d['ref'] if f['source']=='ref']),
                  ('уверенные (conf>=0.45)',[f for f in d['ref'] if f['source']=='ref' and (f['conf'] or 0)>=0.45])):
        cents=[f['f0Cents'] for f in fr]
        segs,kept=segment(cents)
        short=len(segs)-len(kept)
        print(f'{l} · {nm}: кадров {len(cents)} → событий {len(segs)} (кадров на событие {round(len(cents)/max(1,len(segs)),2)}) → после nMin=6 остаётся {len(kept)} ({round(100*len(kept)/max(1,len(segs)),1)} %), отброшено {short}')
    print(f'   максимум событий при nMin=6: {len([f for f in d["ref"] if f["source"]=="ref"])//6}')
