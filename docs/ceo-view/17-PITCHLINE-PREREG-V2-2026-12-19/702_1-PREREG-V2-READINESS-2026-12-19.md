# 702_1 · PRE-REG V2 READINESS PACKAGE · 2026-12-19 22:30

**От:** 702_1 через OWNER · **Кому:** CEO GPT-11, 007, 006, Центр_2, Гвен_2
**Статус:** PRE-REGISTERED / NOT RUN. CEO REVIEW SYNC-2 (архитектура) + новые SHA; исполнение — только после отдельного GO OWNER. Код/F1/R2/пороги/`preferHarmonicOctave` не менялись; D0/C1/A/held-out не тронуты.

## 1. G0-ENV-01 (006, 22:28) — PASS 6/6, Branch A

- `browser.version()` = **160.0.8195.19**; UA HeadlessChrome/160.0.0.0.
- `decodeVocals` → AudioBuffer: **numberOfChannels = 2** (Hurt, Levitating) при `OfflineAudioContext(1,1,48000)` → `getChannelData(0)` = **LEFT**, не mono-downmix.
- Длины: Hurt **10 394 696** сэмплов (216.556 с), Levitating **9 747 695** (203.077 с), 48 кГц. Chrome vs ffmpeg swr: Levitating 9 747 695 vs 9 747 696 (1 сэмпл) — Tier A только browser-native.
- G0-сверка: optionsKey, algorithmVersion, params, vocalsSha256, counts (points/voiced/segments/notes) == bounces — **6/6, 0 расхождений**.
- Отчёт 006: `006-G0-ENV-01-2026-12-19.md` `f0f5916f…` / `.json` `c20114f5…`.

## 2. Pre-reg v2 — файлы и SHA

| Эксперимент | JSON | SHA-256 |
|---|---|---|
| **EXP-01R** (raw vs stabilized; parity Tier A/B; formula fix) | `exp01r/EXP01R-PREREG-2026-12-19.json` | `e3e87d219016ecb61209837d493eb13b1acbfe6b84a98077c42de0f15673453f` |
| **EXP-01b** (raw-side canon + created/preserved/erased/shifted) | `exp01b/EXP01B-PREREG-2026-12-19.json` | `6fc4adc95886ee72dc8af814c227cc06e6ab4d8f343c1c56c035888d70c620a5` |
| **EXP-01c** (harm0/harm1 isolated A/B) | `exp01c/EXP01C-PREREG-2026-12-19.json` | `af2374be51875a8be74dde12cb2aadb3296c216ccc581a0f11cfffbd4d0ecc80` |
| **EXP-02R** (acoustic evidence, amended) | `exp02r/EXP02R-PREREG-2026-12-19.json` | `e7b8b7309259f09d972d37c498ed9b46b3a4b60a316888b0eda543b73a561630` |
| **EXP-02R-FG** (fine-grid hop256, separate) | `exp02r/EXP02R-FG-PREREG-2026-12-19.json` | `3e68e3b0bacb21c7e1717560dfb03dad0ed0953e1cfeae4550a4fe1980364374` |
| **EXP-03R** (annotation protocol) | `exp03r/EXP03R-PREREG-2026-12-19.json` | `08220cf68827ba8d3d56127ad035d7634940c994fdd21c13819f421467713567` |
| EXP-03R table CSV / JSON | `exp03r/EXP03R-ANNOTATION-TABLE.csv` / `.json` | `b96622562aaf3c82f0b98fad6386a686699089a88f90cdf0ec01ca62c8841e25` / `cca9140bc696cff520622581fbfbd2716105f8602454b49d2c105e2e210f2887` |
| EXP-03R blind sheet CSV / JSON (seed 20261219) | `exp03r/EXP03R-BLIND-SHEET.csv` / `.json` | `6740dd02d9b95d26239be6de0428af6c3e34c7f55cbe4a14e61b0e6fa6723811` / `9b5b5df8ee81d2da02e96e0abc68ef90894ac0121b2105715ece24753416c6c5` |

Копии: `team-m/reports/observations/newtracks-2026-12-18/exp01r|exp01b|exp01c|exp02r|exp03r/`; пакет для CEO/OWNER: `C:\Users\nikit\Downloads\702_1-PREREG-V2-2026-12-19\`.

## 3. Что исправлено (v1 → v2)

**EXP-01R (A1–A11):** формула `cents=(midiF ?? midi)*100`; `conf=frame.voiced?clamp(1-depth,0.05,1):0`; `point.voiced=cents!=null && conf>=0.5`; Tier A (Chrome 160.0.8195.19, LEFT@48k PCM f32 + SHA + length + RMS; parity count/voiced/tSec/cents 1e-3 + max|Δ|/segments/notes) / Tier B (`CROSS_DECODER`, |Δcents|≤5¢, event-set 113/113; не спасает провал Tier A; Tier A недоступен → `NOT_VERIFIABLE`); 22 поля optionsKey; dump.params/vocalsSha256/algorithmVersion; stabilize exact (медиана-5 + midiF-фолдинг ±6 + мост ≤2; suppress не вызывается); voiced raw двумя определениями (V_conf primary, V_midi secondary); окна по индексам; `octFlag` не доказательство; EXP-01b/01c отдельно.

**EXP-01b:** raw-псевдоконтур (raw rows до stabilize, без median/fold/bridge) → замороженный VJ-core (Lmax 8, G1, C3, agree2, jump 11–13, pc≤1, ctx median) → matching raw↔stab (same direction + overlap>50% or start ≤2 hops): created/preserved/shifted/erased; raw runs 9–16 отдельно (hidden long); alternation rate, bimodality, median_created; серии пересчитываются; ничего не «истина/вердикт/автофикс». (Базовая версия; 007 chain 001→002→001→009 уточняет спецификацию.)

**EXP-01c:** harm0 vs harm1; единственный переменный `preferHarmonicOctave`; тот же PCM Tier A LEFT@48k; те же 21 поле/стабилизатор/окна; raw rows / stab rows / contour events раздельно; created/removed/preserved/shifted × direction × AUX × track/series; 31 down-ctx, 7 real down (Creep E27; BTB E8/E13/E17/E30/E35/E38), 44 down, 47 up; predictions/falsifiers; не «harm1 плохой/хороший» по счёту; default не менять.

**EXP-02R (B1–B10):** LEFT@48k; strict event vs padded ±2 frames; clean-context маска (48/113 загрязнены); интерполяция lag (rounded+interp); 2τ>W/2 low_confidence (13/113, все Hurt); 2τ>738 политика; Гёртцель k·f0 + расширение отдельно; harmonic_energy/odd_even/harmonic-to-total — **вспомогательные** (harm1 циркулярен); ACF/CMND/субгармоника/вибрато/onset/тембр/слух — независимые; dual-template, субгармоника (k+0.5)·f0, periodicity strength; n_frames при агрегатах; delta к before/after раздельно; within-series пары (11 смешанных, 9 чистых) + bootstrap по сериям + track-level; без классификатора/порогов; stereo/pan P1 отдельным проходом.

**EXP-02R-FG:** отдельный fine-grid 1024/256 (5.33 мс) на LEFT@48k; onset/flux + вибрато-когерентность (детектор = масштабированная копия вибрато контекста; два голоса = независимые; субгармоника = полуцелые линии/чередование периода); не «более истинный», отдельная таблица.

**EXP-03R:** `MULTIPLE` возвращён; `confidence_pitch/role/event`, `evidence_note`, `line_join` (LOCAL_EVENT/LINE_COMPATIBLE/LINE_JOINED/OTHER_LINE/NONE/UNKNOWN); blind sheet seed 20261219 (только blind_id/event_key/snippet_file, без track/direction/source/AUX); controls 20–25 (spec; manifest to be generated before annotation); retest 10–15 ≥24 ч κ; два прохода; playback −23 LUFS, loop, stereo+mono, без time-stretch в проходе 1, спектрограмма только проход 2; три причины октавы; line-joinability отдельно; selective prediction/risk-coverage (coverage, abstain_rate, risk_on_covered, risk_by_class, curve; без tuning); C1 отдельно.

## 4. Ворота и порядок

`G0 [PASS 6/6] → G1 Tier A/B parity smoke Hurt → EXP-01b → EXP-01c → EXP-03R → EXP-02R / 02R-FG → final join`.
- EXP-01R должен быть одобрен до G1; G1 — его smoke.
- Tier A недоступен → `NOT_VERIFIABLE`, не PASS через Tier B.
- v1 (`d0d3e353…`, `5e5ae5ec…`, table `8e9d2ae5…`) — исторические, не запускаются.
- C1 (13 меток OWNER) и D0 — без изменений; 113 событий EXP-03R — отдельный annotation dataset.

## 5. Открытые пункты перед запуском

1. 006/702_1: сгенерировать 20–25 контролей (no-event snippets, matched RMS/voiced/track) + `EXP03R-CONTROLS-MANIFEST` (SHA) до аннотации; в blind-лист контроли подмешиваются отдельным проходом/рандомом (решение с Гвен_2).
2. Центр_2: план EXP-01c (PREP-EXP-01c) — свести с нашим EXP-01C pre-reg (доп. детали/falsifiers) до финального SHA; методика Tier A/B — сверить с EXP-01R.
3. Гвен_2: review EXP-03R/статистики; cross-review EXP-01C.
4. 007 chain: EXP-01b спецификация (001→002→001→009) — учесть в EXP-01B (новая ревизия SHA при изменениях).
5. CEO: review v2 (EXP-01R/01b/01c/02R/03R) → GO/NO-GO; финальное GO — OWNER.

*702_1, 2026-12-19 22:30. Prep only; no runs.*
