# CHAIN-06 · COMPACT CANVAS

`props → payload → painter selection → viewport → RAF`

- **owner:** `PitchCanvas` (payload state, `viewRef`/`targetRef`, RAF-цикл `:82,96-97,302-469`); props даёт `RehearsalRail`.
- **source identity:** props `{level, src, data, f1Reference, f1Loading, f1Error, getNow, getDur, forceWindow, demoClock, perfTag, paused, onStatus}` копируются в `propsRef` каждый рендер (`:82,91-92`).
- **time domain:** view в секундах; `nowRef` из transport `currentTime` (или demo); кадры через `tContent/meta.sr` (`:80,675`).
- **transformations:** payload effect → clock smoothing → выбор окна `forceWindow` > units window (transport→samples) > `anchorWindow` (span 1.5/8/40, anchor 0.4) → вертикальный `honestRange` p5/p95+200, квантование 200¢ с гистерезисом (expand сразу, shrink через 900 мс) → экспоненциальное слежение `k=1−exp(−dt/0.08)` → выбор painter: F1-ветка > end-ветка > ref/voice/notes (`:1368-1406`).
- **publication points:** `propsRef.current`; `setPayload`; `targetRef`/`viewRef`; `dirtyRef`; `onStatus` (key-deduped); `drawnRef` (`:69,221,671`).
- **loss points:** `paused` возвращается ПОСЛЕ планирования следующего RAF (`:306-308`) → кадры тикают, отрисовки и статуса нет; нет draw при `!dirty`; вертикальный гистерезис может держать устаревшую шкалу до 900 мс; F1 питает вертикальный диапазон только как fallback, никогда горизонтальное окно.
- **lifecycle:** ResizeObserver на хосте; RAF отменяется при unmount; диагностические window-объекты ставятся/снимаются по `data-s702`.
- **consumers:** `RehearsalRail` badge/status; `__pviz` self-test.

**Evidence:** `PitchCanvas.tsx:82,91-92,196-230,302-471,1368-1406 (7f465e25398a)` · `RehearsalRail.tsx:209-222 (70e77729a062)` · `core.ts:21-22,102-117 (a14958ea9e10)`.

**Не установлено:** runtime-влияние vertical hysteresis; точные потери кадров.
