# G1 RUNNER CHECKLIST · TIER A PARITY SMOKE · HURT · 2026-12-19

**Статус:** checklist для review CEO; G1 HOLD — запуск только после review EXP-01R v2 + отдельного OWNER GO. Код/F1/R2/пороги не менять.
**Основание:** EXP-01R v2 `e3e87d21…`; 006 G0-ENV-01 `f0f5916f…`/`c20114f5…`; 702_1 readiness v2/v3.

## 0. Предусловия (G0 — уже PASS 6/6)
- optionsKey == `48000|2048|1024|off|harm1|res0|off|dbg0|0.15|0.012|0.8|0.1|0.1|70|2|4|0.07|oct0|sub0|leg0|dip0|spk0`.
- algorithmVersion == `f1-v2-2026-12-11-ab`; params == f1Params(48000,1024) (jumpCents 300, confirmFrames 2, gapBreakMs 32, minNoteMs 128, windowMs 149.3333, lineConfFloor 0.5, confFloor 0.12, depthScale 1, transitionMs 0).
- vocalsSha256 == `sha256:32d5be30c44a6b39d58baebf9671d6a48b88e1ae2841dbc6edddba0fe0a9ebef` (Hurt stem).
- base.mjs SHA `5dcb1fe6ba236ef55093aaacee7d46e263382b6dcb0b79bdefa616d94138710b`; build source == src/sandbox702 (6 файлов SHA match).

## 1. Вход Tier A PCM Hurt (заполняет 006)
| поле | значение |
|---|---|
| источник | Chrome 160.0.8195.19, `OfflineAudioContext(1,1,48000).decodeAudioData` → `getChannelData(0)` |
| канал | LEFT (Branch A; numberOfChannels=2) |
| sampleRate | 48000 |
| channels | 1 (экспортированный LEFT f32) |
| sample count | **10 394 696** |
| длительность | 216.556 с |
| PCM SHA-256 | **PENDING-006** (вставить после экспорта; путь `pcm-tier-a/hurt_left48.f32`) |
| RMS-профиль | PENDING-006 (по 1-с блокам) |

## 2. Шаги runner (Hurt)
1. Проверить SHA/length PCM; STOP при расхождении.
2. Загрузить dump `raw/f1-contour-JohnnyCash-Hurt.json`; проверить optionsKey/version/params/vocalsSha/segments=218/notes=151/points=10150/voiced=4415.
3. Для каждого кадра i=0..N-1: offset=i*1024; `detectFrameMidi(pcm[offset..offset+2048], 48000, opts22)`; записать midi/midiF/depth/rms/amb/octFlag.
4. `stabilizeFrames(rows, {octaveDipLift:false})`.
5. Построить точки F1: `tSec=(off+1024)/48000`; `cents=(midiF ?? midi)*100`; `conf = frame.voiced ? clamp(1-depth,0.05,1) : 0`; `point.voiced = cents!=null && conf>=0.5`; `frame.voiced = (midi!=null)`.
6. Сравнить с dump:
   - count: 10150 == 10150;
   - voiced: 4415 == 4415;
   - tSec: по индексу кадра (точное равенство/1e-9);
   - cents: tol 1e-3 + publish max|Δ| (ожидаем 0 в Tier A);
   - segments 218, notes 151 (counts; при возможности — полное сравнение).
7. Tier B (опционально, отдельно): ffmpeg/иной декодер → те же шаги; статус `CROSS_DECODER`; frame count/voiced exact, |Δcents|≤5¢ (max/p95), event-set 113/113; НЕ formal parity; не спасает провал Tier A.
8. Отчёт: `G1-RESULT-Hurt-{date}.json` + MD; поля: PCM SHA/length, optionsKey, version, counts, max|Δcents|, mismatches list (класс: count/voiced/cents/order/segments/notes), verdict PASS/FAIL/NOT_VERIFIABLE, runtime; SHA.

## 3. Критерии
- **PASS Tier A:** count/voiced/tSec exact; cents max|Δ| ≤1e-3 (или 0); segments/notes exact.
- **FAIL:** любой mismatch → STOP + FINDING, чинить harness не код; перечислить классы mismatch.
- **NOT_VERIFIABLE:** Tier A PCM/Chrome 160.0.8195.19 недоступен; Tier B не заменяет PASS.
- **После PASS Hurt:** тот же runner на 5 остальных треках (Tier A); затем EXP-01b/01c — отдельными GO.

## 4. Что НЕ делает G1
- Не запускает EXP-01b/01c/02R/03R; не меняет код/F1/R2/пороги; не присваивает OWNER-метки; не трогает D0/C1/A/held-out.

*702_1, 2026-12-19. Prep only; no run.*
