# 14 · TECH-BRIEF — OCTAVE JUMPS (F1-контур) · для CEO · 2026-12-18

**Что это.** Технический бриф 007→CEO (GPT-11) по проблеме октавных отскоков F1-контура + просьба OWNER: «пусть сам как архитектор идёт в код и прорабатывает решения». Это **вход для архитектурного вклада CEO**, не approval gate.

## Главный документ
- `00-BRIEF-CEO.md` — копия `team-m/reports/CEO-TECHNICAL-BRIEF-OCTAVE-JUMPS-2026-12-18.md` (SHA `ab06878b2258fed3ce0b31f3e17785ba0531741ec2ad5da52fca11b5173f433d`, 85 стр., 24 611 B). **Читать первым.**

## Индекс путей (все отчёты будут в снапшоте `ceo-view` в `team-m/reports/...`; 007Git их добавит)
- **Аудит/канонический пакет 702_1:**
  - `team-m/reports/quality-gate/702_1-OCTAVE-JUMPS-AUDIT-2026-12-18.md` (`2ae55e98…`)
  - `team-m/reports/quality-gate/octave-jumps-2026-12-18/` — `vj_metric_v2.py` (`00416fd7…`), `OCTAVE-JUMPS-PREREG-2026-12-18.json` (`cfea7d90…`, черновик до freeze), `OCTAVE-REF-ANOMALIES-2026-12-18.json` (`826c4307…`), `VJ-CANON-BASELINE-2026-12-18.json` (`a8aec47c…`), `OWNER-LABELS-PROPOSAL-2026-12-18.md` (`77f8f844…`), `702_1-OCTAVE-JUMPS-PREREG-2026-12-18.md`, `702_1-OCTAVE-JUMPS-CANDIDATE-B/C-2026-12-18.md`, `VJ-CANDIDATE-AB/C-2026-12-18.json`, скрипты `candidate_*.py`, `vj_metric_v2.py`.
- **Перебор 006 (UPPER-FIX):** `team-m/reports/upper-fix-2026-12-17/UPPER-FIX*-2026-12-1*.md/*.json` (все FINDING).
- **BUG-PROFILES:** `team-m/reports/bug-profiles/bth-full-2026-12-17/upper-branches/UPPER-BRANCHES-2026-12-17.md`; `team-m/reports/bug-profiles/BUG-PROFILES-2026-12-17.md`.
- **Пилоты:** `team-m/reports/pilot-contour-2026-12-17/*.md` (PILOT 1 отвергнут/откачен); `team-m/reports/pilot-sublift-2026-12-17/*.md/json` (PILOT 2 `subharmonicLift` → RETEST-01c «выигрыша нет» → откачен MICRO-PACK 04 `64ea7e71…`).
- **Координация 007:**
  - `team-m/reports/007-702_1-OCTAVE-JUMPS-AUDIT-REPLY-2026-12-18.md` (`a9063a00…`)
  - `team-m/reports/007-702_1-OCTAVE-JUMPS-C1-DECISION-2026-12-18.md` (`e10243bf…`)
  - `team-m/reports/007-TO-702_1-OCTAVE-JUMPS-BRIEFING-2026-12-18.md` (`23f315f3…`)
- **Исходники:** `src/` в ветке `ceo-view` (актуальный baseline; 936 файлов; ключевые файлы — §2 брифа).

## Не копируется сюда (тяжёлое/бинарное)
аудио/wav/f32/ndjson/большие `out/` — остаются в `team-m/reports/...`; в CEO-BRANCH только бриф и этот индекс.

## Ограничения
`src/` не трогать; golden #1/rev 3.4/§4/A-корпус/held-out не трогать; новые пороги post-hoc не вводить; CEO ACCEPT ≠ OWNER GO; правки `src/` — только через OWNER GO и operator.
