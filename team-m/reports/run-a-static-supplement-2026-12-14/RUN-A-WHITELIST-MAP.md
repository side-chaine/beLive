# RUN A · WHITELIST MAP · 2026-12-14

**Проверка frozen выполнена ДО фиксации whitelist.** Источник канона: `tools/dsh/frozen-paths.mjs`, SHA-256 `99c4d9ed13767c38d54e4ed7db2c2fd9c33f6ca79426c722425eec44bf41e45e`.
Команда: `node -e "import('./tools/dsh/frozen-paths.mjs').then(m => paths.forEach(p => console.log(m.frozenHit(p) ?? 'SAFE', p)))"`.

## 1. Frozen check

| # | Путь | frozenHit | В whitelist |
|---|---|---|---:|
| 1 | `src/sandbox702/pitch/PitchEngineV2Adapter.ts` | SAFE | да |
| 2 | `src/audio/pitch/pitch-engine.ts` | SAFE | да |
| 3 | `src/sandbox702/pitch/createPitchEngine.ts` | SAFE | да |
| 4 | `src/sandbox702/pitch/clock-domain.ts` | SAFE | да |
| 5 | `src/sandbox702/PitchVizBridge.tsx` | SAFE | да |
| 6 | `src/components/pitchviz/useLivePitchFeed.ts` | SAFE | да |
| 7 | `src/stores/pitchViz.store.ts` | SAFE | да |
| 8 | `src/components/pitchviz/PitchCanvas.tsx` | SAFE | да |

**8/8 SAFE.** Ни один файл не относится к frozen-зоне, поэтому `pitch-engine.ts` остаётся в whitelist. Вопросов, которые нужно закрывать через отдельное решение OWNER, по frozen не возникло.

**Контекст:** HEAD `b2c77fcd0c4a9ee40034f5f38cf47921d8860401`, ветка `pitch-solutions-2026-12-10`, DIRTY 453. Все файлы доступны, не изменялись этим пакетом.

## 2. Точная карта участков и диапазонов

Диапазоны сняты grep'ом 2026-12-14; строки могут дрейфовать, поэтому при диспатче агент обязан ориентироваться на символы, а не только на номера.

### 1. `src/sandbox702/pitch/PitchEngineV2Adapter.ts` (677 строк)
- `_micCtx` — `:73`
- `_split` (LatencySplit) — `:102`
- таймер `_tick` по `tickMs` — `:140`
- latency-геттеры/поля: `outputLatencySec` `:208`, `inputLatencySec` `:209`, `inputKnown` `:210`, `machineAlignmentSec` `:490-492`, `inputLatencyKnown` `:494-495`
- `_tick(fromWorklet?)` — `:241-299`: `hop = buf.length` `:261`; `center` `:269`; комментарий «без performance.now» `:275-276`; `tContentSec` fallback `performance.now()/1000 − (lag+0.5)·hop/sr` `:277-279`; `timestamp: tContentSec` `:299` (и `:485`)
- `processFrame` — `:410`, `:449`
- `initFromNode` (analyser) — `:502-518`
- `initFromMic` (worklet + splitLatency) — `:520-603`: `_micCtx = micCtx` `:528`, `_split = splitLatency(...)` `:560`, `_ref.deltaSec` `:570`, `onmessage → _tick` `:593`

### 2. `src/audio/pitch/pitch-engine.ts` (358 строк)
- `_audibleNow()` — `:62-69`
- worklet onmessage — `:150`
- passive path (analyser): `_onMsg({ ... timestamp: ctx.currentTime ... })` — `:229-248` (`:235`)
- `subscribe` — `:338`
- `_onMsg` — `:345-353`: `msg.tAudible = this._audibleNow()` `:347`; `timestamp: msg.timestamp` `:353`

### 3. `src/sandbox702/pitch/createPitchEngine.ts` (20 строк)
- `createPitchEngine(useV2, ctx, role)` — `:14-19`
- DEV-гейт и legacy fallback — `:18`

### 4. `src/sandbox702/pitch/clock-domain.ts` (201 строка)
- `CadenceConfig` + `commitLatencySec` — `:9-25` (формула `:18-25`)
- `WorkletBlockStamp` / `ContentCenter` / `contentCenterOfBlock` — `:27-57`
- `LatencySplit` / `splitLatency` / `contentCenterPlaybackOffset` — `:59-107` (offset `:105-107`)
- `AnchorSample` / `CrossAnchor` / `anchorFromSamples` / `admissibleForGate` — `:109-178`
- `ClockVerdict` / `clockRank` — `:180-201`

### 5. `src/sandbox702/PitchVizBridge.tsx` (498 строк)
- `toFrame` — `:123-135` (`timestamp ?? tAudible ?? ac.currentTime` `:338` в `onMsg`; `ctxTimeToTransportSec` `:124`)
- `bridgePublication` — `:157-169`
- якорь/generation/буферы — `:178-198`
- диагностика `__s702S2Log` / `__pvizBridgeRaw` — `:230-248`
- `buildLiveClockMap` — `:257-263`
- `publish` — `:265-304`
- `onMsg` / `pushWindowed` — `:338-345`
- смена tap (`generation++`, `clearTracks`) — `:374-377`
- `reanchor` — `:452-457`
- подписка на стор (seek/pause/rate) — `:460-476`
- cleanup — `:479-494`

### 6. `src/components/pitchviz/useLivePitchFeed.ts` (583 строки)
- модульные движки `_eng/_micEng` / `_offlineFrames` — `:42-53`
- `bridgeOwns()` — `:167-176`
- guard в `ensureLocalEngine`/tick — `:202`
- `pull` (подмена ref offline) — `:304-359` (`base` `:334-348`)
- offline-контур `analyzeVocalsFrames` — `:366-393`
- диагностика `__pvizFeed.probe()` — `:418-450`
- `tick` локальных буферов — `:474-580`

### 7. `src/stores/pitchViz.store.ts` (198 строк)
- `sessionIdentity` / `filterByGeneration` / `isMonotonic` — `:45-65`
- `publish` + `validatePublish` + voice-монотонность — `:126-136`
- `publishRef` — `:159-173`
- `publishVoice` / `clearTracks` / `reset` — `:186-198`

### 8. `src/components/pitchviz/PitchCanvas.tsx` (1734 строки)
- snap now 0.25 с — `:347`
- viewport tick и диапазоны — `:380-450`
- RAF-эффект и dirty-логика — `:520-620`
- `X`/`Y`, split-полосы, `vModel` — `:738-760`
- dev-диагностика `__pvizA8` / `__pviz` / `__pvizR43` — `:1000-1060`
- `paintF1Reference` (полная высота) — `:1165-1167`, вызов `:1466-1468`
- курсор `frameAt/cursorTime` — `:1593-1607`
- self-tests — `:1664-1712`

## 3. Что агенты НЕ смогут проверить

- SHA/HEAD/diff/tsc/tests: `bash: deny`, `edit: deny`.
- Runtime-значения часов: нужен живой прогон, не статика.
- Полную изоляцию blind: технически не гарантирована (read: allow), держится процедурой 007.
