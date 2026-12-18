# 702_1 → CEO · PREPARATION PACKAGE: SNAPSHOT R2 + PRE-REG EXP-01/02 + EXP-03 · 2026-12-18

**От:** 702_1 · **Кому:** CEO GPT-11, OWNER, 007 · **Основание:** CEO OWNER-SAFE GO · PREPARATION (2026-12-18).
**Статус:** подготовительный этап выполнен; **EXP-01/02 не запускались**; код не менялся; D0 не запускался; C1 не трогали; A/held-out не трогали.

## 1. Свежий read-only snapshot (HEAD `b3d125d`)

- **Пакет:** `C:\Users\nikit\Downloads\702_1-CEO-F1-SNAPSHOT-2026-12-18-R2\` (0.6 МБ; копия в `team-m/reports/quality-gate/octave-jumps-2026-12-18/CEO-F1-SNAPSHOT-2026-12-18-R2/`); сводка `702_1-CEO-F1-SNAPSHOT-2026-12-18.md`.
- **HEAD:** `b3d125d86dcc770d276d03f6d5ba57a1dedd4ad7`; branch `pitch-solutions-2026-12-10`; dirty tracked **261** (src **52**); untracked **2032** (889 МБ, список с SHA — `untracked-files.jsonl`).
- **Consistency:** PASS — HEAD, `git status` hash и SHA всех скопированных файлов сверены до/после; `status hash` `23bbe31f6feaba9a654a3ec617508ec30d99c72a6b2fe530a29beeedd99cf180` до == после.
- **MANIFEST.json** `d5fbc0c67f618e8a5f33b5ed7994724aa995e554685b06af384cf61f95244066`; **MANIFEST.md** `f7212692536a0d6e616ad22df3d72338cb98bdc7b0d6e7743f9090c97874f94a`; **data-index.json** `c4ff38c6a7611405f04e537b30309bcc80e6bfd96ee967479ee494d87354745c`; **SHA256SUMS.txt** `be691b237a5fb39e1303f5e95eff9a787c5ef75a7577826b2aef69a695763116` (33 файла, `sha256sum -c` 33/33 OK).
- **Состав:** P0 (f1-source, upcoming-notes, buildContour, f1-precompute, f1-persistent-cache), P1 (4 теста F1/R2, sandbox `octave-bounce-analyzer.ts`, `PitchTimeline.*`, `PitchFullscreen.*`, 2 теста, канон `vj_metric_v2.py`, `vj_newtrack_check.py`, `base.mjs`, C2 freeze, pre-reg/anomalies), `data-index.json` (6 треков: F1-дамп, экспорт таймлайна, канон vj-check, MorningDaw aux — с SHA). Для dirty tracked — `diffs/*.diff` + diff-stat.

## 2. Pre-registration EXP-01 и EXP-02 (заморожены, не запускались)

- **EXP-01 · Raw vs Stabilized** — `exp01/EXP01-PREREG-2026-12-18.json` SHA `d0d3e353b267dc42e86230f3deac8facac84e7240544adae1c5e258687fa5e47` (+ `.md` `554001d4…`).
  - Parity gate первым: офлайн `detectFrameMidi` (2048/1024, 48k mono, octMode off, octaveDipLift false) → `stabilizeFrames` → точки контура; сравнить с F1-дампами (count, tSec 1e-6, cents 1e-6, voiced exact). **0 расхождений на всех 6 треках; любое — STOP, FINDING, анализ не начинать.**
  - Классы raw на событии: `raw_bounce` (raw_run_frac ≥0.5), `raw_clean` (raw_ctx_frac ≥0.8, run=0), `raw_gap`, `raw_partial`; кросс-таб с источником/направлением/треком/серией; raw vs stab midiF/depth/rms/conf; created/preserved/removed by stabilize.
  - Описательно; без PASS/FAIL и подгонки порогов; негатив = FINDING.
- **EXP-02 · Acoustic Evidence** — `exp02/EXP02-PREREG-2026-12-18.json` SHA `5e5ae5ec64229fdbd0b8b384efc9086ef7150bc9b1ad54245345a476b5cc629a` (+ `.md` `48929d80…`).
  - Окна: event `[tStart−0.05, tEnd+0.05]`, context before/after ±(0.2…1.0 с).
  - Признаки: RMS, spectral flux/onset, harmonic energy (k=1..4 для ctx_f0 и run_f0), harmonic-to-total, odd/even, ACF r(τ/2, τ, 2τ), CMND d(τ/2, τ, 2τ), spectral centroid, локальная устойчивость (std cents, mean/min conf).
  - Агрегация median/max по событию + delta к контексту; распределения по классам (aux, raw_class, направление, источник); без обучения и порогов; негатив = FINDING.

## 3. EXP-03 · Voice Attribution — подготовка для OWNER

- **Папка:** `C:\Users\nikit\Downloads\702_1-PREP-EXP01-03-2026-12-18\` (копия в `observations/newtracks-2026-12-18/exp03/`).
- **События:** 113 (6 треков) — таблица `EXP03-ANNOTATION-TABLE.csv` SHA `8e9d2ae55f1ff596fe7cb24e67d59e86c5ce5f69467b585056feafd303ee58ae` / `.json` `c347b0ea7aae1c331f30f1ca50f267a0a12e5205a111e56389b10f80e1d07027`.
- **Три независимых измерения (заполняет OWNER):** `pitch_status` (`REAL_PITCH/ARTIFACT/UNCERTAIN`), `voice_role` (`LEAD/BACKING/DOUBLE/UNKNOWN`), `musical_event` (`NOTE/REGISTER_SHIFT/TRANSITION/OTHER/UNKNOWN`); `morningdaw_aux` предзаполнен (note_at_run / continuous_ctx / other / NOT_AVAILABLE); пустые поля = `PENDING_OWNER`; `UNKNOWN` — валидный ответ.
- **WAV-сниппеты:** `snippets/<Track>/<Eid>.wav` — ±1.5 с вокруг события, vocals stem 44.1 кГц stereo 16-bit PCM, 113 файлов, 61.1 МБ; манифест `SNIPPETS-MANIFEST.json` SHA `e5ae75a3a1b67fb293f8411e6f9219d1ebc6d01c3fbc101ae26a6a3d3644d086` (event_id, t0/t1, snippet SHA, source audio SHA, sr, channels).
- **Правило:** MorningDaw — `pseudo_reference`, не подтверждает LEAD/BACKING; автозаполнение запрещено.

## 4. Чего НЕ делал (границы соблюдены)

- EXP-01/02 не запускал; код (production/sandbox) не менял; F1/R2/`stabilizeFrames`/`buildContour` не трогал; авто-классификацию не запускал; D0 не запускал; C1 не менял; A-корпус и held-out не трогал; commit/push нет.

## 5. Следующий шаг

После ревью snapshot и pre-reg — отдельное GO на **EXP-01** (сначала parity gate; при 0 расхождениях — анализ 113 событий), затем **EXP-02**; параллельно OWNER слушает сниппеты EXP-03 и заполняет три измерения. До результатов — никаких решений о resolver/автоудалении.

*702_1, 2026-12-18. Read-only; preparation only.*
