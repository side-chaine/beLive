# MICRO-PACK · MIC-LATENCY #1 · A+B · 2026-12-15

**Кому:** operator (blind executor) · **От:** 007 / Пич_о · **Основание:** OWNER GO/OVERRIDE
`team-m/reports/OWNER-GO-MIC-LATENCY-2026-12-15.md`; 006 investigation
`team-m/reports/mic-latency/MIC-LATENCY-INVESTIGATION-2026-12-15.md` (`a97fb13a…`); 007 verify — A+B принят.
**TREE-ID до правки:** HEAD `e0476d6`, DIRTY 455; `engine-v3/monitor/*` — FROZEN OVERRIDE OWNER (разрешено только перечисленное ниже).
**Файлы (ТОЛЬКО эти 3):**
1. `src/audio/engine-v3/monitor/DeviceManager.ts`
2. `src/audio/engine-v3/monitor/MonitorRouter.ts`
3. `src/audio/engine-v3/monitor/__tests__/MonitorAwaken.test.ts`
**НЕ трогать:** `ControlDeck.tsx`, `MonitorEngine.ts`, `MicSourceV3.ts`, `audioContext.ts`, `aetherBoot.ts`, `latencyProbe.ts`,
`MonitorMixPanel.tsx`, `monitor.store.ts`, любые другие файлы; Phase 3a 11 модулей (`useLivePitchFeed`, `upcoming-notes`, `yin-core`,
`createPitchEngine`, `PitchEngineV2Adapter`, `pitch-core-v2`, `config`, `PitchVizBridge`, `pitch-engine`, `reference-line-feed`,
`reference-line`) — не трогать; golden #1/rev 3.4 — не трогать; Git (add/commit/push/checkout) — не делать.

---

## A. `DeviceManager.ts` — локальный вывод монитора БЕЗ `<audio>`; элемент только для явного sink
Инвариант: локальный дефолт (`monitor:deviceId` пуст/нет и `_appliedSink.monitor === ''`) → **monitor-элемент не создаётся**,
`_localTap` живой (через `_pushLocalRoute(false)` → `MonitorEngine` → `router.setLocalTapEnabled(true)`); `<audio>` monitor —
только при явном непустом sink (`setOutputDevice(id,'monitor')` или restore сохранённого `monitor:deviceId`). `main`-элемент — без изменений.

1) `_ensureAudio(target, force = false)` (добавить опциональный параметр; вызовы из `ensureMainPlaying`/`ensureMonitorPlaying` — без force):
   - Для `target === 'monitor'` и `force !== true`: определить явный sink = непустой `localStorage.getItem('monitor:deviceId')` ИЛИ
     `this._appliedSink.monitor !== ''`. Если явного sink нет → **возвращать `null`**, НЕ создавая `<audio>`, НЕ трогая `_playing`/`monitorEl`.
   - `main` — всегда создаёт элемент как раньше (guard не применять).
   - В ветке restore (`savedId && 'setSinkId' in el`): если `setSinkId(savedId)` бросает и `target === 'monitor'` →
     **failover на локальный путь**: `el.srcObject = null; el.remove(); if (this._monitorEl === el) this._monitorEl = null;
     this._playing.monitor = false; this._appliedSink.monitor = ''; try { localStorage.removeItem('monitor:deviceId') } catch {}
     this._pushLocalRoute(false); return null;` (не оставлять элемент живым на дефолте; `ensureMonitorPlaying()` вернёт `''`).
     Для `main` — поведение как раньше (только warn).
2) `setOutputDevice(deviceId, target)`:
   - Если `target === 'monitor' && deviceId === ''` (UI Default): **не звать `_ensureAudio`**, снять monitor-элемент (если есть:
     `srcObject=null; remove(); _monitorEl=null; _playing.monitor=false`), `_appliedSink.monitor=''`, `localStorage.setItem('monitor:deviceId','')`
     (или removeItem — пустое значение), `_pushLocalRoute(false)` (`_localTap` ВКЛ), вернуть `true`.
   - Для непустого `deviceId` (и для `main` — как раньше): получить элемент через `_ensureAudio(target, target === 'monitor')`,
     как сейчас записать localStorage, `setSinkId(deviceId)`, при успехе `_appliedSink[target]=deviceId`, вернуть `true`.
   - Если `setSinkId(deviceId)` бросает и `target === 'monitor'`: **failover**: dispose monitor-элемент, `_playing.monitor=false`,
     `_appliedSink.monitor=''`, удалить/обнулить `monitor:deviceId`, `_pushLocalRoute(false)` (`_localTap` ВКЛ), вернуть `false`.
     (Не оставлять медленный элемент на дефолтном выходе.)
3) `dispose()` — оставить как есть (снимает оба элемента, `_pushLocalRoute(false)`); можно дополнительно очистить `_appliedSink`? не обязательно.
4) `monitorElementLive` — без изменений (`el && el.isConnected && _playing.monitor`).

## B. `MonitorRouter.ts` — G14 `_micDelay` не добавлять по умолчанию
В `setMicMonitor(on: boolean, volume = 1.0)`:
- Убрать вычисление `compMs = outputLatency*1000` и установку `_micDelay.delayTime.value = compMs/1000`.
- При `on === true`: `this._micCompensationMs = 0; this._micDelay.delayTime.value = 0`.
- `setDelayMs` / `setCompensateTarget` / `_mainDelay` / `_mainCompensationMs` — **не менять** (они уже читают `_micCompensationMs`;
  при 0 — `_micDelay=0`; `_mainDelay` работает как раньше).
- Комментарий обновить: G14 снят по OWNER GO (mic-latency #1); при необходимости будущего «Headphones timing» — отдельная задача.
- Граф/ноды/API не перестраивать (Static Output Bus, 0 disconnect).

## C. `MonitorAwaken.test.ts` — обновить существующие и добавить новые (по 006 §5)
Существующие:
- **K-1** (explicit `setOutputDevice('spk1','monitor')`) — оставить: элемент создан, `srcObject === stream`, `sinkMock('spk1')`.
- **K-2** (2× `ensureMonitorPlaying()` при дефолте) — новый ассерт: **0 элементов** `audio[data-target="monitor"]` в DOM, оба результата `''`.
- **K-3** (restore `bt99`) — элемент создан, `setSinkId('bt99')`, возврат `'bt99'`.
- **K-4** (restore `dead-id`, `setSinkId` NotFound) — **failover**: возврат `''`, **0 элементов** monitor в DOM, `dm.monitorElementLive === false`.
- **K-5** (retry play на том же элементе) — выполнять с явным sink (`localStorage.setItem('monitor:deviceId','spk1')` до `boot()`):
  `playMock.mockRejectedValueOnce`; 2× `ensureMonitorPlaying()`; `playMock` 2 раза; 1 элемент.
- **K-6** (гейт тапа) — оставить без изменений.
- **K-7** (`enable()` интеграция) — оставить существующий сценарий с сохранёнными `bt7`/`spk7`; при желании добавить отдельный ассерт/кейс:
  без сохранённого sink `outputDeviceId === ''`, monitor-элемента нет; с `bt7` — элемент есть.
Новые:
- **N-1 G14:** выставить `(ctx as any).outputLatency = 0.052` (в `makeCtx` или в тесте); `router.setMicMonitor(true,1)` →
  `(router as any)._micDelay.delayTime.value === 0`, `_micCompensationMs === 0`; `router.setDelayMs(120)` →
  `_mainDelay.delayTime.value === 0.12`, `_micDelay.delayTime.value === 0`; `setCompensateTarget('monitor')` и `('main')` → `_micDelay === 0`.
- **N-2 default↔sink:** `setOutputDevice('spk1','monitor')` → monitor-элемент есть (1), `monitorElementLive === true`;
  затем `setOutputDevice('','monitor')` → monitor-элементов 0, `monitorElementLive === false`.
- **N-3 MonitorEngine wiring:** `engine.setBackend(router, ctx2, dm)`; spy на `router.setLocalTapEnabled`;
  `(dm as any).onLocalRouteChange?.(true)` → spy с `false`; `false` → spy с `true`.
- **N-4 инвариант:** при переходах default→sink→default→fail (через `MonitorEngine.setBackend` и `dm`) не бывает
  «элемент жив И `_localTap` включён»: проверить через шпион/последовательность (element live => последний вызов setLocalTapEnabled(false);
  нет элемента => true). Достаточно детерминированной проверки вызовов.

## D. Верификация (обязательно)
1. `cd /home/nikit/projects/beLive`
2. `npx tsc --noEmit` — exit 0 (не хуже baseline; зафиксировать).
3. `npx vitest run src/audio/engine-v3/monitor/__tests__/MonitorAwaken.test.ts` — все кейсы PASS.
4. (если быстро) полный `npx vitest run` — зафиксировать файлы/тесты; если долго — не блокер.
5. Проверить, что затронуты ТОЛЬКО 3 файла MICRO-PACK; Phase 3a 11 модулей SHA не изменились; `git status --porcelain | wc -l`
   — зафиксировать новое значение (изменится, т.к. monitor-файлы ранее чистые — это ок).
6. Отчёт: diff (файлы/строки), tsc, vitest (числа), новые SHA 3 файлов, подтверждение «ничего иного не тронуто», DIRTY.
Никаких git-коммитов/пушей; никаких других правок; при сомнении — STOP и вопрос 007.
