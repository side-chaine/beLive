# MICRO-PACK · MIC-LATENCY #2 · `'default'` sink alias → local path · 2026-12-15

**Кому:** operator (blind executor) · **От:** 007 / Пич_о · **Основание:** OWNER прогон после A+B: readout
`{localTap:0, micDelay:0, monitorEl:true, monitorLive:true, sink:"default"}` при «по задержке норм»; при этом
A должен был оставить локальный путь без `<audio>`. Причина: в `monitor:deviceId`/`_appliedSink.monitor` лежит
литерал **`"default"`** (MediaDeviceInfo `deviceId==='default'` = «System default»), который код считает явным sink.
**Файлы (ТОЛЬКО эти 2):**
1. `src/audio/engine-v3/monitor/DeviceManager.ts`
2. `src/audio/engine-v3/monitor/__tests__/MonitorAwaken.test.ts`
**Не трогать:** остальные файлы (в т.ч. `MonitorRouter.ts`, `MonitorEngine.ts`, `MonitorMixPanel.tsx`, `monitor.store.ts`),
Phase 3a 11 модулей, golden #1/rev 3.4; Git не трогать.

## Правки
### 1) `DeviceManager.ts`
- Ввести локальную проверку «локальный дефолт»: пустая строка ИЛИ литерал `'default'` считаются Default (не явный sink).
  Применить в трёх местах:
  a) `_ensureAudio('monitor', force)`: `saved` из `localStorage.getItem('monitor:deviceId')`; если `saved === 'default'` — считать пустым;
     `hasExplicitSink = (saved && saved !== 'default') || (this._appliedSink.monitor !== '' && this._appliedSink.monitor !== 'default')`;
     если нет — `return null` без элемента.
  b) `setOutputDevice(deviceId, target)`: для `target==='monitor'` ветку локального дефолта выполнять при `deviceId === '' || deviceId === 'default'`
     (снять элемент, `_appliedSink.monitor=''`, `_playing.monitor=false`, `localStorage.removeItem('monitor:deviceId')` (или не хранить 'default'),
     `_pushLocalRoute(false)`, вернуть `true`).
  c) restore-ветка `_ensureAudio`: `savedId === 'default'` → не вызывать `setSinkId`, а трактовать как локальный дефолт (элемент не нужен;
     элемент на этом пути не создавался; если создан — dispose/`return null`, `_appliedSink.monitor=''`, `_pushLocalRoute(false)`).
     Для `main` — поведение как раньше.
- Если в `localStorage` лежит `'default'` — по возможности очистить (`removeItem`) при локальном пути.

### 2) `MonitorAwaken.test.ts`
- Добавить кейс **N-5**: `localStorage.setItem('monitor:deviceId','default')` до `boot()` → `await dm.ensureMonitorPlaying()` возвращает `''`,
  `document.querySelectorAll('audio[data-target="monitor"]').length === 0`, `dm.monitorElementLive === false`;
  и `await dm.setOutputDevice('default','monitor')` → `true`, монитор-элементов 0, `monitorElementLive === false`.
- Существующие K-1..K-7, K-7b, N-1..N-4 — не ломать; ожидания прежние (явный `spk1`/`bt99` — элемент есть; default/'' — нет).

## Верификация
1. `npx tsc --noEmit` → exit 0.
2. `npx vitest run src/audio/engine-v3/monitor/__tests__/MonitorAwaken.test.ts` → все PASS (12+1).
3. `git status --porcelain -- src/audio/engine-v3/monitor` → 3 файла M (DeviceManager, MonitorRouter из прошлого пака остаётся M, tests);
   DIRTY зафиксировать; 11 модулей Phase 3a не тронуты; отчёт: новые SHA `DeviceManager.ts` и теста, diff-stat, tsc/vitest, DIRTY.
4. Ничего иного не менять; сомнение — STOP/вопрос 007.
