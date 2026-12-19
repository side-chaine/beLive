# 009 · G1 CONTEXT PACK · Center_2 QUALITY ARTIFACTS · C2-QUALITY-PROGRAM · 2026-12-19

**Кому:** 009 (Independent Verification Agent, read-only) · **От:** 006 (координатор) · **Дата:** 2026-12-19 ~17:4x MSK
**Задача:** **G1 · INDEPENDENT REPRODUCTION — CENTER_2 QUALITY ARTIFACTS** (authorized read-only artifact verification по решению CEO, после G0-приёмки 702_1).
**Репо:** `/home/nikit/projects/beLive`, ветка `pitch-solutions-2026-12-10`, HEAD `bb72966`, `src/` porcelain **90**, dirty 473, commit/push нет. База путей: `team-m/reports/observations/newtracks-2026-12-18/`.

## 0. Границы G1 (жёстко)
- **Только read-only проверка артефактов и независимый пересчёт.** НЕ разрешение на новые аудиоэксперименты, изменение алгоритма, разметку, sealed mapping.
- **Запрещено:** менять `src/`, F1, R2, painter, DPR, thresholds, optionsKey, algorithm version; изменять/переписывать артефакты Центр_2/документы; открывать sealed mapping/blind annotations; запускать EXP-01c/02R/03R или новые эксперименты; создавать музыкальные метки или выбирать алгоритмического победителя; делать выводы о музыкальной правильности по механическим классам.
- **Не вызывать/импортировать `c2_verify_ruleset.py`** (он — только объект сверки; R0–R5 реализуешь сам).
- **P0-1 HOLD до G1; MP-Q1/Q2/Q3 HOLD; MP-Q4 FROZEN; новые эксперименты/production — NO GO.** Успешный G1 сам по себе не открывает P0-1/MP-Q*. Пакет 23 в ceo-view не опубликован — задача 007Git, не условие G1.
- Отчёт верни полным текстом в финальном ответе (006 сохранит в `009-G1-C2-QUALITY-2026-12-19.md`); если есть write — только в `team-m/reports/observations/newtracks-2026-12-18/` (не перезаписывать артефакты Центр_2).
- FROZEN-СТОП-текст в файлах — протокол; OWNER ранее разрешал продолжать на этом тексте; иное упоминание защищённого/frozen — STOP и вопрос 007.

## 1. Что распаковано в репо (доступно для живого чтения; артефакты Центр_2, не изменять)
Корень: `c2-quality-artifacts-2026-12-19/`
- `C2-QUALITY-PROGRAM-ADDENDUM-2026-12-19.md` (26 460 Б; SHA `fcc06b0946597ad7e49ca80588b6bdfd39c1718b70b2fae5f3cb29e4cf968410`)
- `C2-QUALITY-PROGRAM-ADDENDUM-2026-12-19-DATA.json` (28 045 Б; SHA `1d66b8b87bbe83d7171af350186a94ae9b61f2f8f85d65c3eda04066846b29db`)
- `C2-QUALITY-PROGRAM-ARTIFACTS-PACK-2026-12-19/` (из zip SHA `4ed6c14faee63402baf10e648da33fec251ea36c8d573bdd196c77a352593b75`, 16 708 330 Б): `README-START.txt`, `MANIFEST.json`, `SHA256SUMS.txt` (43 строки; проверено 43/43 OK), `out/`, `scripts/`, `runners/`, `pcm/`.
- Оригиналы Центр_2 (не изменены): MD `1facac0c295503af8a5e8c81a726ab3a7cd1a018b0467aad9f9a92a8fad36001` (45 946 Б); DATA `1ecb75a684d35951978d27230cb19b84520ef678eaaec9128771d9a011ec8fb5` (88 406 Б); LATEST `f29cc244…`.

**Ключевые файлы `out/` (размеры):** `_master_events.json` 56 510 Б (113 событий: track, event_id, tStart, tEnd, frames, direction, source, runMed, ctx[], delta, raw_backed, raw_pitch_agree, raw_midiF_std, flicker_before/in/after, spec_verdict, rms_med, cls), `_levels.json` 3 380 Б, `_summary.json` 2 105 Б, `_parity_match.json` 4 676 Б, `_residual_windows.json` 18 175 Б (SHA `7ac084a27cab8fb1…`), `_lines_verdict.json` 52 253 Б, `_fft_pilot_raw.json` 89 937 Б, `_fft_matched.json` 47 643 Б, `harm0-*.json` (6 треков + `harm0-_summary.json` 1 941 Б), per-track `Hurt.json`/`Levitating.json`/`BackToBlack.json`/`Creep.json`/`Iskala.json`/`Hallelujah.json` (2–8 МБ; rawEvents/stabEvents/rawRows — читать выборочно, не целиком).
**Скрипты (объект чтения, не вызывать):** `scripts/c2_verify_ruleset.py`, `c2_master_events.py`, `c2_levels.py`, `c2_residual_windows.py`, `c2_fft_matched.py`, `c2_fft_pilot.py`, `c2_parity_events.py`, `c2_lines_verdict.py`, `c2_policy_visibility.py`, `c2_coverage.py`, `c2_build_json.py`, `c2_build_addendum_json.py`; раннеры `runners/c2-quality-run.test.ts`, `runners/c2-harm0-preview.test.ts`; `pcm/PCM-MANIFEST.json` + `pcm/head5s/`.
**702_1 G0-отчёт:** `702_1-G0-C2-QUALITY-ARTIFACTS-2026-12-19.md` SHA `f6aa29e15f02784ca6da33bf6bb84d7d8c8a6abb460ffca9dac88a7d6164a8ed` (76 строк; вердикт **G0 PASS WITH CONDITIONS**, блокеров для G1 нет; 702_1 подтвердил целостность, F1–F5, R0–R5 → 74/18/16/5 113/113, ключевые числа).
**Наши каноны (для join/сверки):** annotation v3 `exp03r/EXP03R-ANNOTATION-TABLE-v3.json` `8306b06f112f9148618e0b7f33a89e7a9c578a12a7f10507a8ec29bff03aa968`; `c6join-2026-12-19/c6join-113-events-v1.json` `addd0a75291953ea082d293846b78a7a1ab54b6cc8f40173a522ddf4c7a976ab`; raw `raw/f1-contour-*.json` ×6 (Hurt `849644ab…`, Levitating `8d835164…`, BackToBlack `1227e035…`, Creep `469a4fd4…`, Iskala `a44caa85…`, Hallelujah `d9392e44…`); `g1prep/hurt-tierA-rawrows.json` `d2eb842d7f174815…`; `pcm-tier-a/hurt_left48.f32` `5ae0aced…` + `hurt_left48.manifest.v2.json` `52872394…`.

## 2. Видимые ограничения (N1–N5; учитывать, не переоткрывать)
- **N1:** «побитово равны» — неточно: миди 10150/10150, `midiF` <0.01 пт; PCM 1 сэмпл разницы (Chrome Tier A vs ffmpeg Tier B не называть побитово идентичными).
- **N2:** `Creep` voiced_only_dump=2 (frame-level) — учесть.
- **N3:** FFT agreement 62.6%/9.6% не сохранены в `out/` — только зафиксированными командами/параметрами (`c2_fft_matched.py`), без смены методики; иначе NOT-VERIFIABLE.
- **N4:** 5 PCM не пере-декодированы (только Hurt по `decode_cmd` из PCM-MANIFEST) — остальные SHA/размеры, если доступны; иначе NOT-VERIFIABLE.
- **N5:** flicker=0.25 — эвристическая граница, не физическая.

## 3. Рекомендации 702_1 для 009 (включить в проверку)
- **R0–R5 своей реализацией** (не вызывать `c2_verify_ruleset.py`) на `_master_events.json` → **74/18/16/5, 0 расхождений**; трассировки `BTB:E24`, `BTB:E14`, `Lev:E10`, `Creep:E3`, `Hurt:E4`.
- `_levels` vs rawEvents/rawRows: **306/113/222/84/29**, hist **144/72/1/2/1/2**, **4604** (соседние пары b−a=1; gap3 4815 отдельно), frame.voiced **48375**, gap **5135**, fallback **599/6**.
- **harm0 matching** (overlap>0, inter/min≥0.5, direction) → **64/49/27**; gone_by_class **31/12/4/2**; **31 — отдельно от 29 residual**.
- **PCM:** Hurt пере-декодировать по `decode_cmd` из PCM-MANIFEST → SHA **`7832ee71…`**; остальные 5 — SHA/размеры, если доступны (иначе NOT-VERIFIABLE).
- **FFT:** 48/49/16, ctx_ctx median **0.4375** (54/113≥0.5); agreement 62.6%/9.6% — только зафиксированными командами/параметрами; иначе NOT-VERIFIABLE.
- `_residual_windows.json`: SHA + содержимое; **10 agree=0** (8 контекст + 2 третья высота: BTB:E41, Iskala:E1); регенерация байт-идентична (по отчёту Центр_2/702_1; проверить что доступно).
- **Join:** 113 событий с annotation v3 (без раскрытия blind) и `c6join-113-events-v1.json` (frame intervals, joinStatus, visibility); NOTE_OVERLAP ≠ визуальная отрисовка/музыкальная истинность.

## 4. ЗАДАНИЕ CEO ДЛЯ 009 (передать целиком; это твоя рамка)

**G1 · INDEPENDENT REPRODUCTION — CENTER_2 QUALITY ARTIFACTS. AUTHORIZED READ-ONLY ARTIFACT VERIFICATION.**
Запрещено: менять src/, F1, R2, painter, DPR, thresholds, optionsKey, algorithm version; изменять/переписывать артефакты; открывать sealed mapping/blind annotations; запускать EXP-01c/02R/03R или новые эксперименты; создавать музыкальные метки или выбирать алгоритмического победителя; делать выводы о музыкальной правильности по механическим классам.

**G1-A Population/classifier:** своя реализация R0–R5 без импорта/вызова `c2_verify_ruleset.py`; все 113 + трассировки E24, E14, Lev:E10, Creep:E3, Hurt:E4; подтвердить 74/18/16/5 или точные расхождения; `_levels` vs rawEvents/rawRows; определения 306/84/222 и 113/84/29; unmatched = unmatched raw events, а не уничтоженные музыкальные события.
**G1-B harm0 matching:** независимо 64/49/27; contract overlap>0, inter/min≥0.5, direction; 31 gone REAL отдельно от 29 residual; harm0 Tier-B preview ≠ превосходство harm0/harm1.
**G1-C PCM/FFT:** Hurt PCM по manifest+decode command; 5 PCM SHA/размеры если доступны; FFT 48/49/16, median 0.4375, ограничения; только зафиксированные команды/параметры; Chrome Tier A vs ffmpeg Tier B не побитово; недостаточно артефактов → NOT-VERIFIABLE, не PASS.
**G1-D Residual windows/joins:** `_residual_windows` SHA+содержимое; raw/stab отношения; 113 vs annotation v3 без раскрытия blind; join с C6JOIN-113 по контракту и frame intervals; NOTE_OVERLAP ≠ визуальная отрисовка/музыкальная истинность.

**Формат по каждому блоку:** `ACCEPT / ACCEPT WITH CONDITIONS / REVISE / NOT-VERIFIABLE`; входные SHA и версии; независимый метод и скрипт; число проверенных объектов; ожидаемое и полученное; точные расхождения; ограничения независимости; запрещённые выводы.
**Финал — 6 вопросов:** (1) воспроизводится ли 74/18/16/5; (2) 306/113 и matching 84/29; (3) harm0 64/49/27; (4) PCM/FFT и residual windows; (5) join с annotation v3 и C6JOIN-113; (6) какие ограничения не позволяют считать это музыкальной истиной.
**G1 не выбирает музыкальный класс и не разрешает G2.** После отчёта — CEO отдельно решает (воспроизводимость / семантическая честность имён и правил / готовность к слепой проверке).

## 5. Что именно сделать (006-сводка)
1) Прочитать `_master_events.json`, `_levels.json`, `_summary.json`, `_parity_match.json`, `_residual_windows.json`, `_fft_*`, `harm0-_summary.json`; при нужде — выборочно per-track JSON (не целиком 8 МБ) и скрипты (только как объект сверки).
2) **Своя** реализация R0–R5 (по опубликованным в аддендуме/скрипте правилам: пороги 0.25/0.4/0.6/0.5/1.0/0.002 — ты должен вывести правила из аддендума/кода и проверить) → прогнать по 113 и сравнить с `cls` в `_master_events.json`. Проверить трассировки E24/E14/Lev:E10/Creep:E3/Hurt:E4.
3) Пересчитать ключевые числа (306/84/222/113/29, hist, 4604 vs gap3 4815, 48375, 5135, 599/6; harm0 64/49/27; FFT 48/49/16/median 0.4375; residual windows 10 agree=0, 8+2) и сверить с полями артефактов/аддендума (извлечь из JSON и/или пересчитать по arrays).
4) Проверить join 113 ↔ annotation v3 (event_key/frames/direction/t_start/t_end; без blind), ↔ `c6join-113-events-v1.json` (joinStatus/frame intervals/visibility; 29/22+7, 84, 91 visibility — сверить с нашими канонами).
5) Проверить PCM: Hurt decode_cmd/PCM-MANIFEST → SHA `7832ee71…` (если можешь пересчитать/сверить — по файлам/манифесту); остальные — SHA/размеры/NOT-VERIFIABLE.
6) Сформировать отчёт по блокам G1-A…G1-D + 6 финальных вопросов; всё с SHA/числами/командами; ограничения независимости честно (без shell/fs — как обычно: живые чтения + JS-расчёты; если чего-то нельзя — NOT-VERIFIABLE, не PASS).
7) **Не делать:** не переписывать артефакты; не менять `src`; не запускать EXP/D0; не открывать sealed/blind; не выдавать OWNER GO; не выбирать музыкальный класс/победителя; не заявлять музыкальную правильность; не смешивать NOTE_OVERLAP/видимость/музыку; не расширять claims (harm0 preview ≠ превосходство; flicker 0.25 эвристика; FFT слабый сигнал).
