# 702_1 · G0 GATE · Center_2 ARTIFACTS-PACK + ADDENDUM · C2-QUALITY-PROGRAM · 2026-12-19

**От:** 702_1 (Quality Gate) · **Кому:** CEO, OWNER, 006, 009, Центр_2
**Дата:** 2026-12-19 17:35 MSK
**Основание:** 006 G0 prompt (порядок CEO: Center_2 публикует → 702_1 G0 → 009 G1 → CEO).
**Режим:** read-only; `src/` не менялся; commit/push нет; D0/EXP не запускались; sealed/blind не открывались; OWNER-метки не присваивались; оригиналы Центр_2 не переписывались.
**Среда:** WSL Ubuntu; распаковка zip в `/tmp/g0pack`; ffmpeg 7.1.5; Python 3.12; repo `/home/nikit/projects/beLive`, HEAD `bb72966`, branch `pitch-solutions-2026-12-10`, `src/` porcelain 90, dirty 473.

## 0. Вердикт G0

**G0 PASS WITH CONDITIONS** — целостность, аддендум F1–F5, rule-set (74/18/16/5 воспроизведены 113/113) и ключевые числа из артефактов подтверждены. Блокеров для G1 нет. Условия — doc-only уточнения формулировок (N1–N2) и два пункта для независимого пересчёта 009 (N3–N4).

## 1. Целостность — CONFIRMED

| файл | SHA-256 | статус |
|---|---|---|
| `C2-QUALITY-PROGRAM-ADDENDUM-2026-12-19.md` (26 460 Б) | `fcc06b0946597ad7e49ca80588b6bdfd39c1718b70b2fae5f3cb29e4cf968410` | ✓ |
| `C2-QUALITY-PROGRAM-ADDENDUM-2026-12-19-DATA.json` (28 045 Б) | `1d66b8b87bbe83d7171af350186a94ae9b61f2f8f85d65c3eda04066846b29db` | ✓ |
| `C2-QUALITY-PROGRAM-ARTIFACTS-PACK-2026-12-19.zip` (16 708 330 Б) | `4ed6c14faee63402baf10e648da33fec251ea36c8d573bdd196c77a352593b75` | ✓ |
| `C2-QUALITY-PROGRAM-ARTIFACTS-PACK-2026-12-19-LATEST.txt` (1 948 Б) | `f29cc2444c3165603f235f9636cb20cc9875a52a0048eacc0c91f9a592f4673c` | ✓ |
| Оригиналы MD / DATA (не изменены) | `1facac0c…` / `1ecb75a6…` | ✓ |

- Zip: 51 entry = 45 файлов + 6 папок; `SHA256SUMS.txt` `a6dac25a…` — **43/43 OK**; `MANIFEST.json` `e77c8c6a…` (43 файла: пути/bytes/sha256 — все совпали, 0 missing/mismatch); `README-START.txt` `56d74192…`.
- Состав: runners ×2, scripts ×12 (вкл. `c2_verify_ruleset.py`), out ×21, pcm (PCM-MANIFEST + head5s ×6), README, MANIFEST, SHA256SUMS. Лишних/недостающих нет.

## 2. Аддендум F1–F5 — CONFIRMED (все замечания закрыты)

- **F1 — закрыт.** `306 = 84 matched + 222 unmatched`; `113 = 84 raw-backed + 29 created`; net −193. Гистограмма unmatched: 1к 144, 2к 72, 3к 1, 4к 2, 5к 1, 8к 2 (222; ≤2к 216/222 = 97.3%). `killed_by_stabilization` переопределён как `unmatched_raw_events` (и продублирован в DATA-ADDENDUM `f1_arithmetic`). Сверил с `out/_levels.json`: 306/113/222/84/29 и гистограмма совпали.
- **F2 — закрыт.** 10/29 (34.5%) agree=0.0; из них 8 — контекст (вкл. E38 частично) + 2 — третья высота (BTB:E41 raw 53; Iskala:E1 raw 41/40/47); 19/29 (65.5%) agree≥0.5; 7/7 однокадровых agree=0 (6 контекст + 1 третья высота). Проверил по `_residual_windows.json`: совпало 1:1 (E6→64/ctx64, E9→71/71, E11→50,50, E25→50, E31→69, E34→64, E38→65+41, E40→50, E41→53, Iskala E1→41/40/47).
- **F3 — закрыт.** Creep:E3: класс сохранён (правила заморожены до результата), текст §3.3 исправлен; raw-окно 69×4 подтверждено (69.26–69.47), `flicker_after 0.556 ≥ 0.25` → R3; Hurt:E4 → R5 (UNCERTAIN). Оба помечены `edge_case=RAW_CONTENT_SUPPORTED`, счётчики 74/18/16/5 не менялись.
- **F4 — закрыт.** Опубликован полный rule-set R0–R5 (порядок, пороги 0.002 / 0.5 / 0.6 / 1.0 / 0.4 / 0.25). `c2_verify_ruleset.py` (их скрипт): 113, 0 расхождений, 74/18/16/5. **Моя независимая реализация R0–R5 на `_master_events.json`** (без их скрипта): R2 59 + R1 18 + R3 16 + R4 15 + R5 5 = 113, **0 расхождений**, 74/18/16/5 ✓. Трассировки E24 (R3: flicker_after 0.333≥0.25), E14/E10 (R5), Creep:E3 (R3), Hurt:E4 (R5) — совпали.
- **F5 — закрыт.** ID переименованы Q1..Q10 → V3..V12 (V1/V2 без изменений); таблица маппинга на 5 вопросов CEO Q1–Q5 (E.2) полная; §E.3 «что принципиально не докажет» (пп. 1–8) есть; запрещённые выводы зафиксированы.
- **«Снято» 29 vs 31 — зафиксировано.** 29 = residual (harm1); 31 = `gone_by_class.REAL_EXCURSION` (harm0); erratum про заголовок `c2_residual_windows.py` («31») отмечен.

## 3. Числа из артефактов — CONFIRMED

- **306/222/84/29 по трекам** (`_levels.json`): 11/64/119/66/16/30 = 306; 9/13/44/27/10/10 = 113; killed 4/55/88/44/10/21 = 222; backed 7/9/31/22/6/9 = 84; residual 2/4/13/5/4/1 = 29 ✓. Residual IDs: Hurt E3,E4; Lev E6,E8,E9,E10; BTB 13; Creep 5; Iskala 4; Hall 1 ✓.
- **4604 пар мерцания** (adjacent b−a=1): 288/1820/1362/369/413/352 = 4604 ✓; gap≤3 — 4815 (зафиксировано отдельно).
- **frame.voiced 48 375**: 4986/9245/9396/5859/6643/12246 ✓; conf gap 5135; fallback 599 (70/193/42/80/110/104), line-eligible 6 ✓.
- **FFT:** verdicts 48 EVENT_REAL / 49 CONTEXT_ONLY / 16 UNCERTAIN ✓; ctx_ctx_rate median **0.4375** (54/113 ≥0.5) ✓. Согласие с YIN 62.6%/9.6% — считает `c2_fft_matched.py` на полном PCM при запуске (в JSON не сохраняется) — см. N3.
- **harm0:** stab events 9/9/25/31/8/9 = 91 ✓; сопоставление по правилу overlap>0 & inter/min≥0.5 & та же direction (как в `c2_build_json.py`): **survive 64 / gone 49 / new 27**, gone_by_class 31/12/4/2 ✓.
- **Parity:** сегменты и ноты 6/6 exact (2890/1415); point-voiced 43 240/43 240; events 113/113 matched (t_start max dev 0.333 мс); `cents_diff>1¢` — 7 точек (Creep 4, Iskala 3; >5¢ — 4: Creep 1, Iskala 3, Iskala max 1200¢) — совпали с нашими 7 unstable-точками C3, вне окон 113.
- **7 unstable точек:** совпали с C3-списком (Creep 146.24/148.629/162.731/197.568; Iskala 135.211/135.232/135.253).
- **`_residual_windows.json`:** 29 окон; регенерировал штатным скриптом (пути → pack/out) — вывод **байт-идентичен** оригиналу (SHA `7ac084a2…`, 18 175 Б) → детерминизм подтверждён.
- **PCM:** PCM-MANIFEST: 6 f32, total 292 841 832 Б; head5s ×6 — SHA совпали с manifest. **Пере-декодировал Hurt из mp3 пакета 006 командой из манифеста** (`ffmpeg -af pan=mono|c0=c0 -ar 48000 -f f32le -c:a pcm_f32le`): 41 578 788 Б, SHA **`7832ee714a81aa3748565c9bbca88c2dec8cadebec257bb866bb706f2256952e`** — совпало с manifest/LATEST/отчётом ✓. head5s Hurt vs наш Tier A Chrome PCM: max |Δ| 1.8e-5, rms 1.1e-7 (декодер-уровень, не байт-в-байт; 10 394 697 vs 10 394 696 сэмплов).

## 4. Границы/гигиена — CONFIRMED

- `src/` не менялся: porcelain 90, dirty 473, HEAD `bb72966`, branch `pitch-solutions-2026-12-10`; 3 файла v1.1 в том же статусе (M PitchCanvas, ?? render-projection.ts, ?? test.tsx). Commit/push нет.
- Оригиналы отчёта/JSON Центр_2 не изменены (SHA совпали). Аддендум/артефакты — его папка; в наш репо ничего не вносилось.
- Запрещённых выводов не нашёл: музыкальная правильность NOT ESTABLISHED; FFT — слабый сигнал; harm0 — Tier-B preview ≠ EXP-01c; minNoteMs — симуляция (порог не менялся); display-tier — черновик; видимость ≠ пиксели; OWNER-метки не присваивались; MorningDaw не использован.

## 5. Замечания (doc-only, не блокеры)

- **N1 (формулировка).** В аддендуме/оригинале «Hurt raw-строки побитово равны shipped Tier A (midi 10150/10150, midiF |Δ|<0.01)»: «побитово» неточно — midi идентичны, но midiF в пределах <0.01 пт; PCM ffmpeg vs Chrome не байт-в-байт (1 сэмпл разницы, max |Δ| 1.8e-5). Корректно: «midi-идентичны; midiF <0.01 пт; декодер-уровневые различия».
- **N2 (parity, minor).** Frame-level: у Creep `voiced_only_dump=2` (2 кадра, cents non-null только в dump); point-voiced 43240/43240, segments/notes 6/6 identical; 7 точек >1¢ — известные unstable-точки, вне окон 113. На числа не влияет.
- **N3 (FFT agreement).** 62.6%/9.6% не сохранены в `out/` (печатает `c2_fft_matched.py` на полном PCM); без полного PCM (в pack только head5s) я их не воспроизвёл — 009 может пере-декодировать Hurt (SHA `7832ee71…` подтверждён) и перезапустить скрипт.
- **N4 (PCM 5 треков).** Полные f32 не в zip (292 МБ); SHA 5 PCM (кроме Hurt) не пере-декодировал — в manifest; 009 может пере-декодировать по `decode_cmd` и сверить SHA.
- **N5 (порог эвристики).** Классификатор чувствителен к узкому порогу flicker 0.25 (E24 0.333 vs E14 0.222) — зафиксировано в аддендуме как свойство эвристики; классы — страты-кандидаты, не вердикты. `c2_residual_windows.py` заголовок «31» — устаревший комментарий (аддендум фиксирует).

## 6. Что рекомендую 009 на G1 (независимый пересчёт)

1. Повторить R0–R5 по `out/_master_events.json` (своя реализация) → 74/18/16/5, 0 расхождений.
2. Сверить `_levels.json` (306/222/84/29, гистограмма, 4604, 48375, 5135, 599/6) с raw-дампами `out/{Track}.json` (rawEvents/stabEvents/rawRows).
3. Пересчитать harm0-matching (overlap>0, inter/min≥0.5, direction) → 64/49/27, gone 31/12/4/2.
4. Пере-декодировать Hurt (и при желании остальные 5) по `decode_cmd` → SHA `7832ee71…`; перезапустить `c2_fft_matched.py` для 62.6%/9.6% (или зафиксировать NOT_VERIFIABLE без полного PCM).
5. Проверить `_residual_windows.json` регенерацией (байт-идентичность) и 10 agree=0 (8 контекст + 2 третья высота).
6. Сверить 113 событий `out/{Track}.json` с `EXP03R-ANNOTATION-TABLE-v3` и `c6join-113-events-v1.json` (frame ranges, joinStatus, visibility).

## 7. Итог для CEO/OWNER

- **G0 PASS WITH CONDITIONS**; блокеров нет; условия — doc-only N1–N2 (поправить формулировки в следующем аддендуме/errata, не переписывая артефакты) + N3–N4 для 009.
- 74/18/16/5 и все ключевые числа подтверждены независимо 702_1 (в т.ч. из наших raw-дампов и собственной реализацией правил); можно передавать 009 на **G1**.
- Границы: F1/R2/painter/DPR/пороги FROZEN; новых GO нет; commit/push — OWNER.

— 702_1 · 2026-12-19
