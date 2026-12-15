# CHAIN-07 · FULLSCREEN CANVAS

`props → payload → painter selection → viewport → RAF` (PitchFullscreen.tsx)

- **owner:** `PitchFullscreen` (вычисление span, portal, keyboard/interval effects, `:27-57`); `PitchCanvas` по-прежнему владеет payload/viewport/RAF.
- **source identity:** props `{data, f1Reference, f1Loading, f1Error, getNow, getDur, onClose, onFocus, mode, level, onLevel}` (`:27`); `RehearsalRail` даёт `data={live}` и те же F1-поля (`:242,254`).
- **time domain:** transport-секунды; span в секундах (`:44-57`).
- **transformations:** span memo: `t1 = max(getDur(), last data.ref frame tSec, 1)` (`:45-49`); whole-mode `[-0.3, t1+0.3]`, practice width 2/8/24 вокруг clamp(getNow) (`:50-53`); practice interval 100 мс бампит tick (`:37-41`); Canvas получает `forceWindow=span`, `level='block'` (whole) или practice-level; клик x→time для `onFocus`.
- **publication points:** `forceWindow` prop; `onFocus(t)`; portal-node в `document.body`; `onClose` по Escape.
- **loss points:** span выводится из `data.ref`/`getDur`, НЕ из F1-контура (`:45-47`); explicit `pvizSrc` сюда не передаётся; нет `paused` → RAF рисует всегда; при `data=null` payload null и `draw` возвращается до F1 painter (`PitchCanvas.tsx:672`); `tick` важен только в practice.
- **lifecycle:** Escape-listener; 100 мс interval только в practice; portal удаляется при закрытии; `RehearsalRail` размонтирует overlay по `onClose/onFocus`.
- **consumers:** overlay `wholeSong` и `practiceFullscreen` в `RehearsalRail`.

**Evidence:** `PitchFullscreen.tsx:27-57,94-104,113 (f3a483df3b3b)` · `RehearsalRail.tsx:240-266 (70e77729a062)` · `PitchCanvas.tsx:386-391,672 (7f465e25398a)`.

**Не установлено:** согласованность compact и fullscreen представлений (общий span-владелец отсутствует).
