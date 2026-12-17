STAGE3-001-RECONCILE · OCTAVE-QUESTIONS · 2026-12-18
1) МАТРИЦА 002 (У1–У7; read-only, `src/` не тронут)
Термины (PITCH): пара `midiH/midiL` манифеста → `fH`, `fL=fH/2`; **TRUE_HIGH** = истина `fH` (верхний член), **TRUE_LOW** = истина `fL` (нижний). Метки OWNER-proposal — направление ошибки: ERR_DOWN («LOW», контур ниже истины) ⇒ истина fH ⇒ TRUE_HIGH ⇒ `rho1↑, alt≈0`; ERR_UP («HIGH», контур выше истины) ⇒ истина fL ⇒ TRUE_LOW ⇒ `rho2>rho1, alt>2·SE`; REAL_SHIFT — профиль по фактической высоте (S02/S04/S12→TRUE_HIGH; S03-low→TRUE_LOW).
- У1 инверсия — **ПРИНЯТ**: критерий STAGE1 был перевёрнут (S01 LOW→истина 79=fH→alt≈0; S05–S13 HIGH→истина=fL→alt>0; S03→alt>0). Патч: критерий в PITCH-терминах; TRUE_LOW даёт `alt>0` только при нечётных гармониках/период-даблинге, иначе физически тождественен TRUE_HIGH → `abstain`.
- У2 S-NC1==S01 — **ПРИНЯТ**: 62.9 внутри S01 (62.84–63.46). Отдельный NC не нужен: S01 = hard-control (true fH + субгармоника 398; alt>0 = зафиксированный предел, не class-pass), исключён из разделения → LOW=S08 (n=1) → класс не валидируется (FINDING), D0 PASS невозможен по построению.
- У3 T/циклы — **ПРИНЯТ**: T только акустический (ACF/парабола в решётке fH/fL; raw midiF — sensitivity); W зафиксировано = union кадров события − hop с края; общий support M для T и 2T, `M≥8T`, `N_eff≥8` (циклы−2), иначе `insufficient→abstain`; fractional-lag cubic/sinc (linear — sensitivity), alt только с margin.
- У4 blinding/пороги — **ПРИНЯТ**: два манифеста — blind (segment_id, case, t/кадры, fH/fL; без `kind/stratum/proposed/overlap`) для 006, orchestration (kind/страты/NC/метки) у 007/702_1; prediction-скрипт SHA до D0; пороги 0.80/0.60/0.15/0.05 вычеркнуты → sign-предикат `|alt|>2·SE`, `SE=√((1−ρ_max²)/(2·N_eff))`.
- У5 контракт — **ПРИНЯТ**: TS-предикат = зеркало `vj_core` v2 (runs |midi−first|≤1; L≤8, G≤1, C≥3, ctx=median соседей, |prev−next|≤2, |run−ctx|∈[11,13], pc≤1) + parity 1e-4 vs Python; событие = кадры run; серия = независимые run'ы, перекрытий нет по партиции `runs_of` (при совпадении — abstain обоим); single-pass ⇒ двойной сдвиг невозможен; S01 (3 run'а) и S07 (спайки) — отдельные run'ы/abstain; `buildContour` перестроится — принять: «таймкоды не меняются, контур пересчитывается, VJ_contour не ухудшается»; onset-предикат заморозить SHA; граница: кандидаты только из pre-resolver `stabilizedRows`.
- У6 C1 — **ПРИНЯТ**: вектор §4; «54» снято → 0 изменённых кадров вне кандидатов; `VJ_confirmed` — одно значение (≤baseline на маскированных RA-01/RA-03); компаратор `VJ_core` = baseline JSON `a8aec47c…` тем же `vj_metric_v2.py`.
- У7 in-sample — **ПРИНЯТ**: D0 = descriptive FINDING; 25 срезов = регресс, не генерализация (S01–S13 внутри, ~3 окна); held-out закрыт; PASS/PWC только процессу/артефактам. ОТКЛОНЕНО: нет (три само-вычерка 002 подтверждаю).

2) D0-ПРОТОКОЛ (заморозка 007 до запуска)
Вход 006: PCM 48k/2048/1024, rows, blind-манифест (15 строк/13 событий, S06/S10 дедуп), без ref/меток/`kind`; 702_1 — оркестратор, не blind.
Признаки: `rho1=corr(x[t],x[t+T])`, `rho2=corr(x[t],x[t+2T])` на W, T из ACF (cubic/sinc; linear — sensitivity); CMND τ/2τ/τ/2; onset/flux (замороженный предикат); raw/stab rows; sensitivity ±1 кадр, local vs nominal T. Правило `insufficient→abstain`: `max(rho)<0.5` ∨ `N_eff<8` ∨ onset_active.
Предсказание (PITCH, до unblinding): TRUE_HIGH → `rho1` высокая, `|alt|≤2·SE`; TRUE_LOW → `alt>2·SE ∧ rho2>rho1`; S12 → TRUE_HIGH; S01-62.9 → TRUE_HIGH (alt>0 = предел); S06/S07/S08/S10 → abstain-кандидаты.
Критерий: D0-выход = **descriptive FINDING** (класс <3, LOW n=1): таблица, размеры классов, abstain, согласие/противоречие по подтверждённым событиям; при разделении HIGH/REAL_SHIFT — явная ограниченная область (abstain), иначе FAIL разделения; PASS невозможен по построению.
Negative controls: S12 (не bounce), S01-62.9, RA-01/RA-03 не метки без OWNER; страты onset/границы отдельно.

3) КОНТРАКТ RESOLVER
Новый чистый `src/sandbox702/pitchline/octave-event-resolver.ts`; вызов в `ensureF1Source()` после `stabilizeFrames`, до `buildF1Source`; evidence = raw+PCM only; входы не мутировать; индексы полного трека.
Кандидат — TS-предикат `vj_core` на pre-resolver stabilizedRows (parity v2 — проверка, не источник истины); `verdict∈keep|repair-up|repair-down|abstain`; repair = ±12 к `midi`/`midiF` кадров run; серия — независимые run'ы; перекрытие→abstain; single-pass; abstain сохраняет исходное + evidence.
Таймкоды/длительность не менять; `stabilizeFrames`/`detectFrameMidi`/`AnalyzeOptions`/`buildContour` не менять; onset-active/insufficient/конфликт→abstain.
Кэш: bump `F1_ALGORITHM_VERSION` (+ `identity.algorithmVersion` в `ensureF1Source`), версия в `f1SourceKey` и `lastKey`; persistent cache уже версионирован; rollback — 2 строки (`{octaveDipLift:false}` + прежняя версия).
Тесты: синтетика (TRUE_HIGH, TRUE_LOW с нечётными, период-даблинг, both-low→abstain, onset→abstain, n=2→abstain, серия/перекрытие, S01/S07), immutability/determinism, parity v2, cache/rollback; tsc/vitest; перф O(N)+корреляция по кандидатам ≤1–2%.

4) КРИТЕРИИ ПРИЁМКИ (заморозить до freeze)
Primary: `false_repairs(REAL_SHIFT)=0` ∧ `≥1 подтверждённая ошибка реально исправлена` (иначе FAIL/FINDING, не успех) ∧ `0 изменённых кадров вне кандидатов` ∧ `VJ_confirmed≤baseline` (маскированные RA-01/RA-03) ∧ отчёт abstain (события/кадры).
Secondary: `ref_run_overlap` и `VJ_contour` (segments/notes) не ухудшать; new `VJ_core=0`, `VJ_core_minus_ref_run_overlap` — информативно; BTH-9/A-15 не ухудшать; golden#1/rev3.4/§4/A/held-out не тронуты; перф ≤1–2%; rollback 2 строки.
Успех = исправлены подтверждённые ошибки без ложных коррекций/регрессий; провал = ложная коррекция, ухудшение базлайнов, «все цели в abstain». НЕ цель: `VJ_core−overlap=0`, фикс `onset_tail`, генерализация по 13, ref-оптимизация.
Границы: 25 срезов — in-sample регресс; 13 событий (~3 окна) — descriptive; out-of-sample нет (held-out закрыт); расширенный A-корпус — отдельный OWNER GO.

5) Q1–Q6 (сжато)
Q1: evidence≠verdict; валидно на стационарном окне с акустическим T, M≥8T/N_eff≥8, согласием CMND, abstain при неоднозначности/период-даблинге/onset; «alt>0⇒LOW» отвергнуто; критерий в PITCH-терминах; S01 — предел.
Q2: D0 blind descriptive FINDING; blind-манифест без kind; prediction SHA до D0; sign+margin; PASS на 13 невозможен (LOW n=1); без ML/p-value.
Q3: контракт замкнут (§3): TS-предикат v2-parity, событие=run, серия/перекрытие/single-pass, сегментация пересчитывается, onset заморожен, кандидаты pre-resolver stabilized.
Q4: вектор §4; «54» снято; VJ_confirmed — одно значение; компаратор — baseline JSON.
Q5: onset_tail отдельный поток; RA-01/RA-03 не метки без OWNER; S12 контроль; S10/S07/S06/S08 abstain-кандидаты; перекрытие RA-03/S13 — уточнить у OWNER.
Q6: 25 срезов=регресс; operator — только после OWNER-меток, D0-отчёта (FINDING/область), замороженного pre-reg, diff/тестов/перфа/rollback и отдельного OWNER GO; QG не переписывать.

6) ВЕРДИКТ для 009: **PASS WITH CONDITIONS** (001 исправлен по У1–У7; «PASS» — только процессу, не разделению).
C1 OWNER/007: подтвердить 13 строк `77f8f844…` один раз (S01/S08/S02/S03/S04/S10) — до D0-маппинга.
C2 007: переписать буквальную C1 в вектор §4 до freeze; принять D0-выход = descriptive FINDING (PASS невозможен).
C3 702_1→007: blind- и orchestration-манифесты, prediction-скрипт, onset-предикат, resolver-спека, критерии — заморозить SHA до D0.
C4 006: после GO — только blind-вход+prediction SHA, JSON+SHA до unblinding, без ref, `src/` не трогать.
C5 702_1: parity 1e-4, выравнивание, leak-аудит, unblinding только после OWNER, false-correction на REAL_SHIFT/S01, регресс 25 срезов.
C6 OWNER/operator: operator GO — отдельное слово OWNER; golden/rev3.4/§4/A/held-out/QG не трогать; расширенный A-корпус и runtime R0/R1 — отдельный GO.
