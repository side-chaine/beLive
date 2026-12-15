#!/usr/bin/env python3
"""
51 · инвариантный аудит payload pitchviz v1 (v1r12 и новее).
Независимая реализация: читает ТОЛЬКО json payload, не импортирует код движка.
Анти-тавтология: проверка обязана уметь падать — мутационный тест внизу.

Запуск:  python3 invariant-audit-902.py <папка_с_payload> [bth|crawling|both]
Пример: python3 invariant-audit-902.py "C:/Users/nikit/Downloads" both
"""
import json, sys, os, statistics
from collections import Counter

CONFFLOOR = 0.12   # PITCH_V2_CONFIG.octConfFloor
ABSGATE = 0.003    # PITCH_V2_CONFIG.absGate
SETTLED_FLOOR = 0.45
SOFT_FLOOR = 0.45

def audit(path):
    d = json.load(open(path))
    m = d['meta']; ref = d['ref']; seams = d['seams']; fps = d['overview']['phrases']
    sr = m['sr']; hop = m['hopSamples']
    V = []   # список нарушений
    # --- структурные ---
    if not all(ref[i+1]['tContent'] > ref[i]['tContent'] for i in range(len(ref)-1)):
        V.append('I1: tContent не монотонен')
    ac = Counter(f['acoustic'] for f in ref)
    if sum(ac.values()) != len(ref):
        V.append('I2: сумма acoustic != числу кадров')
    for k in ('silence','quiet','voiced','loudNoPitch'):
        if k not in ac: V.append(f'I2: нет состояния {k}')
    # --- семантические (биусловия) ---
    bad3 = sum(1 for f in ref if (f['cls'] is None) != (f['acoustic'] != 'voiced'))
    if bad3: V.append(f'I3: cls=null ⟺ acoustic≠voiced нарушено на {bad3} кадрах')
    lnp = [f for f in ref if f['acoustic'] == 'loudNoPitch']
    conf0 = sum(1 for f in lnp if f['conf'] == 0)
    depth05 = sum(1 for f in lnp if f['depth'] is not None and f['depth'] >= 0.5)
    if conf0 != len(lnp): V.append(f'I4a: loudNoPitch с conf≠0: {len(lnp)-conf0}/{len(lnp)}')
    if depth05 < len(lnp): V.append(f'I4b: loudNoPitch с depth<0.5: {len(lnp)-depth05}/{len(lnp)} (граница ≥99 %)')
    soft = [f for f in ref if f['cls'] == 'soft']
    if sum(1 for f in soft if f['f0Cents'] is not None) != len(soft):
        V.append('I5a: soft без f0Cents')
    refed = [f for f in ref if f['source'] == 'ref']
    rmsok = sum(1 for f in refed if f['rms'] >= ABSGATE)
    if rmsok != len(refed): V.append(f'I6a: source=ref при rms<absGate: {len(refed)-rmsok}/{len(refed)}')
    confok = sum(1 for f in refed if f['conf'] >= CONFFLOOR)
    # это ГЛАВНЫЙ разъезд офлайн/живой: живой гейт требует conf≥floor, офлайн-экспортёр — нет
    sub_floor = len(refed) - confok
    enum = {'residue','mix','scream','depth','outlier','low-conf'}
    reasons = set(s['reason'] for s in seams)
    if not reasons <= enum: V.append(f'I7a: причины швов вне enum: {reasons - enum}')
    if not all(s['t1'] > s['t0'] for s in seams): V.append('I7b: шов с t1<=t0')
    if not all(seams[i+1]['t0'] >= seams[i]['t1'] for i in range(len(seams)-1)):
        V.append('I7c: швы пересекаются')
    if not all((s['refused']) == (s['reason'] in ('residue','mix')) for s in seams):
        V.append('I8: refused не совпадает с residue/mix')
    # --- доли фраз: знаменатель обязан сходиться ---
    for p in fps:
        if p['totalFrames']:
            if abs(p['judgeShare'] - p['judgeFrames']/p['totalFrames']) > 0.01:
                V.append(f"I9a: judgeShare ≠ judgeFrames/totalFrames у t0={p['t0']}"); break
            if abs(p['settledShare'] - p['settledFrames']/p['totalFrames']) > 0.01:
                V.append(f"I9b: settledShare ≠ settledFrames/totalFrames у t0={p['t0']}"); break
    for p in fps:
        if p['octPairs'] and p['octSpread'] is not None:
            if abs(p['octSpread'] - p['octFlips']/p['octPairs']) > 0.02:
                V.append(f"I10: octSpread ≠ octFlips/octPairs у t0={p['t0']}"); break
    for p in fps:
        v = [p.get(k) for k in ('p10','p25','median','p75','p95')]
        nn = [x for x in v if x is not None]
        if nn != sorted(nn): V.append(f"I11: квантили не упорядочены у t0={p['t0']}"); break
    if len(d.get('voice') or []) and not all(f.get('octUp') is False for f in d['voice']):
        V.append('I12: octUp=true в офлайн voice (нет эталона — считаться не может)')
    # --- знаковый баланс октавных прыжков (закон «прибор шумит симметрично») ---
    up = dn = 0; prev = None
    for f in ref:
        c = f['f0Cents']
        if c is None: prev = None; continue
        if prev is not None and abs(c - prev) > 1100:
            if c > prev: up += 1
            else: dn += 1
        prev = c
    # --- знаменатели meta ---
    den = m.get('denominators') or {}
    voicedN = sum(1 for f in ref if f['acoustic'] == 'voiced')
    if den.get('voiced') is not None and den['voiced'] != voicedN:
        V.append(f"I17a: denominators.voiced {den['voiced']} ≠ пересчёту {voicedN}")
    if den.get('framesTotal') is not None and den['framesTotal'] != len(ref):
        V.append(f"I17b: denominators.framesTotal ≠ {len(ref)}")
    m1 = sum(1 for f in ref if f['acoustic']=='voiced' and f['source'] != 'ref')
    if den.get('refusedVoiced') is not None and den['refusedVoiced'] != m1:
        V.append(f"I17c: denominators.refusedVoiced {den['refusedVoiced']} ≠ пересчёту {m1}")

    R = {
        'файл': os.path.basename(path), 'revision': m.get('revision'), 'maskId': m.get('maskId'),
        'кадров': len(ref),
        'acoustic': dict(ac),
        'M1_отказ_от_озвученного': f'{m1}/{voicedN} = {100*m1/voicedN:.1f} %',
        'M2_отказ_от_озвученного': f'{m1 + sum(1 for f in ref if f["source"]=="ref" and (f["conf"] or 0) < SOFT_FLOOR)}/{voicedN} = '
            f'{100*(m1 + sum(1 for f in ref if f["source"]=="ref" and (f["conf"] or 0) < SOFT_FLOOR))/voicedN:.1f} %',
        'суждённых_ниже_пола_ядра(conffloor)': f'{sub_floor}/{len(refed)}'
            + (f' ⚠ живой гейт их бы отверг' if sub_floor else ''),
        'октавные_прыжки_весь_трек': f'↑{up}/↓{dn} (|Δзнак|/всего = {100*abs(up-dn)/max(1,up+dn):.1f} %)',
        'residue_с_f0Cents': f"{sum(1 for f in ref if f['cls']=='residue' and f['f0Cents'] is not None)}/"
            f"{sum(1 for f in ref if f['cls']=='residue')} ⚠ канон П1 говорит null",
        'нарушения': V if V else 'НЕТ',
    }
    return R

def mutate_and_expect_fail(path):
    """Мутационный тест: врём в payload — аудит ОБЯЗАН это поймать.
    Если не поймал — проверка тавтологична (грабля №7)."""
    d = json.load(open(path))
    ref = d['ref']
    n = 0
    for f in ref:
        if f['acoustic'] == 'silence' and f['source'] == 'none':
            f['source'] = 'ref'; f['conf'] = 0.9; f['rms'] = 0.05; f['f0Cents'] = 6900.0
            f['cls'] = 'settled'
            n += 1
        if n >= 20: break
    tmp = path + '.mutated.json'
    json.dump(d, open(tmp, 'w'))
    V = audit(tmp)['нарушения']
    os.remove(tmp)
    caught = V != 'НЕТ'
    return caught, V[:2] if isinstance(V, list) else V

if __name__ == '__main__':
    base = sys.argv[1] if len(sys.argv) > 1 else \
        '/home/z/my-project/work/902/902-to-SONNET-PITCH-V2-FULL-2026-11-19/05-DATA'
    which = sys.argv[2] if len(sys.argv) > 2 else 'both'
    names = ('bth','crawling') if which == 'both' else (which,)
    for n in names:
        p = os.path.join(base, f'{n}-pitchviz-v1.json')
        if not os.path.exists(p):
            print(f'!! нет файла {p}'); continue
        R = audit(p)
        print('='*14, n.upper())
        for k, v in R.items(): print(f'  {k}: {v}')
        if which == 'both' or n == 'bth':
            caught, ex = mutate_and_expect_fail(p)
            print(f'  мутационный_тест: {"ПОЙМАЛ ✅" if caught else "НЕ поймал ❌ — проверка тавтологична"} {ex if caught else ""}')
