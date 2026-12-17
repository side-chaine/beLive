#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""006 · build E2-SYN-E7-REPORT-2026-12-17.md from out/e2e7-result-20261217a.json (diagnostics only)."""
import json, os, hashlib
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
RES = os.path.join(HERE, 'out/e2e7-result-20261217a.json')
REPORT = os.path.join(ROOT, 'team-m/reports/research-detector-2026-12-17/E2-SYN-E7-REPORT-2026-12-17.md')
CASES = [f'SYN-{i:02d}' for i in range(1, 13)]
ALL_CLS = ['range', 'range_missed', 'range_octdown', 'range_octup', 'range_other', 'octdown', 'octup',
           'onset_pitch', 'onset_missed', 'onset_inherited', 'other_medium', 'other_gross', 'other_far',
           'other_missed', 'other_false_clean', 'ok', 'ok_gt25']
SHORT = {'range': 'range', 'range_missed': 'r_miss', 'range_octdown': 'r_octD', 'range_octup': 'r_octU', 'range_other': 'r_oth',
         'octdown': 'oct↓', 'octup': 'oct↑', 'onset_pitch': 'on_pitch', 'onset_missed': 'on_miss',
         'onset_inherited': 'on_inh', 'other_medium': 'o_med', 'other_gross': 'o_gross', 'other_far': 'o_far',
         'other_missed': 'o_miss', 'other_false_clean': 'o_fc', 'ok': 'ok', 'ok_gt25': 'ok>25'}
DEN = {'range': 'tv', 'range_missed': 'tv', 'range_octdown': 'tv', 'range_octup': 'tv', 'range_other': 'tv',
       'octdown': 'pair', 'octup': 'pair', 'onset_pitch': 'pair', 'onset_missed': 'tv', 'onset_inherited': 'tu',
       'other_medium': 'pair', 'other_gross': 'pair', 'other_far': 'pair', 'other_missed': 'tv',
       'other_false_clean': 'tu', 'ok': 'pair', 'ok_gt25': 'pair'}


def sha(p):
    h = hashlib.sha256(); h.update(open(p, 'rb').read()); return h.hexdigest()


def cell(pc, k):
    c = pc[k]
    share = '—' if c['sharePct'] is None else ('0' if c['sharePct'] == 0 else f"{c['sharePct']:.2f}%")
    return f"{c['num']}/{c['den']}/{share}"


def perclass_table(cases, arm_cids=('SYN-07',)):
    L = []
    L.append('| кейс | ' + ' | '.join(SHORT[k] for k in ALL_CLS) + ' |')
    L.append('|---|' + '---|' * len(ALL_CLS))
    for c in CASES:
        r = cases[c]
        L.append(f"| {c} | " + ' | '.join(cell(r['perClass'], k) for k in ALL_CLS) + ' |')
    return '\n'.join(L)


def main():
    R = json.load(open(RES, encoding='utf-8'))
    cs = R['cases']
    comp = R['comparison']
    base = cs['baseline']
    manifest_sha = R['manifest']['sha256']
    add_path = os.path.join(ROOT, 'team-m/reports/research-detector-2026-12-17/E2-E7-PREREG-ADDENDUM-1-2026-12-17.md')
    add_sha = sha(add_path) if os.path.exists(add_path) else 'n/a'
    res_sha = sha(RES)
    e2_sha = sha(os.path.join(HERE, 'e2_capture.mjs'))
    e7_sha = sha(os.path.join(HERE, 'e7_arms.test.ts'))
    an_sha = sha(os.path.join(HERE, 'e2e7_analyze.py'))
    vit_sha = sha(os.path.join(HERE, 'vitest.config.ts'))
    mk_sha = sha(os.path.abspath(__file__))
    date_str = '2026-12-17 15:4x MSK'
    L = []
    A = L.append
    A('# 006 · E2-SYN + E7 · ОТЧЁТ (ДИАГНОСТИКА) · 2026-12-17')
    A('')
    A('**От:** 006 (Диагност, WSL/Linux) · **Кому:** 007 (для цепочки 001→002→001→009 / OWNER)')
    A('**Основание:** pre-reg manifest E2-E7 (`team-m/reports/research-detector-2026-12-17/E2-E7-PREREG-MANIFEST-2026-12-17.json`) ')
    A(f'**SHA manifest:** `{manifest_sha}` · **ADDENDUM-1:** `{add_sha}` (D_cov units + разнесение E2/E7/SYN-08 — учтено: §1/2/3/4/5 отдельно).')
    A('**Режим:** READ-ONLY диагностика. `src/` не тронут; дефолты/`F1_ALGORITHM_VERSION` (f1-v2-2026-12-11-ab)/golden #1/rev 3.4/§4 пороги не менялись; новые файлы только под `team-m/reports/research-detector-2026-12-17/e2e7/`; dev-флаги `?octmode`/`?variant` не использовались (URL search пуст).')
    A('**RUN-ID:** `20261217a` (E2 и E7). **TREE-ID:** ветка `pitch-solutions-2026-12-10` · HEAD `c83c4ee` (`c83c4eebbb95af31ad7d1206c4ada35c02be5ce9`) · dirty 465 · src porcelain 82 (до/после всех прогонов — идентично).')
    A('**Ключевые артефакты (SHA-256):** ')
    A(f'- JSON результатов: `team-m/reports/research-detector-2026-12-17/e2e7/out/e2e7-result-20261217a.json` — `{res_sha}`')
    A(f'- `e2_capture.mjs` — `{e2_sha}` · `e7_arms.test.ts` — `{e7_sha}` · `e2e7_analyze.py` — `{an_sha}` · `vitest.config.ts` — `{vit_sha}` · `make_report.py` — `{mk_sha}`')
    A('- сырые выходы: `e2e7/out/e2/{A1,A2,A3}/SYN-xx/{raw-frames.json,f1-frames.json,f1-contour.json,call-meta.json}` (48 `call-meta.json`), `e2e7/out/a4/SYN-xx/{deepest-raw.json,call-meta.json}`, `e2e7/out/e7/{B1..B6}/SYN-xx/{f1-frames.json,f1-contour.json,call-meta.json}` (72 `call-meta.json`), `run-*.json` на плечо.')
    A('')
    A('## 0. Определения (per manifest + ADDENDUM-1)')
    A('')
    A('- `e_i` (¢) = `point.cents − truthMidi_i*100`; `paired` = out voiced && truth voiced; F1RT out voiced = `cents!==null && conf>=0.5`.')
    A('- **классы (E1 §0, взаимоисключающие, приоритет сверху вниз):** range (truth f0 <65.04 или >1066.67 Гц; подклассы range-missed/range-octdown/range-octup/range-other), octave-down/up (in-range paired, |e|∈[950,1450]¢), onset/tail (onset_pitch |e|>50 не октава на краю 50 мс; onset_missed — пропуск voiced на краю; inherited — out voiced на truth-unvoiced кадре, окно 2048 сэмплов перекрывает truth-сегмент), other (medium 50<|e|≤200; gross 200<|e|<950; far ≥1450; missed interior; false_clean — false-voiced в чистой тишине), ok (|e|≤50, отдельно ok>25).')
    A('- **E-сетка:** interior `[t0+edge; t1−edge]`, edge 50 мс (SYN-02 — 100 мс); SYN-10/11 — все кадры; SYN-12 — кадры внутри truth-сегментов.')
    A('- **События V3:** строгие серии по последовательным индексам точек (paired, octave-like, один знак) на полной последовательности кейса: n≥2 событие, n≥3 sustained, n≥8 long; `D_cov_ms = ((n−1)*1024+2048)/48000*1000` мс (ADDENDUM-1 §1).')
    A('- **Знаменатели per class:** `tv` = truth-voiced кадры кейса; `pair` = paired-кадры; `tu` = truth-unvoiced кадры. В таблицах ячейка = `num/den/share%`; сопоставление класса знаменателю — по `DEN` (range*/onset_missed/other_missed→tv; octdown/octup/onset_pitch/other_medium,gross,far/ok/ok>25→pair; onset_inherited/other_false_clean→tu).')
    A('- **Цель success_target (общий ориентир, не доказательство фикса):** SYN-07 sub−6 (`segs6`): octave-down E-кадры ≤89 (baseline 178 = 89+89) И sustained octave-down события в segs6 ≤1 (baseline 2; по старту run в segs6).')
    A('- **Правила ухудшения (manifest criteria):** новое sustained octave событие (n≥3) в любом из 12 SYN → регрессия; новое sustained opposite-octave → безусловная; рост кадров класса >1 кадр или рост доли >10% vs baseline → ухудшение; baseline=0: 1 новый кадр — единичное наблюдение, ≥2 — ухудшение; sustained — всегда регрессия. Относительный рост считается по долям со своими знаменателями.')
    A('- **Матрица:** Fixed / Worsened same-class / New opposite-octave / New other-class / Unchanged (1 новый кадр при baseline 0 — «Unchanged (single observation)»).')
    A('- Без значимостей/CI; описательно; per-track/LOTO — к A (не к SYN). Отрицательный результат = FINDING (без подгонки параметров).')
    A('- **Ограничение:** baseline F1RT = 11 PASS / 1 FAIL (SYN-08); offline-S (`syn/out`) — отдельный слой, НЕ пулился; A4 — offline-диагностика без критериев.')
    A('')
    # ---- verdict summary
    A('## 1. Главное (сводка по плечам)')
    A('')
    A('| плечо | слой | override/fixed | SYN-07 sub−6 oct↓ E (цель ≤89 из 178) | sustained sub−6 (цель ≤1 из 2) | target | регрессии vs baseline (правила manifest) | матрица (Fixed/Worsened/NewOpp/NewOther/Unchanged-1obs) |')
    A('|---|---|---|---|---|---|---|---|')
    b_t = comp['baselineTarget']
    A(f"| baseline | F1RT | octMode off, harm1, tol 0.1, dip0 | {b_t['sub6_octaveDownFrames']} | {b_t['sub6_sustainedDown']} | — (ориентир) | — | — |")
    arm_desc = {
        'A1': ('E2/F1RT', 'preferHarmonicOctave:false (harm0; tol 0.1)'),
        'A2': ('E2/F1RT', 'tolerance:0.05 (harm1)'),
        'A3': ('E2/F1RT', 'tolerance:0.07 (harm1)'),
    }
    for arm in ['A1', 'A2', 'A3']:
        t = comp[arm]['syn07Target']
        c = comp[arm]['comparison']
        ms = c['matrixSummary']
        A(f"| {arm} | {arm_desc[arm][0]} | {arm_desc[arm][1]} | {t['sub6_octaveDownFrames']} | {t['sub6_sustainedDown']} | {'ДОСТИГНУТ' if t['targetMet'] else 'НЕ ДОСТИГНУТ'} | {'ДА' if c['hasRegression'] else 'нет'} ({len(c['regressions'])}) | {ms.get('Fixed',0)}/{ms.get('Worsened same-class',0)}/{ms.get('New opposite-octave',0)}/{ms.get('New other-class',0)}/{ms.get('Unchanged (single observation: 1 new frame)',0)} |")
    A('| A4 | offline deepest-min (отдельно, без критериев) | prefHarm false, tolerance:0 | 178 (описательно) | 2 (описательно) | — (критерии НЕ применяются) | — | — |')
    e7_desc = {'B1': 'raw (no stabilizeFrames)', 'B2': 'product stabilizeFrames (median-5 ±2, gap-fill, snap) — КОНТРОЛЬ', 'B3': 'median-3 (±1) / gap-fill OFF / snap OFF', 'B4': 'median-3 + gap-fill', 'B5': 'median-3 + snap', 'B6': 'median-3 + gap-fill + snap'}
    for arm in ['B1', 'B2', 'B3', 'B4', 'B5', 'B6']:
        t = comp[arm]['syn07Target']; c = comp[arm]['comparison']; ms = c['matrixSummary']
        A(f"| {arm} | E7/Node pure-tail | {e7_desc[arm]} | {t['sub6_octaveDownFrames']} | {t['sub6_sustainedDown']} | {'ДОСТИГНУТ' if t['targetMet'] else 'НЕ ДОСТИГНУТ'} | {'ДА' if c['hasRegression'] else 'нет'} ({len(c['regressions'])}) | {ms.get('Fixed',0)}/{ms.get('Worsened same-class',0)}/{ms.get('New opposite-octave',0)}/{ms.get('New other-class',0)}/{ms.get('Unchanged (single observation: 1 new frame)',0)} |")
    A('')
    A('**Вердикт:** target SYN-07 sub−6 (≤89 oct-down E-кадров / ≤1 sustained) **НЕ достигнут ни одним плечом** (все A1–A3 и B1–B6 дают 178/2; A4 — offline, критерии не применяются). **FINDING** (отрицательный результат); параметр/плечо не подбирались; на A (E3/E5) без сигнала не идём — решение за OWNER.')
    A('')
    A('**Кратко о матрице:** A1 — 0 изменений vs baseline (12/12 контуров байт-идентичны); A2 — регрессия: SYN-07 sub−12 сломан (178 oct↓ в sub12, 2 новых sustained) + SYN-09 деградация (`other_medium`, `other_gross`, `ok`, новые oct↓ кадры, новое sustained); A3 — регрессия: SYN-09 (`other_medium`, `other_gross`, `ok`, 2 новых oct↓ кадра); B1/B3/B4 — идентичны между собой по контурам (в пределах матрицы): различия vs baseline на SYN-06/07/09 (в т.ч. new 2 oct↑ frames SYN-06, new 4 oct↓ кадров SYN-09, new other_far 2 SYN-09), SYN-07 oct↓ −1 кадр (187→186, sub6 без изменений); B2 = baseline (контроль, 12/12 byte-identical); B5/B6 — как B3, но snap убирает часть отличий SYN-09 (1 new oct↓ кадр = single observation, new other_far 1 = single observation).')
    A('')
    A('> **Критично (ADDENDUM-1 §2):** совпадение общего target по SYN-07/E7 не является доказательством причины/исправления. E2 — сигнал настроек детектора; E7 — эффект стабилизации; SYN-08 — отдельный onset/inherited результат; атрибуция ветки — только E3 (не запускалась).')
    A('')

    def events_table(arm):
        L2 = ['| кейс | runs n≥2 | sustained n≥3 | long n≥8 | up≥3 | down≥3 | события n≥2 (start idx, tStart s, n, dir, D_cov ms) |', '|---|---:|---:|---:|---:|---:|---|']
        for c in CASES:
            e = cs[arm][c]['events']
            lst = ', '.join(f"{r['start']}@{r['tStart']}:{r['dir'][0]}{r['n']}({r['DcovMs']})" for r in e['list_ge2'])
            L2.append(f"| {c} | {e['n_ge2']} | {e['sustained_ge3']} | {e['long_ge8']} | {e['up_ge3']} | {e['down_ge3']} | {lst or '—'} |")
        return '\n'.join(L2)

    def matrix_block(arm):
        c = comp[arm]['comparison']
        L2 = [f"**матрица {arm}** — `hasRegression={c['hasRegression']}`; summary: " + json.dumps(c['matrixSummary'], ensure_ascii=False)]
        if c['matrixEntries']:
            L2.append('')
            L2.append('| кейс | класс | категория | base | arm | основание |')
            L2.append('|---|---|---|---:|---:|---|')
            for e in c['matrixEntries']:
                reason = e.get('reason') or (json.dumps(e.get('run'), ensure_ascii=False) if e.get('run') else (json.dumps(e.get('runs'), ensure_ascii=False) if e.get('runs') else ''))
                L2.append(f"| {e.get('case','')} | {e.get('class','')} | {e['category']} | {e.get('base','')} | {e.get('arm','')} | {reason} |")
        return '\n'.join(L2)

    def sustained_diff(arm):
        pc = comp[arm]['comparison']['perCase']
        out = []
        for c in CASES:
            d = pc[c]['sustainedEvents']
            if (d['arm_down_ge3'], d['arm_up_ge3']) != (d['base_down_ge3'], d['base_up_ge3']) or d['new_sustained_any']:
                out.append(f"{c}: down {d['base_down_ge3']}→{d['arm_down_ge3']}, up {d['base_up_ge3']}→{d['arm_up_ge3']}, new sustained={d['new_sustained_any']} {d['new_sustained_down']}+{d['new_sustained_up']}")
        return '; '.join(out) if out else 'новых sustained-событий нет'

    # ---- E2 section
    A('## 2. E2 · сигнал по настройкам детектора (F1RT-слой: A1 / A2 / A3)')
    A('')
    A('**Единое для E2:** свежий browser-процесс на плечо, свежий browser context (чистый module realm) на кейс; порядок вызова: `clearF1Source()/clearVocalsFramesCache()/clearDecodedCache()` → fetch WAV (+SHA=manifest) → `analyzeVocalsFrames(blob, reqOpts)` (RAW, до `ensureF1Source`) → `ensureF1Source({url,trackId,generation:1,opts:reqOpts})`; opts через `ensureF1Source` (внутри: `{octMode:\'off\', ...opts, octaveDipLift:false}`); `chunkSec:0.25` фиксирован; вариант Y; `F1_ALGORITHM_VERSION=f1-v2-2026-12-11-ab`. Асcерты (12/12 на каждое плечо): `overrideApplied` 12/12 (A1 optionsKey[4]=`harm0`, A2/A3 optionsKey[11]=`0.05`/`0.07`), `optionsKeyMatchesEffective` 12/12, opts[3]=`off`, opts[20]=`dip0`, `stabilizeHits==1` (CDP breakpoint в served `stabilizeFrames`, pause function `stabilizeFrames`) 12/12, `wavShaOk` 12/12, `locationSearch==\'\'` 12/12, identity 48000/1024/2048 gen1, `variant==\'Y\'` 12/12; `assertFailures=0`.')
    A('')
    for arm in ['A1', 'A2', 'A3']:
        t = comp[arm]['syn07Target']
        A(f"### 2.{arm} · {arm} ({arm_desc[arm][1]})")
        A('')
        A(f"**target SYN-07 sub−6:** oct-down E-кадры = **{t['sub6_octaveDownFrames']}** (цель ≤89 из 178) → {'OK' if t['frames_le_89'] else 'НЕТ'}; sustained sub−6 = **{t['sub6_sustainedDown']}** (цель ≤1 из 2) → {'OK' if t['sustained_le_1'] else 'НЕТ'}; **target {'ДОСТИГНУТ' if t['targetMet'] else 'НЕ ДОСТИГНУТ'}**.")
        A(f"SYN-07 контекст: sub−12 octave-like = {t['sub12']['octaveLikeCount']} (octdown {t['sub12']['octaveDown']}), sub−12 sustained down = {t['sub12_sustainedDown']}; full-sequence sustained down = {t['full_sustained_down']}; sub6 octave-like = {t['sub6_octaveLikeFrames']} (octdown {t['sub6_octaveDownFrames']}); sub12 n={t['sub12']['n']}, paired={t['sub12']['paired']}, maxAbs={t['sub12']['maxAbsCents']}¢.")
        A('')
        A('**per-case per-class (num/den/share%)** — см. Приложение A (A.0/A.A1–A.A3); **per-case события V3 (полная последовательность):**')
        A('')
        A(events_table(arm))
        A('')
        A(f"**Сравнение с baseline:** {matrix_block(arm)}")
        A('')
        A(f"**sustained-события (изменения):** {sustained_diff(arm)}")
        A('')
        A(f"**Регрессия?** {'ДА' if comp[arm]['comparison']['hasRegression'] else 'нет'}.")
        A('')
    # ---- A4
    a4 = R['a4_descriptive']
    A('## 3. A4 · offline «глубочайший» (отдельный диагностический материал, БЕЗ критериев/порогов)')
    A('')
    A('**Интерпретация (тех.заметка, до просмотра результата не использовалась):** `analyzeVocalsFrames(blobUrl, {chunkSec:0.25, preferHarmonicOctave:false, tolerance:0})` — `tolerance:0` + `preferHarmonicOctave:false` → «глубочайший» локальный минимум CMND (порог `depthMin+0`, tie→раньше); **только raw rows**, без `stabilizeFrames`, без контура/сегментов; optsKey `...|harm0|...|0|...|dip0`. Это НЕ F1RT-плечо: критерии success_target/worsening/матрица к A4 НЕ применяются; значения приведены только как диагностический материал. Асcерты A4 (12/12): optsKey `harm0`, опция tolerance=`0`, opts[3]=`off`, opts[20]=`dip0`, wavSha OK, `framesLenEqTruth` OK, `locationSearch==\'\'`; `allPassed=true`.')
    A('')
    A('**A4 · описательная per-case таблица классов (raw rows, `midi*100` как cents; та же классификация E1; БЕЗ вердиктов):**')
    A('')
    L.append(perclass_table(a4['cases']))
    A('')
    A(f"**SYN-07 (A4, описательно):** sub−6 octave-down E-кадров = {a4['syn07Sub6InfoOnly']['sub6']['octaveDown']}, octave-like = {a4['syn07Sub6InfoOnly']['sub6']['octaveLikeCount']}, sustained down в segs6 = {a4['syn07Sub6InfoOnly']['sustainedDown']} (baseline F1RT: 178/178/2). Числа совпадают по величине с «деградировавшим» поведением tolerance-плеч и НЕ являются вердиктом; причина — вне этого отчёта (E3 не запускалась).")
    A('')
    # ---- E7
    A('## 4. E7 · эффект стабилизации (Node pure-tail, одни и те же raw-кадры baseline runId `20261216b`)')
    A('')
    A('**Дизайн E7:** вход — канонические baseline `f1rt/out/SYN-xx/raw-frames.json` (runId `20261216b`), SHA каждого файла сверен с `f1rt/out/r1-run.json cases[].sha256[\'raw-frames.json\']` (`rawRunsMatch=true` 12/12 во всех B1–B6). Хвост на арму (как R0): `rows\' → f1RowsToFrames(rows\',48000) → buildContour(frames, variantContourParams(f1Params(48000,1024),\'Y\'))`. Свежий процесс на арму (`vitest` env `E7E7_ARMS`), на каждый SYN — чистая stateless-реинтерпретация raw-файла (свежий parse → свежие массивы; pure-функции; caches/состояние не сохраняются). Армы: B1 raw; B2 `stabilizeFrames(rows,{octaveDipLift:false})` (продуктовый, **контроль**); B3 median-3 (±1, окно `[i−1,i,i+1]`, применяется когда в окне 3 voiced, медиана по snapshot исходных `midi`; иначе без изменений); B4 B3 + gap-fill (≤2, before===after, код продукта); B5 B3 + midiF snap ±6 st (код продукта); B6 B3 + gap-fill + snap. **Контроль B2:** 12/12 `f1-frames.json` и `f1-contour.json` байт-в-байт совпали с baseline `f1rt/out/SYN-xx` (и SHA) — `b2ControlAll12=true`. Фиксировано: octMode off, octaveDipLift false, variant Y, chunkSec 0.25, hop 1024, frame 2048, sr 48000.')
    A('')
    A('**E7 target SYN-07 sub−6 (печатается как общий ориентир; НЕ читать как «стабилизация исправлена»):**')
    A('')
    A('| плечо | oct↓ E sub−6 | sustained sub−6 | target | full sustained down | sub−12 octave-like |')
    A('|---|---:|---:|---|---:|---:|')
    for arm in ['B1', 'B2', 'B3', 'B4', 'B5', 'B6']:
        t = comp[arm]['syn07Target']
        A(f"| {arm} | {t['sub6_octaveDownFrames']} | {t['sub6_sustainedDown']} | {'ДОСТИГНУТ' if t['targetMet'] else 'НЕ ДОСТИГНУТ'} | {t['full_sustained_down']} | {t['sub12']['octaveLikeCount']} |")
    A('')
    for arm in ['B1', 'B2', 'B3', 'B4', 'B5', 'B6']:
        A(f"### 4.{arm} · {arm} — {e7_desc[arm]}")
        A('')
        A('per-case события V3:')
        A('')
        A(events_table(arm))
        A('')
        A(matrix_block(arm))
        A('')
        A(f"sustained-события (изменения): {sustained_diff(arm)}")
        A('')
    # ---- SYN-08
    A('## 5. SYN-08 · отдельный onset/inherited результат (НЕ смешивается с octave-классом)')
    A('')
    A('SYN-08 — единственный FAIL baseline (first-voiced 5-й повтор 26.26¢ >25). Ниже — отдельно invited inherited frames (truth-unvoiced кадры, out voiced; окно 2048 сэмплов перекрывает truth-сегмент) и first-voiced после тишины (первый voiced кадр после `t0` каждого повтора; e = out−truth на первом voiced; порог 25¢).')
    A('')
    A('| плечо | inherited count / truthUnvoiced | share % | индексы (t, с) | leading / inter_tone | first-voiced повторы, ¢ | allOk≤25 | failed |')
    A('|---|---:|---:|---|---|---|---|---|')
    b8 = base['SYN-08']['syn08']
    def row8(label, s8):
        inh = s8['inherited']; fv = s8['firstVoiced']
        idxs = ', '.join(f"{i} ({t})" for i, t in zip(inh['indices'], inh['times'])) or '—'
        br = inh['breakdown']
        vals = ', '.join(f"{v}" for v in fv['valuesCents'])
        return f"| {label} | {inh['count']}/{inh['denominator_truthUnvoiced']} | {inh['sharePct']} | {idxs} | {br['leading']['count']}/{br['leading']['den']} / {br['inter_tone']['count']}/{br['inter_tone']['den']} | [{vals}] | {'да' if fv['allOkLe25'] else 'НЕТ'} | {fv['failedRepeats'] or '—'} |"
    A(row8('baseline', b8))
    for arm in ['A1', 'A2', 'A3', 'B1', 'B2', 'B3', 'B4', 'B5', 'B6']:
        A(row8(arm, cs[arm]['SYN-08']['syn08']))
    A('')
    A('**Наблюдение:** inherited и first-voiced не изменились ни в одном плече (2/117, индексы 140 (t=3.008) и 210 (t=4.5013); first-voiced [7.36, 13.74, 6.26, 11.91, 26.26], 5-й повтор >25 → FAIL сохраняется). Эти данные — отдельный результат, не заменяют основной target и не смешиваются с octave-классом.')
    A('')
    # ---- Tech notes
    A('## 6. Технические заметки и проверки')
    A('')
    A('- **overrideApplied 12/12** на A1/A2/A3; effective optionsKey = ожидаемому raw-key (`optionsKeyMatchesEffective` 12/12, `optionsKeyMatchesRaw` 12/12): A1 → `48000|2048|1024|off|harm0|...|0.1|...|dip0|spk0`; A2 → `...|harm1|...|0.05|...`; A3 → `...|harm1|...|0.07|...`. `octMode` остался `off` (spread не перебил), `octaveDipLift` dip0; `chunkSec` не в optsKey.')
    A('- **A4 optsKey:** `48000|2048|1024|off|harm0|res0|off|dbg0|0.15|0.012|0.8|0|0.1|70|2|4|0.07|oct0|sub0|leg0|dip0|spk0`; запрошено `{chunkSec:0.25, preferHarmonicOctave:false, tolerance:0}`; optsKeyTolerance0=12/12, harm0=12/12.')
    A('- **stabilizeHits==1** (CDP `Debugger.setBreakpointByUrl` в served `upcoming-notes.ts`, строка `frames.map` в теле `stabilizeFrames`; pause `functionName==stabilizeFrames`) — 12/12 на каждое F1RT-плечо; `readyEvents==0` (init-скрипт на `belive:track-urls-ready`), `locationSearch==\'\'` (dev-флаги `?octmode`/`?variant` не использовались; urlFlags.octmode=null, variant=null).')
    A('- **served vs source SHA:** `servedEqualSource=0/13` — served-модули отдаются Vite-транспиллированными (TS→JS), поэтому SHA served ≠ SHA source по определению; в `run-*.json` сохранены и `sourceShas` (файлы репо), и `servedShas` (то, что реально исполнял браузер). Baseline-проверка — `F1_ALGORITHM_VERSION=f1-v2-2026-12-11-ab`, `variant=Y`.')
    A('- **F1_ALGORITHM_VERSION** во всех 48 call-meta = `f1-v2-2026-12-11-ab`; **variant** = `Y`; identity: 48000/1024/2048/generation 1; URL search пуст; `wavShaOk` 12/12 (SHA WAV сверен с `syn/manifest.json`).')
    A('- **Сырьё/агрегаты:** JSON результатов содержит per-case/per-class `num/den/sharePct/denName` для baseline и всех 9 плеч (A1–A3, B1–B6), события V3 (runs n≥2/n≥3/n≥8 + списки n≥2 с D_cov), `syn07` детали (sub6/sub12, sustained-раны), `syn08` (inherited breakdown + first-voiced транзиенты по каждому повтору), `a4_descriptive`, SHAs скриптов; полные SHA сырых контуров — в `cases[arm][cid].contourSha256` и `call-meta.json`.')
    A('- **STATUS:** E2 — 48/48 процессов-кейсов (3 F1RT-плеча ×12 + A4 ×12), `assertFailures=0`; E7 — 6 плеч ×12 = 72 `call-meta.json`, все 6 vitest exit 0, B2-контроль 12/12, rawRunsMatch 12/12.')
    A('- **Матрица «hasRegression»:** A1 — нет (контуры 12/12 байт-идентичны baseline — изменение опции harm0 на SYN-наборе не дало эффекта); A2 — ДА (SYN-07 sub−12 сломан: +178 oct↓, 2 новых sustained down; SYN-09: oct↓ 5 (новые), other_medium 63→89, other_gross 2→6, ok 355→361, ok>25 52→57, 1 новое sustained oct down); A3 — ДА (SYN-09: oct↓ 2 новых, other_medium 63→69, other_gross 2→3, ok 355→357, ok>25 52→54); B1/B3/B4 — ДА (SYN-06 new 2 oct↑, SYN-09 new 4 oct↓ + new other_far 2, SYN-07 oct↓ −1 кадр); B2 — нет (контроль = baseline); B5/B6 — ДА (SYN-06 new 2 oct↑; SYN-09 oct↓ 1 = single observation, other_far 1 = single observation; SYN-07 oct↓ −1).')
    A('- **Что НЕ доказывает отчёт:** причинность/ветку (атрибуция — E3, не запускалась); перенос на A-корпус/held-out (SYN ≠ A; 5 held-out треков не трогались); «исправление» по совпадению общего target; значимость/CI (описательно); отсутствие иных эффектов вне SYN (только 12 SYN). Диагностика ≠ внедрение: production default, `F1_ALGORITHM_VERSION`, golden #1, rev 3.4, §4 пороги не менялись; любая реализация — только через отдельный OWNER GO + регресс-гейт.')
    A('- **Не трогалось:** `src/` (porcelain 82 до/после), golden #1, rev 3.4, §4, `F1_ALGORITHM_VERSION`, дефолты; коммитов нет; в буфер/Downloads/CEO-пакет не клалось.')
    A('')
    A('## Приложение A · per-case per-class `num/den/share%` (все 17 классов; baseline + A1–A3 + B1–B6)')
    A('')
    A('Формат ячейки: `num/den/share%`; знаменатель класса — см. §0 (`tv` truth-voiced, `pair` paired, `tu` truth-unvoiced). Для каждого кейса 12 SYN; 12-SYN сумма НЕ заменяет per-case таблицы. Полные per-segment/events детали — в JSON (`e2e7-result-20261217a.json`) и `call-meta.json`.')
    A('')
    A('### A.0 · baseline (F1RT, runId 20261216b)')
    A('')
    A(perclass_table(base))
    A('')
    for arm in ['A1', 'A2', 'A3']:
        A(f'### A.{arm} · {arm}')
        A('')
        A(perclass_table(cs[arm]))
        A('')
    for arm in ['B1', 'B2', 'B3', 'B4', 'B5', 'B6']:
        A(f'### A.{arm} · {arm}')
        A('')
        A(perclass_table(cs[arm]))
        A('')
    A('## Приложение B · SHA артефактов и TREE')
    A('')
    A(f'- TREE: `pitch-solutions-2026-12-10` · HEAD `c83c4ee` (`c83c4eebbb95af31ad7d1206c4ada35c02be5ce9`) · dirty 465 · src porcelain 82 (все прогоны: tree before == after).')
    A(f'- JSON: `e2e7/out/e2e7-result-20261217a.json` SHA-256 `{res_sha}`')
    A(f'- scripts: e2_capture.mjs `{e2_sha}`; e7_arms.test.ts `{e7_sha}`; e2e7_analyze.py `{an_sha}`; vitest.config.ts `{vit_sha}`; make_report.py `{mk_sha}`')
    A(f'- manifest `{manifest_sha}`; ADDENDUM-1 `{add_sha}`')
    A(f'- этот отчёт: SHA считать после записи (`team-m/reports/research-detector-2026-12-17/E2-SYN-E7-REPORT-2026-12-17.md`).')
    A('')
    with open(REPORT, 'w', encoding='utf-8') as f:
        f.write('\n'.join(L) + '\n')
    print('WROTE', REPORT, os.path.getsize(REPORT), 'sha', sha(REPORT))


if __name__ == '__main__':
    main()
