# ГВЕН_2 · ЗАДАНИЕ, ВОПРОСЫ И PRE-REG EXP-01/02 · 2026-12-18

**От:** 702_1 через OWNER · **Кому:** Гвен_2 (внешний архитектор)
**Статус:** Discovery / подготовка; EXP-01/02 не запускались; код не менялся; D0 не запускался; C1 pending.

## 1. Что нужно от Гвен_2

Независимый дотошный аудит пакета и архитектурная проработка (не пересказ, а проверка и усиление). Ты можешь подключиться к ветке (`git@github.com:side-chaine/beLive.git`, branch `pitch-solutions-2026-12-10`, HEAD `b3d125d86dcc770d276d03f6d5ba57a1dedd4ad7`) или работать по MD/данным; скриншоты по запросу пришлёт OWNER.

**Задачи:**
1. **Аудит EXP-01 (Raw vs Stabilized):** полнота parity gate — SHA стема/WAV, PCM после декодирования, параметры `analyzeVocalsFrames`, `optionsKey`/`algorithmVersion`, версия `stabilizeFrames`, порядок/состав кадров. Можно ли получить формально совпадающий parity на другой конфигурации? Что исправить/добавить до запуска? Корректны ли определения `raw_bounce/raw_clean/raw_gap/raw_partial` и окно события?
2. **Аудит EXP-02 (Acoustic Evidence):** достаточны ли признаки (ACF/CMND τ/2τ/τ/2, гармоники, odd/even, flux/onset, RMS, centroid, stability); корректны ли окна event/context и агрегация median/max; что добавить (harmonic residual, formants/MFCC, noise floor, stereo/pan, periodicity и т.п.); как не превратить признак в «доказательство F0»; какие ограничения 2048/42.7 мс против событий 21–171 мс.
3. **EXP-03 / Voice Attribution:** как корректно различать `LEAD / BACKING / DOUBLE / MULTIPLE / UNKNOWN` на изолированном вокальном стеме; какие акустические/пространственные признаки и протокол прослушивания; как фиксировать `UNKNOWN` и несколько ролей одновременно; что делать с дублями/октавным удвоением.
4. **Целевая архитектура:** Acoustic Detection → Voice/Line Attribution → Musical Continuity → Evidence/Rendering; нужна ли модель `0..N` pitch hypotheses; где граница с F1/R2; что проверяемо на 113 событиях без переписывания кода.
5. **Риски/дыры:** MorningDaw smoothing, 2048/42.7 мс vs 21–171 мс, бэки в стеме, отсутствие raw/depth/rms в кэше, отсутствие OWNER-меток, selection bias 113 событий, что ещё мы упускаем.
6. **Следующие шаги:** какой эксперимент/признак/метрика даст максимум для разделения классов; что считать FINDING; критерии остановки.

## 2. Границы

- **Нельзя:** менять production/sandbox-код, F1/R2/`stabilizeFrames`/`buildContour`, пороги; строить resolver; запускать D0; менять C1; трогать A-корпус/held-out; присваивать OWNER-метки; считать MorningDaw ground truth; пушить/коммитить в наш репозиторий.
- **Можно:** читать код/данные, клонировать ветку в своё пространство, гонять тесты, писать отчёты у себя.

## 3. Формат ответа

Self-contained MD (+ JSON при необходимости) в своей рабочей папке; путь + SHA-256; короткий отчёт OWNER (≤20 строк): что проверил, главные выводы/поправки, что делать первым. Вопросы — через OWNER.

## 4. Ключевые факты для ревью (сводка)

- 6 треков, 113 событий / 53 серии; все 21–171 мс; канон ↔ экспорт 006 — 0 расхождений.
- AUX 91 событие: 37 note_at_run / 44 continuous_ctx / 1 gap / 9 other; up 30/47 реальных, down 7/44 реальных.
- Наивная починка всех VJ = false corrections (Creep 16/27, BTB 18/44).
- В F1-контуре нет raw/depth/rms; `ensureF1Source`: `raw = analyzeVocalsFrames` → `stabilized = stabilizeFrames(raw)` → `buildF1Source(stabilized)`; в IDB пишется только контур.
- D0/C1 — отдельно; C1 (13 меток) критический путь; D0 не запускался.

---

## Приложение A · EXP-01 PREREG (полный JSON)

SHA-256 файла: `d0d3e353b267dc42e86230f3deac8facac84e7240544adae1c5e258687fa5e47`.

```json
{
 "id": "EXP-01-RAW-VS-STAB-2026-12-18",
 "schema": "exp-prereg-v1",
 "status": "PRE_REGISTERED_NOT_RUN",
 "created_at": "2026-12-18T20:50:00+03:00",
 "author": "702_1",
 "approved_by": "CEO OWNER-SAFE GO 2026-12-18",
 "goal": "Determine for each of 113 canonical events whether the octave excursion is already present in the raw detector (before stabilizeFrames) or is created/removed by stabilization.",
 "inputs": {
  "snapshot_manifest_sha256": "d5fbc0c67f618e8a5f33b5ed7994724aa995e554685b06af384cf61f95244066",
  "data_index_sha256": "c4ff38c6a7611405f04e537b30309bcc80e6bfd96ee967479ee494d87354745c",
  "base_bundle": "team-m/reports/upper-fix-2026-12-17/scratch/build/base.mjs",
  "base_bundle_sha256": "5dcb1fe6ba236ef55093aaacee7d46e263382b6dcb0b79bdefa616d94138710b",
  "events": [
   {
    "track_code": "Hurt",
    "events_json": "/home/nikit/projects/beLive/team-m/reports/observations/newtracks-2026-12-18/raw/pitchline-bounces-JohnnyCash-Hurt-2026-12-18.json",
    "sha256": "b897dde0c8ac5ddd9e5fa947aee35e19319e7b47e1c8bda3a8bbee5240c0b0f4",
    "events": 9
   },
   {
    "track_code": "Levitating",
    "events_json": "/home/nikit/projects/beLive/team-m/reports/observations/newtracks-2026-12-18/raw/pitchline-bounces-DuaLipa-Levitating-2026-12-18.json",
    "sha256": "42ebb51a45c563324b0d969868b1c2ac8983098350f1bcb19f934cf1591907be",
    "events": 13
   },
   {
    "track_code": "BackToBlack",
    "events_json": "/home/nikit/projects/beLive/team-m/reports/observations/newtracks-2026-12-18/raw/pitchline-bounces-AmyWinehouse-BackToBlack-2026-12-18.json",
    "sha256": "7e15815ade10becfa4583bc5555c6804f3505ffd26543b2432b1657ac7102c62",
    "events": 44
   },
   {
    "track_code": "Creep",
    "events_json": "/home/nikit/projects/beLive/team-m/reports/observations/newtracks-2026-12-18/raw/pitchline-bounces-Radiohead-Creep-2026-12-18.json",
    "sha256": "5ee8c8ee631ce3928104f23581786dc0aa6b4710bb9b711ef9a169a5982b1533",
    "events": 27
   },
   {
    "track_code": "Iskala",
    "events_json": "/home/nikit/projects/beLive/team-m/reports/observations/newtracks-2026-12-18/raw/pitchline-bounces-Zemfira-ISKALA-2026-12-18.json",
    "sha256": "233859e3ecf87caca7c2d58d9b4bedb5436e377364d44eace8bec32c3ed2cb5e",
    "events": 10
   },
   {
    "track_code": "Hallelujah",
    "events_json": "/home/nikit/projects/beLive/team-m/reports/observations/newtracks-2026-12-18/raw/pitchline-bounces-JeffBuckley-Hallelujah-2026-12-18.json",
    "sha256": "0f86959f4f9b18a8c329f20fe10383c0759f92897a6166b8aa3a4ed31a3d88f0",
    "events": 10
   }
  ],
  "vocals_stems_manifest": "exp03/SNIPPETS-MANIFEST.json",
  "vocals_stems_manifest_sha256": "e5ae75a3a1b67fb293f8411e6f9219d1ebc6d01c3fbc101ae26a6a3d3644d086"
 },
 "method": {
  "decode": "vocals stem mp3 -> PCM f32 48000 Hz mono (same as app F1 path)",
  "detector": "base.mjs detectFrameMidi(frame,48000,{octMode:'off',octaveDipLift:false}); frame 2048, hop 1024; rows: timeSec=(off+1024)/48000, midi, midiF, depth, rms, amb, octFlag",
  "stabilizer": "stabilizeFrames(rows,{octaveDipLift:false})",
  "parity_gate": {
   "description": "Build contour points from stabilized rows exactly as F1: tSec=timeSec, cents=midiF*100, conf=clamp(1-depth,0.05,1), voiced=(cents!=null && conf>=0.5). Compare to raw/f1-contour-*.json points: count, tSec (tol 1e-6), cents (tol 1e-6), voiced exact.",
   "requirement": "0 mismatches on all 6 tracks (113 events / 43240 voiced points). ANY mismatch -> STOP, report FINDING, no event analysis."
  },
  "event_raw_classification": {
   "window": "event [tStart,tEnd] frames (canonical tStart/tEnd from timeline export; frame grid aligned to same hop)",
   "raw_run_frac": "fraction of voiced raw frames in window with |raw_midi - runMed| <= 1",
   "raw_ctx_frac": "fraction of voiced raw frames in window with |raw_midi - ctxMean| <= 2",
   "classes": {
    "raw_bounce": "raw_run_frac >= 0.5",
    "raw_clean": "raw_ctx_frac >= 0.8 and raw_run_frac == 0",
    "raw_gap": "no voiced raw frames in window",
    "raw_partial": "otherwise"
   }
  },
  "cross_tab": "raw_class x event source(frame/note/segment) x direction(up/down) x track x series",
  "metrics": [
   "counts by class/track/direction/source",
   "raw vs stab midiF at event frames",
   "depth/rms/conf raw vs stab medians",
   "events created by stabilize (raw_clean -> stab event) vs preserved (raw_bounce) vs removed"
  ],
  "statistics": "descriptive only; no PASS/FAIL on separation; no threshold tuning; negative result = FINDING",
  "frozen": "All definitions above frozen by this SHA; any change requires new pre-reg SHA and CEO/OWNER approval."
 },
 "outputs": [
  "exp01/EXP01-RESULT.json",
  "exp01/EXP01-REPORT.md"
 ],
 "not_allowed": [
  "change production/sandbox code",
  "change F1/R2/stabilizeFrames/buildContour",
  "auto-classify/repair events",
  "run D0",
  "touch A/held-out"
 ]
}
```

## Приложение B · EXP-02 PREREG (полный JSON)

SHA-256 файла: `5e5ae5ec64229fdbd0b8b384efc9086ef7150bc9b1ad54245345a476b5cc629a`.

```json
{
 "id": "EXP-02-ACOUSTIC-EVIDENCE-2026-12-18",
 "schema": "exp-prereg-v1",
 "status": "PRE_REGISTERED_NOT_RUN",
 "created_at": "2026-12-18T20:50:00+03:00",
 "author": "702_1",
 "approved_by": "CEO OWNER-SAFE GO 2026-12-18",
 "goal": "Measure pre-registered acoustic features for the same 113 events and test descriptively whether any feature or combination separates real notes from artifacts; no single feature is proof; no classifier training.",
 "inputs": {
  "events": [
   {
    "track_code": "Hurt",
    "events_json": "/home/nikit/projects/beLive/team-m/reports/observations/newtracks-2026-12-18/raw/pitchline-bounces-JohnnyCash-Hurt-2026-12-18.json",
    "sha256": "b897dde0c8ac5ddd9e5fa947aee35e19319e7b47e1c8bda3a8bbee5240c0b0f4",
    "events": 9
   },
   {
    "track_code": "Levitating",
    "events_json": "/home/nikit/projects/beLive/team-m/reports/observations/newtracks-2026-12-18/raw/pitchline-bounces-DuaLipa-Levitating-2026-12-18.json",
    "sha256": "42ebb51a45c563324b0d969868b1c2ac8983098350f1bcb19f934cf1591907be",
    "events": 13
   },
   {
    "track_code": "BackToBlack",
    "events_json": "/home/nikit/projects/beLive/team-m/reports/observations/newtracks-2026-12-18/raw/pitchline-bounces-AmyWinehouse-BackToBlack-2026-12-18.json",
    "sha256": "7e15815ade10becfa4583bc5555c6804f3505ffd26543b2432b1657ac7102c62",
    "events": 44
   },
   {
    "track_code": "Creep",
    "events_json": "/home/nikit/projects/beLive/team-m/reports/observations/newtracks-2026-12-18/raw/pitchline-bounces-Radiohead-Creep-2026-12-18.json",
    "sha256": "5ee8c8ee631ce3928104f23581786dc0aa6b4710bb9b711ef9a169a5982b1533",
    "events": 27
   },
   {
    "track_code": "Iskala",
    "events_json": "/home/nikit/projects/beLive/team-m/reports/observations/newtracks-2026-12-18/raw/pitchline-bounces-Zemfira-ISKALA-2026-12-18.json",
    "sha256": "233859e3ecf87caca7c2d58d9b4bedb5436e377364d44eace8bec32c3ed2cb5e",
    "events": 10
   },
   {
    "track_code": "Hallelujah",
    "events_json": "/home/nikit/projects/beLive/team-m/reports/observations/newtracks-2026-12-18/raw/pitchline-bounces-JeffBuckley-Hallelujah-2026-12-18.json",
    "sha256": "0f86959f4f9b18a8c329f20fe10383c0759f92897a6166b8aa3a4ed31a3d88f0",
    "events": 10
   }
  ],
  "vocals_stems_manifest": "exp03/SNIPPETS-MANIFEST.json",
  "vocals_stems_manifest_sha256": "e5ae75a3a1b67fb293f8411e6f9219d1ebc6d01c3fbc101ae26a6a3d3644d086",
  "contour_dumps": "raw/f1-contour-*.json",
  "aux_classes": "morningdaw/*/morningdaw-compare-*.json (where present; pseudo_reference)"
 },
 "method": {
  "decode": "vocals stem -> 48000 Hz mono f32; frame 2048, hop 1024; frames whose center t=(off+1024)/48000",
  "windows": {
   "event": "frames with t in [tStart-0.05, tEnd+0.05]",
   "context_before": "[tStart-1.0, tStart-0.2]",
   "context_after": "[tEnd+0.2, tEnd+1.0]"
  },
  "features_per_frame": {
   "rms": "sqrt(mean(x^2)) on 2048 frame",
   "spectral_flux": "sum_k max(0, |X_t(k)| - |X_{t-1}(k)|) / sum_k |X_t(k)| (Hann window, 2048 FFT, bins 3..200)",
   "onset_strength": "max spectral_flux in event window",
   "harmonic_energy": "FFT magnitude at k*f0, k=1..4, for f0 in {ctx_f0=440*2^((ctxMean-69)/12), run_f0=440*2^((runMed-69)/12)}; harmonic-to-total ratio",
   "odd_even_ratio": "sum magnitude at odd harmonics / sum at even harmonics (k=1..4) for each candidate f0",
   "acf_tau": "normalized autocorrelation r(lag) at lag=round(SR/f0), 2*lag, lag/2 for f0 in {ctx_f0, run_f0} (frame raw, no window, normalized by sqrt(energy)",
   "cmnd_tau": "normalized squared difference d(lag)/e(lag) at same lags (YIN-like)",
   "local_stability": "std of contour cents over event frames; mean/min conf from contour points",
   "spectral_centroid": "sum f*|X| / sum |X|"
  },
  "aggregation": "per event: median and max over event frames; delta = event median - median of context_before/after frames",
  "analysis_plan": "descriptive distributions per class: MorningDaw aux (note_at_run / continuous_ctx / other / NOT_AVAILABLE), EXP-01 raw class (if available), direction, source; report overlap; no threshold selection; no training; no feature declared proof; negative = FINDING",
  "frozen": "All features, windows, formulas frozen by this SHA; no post-hoc additions or threshold tuning."
 },
 "outputs": [
  "exp02/EXP02-RESULT.json",
  "exp02/EXP02-REPORT.md"
 ],
 "limitations": [
  "2048 window = 42.7 ms vs events 21-171 ms; short events may be under-resolved",
  "vocals stems may contain backing/double vocals; acoustic features measure signal, not voice role",
  "MorningDaw is pseudo_reference; not ground truth"
 ],
 "not_allowed": [
  "change code",
  "change F1/R2/stabilizeFrames/buildContour",
  "auto-classify/repair",
  "run D0",
  "touch A/held-out"
 ]
}
```

## Приложение C · EXP-03 (схема разметки)

- 113 событий (6 треков), CSV/JSON `EXP03-ANNOTATION-TABLE` (SHA CSV `8e9d2ae5…`, JSON `c347b0ea…`); поля: event_key, track, event_id, series, t_start/t_end, duration_ms, frames, direction, source, run_midi, ctx_prev/next, delta, pc_delta, `morningdaw_aux`, snippet_file, `pitch_status`, `voice_role`, `musical_event`, owner_comment, annotated_by/at, status=PENDING_OWNER.
- Измерения: `pitch_status` = REAL_PITCH / ARTIFACT / UNCERTAIN; `voice_role` = LEAD / BACKING / DOUBLE / MULTIPLE / UNKNOWN; `musical_event` = NOTE / REGISTER_SHIFT / TRANSITION / OTHER / UNKNOWN.
- Сниппеты ±1.5 с (113 WAV, 44.1k stereo 16-bit, 61 МБ) — у OWNER (`702_1-PREP-EXP01-03-2026-12-18`), не в MD; манифест `SNIPPETS-MANIFEST.json` SHA `e5ae75a3…` (t0/t1, SHA сниппета и исходника).
- Правило: MorningDaw — только AUX/pseudo_reference; пустые поля не заполнять автоматически; `UNKNOWN`/`MULTIPLE` — валидные ответы.

## Приложение D · Что уже проверено (факты)

- Hurt: 9 событий/6 серий; таймлайн counts 10150/4415/218/151; 006 верифицировал; канон 0 расхождений.
- Levitating: 13/7; канон 0 расхождений; MIDI MorningDaw нет (7 PNG).
- Back To Black: 44/20; MIDI 441 нота, offset −0.2 мс; AUX 18 note/20 ctx/1 gap/5 other.
- Creep: 27/8; MIDI 298 нот, offset −7.8 мс; AUX 16 note/11 ctx/0/0; S5/S6 поляризованы (up — реальные высокие, down — артефакты).
- ИСКАЛА: 10/3; MIDI 419 нот, offset −11.5 мс; AUX 3 note/5 ctx/0/2; S3 — 3 реальные высокие ноты (E6/E8/E10), down-провалы — артефакты.
- Hallelujah: 10/9; MIDI 521 нота, offset −3.2 мс; AUX 0 note/8 ctx/0/2.
- 006-верификация таймлайна: counts/события/серии/JSON совпали; whole-track линейка; клик/пhover/шапка.

*702_1, 2026-12-18. Read-only; discovery only.*
