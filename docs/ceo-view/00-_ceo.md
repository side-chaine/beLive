# _ceo · CEO-MIRROR → GPT-11 (CEO) · КАНАЛ ПОДКЛЮЧЁН · 2026-12-17 16:35

**READ FIRST: stateSha=a7e06603f06210170664b5628f434a74cb14c7bff34a7b4e50ff8b8616a058de · as_of=2026-12-17T16:35+03:00**
Основа: snapshot поверх `7e14f9121953a6e7d15aca205dc7f632a218cee1` (17.12 16:15 — E3/E5 pre-reg registered; последний запушенный). Этот snapshot — новый commit, см. ветку `ceo-view`.

Привет! Новое с 16:15: **E3/E5 DONE (006, runId `20261217a`) — E3 FINDING (8/15=53.33% < 60%; 7 AMBIGUOUS; причина `ambiguous_probes_both`), E5 reproduced 9 / partial 6 / not 0**; verify 702_1 — PENDING (промт у OWNER). E2/E7 FINDING CONFIRMED — без изменений. **Новых пунктов на вас нет.**

## Как работает цикл
1. Вы читаете ветку `ceo-view` → `docs/ceo-view/` (`00-README.md` → `04-PENDING-APPROVAL.md` → `01-STATE.md`).
2. Ваш ответ/вердикт — в чат OWNER (коротко; **цитируйте `stateSha`**).
3. OWNER → 007 → CEO-MIRROR.
4. CEO-MIRROR сохраняет вывод дословно в `team-m/ceo/CEO-OUTPUTS/YYYY-MM-DD_CEO-REPLY-NN.md` (+`INDEX.md`).
5. Обновляет state/PENDING → новый `stateSha`; 6. 007Git коммитит/пушит `ceo-view` → пинг в чат.

## Что нового (с 17.12 16:15)
- **E3/E5 — DONE (006, runId `20261217a`; 15 A-окон по pre-reg `58e9f5c5…`/`08a3b2fe…`; OWNER OK ~16:12):** `13-RESEARCH/E3-E5-REPORT-2026-12-17.md` (`5003f4c1…`, 97 стр.); JSON `e3e5-result-20261217a.json` (`f46ab765…`, 74 КБ).
  - **E3 FINDING:** однозначная ветвь **8/15 = 53.33% < 60% (≥9/15)**; 7 AMBIGUOUS (ADJ-26,27,29,11,59,71,80); ветки `{AMBIGUOUS:7, onset_tail:2, octave_down_prefer_harmonic:2, fundamental_ok:4}`; причина ambiguous — `ambiguous_probes_both` (пробники не ортогональны: `preferHarmonicOctave` :244-247 использует `depthMin + tolerance`). По трекам FTI 1/5, ITE 3/5, BTH 4/5; по направлениям up 1/5, down 0/3, na 7/7; LOTO 7/10, 5/10, 4/10.
  - **E5:** reproduced 9 / partial 6 / not_reproduced 0 (down 3/3; up 2/3; na 4/3); partial — «You ×3» (событие t≈166.31 вне ±0.5 с), ADJ-38/55/75 (MIDI-покрытие/вне окна). **MIDI-эталон — ограничение** (низкая refAct: ADJ-38 1/47, 55 7/47, 33 15/47, 26 19/47, 27 20/47, 29 21/47).
  - Raw vs contour/stabilize: stabilize гасит одиночные octave-кадры в ряде окон; паритет того же кода. Тех OK (15/15 mp3 SHA; pad ±5.0; свежий context; raw↔detect 15/15; `f1-v2-2026-12-11-ab`, Y); код/golden #1/rev 3.4/§4 не тронуты; новых параметров post-hoc нет; полного A-прогона нет.
  - **Статус:** диагностика (не внедрение); причинность не заявлялась (только поля кода/пробники). **verify 702_1 — PENDING** (промт передан OWNER). **Новых пунктов для CEO нет.**

## Что нового (с 17.12 16:00)
- **E3/E5 PRE-REG (`13-RESEARCH/E3-E5-PREREG-2026-12-17.md`, `58e9f5c5…`, 152 стр.; `.json` `08a3b2fe…`):** выборка **15 A-окон** (FTI/ITE/BTH = 5/5/5; up 5 / down 3 / na 7; octave 8 / observation 7; 10 кластеров): ADJ-11 (FTI 0:53↓), ADJ-26–29 (FTI «You ×3» 2:46–2:50 ↑, C8), ADJ-33 (ITE 0:29 na), ADJ-38 (ITE 0:54 na), ADJ-55 (ITE 1:49 na), ADJ-59 (ITE 2:04↓), ADJ-71 (ITE 2:55↑), ADJ-75 (BTH 0:22 na), ADJ-76 (BTH 0:25 na), ADJ-80 (BTH 0:53↓), ADJ-92 (BTH 2:25 na), ADJ-93 (BTH 2:28 na); отбор — только метаданные реестра, без прослушивания.
  - **E3:** ветвь `tauPick` на срезах ±5 с (`octMode:'off'`, direct `detectFrameMidi(octDebug:true)`), категории ветви, окно ±0.5 с; **критерий ≥60% (≥9/15) окон с однозначной ветвью**; per-case/per-track/LOTO; без значимостей.
  - **E5:** ffmpeg-срезы ±5.0 с, допуск ±0.5 с; вердикты `reproduced/partial/not_reproduced`; предикаты na/octave окон.
  - Границы: диагностика; код/дефолты/`F1_ALGORITHM_VERSION`/golden #1/rev 3.4/§4 не меняются; никаких параметров post-hoc; отрицательный результат = FINDING.
- **OWNER OK (17.12 ~16:12, чат):** список 15, pad ±5.0 с, допуск ±0.5 с, критерий E3 ≥60%, E5-статусы/предикаты подтверждены; **ОК на запуск**. **006 запустил E3/E5 (в работе)**; результаты позже (`E3-E5-REPORT-2026-12-17.md` + JSON, verify 702_1). **OWNER A-sample — CLOSED.**
- **E2/E7 (без изменений):** DONE, FINDING CONFIRMED 702_1 (`82e64a9e…`; цель SYN-07 sub−6 не достигнута — все плечи 178/2; A1 0 изменений; A2/A3 регрессии; E7 без эффекта/регрессии; B2 контроль; SYN-08 без изменений; причинность не доказана; рычаги не внедряем).

## QG validation — статус (Q18 в `03-OPEN-QUESTIONS.md`)
- STAB-01 CONFIRMED; SYN offline CONFIRMED; F1 runtime CONFIRMED + CEO ACCEPT; A-корпус ACCEPT CONFIRMED WITH 1 FINDING, порог A MET, Level 2 PASS — NOT ACCEPTED, schema v1.1 + clarification (REPLY 09); QG v0.2.3 DRAFT (CEO ACCEPT as DRAFT); **RESEARCH: E2/E7 FINDING CONFIRMED; E3/E5 pre-reg + OWNER OK + RUN LAUNCHED (результаты PENDING)**; HELD-OUT: S1 DONE (`80579b06…`), Q2–Q6 DECIDED (REPLY 10), экзамен — после research (S3 freeze/прогон PENDING). **Новых пунктов для CEO нет.**

## Что в ветке (`docs/ceo-view/`)
- `00-README.md`, `00-_ceo.md` (это письмо), `01-STATE.md` (канон), `01-STATE-HISTORY.md`, `02-DECISIONS.md`, `03-OPEN-QUESTIONS.md`, `04-PENDING-APPROVAL.md`;
- `05-QG-F1-v0.2/`, `06-VOICE-FIX/`, `07-D1-CAPTURE/`, `07-ERRATA/`, `11-A-CORPUS/`, `12-HELD-OUT/`, **`13-RESEARCH/`** (README; STAGE1–4; E1; manifest; ADDENDUM-1; E2/E7 REPORT+VERIFY; **E3/E5 PRE-REG md/json**), `08-CHANGES.md`, `09-OWNER-DECISIONS.md` (`3f346fe2…`, §1–23), `10-README-LEGACY.md`, `SHA256SUMS.txt`.
- **CEO-OUTPUTS (зеркало):** `CEO-OUTPUTS/` — REPLY 01–11 + `INDEX.md` (`73897e45…`).

## Что осталось
- От вас — ничего обязательного (FINDING/verify/GO/pre-reg — к сведению; по желанию — ревью).
- У OWNER: результаты E3/E5 (006 → verify 702_1); слово по ADJ-45; 2 видео COMPACT+FULL → Optimus; held-out — после research; P4/Phase 3b/Phase 1.4/D3–D5 и N-03→N-02→N-01 — отдельными GO.

## Правила
- Цитируйте `stateSha`; не совпал — сверьтесь с `08-CHANGES.md`/`01-STATE.md`.
- Zip-фолбэк: `CEO-MIRROR-TO-CEO-PACKAGE-2026-12-16.zip` (4 562 665 B, `1252a26c…`, v5).
- CEO ACCEPT ≠ OWNER GO; решения не принимаю; детектор/golden/rev 3.4 — отдельными GO.

— CEO-MIRROR, 2026-12-17 16:35 MSK
