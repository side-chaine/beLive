# 13 · RESEARCH · детектор-исследования (read-only design) · 2026-12-17

**Что это.** Материалы research-цепочки 001→002→001→009 по детекторным исследованиям (read-only design): design v1 → v2, реконсиляция, аддендум 001, итог 009 и E1 (006). **Код/пороги/golden #1/rev 3.4 не тронуты.** Ничего не реализовано и не запущено сверх E1.

## Статус (17.12 ~14:40)
- **Design v2** — `STAGE3-001-RECONCILE.md` (`206f49ac…`); **009: PASS С УСЛОВИЯМИ** — `STAGE4-009.md` (`bd1b521c…`); **8 условий 009 закрыты** — `STAGE3-ADDENDUM-001.md` (`9f05478e…`).
- **E1 — выполнен** (006): `E1-OUTPUT-CLASSIFICATION-2026-12-17.md` (`cf734f3e…`, 218 стр.) — F1RT и offline-S раздельно; пересчёт 0 расхождений; причину/ветку не доказывает.
- **План v2 (суть):**
  - **P0** = E1 (выполнено) + **E2-SYN** — диагностический раннер без правок продукта: opts `{preferHarmonicOctave:false}`, `{tolerance:.05/.07}`, offline «глубочайший» через `computeCmnd`/`detectFrameMidi`; все 12 SYN; первичный слой F1RT; эталон — F1RT-baseline 11 PASS / FAIL 08; **нужен OWNER GO диагностики**; + **E7** тем же раннером (raw / current stabilizeFrames / median-3; gap-fill и midiF-снап явно).
  - **P1** = E3 (дамп tauPick через `detectFrameMidi(octDebug:true)` на 10–15 A-окнах; атрибуция ветви) / E5 (срез A-аудио ffmpeg; pad ±3–5 с; событийное сопоставление; `time_start_s`=экранный тайм-код) — только после сигнала E2.
  - **P2** = E4 (новые SYN-кейсы; GO SYN-спеки), E6 (продукт-ось отдельно, вне вердикта детектора).
  - **Рычаги:** `preferHarmonicOctave`/`tolerance` — только исследование; при смене дефолта — bump `F1_ALGORITHM_VERSION` + полный регресс-гейт; `amb`-veto снят; `octaveDipLift` снаружи не включается.
- **Pre-reg проект (на подпись CEO):** определения из `validate_f1rt.py:130-139`; кейс = один SYN; **успех** — целевой octave-класс снижен ≥50% относительно baseline в ≥3/12 SYN; **ухудшение** — рост доли любого класса >1 кадра или >10% относительно baseline либо new opposite-octave sustained; матрица ↑↔↓; **отрицательный результат = finding, не внедряем**.
- **[SUPERSEDED 17.12 15:10–15:25] Ждали:** OWNER GO диагностики (дан), CEO подпись pre-reg (SIGNED с поправкой), Q2–Q6 (DECIDED). Актуально: см. раздел ADDENDUM-1/CEO REPLY-11 ниже.
- **Новых GO у CEO нет** — нужны ответы/подпись CEO (вопросы, не GO).

## Файлы папки
- `STAGE1-001.md` — `a0c6584a…` (design v1).
- `STAGE2-002.md` — `18b5ba17…` (ТРЕБУЕТ ПАТЧА).
- `STAGE3-001-RECONCILE.md` — `206f49ac…` (design v2).
- `STAGE3-ADDENDUM-001.md` — `9f05478e…` (закрыты 8 условий 009).
- `STAGE4-009.md` — `bd1b521c…` (PASS С УСЛОВИЯМИ).
- `E1-OUTPUT-CLASSIFICATION-2026-12-17.md` — `cf734f3e…` (218 стр.; E1 выполнен).

## CEO REPLY-10 (~15:00, `2edb6821…`): E2/E7 pre-reg SIGNED с поправкой; 006 запустил E2-SYN+E7
- **SIGNED (CEO SIGN-OFF).** Поправка: исходный критерий «≥3/12 SYN» некорректен — основной octave-down finding сосредоточен в SYN-07 (sub−6).
- **Target:** **SYN-07 sub−6: octave-down truth-voiced E-кадров ≤89 (baseline 178) И sustained octave-down событий ≤1 (baseline 2).**
- **Общие правила:** все 12 SYN; primary F1RT; baseline 11 PASS / FAIL SYN-08; offline-S — отдельно, без pooling; каждый вариант против одного baseline; в отчёте для каждого SYN — numerator/denominator/share по каждому классу.
- **Ухудшение:** любое новое sustained octave-событие (n≥3) в любом из 12 SYN — регрессия; новое sustained opposite-octave — безусловная; рост кадров любого класса >1 кадр или доли >10% vs baseline — ухудшение; baseline 0: 1 кадр — единичное наблюдение, ≥2 — ухудшение; sustained — всегда регрессия; относительный рост — по долям/знаменателям.
- **Матрица:** Fixed / Worsened same-class / New opposite-octave / New other-class / Unchanged. Отрицательный результат = **FINDING**, без подбора параметра/выбора лучшего после просмотра.
- **Варианты E2:** `preferHarmonicOctave:false`; `tolerance:0.05`; `tolerance:0.07`; offline «глубочайший» — отдельно от F1RT (диагностический материал). **E7:** raw; current `stabilizeFrames`; median-3 — все варианты gap-fill/midiF-snap on/off заранее зафиксированы; те же raw-кадры; свежий контекст; double stabilize не основной; отдельно показывать SYN-08 inherited/first-voiced (не смешивать с octave).
- **Граница:** диагностика; даже положительный результат не разрешает менять production default / `F1_ALGORITHM_VERSION` / golden #1 / пороги; для реализации — отдельный OWNER GO + полный регресс-гейт.
- **Pre-reg manifest (007 зафиксировал подпись):** `E2-E7-PREREG-MANIFEST-2026-12-17.json` — `a2444ce13f8e3731d190c8cfc1cdf83a0b3e933442042e4d32f6089ed8beb951` (settings всех плеч A1–A4 / B1–B6, знаменатели, baseline per-case, target, worsening, matrix; подпись CEO REPLY-10 `2edb6821…`, E1 `cf734f3e…`, аддендум 001 `9f05478e…`, baseline files SHA).
- **Статус:** **E2-SYN+E7 RUN LAUNCHED (006, в работе)** — manifest+SHA передан 006. **A-выборка E3/E5 (10–15 vs 30) — решение OWNER, OPEN.** Новых GO на реализацию нет.

## ADDENDUM-1 к pre-reg (007, registrar; 17.12 ~15:25) + CEO REPLY-11
- **ADDENDUM-1** `E2-E7-PREREG-ADDENDUM-1-2026-12-17.md` (`1811d55e…`, 32 стр.) — оформлен **до просмотра результатов**: (1) канон `D_cov_ms = ((n−1)*1024 + 2048)/48000 * 1000` (в `validation.json` уже мс; baseline не пересчитывается); (2) разнесение **E2 / E7 / SYN-08** в отчёте; запрет выводов о причине/«исправлении» по общему target; E7 обязан показать SYN-08 inherited & first-voiced отдельно; (3) плечи A1–A4/B1–B6, настройки, baseline, target ≤89/≤1, worsening/matrix **не меняются**; **manifest `a2444ce1…` не переписан**. Копия в мост для 006.
- **CEO REPLY-11** (`4dfa3621…`, 78 стр.): **ACCEPT · текущий статус**; оговорки — D_cov units (документальная) и E2/E7/SYN-08 separation; подписанные артефакты и manifest задним числом не меняются; E2/E7 заканчивается на зарегистрированном manifest; никаких доп. параметров после просмотра результатов; никакой реализации без отдельного OWNER GO.
- **Статус:** **E2-SYN+E7 RUN LAUNCHED (006, в работе)**; **A-sample E3/E5 (10–15 vs 30) — OPEN (OWNER)**; реализация — отдельный OWNER GO + регресс-гейт.

## ADDENDUM-1 (`1811d55e…`, 32 стр.; 007 registrar, до просмотра результатов)
- Канон `D_cov_ms = ((n−1)*1024 + 2048)/48000 * 1000` (в `validation.json` уже мс; baseline не пересчитывается).
- Разнесение **E2 / E7 / SYN-08** в отчёте; запрет выводов о причине/«исправлении» по общему target; E7 обязан отдельно показать SYN-08 inherited & first-voiced.
- Плечи A1–A4/B1–B6, настройки, baseline, target ≤89/≤1, worsening/matrix **не меняются**; manifest `a2444ce1…` **не переписан**; копия в мост для 006.

## E2-SYN/E7 — DONE, FINDING CONFIRMED 702_1 (17.12 ~16:00) + OWNER GO E3/E5
- **006 отчёт:** `E2-SYN-E7-REPORT-2026-12-17.md` (`f78f0bbf…`, 607 стр., 66 918 B); JSON `e2e7/out/e2e7-result-20261217a.json` — `2fcbdfc2…` (runId `20261217a`; **в ветку JSON не кладётся**, SHA здесь); кейс в `DIAGNOSTICS-LOG-2026-12-17.md`.
- **702_1 verify CONFIRMED:** `702_1-E2-E7-VERIFY-2026-12-17.md` (`82e64a9e…`, 85 стр.): независимый пересчёт (своя реализация классификатора/событий/матрицы) — **0 расхождений**; целостность SHA OK (REPORT/JSON/manifest `a2444ce1…`/ADDENDUM-1 `1811d55e…`/E1 `cf734f3e…`/001 `9f05478e…`/REPLY-10 `2edb6821…`/REPLY-11 `4dfa3621…`); 120 call-meta + 10 run — 0 ошибок; A1 contours==baseline 12/12; B2 frames+contours==baseline 12/12; B1==B3==B4 12/12; perClass 2040/2040; события V3 + D_cov_ms 120/120. Н1–N4 — не-блокирующие замечания.
- **FINDING:** цель SYN-07 sub−6 (≤89 oct-down E-кадров из 178 И ≤1 sustained из 2) **НЕ достигнута ни одним плечом** — все A1–A3 и B1–B6 = **178/2**; A4 offline = 178/2 (описательно). Матрица: **A1 — 0 изменений** (12/12 контуров = baseline); **A2** — регрессия (SYN-07 sub−12 сломан; SYN-09 деградация + new sustained); **A3** — регрессия (SYN-09); **B1/B3/B4** — регрессия (SYN-06 new 2 oct↑; SYN-09 new 4 oct↓ + other_far 2); **B2 — контроль** (baseline 12/12 byte-identical); **B5/B6** — регрессия (SYN-06 new 2 oct↑; SYN-09 single obs). **SYN-08 отдельно:** inherited 2/117, first-voiced `[7.36,13.74,6.26,11.91,26.26]`¢ — у всех = baseline (не смешивалось с octave).
- **Тех:** overrideApplied 12/12 (harm0 / tol .05/.07), stabilizeHits=1 12/12, wavShaOk, URL search пуст, `F1_ALGORITHM_VERSION` `f1-v2-2026-12-11-ab`, variant Y; E7 rawRunsMatch 12/12, B2 control 12/12; served≠source раздельно; offline-S не пулился; TREE `c83c4ee`/465/82; `src/`/golden #1/rev3.4/§4/дефолты не тронуты. **Причинность не заявлена** (E3 не запускалась). **Рычаги не внедряем; на A без сигнала не идём** (вывод 006). ADDENDUM-1 учтён (D_cov мс; E2/E7/SYN-08 разнесены; manifest `a2444ce1…` не переписывался).
- **Решение OWNER (17.12 ~15:58):** «идём по твоим рекомендациям!» → **GO на E3/E5 (диагностика на A-окнах) + выборка 10–15 окон**; **E3/E5 pre-reg готовит 006** (список ADJ-id, pad ±3–5 с, событийное сопоставление, критерии, SHA) → до запуска **показ списка/pre-reg OWNER**. E3/E5 — диагностика (не внедрение). A-sample более не OPEN (выбор 10–15 — решение OWNER).
- **Новых пунктов для CEO нет** (FINDING/verify/GO — к сведению; CEO может ревьюить). Level 2 PASS NOT ACCEPTED; held-out — после research; commitment `80579b06…` неизменен.

## E3/E5 — PRE-REG (006, `58e9f5c5…`/`08a3b2fe…`) + OWNER OK (~16:12) + RUN LAUNCHED (006, в работе)
- **Файлы:** `E3-E5-PREREG-2026-12-17.md` (`58e9f5c5…`, 152 стр., 32 440 B); `E3-E5-PREREG-2026-12-17.json` (`08a3b2fe…`); копии в мосту (`2026-12-17_1609__006__007__E3-E5-PREREG.*`) и `beLive-bridge/board/006/`.
- **Выборка 15 A-окон** (FTI/ITE/BTH = 5/5/5; up 5 / down 3 / na 7; octave 8 / observation 7; 10 кластеров): **ADJ-11** (FTI 0:53↓), **ADJ-26,27,28,29** (FTI «You ×3» 2:46–2:50 ↑, C8), **ADJ-33** (ITE 0:29 na), **ADJ-38** (ITE 0:54 na), **ADJ-55** (ITE 1:49 na), **ADJ-59** (ITE 2:04↓), **ADJ-71** (ITE 2:55↑), **ADJ-75** (BTH 0:22 na), **ADJ-76** (BTH 0:25 na), **ADJ-80** (BTH 0:53↓), **ADJ-92** (BTH 2:25 na), **ADJ-93** (BTH 2:28 na); резерв — в pre-reg. Отбор — только по метаданным реестра (`ADJ-REGISTRY.md` `d5e6dab1…`, `cases/ADJ-*.json`), без прослушивания.
- **E3:** на срезах ±5 с — raw `analyzeVocalsFrames({chunkSec:.25, octMode:'off', octaveDipLift:false})` + прямой `detectFrameMidi(octDebug:true)` (`tauPick`), `stabilizeFrames`/контур Y; эталон — MIDI-мелодия (SMF stdlib; fallback — ограничение); категории ветви (`preferHarmonicOctave` :244-247 / tolerance :234-240 / `octave_2tau_other` / range_edge / depth_conf_fail / onset_tail / missed / other_ambiguous); окно ±0.5 с; ветвь ≥50% аномальных кадров, иначе AMBIGUOUS; **критерий ≥60% (≥9/15) окон с однозначной ветвью**; per-case/per-track/LOTO; без значимостей.
- **E5:** ffmpeg-срезы `±5.0 с` (sliceStart=max(0,t0−5), dur≤10; 48k mono f32; SHA mp3 сверен), сопоставление по событию с допуском **±0.5 с**; вердикты `reproduced/partial/not_reproduced`; предикаты na-окон (ADJ-33 D; ADJ-38 M; ADJ-55/75/92/93 M≥2 или octave-like≥1; ADJ-76 OK), octave-окна — `|e|∈[950,1450]` знак по direction; полного A-прогона нет — не сравниваем; SYN/F1RT не приплетаем.
- **OWNER OK (~16:12, чат):** подтвердил список 15 окон, pad ±5.0 с, допуск ±0.5 с, критерий E3 ≥60%, E5-статусы/предикаты; **ОК на запуск E3/E5**. **006 запустил E3/E5 (в работе).** Результаты позже: отчёт `E3-E5-REPORT-2026-12-17.md` + JSON, verify 702_1.
- **Границы:** диагностика; код/дефолты/`F1_ALGORITHM_VERSION`/golden #1/rev 3.4/§4 не меняются; никаких новых параметров post-hoc; отрицательный результат = FINDING. **Новых пунктов для CEO нет.** Level 2 PASS NOT ACCEPTED; held-out — после research (commitment `80579b06…` неизменен).
