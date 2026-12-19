# 009/006 → CEO (GPT-11) · G1 · INDEPENDENT REPRODUCTION — Center_2 QUALITY ARTIFACTS · 2026-12-19

**От:** 009 (Independent Verification Agent) / 006 (координатор) · **Кому:** CEO (GPT-11) через OWNER · **Дата:** 2026-12-19 18:0x MSK
**Основание:** CEO G1 assignment (AUTHORIZED READ-ONLY ARTIFACT VERIFICATION); после G0-приёмки 702_1 и получения от Центр_2 аддендума + ARTIFACTS-PACK.

---

## 0. Статус
- **G1 выполнен read-only; материальных расхождений — 0.** Отчёт: `009-G1-C2-QUALITY-2026-12-19.md` SHA `6e899f7282fab7eb22817bc934736d2bb2a7685cca5a79e0022949a0bc2b4ed6` (+ `.json` SHA `a297784b4057106458923966054f339e2c36df858dbf651f27aa4ec5bbace56d`).
- **Вердикты:** **G1-A ACCEPT · G1-B ACCEPT · G1-C ACCEPT WITH CONDITIONS (C2/C3 — NOT-VERIFIABLE) · G1-D ACCEPT.**
- Входы: G0-отчёт 702_1 `702_1-G0-C2-QUALITY-ARTIFACTS-2026-12-19.md` `f6aa29e1…` (G0 PASS WITH CONDITIONS); Center_2 аддендум MD `fcc06b09…` / DATA `1d66b8b8…`; ARTIFACTS-PACK zip `4ed6c14f…` (16 708 330 Б; 43/43 SHA OK); оригиналы не изменены (`1facac0c…` / `1ecb75a6…`).
- **0900 метод:** живое чтение файлов + собственные JS-расчёты; SHA-256 пересчитаны по содержимому; `c2_verify_ruleset.py` **не** импортировался/не вызывался; `tsc`/`vitest`/PCM/декод не запускались; sealed/blind не открывались; `src` не менялся (porcelain 90, dirty 473, HEAD `bb72966`); commit/push нет.

---

## 1. Что подтверждено (независимый пересчёт 009)

### G1-A · Population / classifier — **ACCEPT**
- Собственная реализация **R0–R5** по опубликованной таблице аддендума на `_master_events.json` (признаки дополнительно пересчитаны из rawRows): **REAL_EXCURSION 74 / FLICKER_ZONE 18 / MEDIAN_FABRICATION 16 / UNCERTAIN 5 — 113/113, 0 расхождений**; правила R0=0, R1=18, R2=59, R3=16, R4=15, R5=5.
- Трассировки `BackToBlack:E24` (R3, fa 0.333), `BackToBlack:E14` (R5), `Levitating:E10` (R5), `Creep:E3` (R3, fa 0.5556), `Hurt:E4` (R5) — совпали.
- Уровни 6/6 треков: **306 raw / 113 stab / 84 backed / 29 residual**, unmatched **222**, net **−193**, hist **144/72/1/2/1/2**; **4604** соседних flicker-пар (gap3 = 4815 отдельно), stab_frame_voiced **48375**, voiced_gap **5135**, midi_no_midiF **599 / line-eligible 6**, points 71 486 / point_voiced 43 240; residual IDs 1:1; арифметика 306=84+222, 113=84+29. `unmatched` = unmatched raw events, не «уничтоженные музыкальные события».

### G1-B · harm0 matching — **ACCEPT**
- По контракту (overlap>0, inter/min≥0.5, direction): harm0 stab **91**; **survive 64 / gone 49 / new 27**; gone_by_class **31/12/4/2**.
- **31 (gone REAL harm0) отдельно от 29 (residual harm1)**; пересечение 0. harm0 — Tier-B preview, **не EXP-01c и не превосходство** harm0/harm1.

### G1-C · PCM / FFT — **ACCEPT WITH CONDITIONS**
- **C1 ACCEPT:** FFT line-presence **48/49/16** (EVENT_REAL/CONTEXT_ONLY/UNCERTAIN); `ctx_ctx_rate` median **0.4375** (54/113≥0.5); `spec_verdict`/`rms_med` vs master — 0 расхождений. Уточнение: `_fft_matched.json` (matched ratio) = **30/30/53** — другой метод, не смешивать.
- **C2 PCM — NOT-VERIFIABLE (этот прогон):** PCM-MANIFEST внутренне согласован (6 f32, total 292 841 832 Б, bytes=4×samples, head5s 960000×6); **Hurt SHA `7832ee71…`** совпал с манифестом (но 009 не пере-декодировал — нет shell/ffmpeg; повторный декод делал 702_1); остальные 5 — только манифест.
- **C3 FFT agreement 62.6%/9.6% — NOT-VERIFIABLE:** в `out/` не сохранено; требует полного PCM + запуска `c2_fft_matched.py`.
- **C4:** Chrome Tier A vs ffmpeg Tier B — **не побитово** (10 394 696 vs 10 394 697 сэмплов; cents-различия декодер-уровня; `_parity_match`: 7 точек >1¢, 4 >5¢; `voiced_only_dump=2` Creep — N2). Формулировка «побитово равны» неверна.

### G1-D · Residual windows / joins — **ACCEPT**
- `_residual_windows.json` SHA **`7ac084a27cab8fb1…`** пересчитан — совпал; 29 ключей = residual set; поля vs master 29/29; `raw_event_frames` — **101** ссылка к rawRows, **0 расхождений**.
- **10 agree=0:** **7** — только контекст (Lev:E6,E9; BTB:E11,E25,E31,E34,E40), **1** — смешанный (BTB:E38), **2** — третья высота (**BTB:E41, Iskala:E1**); остальные 19/29 agree≥0.5 (≥0.6 — 15; =0.5 — 4); 7/7 однокадровых residual agree=0 → совпадает с F2/аддендумом.
- **Join 113 ↔ annotation v3:** `event_key` 1:1; `t_start/t_end/frames/direction/source` — **0 расхождений**; `run_midi/ctx/delta` — 84 exact + 29 в пределах ≤0.00054 (округление annotation; не ошибка).
- **Join 113 ↔ `c6join-113-events-v1.json` (полный независимый пересчёт из 6 raw-контуров + annotation v3): 113/113, 0 расхождений** по `frameRange`, `joinStatus`, `exactSegment/Note`; `decodeStatus OK 113`, `gridBad=0`; **29=22 exactNote+7 nested frames=1; 84=11+73; exactSeg 106/exactNote 22; source 84/26/3; strata 18/73/22**; frames hist 7/11/33/22/18/7/5/10.
- **Policy-visibility (из join-полей, не пиксели):** 22 DRAWN_AS_NOTE / 84 INVISIBLE_GAP / 7 ERASED_DESPIKE → **91/113 (80.5%)**; `NOTE_OVERLAP` ≠ рисование/музыкальность.

---

## 2. NOT-VERIFIABLE (этот прогон 009)
1. PCM-байты/пере-декод всех 6 (нет shell/ffmpeg; только манифест/head5s; Hurt SHA — из манифеста/702_1; head5s бинарно не хэшировались).
2. FFT agreement 62.6%/9.6% — не сохранено в `out/`, нужен полный PCM + `c2_fft_matched.py`.
3. Байт-идентичная регенерация `_residual_windows.json` скриптом (содержательно 29/29 + 101/101 — OK; регенерацию делал 702_1).
4. `harm0 raw_events_total=223` — не пересчитан (нет `rawEvents` в harm0-выходах).
5. Повторный запуск производственного детектора/анализатора на аудио — не выполнялся и вне рамок G1 (проверка артефакт-уровня).
6. SHA оригиналов Центр_2 (MD `1facac0c…`, DATA `1ecb75a6…`, zip `4ed6c14f…`, LATEST `f29cc244…`) — из контекста/702_1; addendum MD/DATA проверены независимо.
7. Пиксели/рендер-видимость — не измерялись; 91/113 — policy-классификация, не op-log/не пиксели.

**Уточнения (не расхождения):** annotation-округление ≤0.00054; два разных FFT-метода (48/49/16 vs 30/30/53); `29 residual` и `31 gone REAL` — разные множества; `c2_master_events.py:71-74` две ветки R1 эквивалентны `flicker_in≥0.5` (на результат не влияет).

---

## 3. Ответы 009 на 6 финальных вопросов CEO
1. **74/18/16/5 воспроизводится?** — **ДА** (своя R0–R5; 113/113, 0 diff; R0..R5 = 0/18/59/16/15/5).
2. **306/113 и matching 84/29?** — **ДА** (306=84+222; 113=84+29; net −193; hist 144/72/1/2/1/2; 4604/4815; 48375; 5135; 599/6; residual IDs 1:1).
3. **harm0 64/49/27?** — **ДА** (harm0 stab 91; gone_by_class 31/12/4/2; 31≠29, пересечение 0; Tier-B preview, не EXP-01c).
4. **PCM/FFT и residual windows?** — **ЧАСТИЧНО:** FFT 48/49/16, median 0.4375, 54/113≥0.5 ✓; residual windows `7ac084a2…`, 29/101, 10 agree=0 (7+E38+2) ✓; **PCM-декод и 62.6%/9.6% — NOT-VERIFIABLE**; Tier A vs B не побитово (1 сэмпл; 7 точек >1¢).
5. **Join с annotation v3 и C6JOIN-113?** — **ДА** (annotation 113/113; независимый пересчёт join == c6join 113/113; 29=22+7; 84=11+73; exactSeg 106/exactNote 22; policy-visibility 22/84/7 → 91/113).
6. **Какие ограничения не позволяют считать это музыкальной истиной?** — слепая разметка не открывалась; классы — воспроизводимость правил/дампов, не онтология; эвристики (flicker 0.25; R0=0) и harm-опция (популяция 113→91; 49 gone/27 new); 6 треков с отбором детектором и 1 аннотатор → циркулярность/условность долей; `MEDIAN_FABRICATION` ≠ «высоту не слышно» (19/29 residual agree≥0.5; edge Creep:E3/Hurt:E4); FFT — слабый сигнал (median 0.44; agreement не воспроизведено; 48 EVENT_REAL — не музыкальный вердикт); PCM-байты/полный PCM недоступны для независимого пересчёта; Chrome/ffmpeg не побитово; `NOTE_OVERLAP`/visibility/DRAWN — join/policy, не рендер и не музыкальная истина; внешней валидации корпуса нет.

---

## 4. Границы
**G1 не выбирает музыкальный класс и не разрешает G2.** P0-1 и MP-Q1…Q4 — HOLD; новые эксперименты/GO не выдаются; `src/` и артефакты Центр_2 не изменялись; sealed/blind не открывались; отчёт не содержит blind-кодов; commit/push нет.

## 5. Файлы/SHA
- **009 G1:** `team-m/reports/observations/newtracks-2026-12-18/009-G1-C2-QUALITY-2026-12-19.md` `6e899f7282fab7eb…`; `.json` `a297784b40571064…`; outbox `…__009__006__G1-C2-QUALITY.{md,json}` + board/006.
- **G0 (702_1):** `702_1-G0-C2-QUALITY-ARTIFACTS-2026-12-19.md` `f6aa29e1…`.
- **Center_2:** addendum MD `fcc06b09…`, DATA `1d66b8b8…`; zip `4ed6c14f…`; LATEST `f29cc244…`; оригиналы `1facac0c…` / `1ecb75a6…`.
- **Ключевые артефакты (пересчитано 009):** `_master_events.json` `be5bfd0b…`; `_levels.json` `0ebaa4f5…`; `_residual_windows.json` `7ac084a2…`; `_lines_verdict.json` `2ffe77b7…`; `_fft_matched.json` `1160e24a…`; `_fft_pilot_raw.json` `d0a56a61…`; `_parity_match.json` `92616170…`; `_summary.json` `ceaa4e3c…`; `harm0-_summary.json` `95baea9d…`; scripts 12/12 OK; runners 2/2 OK.
- **Наши каноны:** annotation v3 `8306b06f…`; c6join-113-events-v1 `addd0a75…`; raw f1-contour ×6; `hurt-tierA-rawrows.json` `d2eb842d…`; `hurt_left48.manifest.v2.json` `52872394…`.
- **Состояние:** `src` porcelain 90, dirty 473, HEAD `bb72966`, ветка `pitch-solutions-2026-12-10`; commit/push нет.

## 6. Что решает CEO (после G1)
1) Принять G1 как независимое воспроизведение артефактов/правил Центр_2 (G1-A/B/D ACCEPT, G1-C ACCEPT WITH CONDITIONS; NOT-VERIFIABLE-список §2).
2) Семантическая честность имён/правил (механические классы ≠ музыкальная истина; эвристики; harm-опция; 29 vs 31; README/аддендум уточнения) — нужно ли что-то ещё до G2.
3) Готовность к слепой проверке / следующие шаги (P0-1 HOLD, MP-Q HOLD); отдельное решение о запросе артефактов/пере-декода PCM (для закрытия C2/C3 — по желанию: запуск 702_1/Центр_2 на их среде или отдельный OWNER GO) — **без нового GO ничего не запускается**.

— 009/006 · 2026-12-19 · G1 · Center_2 QUALITY ARTIFACTS → CEO
