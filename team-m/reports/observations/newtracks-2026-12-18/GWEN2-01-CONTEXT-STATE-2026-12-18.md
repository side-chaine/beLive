# ГВЕН_2 · КОНТЕКСТ, СОСТОЯНИЕ, КОД И ГРАНИЦЫ · 2026-12-18

**От:** 702_1 (верификация/документы, read-only) через OWNER (Никита) · **Кому:** Гвен_2 (внешний архитектор)
**Пакет:** 3 MD: `GWEN2-01-CONTEXT-STATE-2026-12-18.md` (этот), `GWEN2-02-DATA-EVIDENCE-2026-12-18.md` (все данные/события), `GWEN2-03-TASK-QUESTIONS-PREREG-2026-12-18.md` (задание + полные pre-reg EXP-01/02).
**Статус:** Discovery; EXP-01/02 не запускались; код продакшна не менялся; D0 не запускался; C1 (13 меток OWNER) pending; resolver не строился.

## 1. Роли и правила

- **OWNER (Никита)** — единственный источник GO; финальная приёмка.
- **CEO GPT-11** — Chief Architect: направление, критерии, решения.
- **702_1** — независимая верификация, документы, канон VJ, таймлайн-анализатор (read-only вне sandbox-файлов с OWNER GO 18:32).
- **006** — оператор прогонов/диагностики (Playwright, таймлайн, дампы, отчёты); не автор метрик и не верифицирует свои фиксы.
- **007** — SHA, манифесты, состояние, bridge.
- **Центр_2 (GLM 5.3)** — внешний архитектор, получил ZIP-пакет с кодом/данными/аудио.
- **Гвен_2** — внешний архитектор (этот пакет — 3 MD; скриншоты прикрепляет OWNER по запросу); может подключиться к ветке и прорабатывать решения независимо.

**Общие границы:** не менять production/sandbox-код, F1/R2/`stabilizeFrames`/`buildContour`, пороги; не строить resolver; не запускать D0; не менять C1; не трогать A-корпус/held-out; не присваивать OWNER-метки; MorningDaw — только `pseudo_reference`/AUX, не ground truth.

## 2. Где мы сейчас (кратко)

- **6 новых треков** разной вокальной формы (Hurt, Levitating, Back To Black, Creep, ИСКАЛА, Hallelujah): **113 коротких октавных событий / 53 серии**; канон `vj_metric_v2.py` ↔ экспорт таймлайна 006 — **0 расхождений**.
- Все события короткие: **1–8 кадров, 21–171 мс**; плотность различается в 7.5× (Back To Black 18.2/100 с … Hallelujah 2.4).
- В песочнице сделан и верифицирован **таймлайн PitchLine** (мс-линейка, маркеры событий, серии, JSON-экспорт, hook `window.__pitchlineAnalyzer`); проверен на Hurt (9/6) и Levitating (13/7), 0 расхождений с каноном.
- **MorningDaw AUX** (pseudo_reference) по 4 трекам с MIDI — 91 событие: **37 note_at_run, 44 continuous_ctx, 1 gap, 9 other**.
  - **up**: 47 событий → **30 (64%) реальные высокие ноты**, 13 ctx, 4 other.
  - **down**: 44 → **31 (70%) ctx (провала нет)**, **7 (16%) реальные низкие ноты**, 1 gap, 5 other.
  - Трек решает: Hallelujah 0/10 реальных, ИСКАЛА 3/10, Creep 16/27, BTB 18/44. Наивная починка всех VJ = false corrections (Creep 16/27, BTB 18/44).
- Levitating: MIDI MorningDaw нет (7 PNG); Hurt: MorningDaw не выгружался.
- В F1-контуре нет raw MIDI/depth/RMS (только `tSec, cents, conf, voiced`) → причина EXP-01 raw-sidecar.
- C1 (13 меток OWNER по BTH) и D0 — отдельный процесс, не запускались.

## 3. Решение CEO (направление)

**Не сглаживать, а выделять голосовую линию.** Три независимых вопроса к событию (не одна метка):

| Измерение | Значения |
|---|---|
| `pitch_status` | `REAL_PITCH / ARTIFACT / UNCERTAIN` |
| `voice_role` | `LEAD / BACKING / DOUBLE / MULTIPLE / UNKNOWN` |
| `musical_event` | `NOTE / REGISTER_SHIFT / TRANSITION / OTHER / UNKNOWN` |

- `DOUBLE` — дублирование основной партии (унисон/октава); `BACKING` — самостоятельная доп. партия; `MULTIPLE` — несколько ролей одновременно; `UNKNOWN` — валидный ответ, даже если нота слышна.
- **Четыре слоя целевой архитектуры:** 1) Acoustic Detection (что звучит) → 2) Voice/Line Attribution (чей звук) → 3) Musical Continuity (связь с фразой) → 4) Evidence/Rendering (lead / доп. линии / uncertain / rejected artifact с provenance). Модель `0..N` гипотез — цель, не разрешение переписывать F1/R2 сейчас.
- **R2** отвечает за оценку высоты относительно референса; **выделение основной линии** — отдельная задача; нельзя незаметно менять первое, решая второе.
- **Эксперименты:** EXP-01 raw vs stabilized (сначала parity gate, потом анализ); EXP-02 акустические признаки (pre-reg, без порогов, признак ≠ доказательство F0); EXP-03 OWNER-прослушивание (WAV ±1.5 с; три измерения; UNKNOWN/MULTIPLE).
- **Критерии:** какие скачки уже в raw; какие созданы/исчезли при stabilize; какие реальные ноты; какие реальные ноты принадлежат lead, а какие другим линиям. Если разделить нельзя — FINDING, не ослаблять критерии.
- **113 событий — 113 наблюдений, а не 113 доказанных ошибок.** Никакой автоматической коррекции до доказательств.

## 4. Состояние кода и как подключиться к ветке

- **Repo:** `/home/nikit/projects/beLive` (WSL); remote `git@github.com:side-chaine/beLive.git`; branch `pitch-solutions-2026-12-10`; **HEAD `b3d125d86dcc770d276d03f6d5ba57a1dedd4ad7`**.
- **Dirty:** tracked 261 (в `src/` 52), untracked 2032 (889 МБ). Наши изменения — **только sandbox** (OWNER GO 18:32):
  - `src/sandbox702/pitchline/octave-bounce-analyzer.ts` (SHA `47f68ff1…`) — канон VJ-core frame/notes/segments, дедуп, серии, экспорт;
  - `src/components/pitchviz/PitchTimeline.tsx` (`2cafa8ec…`) + `.module.css` (`1d34719f…`);
  - `src/components/pitchviz/PitchFullscreen.tsx` (`8eac81e4…`, modified) + `.module.css` (`39a8e076…`, modified) — таймлайн, `⤓ JSON`, hook, счётчики;
  - тесты: `octave-bounce-analyzer.test.ts` (`625292c9…`), `pitch-fullscreen-timeline.test.tsx` (`750ad324…`).
- **Продакшн-путь F1 не менялся нами:** `f1-source.ts` (`76a67a6b…`, dirty до нас), `upcoming-notes.ts` (`ec4e4f90…`, clean; `stabilizeFrames :405`, `suppressOctaveSpikesDelete :622`), `buildContour.ts` (`6aad1aac…`, clean), `f1-precompute.service.ts` (`b01a2a2c…`, dirty до нас), `f1-persistent-cache.ts` (`5eb42281…`, dirty до нас). Полный read-only snapshot R2: `MANIFEST.json` `d5fbc0c6…`, `data-index.json` `c4ff38c6…`.
- **Как подключиться:** `git clone -b pitch-solutions-2026-12-10 git@github.com:side-chaine/beLive.git` (или свой доступ к ветке); HEAD `b3d125d`; наши sandbox-файлы не в коммите — их можно получить у OWNER/702_1 (или из snapshot R2 в репозитории `team-m/reports/quality-gate/octave-jumps-2026-12-18/CEO-F1-SNAPSHOT-2026-12-18-R2/`). Тесты: `npx vitest run src/sandbox702/pitchline/__tests__/octave-bounce-analyzer.test.ts src/components/pitchviz/__tests__/pitch-fullscreen-timeline.test.tsx`, `npx tsc --noEmit -p tsconfig.json`.
- **Если доступа к git нет** — OWNER пришлёт нужные файлы/диффы/скриншоты по запросу; этот пакет MD самодостаточен для анализа данных и решений.

## 5. Ключевые артефакты и SHA

- Канон: `vj_metric_v2.py` `00416fd7…`; `vj_newtrack_check.py` `28a8dd7b…`.
- Батч 6 треков: `702_1-NEWTRACKS-BATCH-2026-12-18.md` `371aa924…`.
- Синтез AUX: `702_1-MORNINGDAW-AUX-SYNTHESIS-2026-12-18.md` `d12d454e…`.
- Таймлайн: `702_1-PITCHLINE-TIMELINE-2026-12-18.md` `90b5595e…`.
- Prep/snapshot/pre-reg: `702_1-PREP-SNAPSHOT-PREREG-2026-12-18.md` `682499ed…`; EXP-01 pre-reg `d0d3e353…`; EXP-02 pre-reg `5e5ae5ec…`; EXP-03 annotation table CSV `8e9d2ae5…` / JSON `c347b0ea…`; snippets manifest `e5ae75a3…`.
- Snapshot R2: `MANIFEST.json` `d5fbc0c6…`; `data-index.json` `c4ff38c6…`.
- Полные JSON pre-reg — в `GWEN2-03-...` (Приложения A/B).

## 6. Что мы просим от Гвен_2

Коротко: независимый аудит и архитектурная проработка (см. `GWEN2-03`). Главные вопросы: корректен ли parity-план EXP-01; достаточны ли признаки EXP-02; как строить voice attribution (LEAD/BACKING/DOUBLE/MULTIPLE/UNKNOWN) на изолированном стеме; какая целевая архитектура `0..N` и где граница с F1/R2; какие риски/дыры мы упускаем; какой следующий эксперимент даст максимум.

*702_1, 2026-12-18. Read-only; discovery only.*
