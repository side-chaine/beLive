# CHAIN-05 · EXPLICIT FIXTURE / pvizSrc

`RehearsalRail explicit source → PitchCanvas`

- **owner:** `RehearsalRail` решает «explicit» из URL (`RehearsalRail.tsx:169,173`); `PitchCanvas` владеет fetch/adapt/fixture и payload-состоянием.
- **source identity:** `?pvizSrc=<url>` (строка только в DEV) или синтетический `makeFixture()` под `?pvizFix`; контракт payload `v1` или legacy-902.
- **time domain:** что объявит payload — `meta.sr` для `tContent`, `units` в transport clock при `unitsClock==='transport'`.
- **transformations:** `diagnosticValue(...,'pvizSrc')`; `explicit = !!src || pvizFix`; при explicit `data=undefined` (`:212`); `fetch(src)` → `adaptPayload` → `adaptV1`/`adaptLegacy`; fixture строит frames напрямую; `nowRef` по первому voiced-кадру.
- **publication points:** props `src`/`data`; `setPayload`/`setLoad` (`PitchCanvas.tsx:85-86`); payload Canvas.
- **loss points:** DEV-only (`dev-diagnostics.ts:6`); нет persistent-кэша; fetch abort при смене src; invalid payload → `load='error'`; при исчезновении `src` предыдущий payload НЕ очищается (`PitchCanvas.tsx:152-177`); explicit НЕ передаётся в fullscreen (оба получают `data={live}`, `RehearsalRail.tsx:242,254`); legacy без voice и `unconfirmed=true`.
- **lifecycle:** effect по `[src,data]` с AbortController cleanup; fixture только при флаге; payload живёт в component state до unmount/замены.
- **consumers:** только compact PitchCanvas; `onStatus` badge.

**Evidence:** `RehearsalRail.tsx:169,173,212 (70e77729a062)` · `PitchCanvas.tsx:85-86,105-106,152-194 (7f465e25398a)` · `contract.ts:249-252 (67a93a7614b1)` · `dev-diagnostics.ts:6,25-31 (d2960349fad6)` · `PitchFullscreen.tsx:94-104 (f3a483df3b3b)`.

**Не установлено:** происхождение `?pvizSrc` значения (внешнее, даёт OWNER).
