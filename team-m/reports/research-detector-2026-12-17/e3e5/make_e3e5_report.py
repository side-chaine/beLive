#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import json, os, hashlib
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.normpath(os.path.join(HERE, '..', '..', '..', '..'))
RES = os.path.join(HERE, 'out', 'e3e5-result-20261217a.json')
OUTMD = os.path.join(ROOT, 'team-m/reports/research-detector-2026-12-17/E3-E5-REPORT-2026-12-17.md')
def sha(p):
    h = hashlib.sha256(); h.update(open(p, 'rb').read()); return h.hexdigest()
R = json.load(open(RES, encoding='utf-8'))
W = R['windows']; S = R['summary']; E3 = S['e3']; E5 = S['e5']
L = []; A = L.append
A('# 006 · E3/E5 · ОТЧЁТ: АТРИБУЦИЯ ВЕТВИ ДЕТЕКТОРА (E3) + СРЕЗ A-АУДИО / ВОСПРОИЗВИМОСТЬ (E5) · 2026-12-17')
A('')
A('**От:** 006 (Диагност, WSL/Linux) · **Кому:** 007 → OWNER/CEO')
A('**Основание:** pre-reg `E3-E5-PREREG-2026-12-17.md` SHA `58e9f5c5683dcc3859df0a62d9f37cc42e02b07b20e3ed739017d5451c3ad5ef` / `.json` SHA `08a3b2fe00c85107d5b28e0a62614c13ee597ff2d7581e6510b567bddc237909`; OWNER ОК 17.12 ~16:12 (список 15 окон, pad ±5.0 с, допуск ±0.5 с, критерий E3 ≥60%, E5-статусы/предикаты); запуск строго по pre-reg, без новых параметров/плеч post-hoc.')
A('**Режим:** READ-ONLY диагностика; `src/` не тронут (porcelain 82); дефолты/`F1_ALGORITHM_VERSION` (`f1-v2-2026-12-11-ab`)/golden #1/rev 3.4/§4 не менялись; A-артефакты не менялись; всё новое — в `team-m/reports/research-detector-2026-12-17/e3e5/` + мост/board; в буфер/Downloads/CEO-пакет не клалось.')
A('**RUN-ID:** `20261217a` · **TREE-ID:** ветка `pitch-solutions-2026-12-10` · HEAD `c83c4ee` (`c83c4eebbb95af31ad7d1206c4ada35c02be5ce9`) · dirty 465 · src porcelain 82 (before == after всех прогонов).')
A(f'**JSON результатов:** `team-m/reports/research-detector-2026-12-17/e3e5/out/e3e5-result-20261217a.json` SHA-256 `{sha(RES)}`')
A(f'**Скрипты (SHA-256):** `e3e5_slice.py` `{sha(os.path.join(HERE,"e3e5_slice.py"))}` · `e3_runner.mjs` `{sha(os.path.join(HERE,"e3_runner.mjs"))}` · `e3e5_analyze.py` `{sha(os.path.join(HERE,"e3e5_analyze.py"))}` · `make_e3e5_report.py` `{sha(os.path.join(HERE,"make_e3e5_report.py"))}` · `run-e3-20261217a.json` `{sha(os.path.join(HERE,"out","run-e3-20261217a.json"))}`')
A('**Этот MD:** SHA-256 считается после записи (в докладе 007 / мосту).')
A('')
A('## 0. Что сделано (строго по pre-reg)')
A('')
A('- **E5-срезы:** ffmpeg из mp3 трека (SHA mp3 сверен с реестром, 15/15 ok; `slice-meta.json`), 48 kHz mono float32le (wav + raw .f32); **pad ±5.0 с** вокруг `time_start_s` (`sliceStart=max(0,t0−5.0)`, `sliceDur=10.0` во всех 15; `-ss` после `-i`, decode-accurate); исходники read-only. 467 кадров на срез (frame 2048 / hop 1024).')
A('- **Прогон E3/E5:** свежий browser-процесс и свежий context на каждое окно (15); `analyzeVocalsFrames(blob,{chunkSec:0.25,octMode:\'off\',octaveDipLift:false})` (raw rows) + прямой `detectFrameMidi(...,{octDebug:true})` на тех же PCM-кадрах (паритет raw↔detect: **15/15 окон, 0 расхождений** по midi/midiF/rms/depth/amb/octFlag/timeSec; `tauPick` присутствует у voiced-кадров = picked.tau; `octFlag` off=0 во всех кадрах, [0]); диагностические пробники `preferHarmonicOctave:false` (P_harm) и `tolerance:0` (P_tol0) на тех же кадрах (только атрибуция ветки, не плечи); `stabilizeFrames(rows,{octaveDipLift:false})` и контур Y (`f1RowsToFrames`+`buildContour`) — тот же продуктовый код. `optionsKey` у всех = `48000|2048|1024|off|harm1|res0|off|dbg0|0.15|0.012|0.8|0.1|0.1|70|2|4|0.07|oct0|sub0|leg0|dip0|spk0` (для tauPick-вызова — `dbg1`); URL search пуст (`?octmode`/`?variant` не использовались); `F1_ALGORITHM_VERSION=f1-v2-2026-12-11-ab`; variant `Y`; UA записан в каждом `call-meta`.')
A('- **MIDI-эталон (SMF stdlib-парсер, Format 1, 2 трека, division 480, tempo 500000):** мелодия — track index 1: FTI 287 нот, ITE 361, BTH 388; SHA MIDI сверены с реестром (ok); нота активна `[start,end)`; при >1 активной — длиннейшая/tie выше (multi-кадров в окнах 0). Ноты короткие (~0.1–0.4 с), есть разрывы → **покрытие эталоном в окне ±0.5 с** указано колонкой `refAct` (ограничение, §4). `full_prog=absent` (полного A-прогона нет — не сравнивали).')
A('- **Проверки:** `tree before==after`; `parityMismatch=0`; `run-e3-20261217a.json` (`cases=15, errors=0, parityAllZero=true, assertFailures=[]`) SHA `' + sha(os.path.join(HERE,'out','run-e3-20261217a.json')) + '`.')
A('')
A('## 1. Итог (сводка)')
A('')
A(f"- **E3 (атрибуция ветви):** однозначная ветвь — **{E3['unambiguous']} из {E3['n']} окон = {E3['pct']}%**; критерий **≥60% (≥9/15) НЕ ВЫПОЛНЕН** → **FINDING**. Окна без однозначной ветви (AMBIGUOUS, 7): {', '.join(E3['ambiguousWindowList'])}. Распределение ветвей: {json.dumps(E3['branchesAll'], ensure_ascii=False)}. Однозначные: {', '.join(E3['unambiguousWindowList'])}.")
A(f"- **E5 (воспроизводимость среза):** **reproduced {E5['statusCounts'].get('reproduced',0)} / partial {E5['statusCounts'].get('partial',0)} / not_reproduced {E5['statusCounts'].get('not_reproduced',0)}** из {E5['n']}; по трекам: FTI {json.dumps(E5['byTrack']['FTI'], ensure_ascii=False)}, ITE {json.dumps(E5['byTrack']['ITE'], ensure_ascii=False)}, BTH {json.dumps(E5['byTrack']['BTH'], ensure_ascii=False)}; по направлениям: up {json.dumps(E5['byDirection']['up'], ensure_ascii=False)}, down {json.dumps(E5['byDirection']['down'], ensure_ascii=False)}, na {json.dumps(E5['byDirection']['na'], ensure_ascii=False)}.")
A('- **Коротко:** целевой октавный сигнал в ±0.5 с воспроизведён на 9/15 окнах, 6 — partial (событие/предикат в срезе есть, но вне ±0.5 с, либо в окне — иной тип отклонения/мало покрытия MIDI); not_reproduced = 0. E3-атрибуция на половине окон неоднозначна (главная причина — оба пробника меняют результат: `ambiguous_probes_both`, §4).')
A('')
A('## 2. E3 · атрибуция ветви (per-case таблица 15 окон)')
A('')
A('Ветка окна = доминирующая категория аномальных кадров в `[t0−0.5; t0+0.5]` с долей ≥50% event-кадров (и event-кадров ≥1); `fundamental_ok` — event-кадров нет; иначе `AMBIGUOUS`. Приоритет категорий — по фактическим полям/τ (pre-reg §2.2): range_edge → depth_conf_fail → missed → onset_tail → P_harm/P_tol0; `ambiguous_probes_both` — оба пробника меняют результат; `octave_2tau_other` — ни один; `other_or_ambiguous` — прочее.')
A('')
A('| ADJ | трек | t0, с | dir | class | refAct в окне | event-кадров | ветки event-кадров | ветка окна | доля | однозн. |')
A('|---|---|---:|---|---|---|---:|---|---|---:|---|')
for a, w in W.items():
    e3 = w['e3']; pr = e3['primary']
    cnt = ', '.join(f'{k}:{v}' for k, v in sorted(e3['branchCounts'].items(), key=lambda kv: -kv[1])) or '—'
    A(f"| {a} | {w['track_code']} | {w['time_start_s']} | {w['direction']} | {w['window_class']} | {pr['refActive']}/{pr['n']} ({round(100*pr['refActive']/pr['n'],1)}%) | {e3['eventFrames']} | {cnt} | `{e3['windowBranch']}` | {e3['dominantShare'] if e3['dominantShare'] is not None else '—'} | {'да' if e3['unambiguous'] else '**НЕТ**'} |")
A('')
A('**Распределение ветвей (15):** ' + ', '.join(f'`{k}` {v}' for k, v in sorted(E3['branchesAll'].items(), key=lambda kv: -kv[1])) + '.')
A('')
A('| срез | окон | однозначных | ветви |')
A('|---|---:|---:|---|')
for k in ['FTI', 'ITE', 'BTH']:
    t = E3['byTrack'][k]
    A(f"| трек {k} | {t['n']} | {t['unambiguous']} ({round(100*t['unambiguous']/t['n'],1)}%) | {', '.join(f'{kk}:{vv}' for kk,vv in sorted(t['branches'].items(), key=lambda kv:-kv[1]))} |")
for k in ['up', 'down', 'na']:
    t = E3['byDirection'][k]
    A(f"| направление {k} | {t['n']} | {t['unambiguous']} ({round(100*t['unambiguous']/t['n'],1)}%) | {', '.join(f'{kk}:{vv}' for kk,vv in sorted(t['branches'].items(), key=lambda kv:-kv[1]))} |")
A('')
A('**Per-track / LOTO (описательно; без значимостей/CI):**')
A('')
A('| LOTO (исключён трек) | окон | однозначных | % | ветви |')
A('|---|---:|---:|---:|---|')
for k, v in E3['loto'].items():
    A(f"| {k} | {v['n']} | {v['unambiguous']} | {v['pct']} | {', '.join(f'{kk}:{vv}' for kk,vv in sorted(v['branches'].items(), key=lambda kv:-kv[1]))} |")
A('')
A('**E3-вывод:** критерий ≥60% НЕ достигнут (8/15 = 53.33%) → **FINDING**. Однозначно отнесены: `fundamental_ok` 4 (ADJ-38, 55, 75, 76 — в ±0.5 с нет event-кадров), `octave_down_prefer_harmonic` 2 (ADJ-33, ADJ-92), `onset_tail` 2 (ADJ-28, ADJ-93). В 7 окнах (ADJ-26, 27, 29, 11, 59, 71, 80) — `AMBIGUOUS`: конкурируют категории/`ambiguous_probes_both`; пороги/категории post-hoc не менялись.')
A('')
A('## 3. E5 · срез и воспроизводимость (per-case таблица 15 окон)')
A('')
A('Ожидание: для octave-окон — `O_dir` (≥1 кадр paired `|e|∈[950,1450]` со знаком `up`/`down` в `[t0−0.5;t0+0.5]`); для na — предикаты из pre-reg §2.4 (`D`/`M`/`octave`/`OK`). `match` — ближайшее удовлетворяющее событие в срезе (±5 с): Δt старта от `t0`, n, kind, median E, inWindow — пересекает ли ±0.5 с. Статус: `reproduced` — предикат в ±0.5 с; `partial` — событие/предикат в срезе вне ±0.5 с, ИЛИ в ±0.5 с иной знак/тип; `not_reproduced` — предиката в срезе нет. `raw` — число E3 event-кадров в ±0.5 с; contour/stab — сумма oct↓+oct↑+missed+gross+far в ±0.5 с (справочно).')
A('')
A('| ADJ | трек | t0, с | dir | ожидание | статус | match (Δt · n · kind · medianE ¢ · inWindow) | refAct в окне | raw в ±0.5с | contour (oct↓/↑+missed+gross/far) | stab (oct↓/↑+missed+gross/far) |')
A('|---|---|---:|---|---|---|---|---:|---:|---|---|')
for a, w in W.items():
    e3 = w['e3']; e5 = w['e5']; pr = e3['primary']; col = w['columns']
    m = e5.get('match')
    if w['window_class'] == 'octave':
        exp = f"O_{w['direction']}"
    else:
        exp = {'ADJ-33': 'D(≥2)', 'ADJ-38': 'M(≥2)', 'ADJ-55': 'M∨octave', 'ADJ-75': 'M∨octave', 'ADJ-76': 'OK(≥2)', 'ADJ-92': 'M∨octave', 'ADJ-93': 'M∨octave'}.get(a, '—')
    if m:
        mstr = f"Δ={m.get('deltaStart')} · n={m.get('n')} · {m.get('kind')} · med={m.get('medianE')} · inWin={'да' if m.get('inPrimary') else 'нет'}"
    else:
        mstr = '—'
    ci = col['contour']; cs = col['stab']
    ct = f"{ci['octaveDown']}/{ci['octaveUp']} + {ci['missed']} + {ci['gross']+ci['far']}"
    st_ = f"{cs['octaveDown']}/{cs['octaveUp']} + {cs['missed']} + {cs['gross']+cs['far']}"
    A(f"| {a} | {w['track_code']} | {w['time_start_s']} | {w['direction']} | {exp} | **{e5['status']}** | {mstr} | {pr['refActive']}/{pr['n']} | {e3['eventFrames']} | {ct} | {st_} |")
A('')
A('**Сводка E5:** reproduced 9 / partial 6 / not_reproduced 0. По трекам: FTI 2/3/0; ITE 3/2/0; BTH 4/1/0 (reproduced/partial/not). По направлениям: up 2/3/0; down 3/0/0; na 4/3/0.')
A('')
A('- **reproduced (9):** ADJ-26 (up, n=1, Δ +0.205, e≈+1237¢), ADJ-11 (down, 1, +0.205, −1191¢), ADJ-33 (na D2, n=2, −0.20, octave-down ~−1195¢), ADJ-59 (down, n=6, +0.099, −1205¢, D_cov 149 мс), ADJ-71 (up, 1, +0.141, +1224¢), ADJ-76 (na OK2, n=3, +0.291, |e|≤50 — «вот она»), ADJ-92 (na octave-any, 1, −0.029, −1170¢), ADJ-93 (na octave-any, n=8, −0.093, +1275¢), ADJ-80 (down, n=3, +0.44, −1204¢).')
A('- **partial (6):** ADJ-27/28/29 (up; тот же octave-up эпизод в срезе ~166.31–166.37 с, Δ −0.69/−1.69/−3.70 с — вне ±0.5 с; в своих ±0.5 с иной знак/тип — down/missed/октава); ADJ-38 (na M2; refAct 1/47, M2 найден в срезе на Δ +3.62 с); ADJ-55 (na M2|octave; найден на Δ −1.61 с); ADJ-75 (na M2|octave; найден на Δ +1.34 с).')
A('- **not_reproduced:** 0/15.')
A('- **RAW vs CONTOUR vs STABILIZE (отдельные колонки таблицы):** contour-классы в целом повторяют raw (напр. ADJ-26 octUp 3, ADJ-33 octDown 2, ADJ-59 9/6+far, ADJ-93 9↑+2↓+gross), но в ADJ-38/55/75/76 контур без octave-аномалий (raw их тоже нет в ±0.5с); `stabilizeFrames` на срезе убирает octave-аномалии в ADJ-33/71/92/11/27/28/29 (stab 0) и в ADJ-26/59/80/93 оставляет/меняет (5↑; 8↓+5↑+gross; 3↓+gross; 12↑+gross) — колонка справочная (критерий E5 — raw).')
A('')
A('## 4. Findings / ограничения / что не доказано')
A('')
A('1. **E3 FINDING:** критерий ≥60% окон с однозначной ветвью не выполнен — 8/15 (53.33%); 7 окон `AMBIGUOUS`. Главная причина — **оба пробника меняют результат**: `ambiguous_probes_both` (например, 3/4 FTI-up, 8/16 ADJ-59, 1/1 ADJ-11, 3/5 ADJ-80): по коду ветка `preferHarmonicOctave` (:244-247) использует `depthMin + tolerance`, поэтому `tolerance:0` может менять и её условие; пробники не ортогональны — ограничение pre-reg-схемы, не подгонялось. Прочие AMBIGUOUS — доля доминирующей категории <50% (ADJ-26: 2/5 `octave_up_tolerance_first_min` + onset_tail + depth_conf_fail + octave_2tau_other).')
A('2. **E3 — что видно однозначно:** `octave_down_prefer_harmonic` на ADJ-33 (50%) и ADJ-92 (100%) — ветка preferHarmonicOctave подтверждена по коду (P_harm даёт |e|<950); `onset_tail` на ADJ-28 (1 event-кадр на границе) и ADJ-93 (11/12 у границ нот эталона); `fundamental_ok` на ADJ-38/55/75/76 — в ±0.5 с аномальных кадров нет (с оговоркой MIDI-покрытия для ADJ-38/55).')
A('3. **E5 итог:** 9/15 reproduced (down 3/3; up 2/5; na 4/7), 6/15 partial, 0 not_reproduced. **Допуск ±0.5 с критичен:** три окна FTI «You ×3» (ADJ-27/28/29) указывают на одно up-событие ~166.31 с вне их ±0.5 с (Δ −0.7…−3.7 с) — событие в срезе есть, по правилу partial (по центру кадра не считали).')
A('4. **MIDI-эталон — ограничение:** доля кадров окна с активной эталонной нотой: ADJ-38 1/47 (2%), ADJ-55 7/47 (15%), ADJ-33 15/47 (32%), ADJ-26 19/47 (40%), ADJ-27 20/47 (43%), ADJ-29 21/47 (45%) и т.д.; у ADJ-38/55 в ±0.5 с почти нет эталонных нот → e-классификация и E5-предикаты опираются на малую выборку. SMF-файлы короткие с разрывами (SHA сверены) — свойство эталона, не выдумка.')
A('5. **Не доказано / границы:** атрибуция — только по полям кода и объявленным пробникам (не причинный вывод о «правильной» октаве голоса); нет значимостей/CI; нет переноса на другие треки/held-out; SYN/F1RT baseline и offline-S не путались; «полного A-прогона» нет (`full_prog=absent`); это диагностика, не внедрение и не PASS — дефолты/`F1_ALGORITHM_VERSION`/golden #1/rev 3.4/§4 не менялись; новых параметров/плеч после результатов нет; A-артефакты не менялись.')
A('')
A('## 5. Артефакты, SHA, TREE')
A('')
A('- **TREE:** `pitch-solutions-2026-12-10` · HEAD `c83c4eeb` · dirty 465 · src porcelain 82 (after==before; `src/` не тронут).')
A('- **Pre-reg:** `e3e5/E3-E5-PREREG-2026-12-17.md` SHA `58e9f5c5683dcc3859df0a62d9f37cc42e02b07b20e3ed739017d5451c3ad5ef`; `.json` SHA `08a3b2fe00c85107d5b28e0a62614c13ee597ff2d7581e6510b567bddc237909`.')
A(f'- **JSON результатов:** `e3e5/out/e3e5-result-20261217a.json` SHA `{sha(RES)}`.')
A(f'- **Скрипты:** `e3e5_slice.py` `{sha(os.path.join(HERE,"e3e5_slice.py"))}`; `e3_runner.mjs` `{sha(os.path.join(HERE,"e3_runner.mjs"))}`; `e3e5_analyze.py` `{sha(os.path.join(HERE,"e3e5_analyze.py"))}`; `make_e3e5_report.py` `{sha(os.path.join(HERE,"make_e3e5_report.py"))}`.')
A(f'- **Прогон:** `e3e5/out/run-e3-20261217a.json` SHA `{sha(os.path.join(HERE,"out","run-e3-20261217a.json"))}` (`cases=15, errors=0, parityAllZero=true, assertFailures=[]`); 15 `e3/ADJ-xx/{raw-rows.json,direct-frames.json,stab-rows.json,contour.json,frames.ndjson,call-meta.json}`; 15 `slices/ADJ-xx/{slice.wav,slice.f32,slice-meta.json}` (SHA — в slice-meta/call-meta; mp3 SHA сверены 15/15).')
A('- **Копии/доставка:** отчёт+JSON — в outbox 006→007 и `beLive-bridge/board/006/`; запись кейса — `beLive-bridge/DIAGNOSTICS-LOG-2026-12-17.md`; краткий блок — `team-m/SHARED-REGISTRY.md` (атомарно).')
A('')
A('— 006 · 2026-12-17 · E3/E5 диагностика завершена; код/дефолты/пороги/golden #1/rev 3.4 не менялись.')
open(OUTMD, 'w', encoding='utf-8').write('\n'.join(L) + '\n')
print('WROTE', OUTMD, os.path.getsize(OUTMD), 'sha', sha(OUTMD))
