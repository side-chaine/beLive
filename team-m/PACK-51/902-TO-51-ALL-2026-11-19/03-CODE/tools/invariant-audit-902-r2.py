#!/usr/bin/env python3
"""
51 · инвариантный аудит payload pitchviz v1 (v1r12 и новее) · редакция r2.1 (20.11, вечер).
Независимая реализация: читает ТОЛЬКО json payload, не импортирует код движка.
Анти-тавтология: проверка обязана уметь падать — мутационный тест внизу.

r2.1 (поверх r2): файловый режим — `python3 invariant-audit-902-r2.py <file.json>`
  аудирует один указанный файл + мутацию. Причина: в папке канона glob
  `{n}-pitchviz-*.json` матчит и `*-v1.json`, и `*-gateoff.json`, а папочный режим
  берёт hits[-1] — gateoff-пара ускользала от CI. CI обязан гонять каждый файл.

r2 (аддитивно к r1, по канону 01/04 после v1r13):
  · I13  meta.maskStats пересчитывается с нуля (обе маски, знаменатель = озвученные)
  · I14  meta.octaveSigns пересчитывается; суммы octUp/octDown по фразам сходятся с треком
  · I15  cls ∈ канонического множества (ловит «вне-enum» значения, напр. outlier/depth)
  · I16  идентичность: stemSha формата pcm-fnv1a, outputSha непуст;
         если включён meta.confGate — он обязан быть виден в analyzerSha (иначе коллизия v2r1)
  · I18  denominators.judged = числу кадров source=ref
  · метка «канон П1 говорит null» снята: канон 01 поправлен (F1: не судится ≠ нет значения)

Запуск (пути 902, большой пакет):  python3 invariant-audit-902.py 05-DATA both
Запуск (малый пакет ответа):        python3 invariant-audit-902.py 01-data both
Запуск (один файл, r2.1):            python3 invariant-audit-902.py bth-pitchviz-gateoff.json
CI: код выхода 0 = нарушений нет И мутационный тест поймал; иначе 1.
"""
import json, sys, os

CONFFLOOR = 0.12   # PITCH_V2_CONFIG.octConfFloor
ABSGATE = 0.003    # PITCH_V2_CONFIG.absGate
SOFT_FLOOR = 0.45  # порог «в тоне» (M2 / settled-soft)
CLS_CANON = {None, 'settled', 'soft', 'residue', 'mix', 'scream', 'low-conf'}
MASK_ENUM = ('M1', 'M2')

def audit(path):
    d = json.load(open(path))
    m = d['meta']; ref = d['ref']; seams = d['seams']; fps = d['overview']['phrases']
    sr = m['sr']; hop = m['hopSamples']
    V = []
    # --- структурные ---
    if not all(ref[i+1]['tContent'] > ref[i]['tContent'] for i in range(len(ref)-1)):
        V.append('I1: tContent не монотонен')
    ac = {}
    for f in ref: ac[f['acoustic']] = ac.get(f['acoustic'], 0) + 1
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
    sub_floor = len(refed) - confok
    enum = {'residue','mix','scream','depth','outlier','low-conf'}
    reasons = set(s['reason'] for s in seams)
    if not reasons <= enum: V.append(f'I7a: причины швов вне enum: {reasons - enum}')
    if not all(s['t1'] > s['t0'] for s in seams): V.append('I7b: шов с t1<=t0')
    if not all(seams[i+1]['t0'] >= seams[i]['t1'] for i in range(len(seams)-1)):
        V.append('I7c: швы пересекаются')
    # I8 (r2): точное правило экспортёра: refused ⟺ причина ≠ low-conf, ИЛИ внутри шва есть
    # кадры source≠ref (гейт CONF_GATE честно переводит low-conf-швы в отказ — v2r1).
    def refused_of(f):
        if f.get('voiced') and f['source'] != 'ref': return f.get('vetoReason') or 'low-conf'
        return None
    def soft_of(f):
        if f['source'] == 'ref' and f['f0Cents'] is not None and (f['conf'] or 0) < SOFT_FLOOR: return 'low-conf'
        return None
    for s in seams:
        span = [f for f in ref if f.get('voiced') and s['t0'] <= f['tContent'] < s['t1']
                and (refused_of(f) == s['reason'] or soft_of(f) == s['reason'])]
        want = s['reason'] != 'low-conf' or any(f['source'] != 'ref' for f in span)
        if bool(s['refused']) != want:
            V.append(f"I8: refused≠правилу у шва t0={s['t0']} reason={s['reason']}"); break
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
    # --- r2: I13 maskStats пересчитывается ---
    def is_voiced(f): return f.get('voiced', f['source'] != 'none' or f['f0Cents'] is not None)
    voiced_frames = [f for f in ref if is_voiced(f)]
    m1_re = sum(1 for f in voiced_frames if f['source'] != 'ref' or (f['depth'] is not None and f['depth'] >= 0.5))
    m2_re = sum(1 for f in voiced_frames if f['source'] != 'ref' or (f['depth'] is not None and f['depth'] >= 0.5) or (f['conf'] or 0) < SOFT_FLOOR)
    mst = m.get('maskStats') or {}
    for mid, re_n in (('M1', m1_re), ('M2', m2_re)):
        if mid in mst:
            if mst[mid].get('denom') != len(voiced_frames) or mst[mid].get('refused') != re_n:
                V.append(f"I13: maskStats.{mid} {mst[mid].get('refused')}/{mst[mid].get('denom')} ≠ пересчёту {re_n}/{len(voiced_frames)}")
    if m.get('maskId') not in MASK_ENUM:
        V.append(f"I13b: maskId {m.get('maskId')} вне {MASK_ENUM} (M3 снят)")
    # --- r2: I14 octaveSigns + суммы по фразам ---
    os_ = m.get('octaveSigns') or {}
    if os_:
        if os_.get('up') != up or os_.get('down') != dn:
            V.append(f"I14: octaveSigns {os_.get('up')}/{os_.get('down')} ≠ пересчёту {up}/{dn}")
        pu = sum(p.get('octUp') or 0 for p in fps); pdn = sum(p.get('octDown') or 0 for p in fps)
        if (pu, pdn) != (os_.get('up'), os_.get('down')):
            V.append(f"I14b: суммы octUp/octDown по фразам {pu}/{pdn} ≠ треку {os_.get('up')}/{os_.get('down')}")
    # --- r2: I15 cls-enum ---
    bad_cls = sorted({f['cls'] for f in ref} - CLS_CANON)
    if bad_cls: V.append(f"I15: cls вне канона: {bad_cls}")
    # --- r2: I16 идентичность (хэш-цепь обязана видеть гейт) ---
    if m.get('stemSha') and not str(m['stemSha']).startswith('pcm-fnv1a:'):
        V.append(f"I16a: stemSha не контентный ({m['stemSha']!r})")
    if not m.get('outputSha'):
        V.append('I16b: outputSha пуст')
    cg = m.get('confGate')
    if cg and cg.get('enabled') and 'conf' not in str(m.get('analyzerSha') or ''):
        V.append("I16c: confGate включён, но analyzerSha его не видит — коллизия идентичности (precomputeSha/P1b)")
    if str(m.get('revision') or '').startswith('v2') and not (cg and cg.get('enabled')):
        V.append('I16d: revision v2*, а confGate не включён/не объявлен — путаница версий')
    # --- r2: I18 judged ---
    if den.get('judged') is not None and den['judged'] != len(refed):
        V.append(f"I18: denominators.judged {den['judged']} ≠ пересчёту {len(refed)}")

    R = {
        'файл': os.path.basename(path), 'revision': m.get('revision'), 'maskId': m.get('maskId'),
        'кадров': len(ref),
        'acoustic': ac,
        'M1_отказ_от_озвученного': f'{m1}/{voicedN} = {100*m1/voicedN:.1f} %',
        'M2_отказ_от_озвученного': f'{m2_re}/{voicedN} = {100*m2_re/voicedN:.1f} %',
        'суждённых_ниже_пола_ядра(conffloor)': f'{sub_floor}/{len(refed)}'
            + (f' ⚠ живой гейт их бы отверг' if sub_floor else ''),
        'октавные_прыжки_весь_трек': f'↑{up}/↓{dn} (|Δзнак|/всего = {100*abs(up-dn)/max(1,up+dn):.1f} %)',
        'residue_несёт_f0Cents': f"{sum(1 for f in ref if f['cls']=='residue' and f['f0Cents'] is not None)}/"
            f"{sum(1 for f in ref if f['cls']=='residue')} (канон 01r: не судится ≠ нет значения)",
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
    import glob
    base = sys.argv[1] if len(sys.argv) > 1 else '05-DATA'
    which = sys.argv[2] if len(sys.argv) > 2 else 'both'
    names = ('bth','crawling') if which == 'both' else (which,)
    exit_code = 0
    # r2.1 (правка 51 от 20.11): файловый режим — первый аргумент сам JSON-файл:
    # аудируем его + мутационный тест. Для CI: в папке канона glob {n}-pitchviz-*.json
    # матчит и *-v1.json, и *-gateoff.json, а выбор hits[-1] берёт только один —
    # gateoff-пара ускользала от CI. CI обязан гонять КАЖДЫЙ файл папки.
    if base.endswith('.json'):
        R = audit(base)
        print('='*14, base)
        for k, v in R.items(): print(f'  {k}: {v}')
        if R['нарушения'] != 'НЕТ': exit_code = 1
        caught, ex = mutate_and_expect_fail(base)
        print(f'  мутационный_тест: {"ПОЙМАЛ ✅" if caught else "НЕ поймал ❌ — проверка тавтологична"} {ex if caught else ""}')
        if not caught: exit_code = 1
        sys.exit(exit_code)
    for n in names:
        # r2: имя файла не привязано к ревизии — берём любой {n}-pitchviz-*.json
        hits = sorted(glob.glob(os.path.join(base, f'{n}-pitchviz-*.json')))
        p = hits[-1] if hits else os.path.join(base, f'{n}-pitchviz-v1.json')
        if not os.path.exists(p):
            print(f'!! нет файла {p}'); exit_code = 1; continue
        R = audit(p)
        print('='*14, n.upper())
        for k, v in R.items(): print(f'  {k}: {v}')
        if R['нарушения'] != 'НЕТ': exit_code = 1
        if which == 'both' or n == 'bth':
            caught, ex = mutate_and_expect_fail(p)
            print(f'  мутационный_тест: {"ПОЙМАЛ ✅" if caught else "НЕ поймал ❌ — проверка тавтологична"} {ex if caught else ""}')
            if not caught: exit_code = 1
    sys.exit(exit_code)
