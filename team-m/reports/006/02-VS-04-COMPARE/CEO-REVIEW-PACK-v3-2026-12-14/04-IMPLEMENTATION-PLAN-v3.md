# 04 · ПЛАН РЕАЛИЗАЦИИ · v3 (после CEO REVIEW)

**Дата:** 2026-12-14 · **Статус:** обновлённая версия плана с учётом решений CEO
**Статусы CEO:** Phase 0 — ACCEPT WITH CORRECTIONS (этот v3); Phase 1 — APPROVED AS PLAN (execution requires OWNER GO);
Phase 2 — APPROVED AS PLAN; Phase 3 — Path A recommended; Phase 4–5 — **DEFERRED**.

---

## Phase 0 — DONE (v3)

- 8 REQUIRED CORRECTIONS закрыты (см. `01-CORRECTION-LOG.md`); `data/` — воспроизводимые входы + SHA.
- **Gate:** CEO re-review → затем отдельный OWNER GO на исполнение фаз.

## Phase 1 — Source 05 + синтетика + sync (план одобрен; исполнение — по OWNER GO)

Уже произведено по OWNER GO до ревью (раскрыто, `PHASE1-DISCLOSURE.md`, не входит в этот ZIP).
Ниже — уточнённые требования CEO к Phase 1 (учтены в `PHASE-1-SOURCE05/`, дополнить при ревью):

| # | Требование CEO | Как выполнено/дополнить |
|---|---|---|
| 1 | Зафиксировать версию и параметры | `CREPE-ENV.txt`: Python 3.12, torch 2.6.0+cpu, torchaudio 2.6.0+cpu, torchcrepe, numpy; `run_crepe.py`;Praat parselmouth 0.4.7; pYIN librosa 1.0.1 |
| 2 | Зафиксировать SHA входного аудио | vocals.mp3 `875b9275…`; FLAC decode SHA = raw SHA `30e85f26…` |
| 3 | Проверить на синтетике с известным F0 | `SYNTH-CALIBRATION.md` (pYIN, Praat, CREPE) |
| 4 | Отдельно weak-fund / strong 2nd | да: `weak_fund_277` (pYIN +1200c; Praat/CREPE 0) |
| 5 | Сохранять вероятности, не только MIDI | pYIN `prob`, CREPE `prob` (periodicity), Praat voiced; CSV хранят `prob` |
| 6 | Не скрывать расхождения | `SOURCE05-MATRIX.md`, `source-matrix-37.csv`, список 7 disagreement |

Остаётся: **1.4 sync-probe** (синтетический сигнал с известным onset; измерить задержку трекеров;
закрыть вопрос sync-uncertainty); при желании — RMVPE (если CEO захочет именно его).

## Phase 2 — OWNER annotation (план одобрен; метки под контролем OWNER)

- Формат: `owner-labels.template.csv` (`labelId, t0_s, t1_s, what_owner_sees, confidence, where, note`).
- OWNER annotation — человеческое свидетельство с confidence; не «безусловный арбитр».
- Задача: 5–10 слепых меток; применить к 7 SPORNYM интервалам и 1 AUDIO_SUPPORTED (142.266).
- Acceptance: таблица «источник → уверенность», статус PRELIMINARY→OWNER-ANNOTATED; несогласия сохраняются.

## Phase 3 — контур 04 (CEO: Path A — offline pitch-core-v2 — RECOMMENDED; не GO)

**Принципиальное условие CEO:** нельзя просто вызвать `pitch-core-v2.ts` и назвать это контуром PitchLine.
Нужно доказать, что runner воспроизводит **именно Reference-путь 04**:

| Шаг | Задача | Acceptance |
|---|---|---|
| 3.1 | Зафиксировать точный состав Reference-пути 04 (адаптер, окно, decision gate, sample rate, параметры, последовательность обработки) по коду; SHA файлов | список модулей + SHA (TREE-ID) |
| 3.2 | Runner: `04-contour-44k.csv` (t,f0,midi,conf,voiced,cents,dipStats) на 44.1 kHz mono | 2 прогона → идентичный SHA |
| **3.3** | **Runner parity proof**: тот же вход прогнать через browser reference path (или контрольный эталон из кода) и сравнить выход покадрово | совпадение (0 расхождений в f0/voiced в пределах машинной точности); иначе runner НЕ признаётся контуром 04 |
| 3.4 | Сравнение 04 ↔ Source 03/05/04 тем же методом | `04-vs-reference-events.csv` + `F1-BUG-PROFILE-04.md` |
| 3.5 | (если Path B) браузерный скрин с ref-линией — только как визуальная проверка | отдельный статус NOT-CANONICAL |

Phase 3 execution — только после OWNER GO.

## Phase 4–5 — DEFERRED (решение CEO)

Что **не** замораживаем сейчас:
- пороги 20/50 cents, 80 ms, 80% — предложения, не утверждены;
- `octave_glitch_per_min = 0` — НЕ универсальный критерий; сначала определить, что считается ошибкой
  (с учётом реальных голосовых скачков) и объём проверенных данных.

Когда вернёмся (после Phase 1–3):
1. Зафиксировать определения ошибок (по событиям source vs 04, а не «на глаз»).
2. Baseline 04 на той же песне + покрытие.
3. Метрики: считать по 37 интервалам + общий F0-дрейф (median/p90), voiced recall, latency;
   без «абсолютных» нулей октавных глитчей до понимания базы.
4. Golden set: 9 окон этой песни; затем 8 песен (`Референсы`) для обобщения.
5. Regression harness: каждый прогон — JSON + SHA входов; сравнение с baseline.

## Открытые решения / запросы

1. CEO re-review v3 → подтвердить закрытие 8 corrections.
2. OWNER: 5–10 OWNER annotation (Source 04) + выбор момента для Phase 3.
3. Phase 1.4 sync-probe: разрешить/подтвердить выполнение (или отложить).
4. Возврат Phase 4–5 — как отдельное решение CEO после Phase 1–3.
