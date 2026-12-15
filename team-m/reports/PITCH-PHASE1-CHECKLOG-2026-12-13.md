# PITCH · PHASE 1 CHECKLOG · 2026-12-13

**OWNER GO:** выдан (MTA v0.5.6 implementation, Phase 1).
**Репо:** `/home/nikit/projects/beLive` · **Ветка:** `pitch-solutions-2026-12-10` · **HEAD:** `d4b3adedc2eda7b45dfa298a3c82829bd17fc483`
**Pre-flight:** целевые файлы Phase 1 были чисты; 419 посторонних грязных записей не тронуты.
**Режим:** код только по задачам T1.1–T1.4; commit/push НЕ выполнялись.

## Задачи

| задача | статус | кратко |
|---|---|---|
| T1.1 Runtime Activation | **DONE (unit)** | `isCurrentReady(detail)` в `processReady` до старта, после `resolveVocalsSha256` и после `ensureF1Source`; `useF1Reference` сверяет `identity.url === activeVocalsUrl` и generation со снапшотом |
| T1.2 vocalsUrl=null | **DONE** | `useActiveVocalsUrl` очищает URL при пустом vocalsUrl с защитой от старой генерации |
| T1.3 Voice stale-frame | **DONE (unit + code-review)** | `VoiceFrame.sourceInstance?`; экземпляр mic-движка; guard поздних callback'ов; очистка ОПУБЛИКОВАННОГО Voice при смене tap |
| T1.4 Atomic publish | **DONE** | один `pitchVizPublish.publish({meta, ref, voice})` вместо пары `publishRef`+`publishVoice` |
| T1.5 HEAD/DIRTY statement | **TODO отдельно** | документационная задача, не блокирует; на HEAD `PitchVizBridge`/`installF1Precompute` не смонтированы, в dirty tree — `App.tsx:342`, `main.tsx:30` |

## Файлы (blob SHA)

| файл | blob | статус |
|---|---|---|
| `src/components/RehearsalRail.tsx` | `574a779437c1bbb842c0f3e3afe49888b99e4b28` | M |
| `src/sandbox702/pitchline/f1-precompute.service.ts` | `b1a51eeb395deb8b77fbc23ba053ea00a858d694` | M |
| `src/sandbox702/pitchline/__tests__/f1-precompute.service.test.ts` | `38354817e67b8694905234de9b9131949af2a1ab` | M |
| `src/components/pitchviz/__tests__/rehearsal-rail-f1-lifecycle.test.tsx` | `5395708e447c07567a39846bc4a4e6869e77d166` | M |
| `src/components/pitchviz/contract.ts` | `b864f3d7fbfb8cbe419f8010c48cfffcc01964b3` | M |
| `src/sandbox702/PitchVizBridge.tsx` | `232b3248dbad256cd758b3960a1eeb97c0c80a8c` | M |
| `src/stores/__tests__/pitchViz.store.test.ts` | `43b379c3ec6b100f28a7bee17160658f1ec2cb25` | NEW (untracked) |

`src/stores/pitchViz.store.ts` НЕ менялся (только читался тип).

## Гейты (проверено 007 после всех правок)

| гейт | команда | результат |
|---|---|---|
| typecheck | `npx tsc --noEmit` | **exit 0**, 0 ошибок |
| broad | `npx vitest run src/sandbox702/pitchline/__tests__ src/components/pitchviz/__tests__ src/stores/__tests__ src/sandbox702/__tests__/r2.test.ts src/sandbox702/__tests__/pitch-p1-bench.test.ts` | **33 файла / 196 тестов passed** |
| store unit | `npx vitest run src/stores/__tests__/pitchViz.store.test.ts` | **3/3 passed** |
| FROZEN | `git status --porcelain -- src/audio/engine-v3 src/bridges src/audio/compat/patchV1.ts src/services/track.orchestrator.ts` | **пусто** (0 файлов) |

## Честные ограничения

- **Late-callback guard (T1.3)** проверен только чтением кода: на HEAD `PitchVizBridge` не смонтирован → runtime NOT-RUN.
- **Runtime-гейты** (реальное число RAF, viewport parity, temporal) требуют T3.3-инструментации и отдельного OWNER GO.
- **`octave`** — наблюдение, не гейт; бюджет не выведен.
- **T1.5** не выполнен: документационная задача отдельно.
- Все числа Phase 1 относятся к 48k-стенду/unit-окружению, не к production runtime.

## Одна строка

**Phase 1 (T1.1–T1.4) применена и проверена: tsc 0, 33 файла/196 тестов, FROZEN 0, 7 файлов (6 M + 1 новый тест); T1.5 и runtime-гейты остаются отдельно.**

— 007 / Пич_о, 2026-12-13
