# CHAIN-02 · BRIDGE REFERENCE

`PitchVizBridge → pitchViz.store → useLivePitchFeed → PitchCanvas`

- **owner:** `PitchVizBridge` — writer (`__pitchOwner='bridge'`); `pitchViz.store` — хранилище (`pitchVizPublish` единственная дверь записи); `useLivePitchFeed` — reader/адаптор; `RehearsalRail` — хост.
- **source identity:** vocal-reference frames из vocal-stem tap (`__belive.pipeline.vocalReferenceTap`) через vocal `PitchEngine`; `sessionId='live:'+trackId+':'+generation`, `stemSha='live:'+trackId`, `writer:'bridge'`, `sr=1000` (`PitchVizBridge.tsx:252-271`).
- **time domain:** transport-миллисекунды: `LIVE_CLOCK {tContent0:0, offsetSec:0, sr:1000}`, `clockMap`, `unitsClock:'transport'` (`:270-271`); `tContent = round(ctxTimeToTransportSec(...)*1000)`.
- **transformations:** worklet message → `toFrame` (ctx→transport, Hz→midi*100, voiced-gate `hz>0 && rms>0.003`, vetoReason) → `pushWindowed` (cap 600 s) → `publishRef(refBuf.slice(), fullMeta)` каждые 60 мс → consumer `applyReferenceLine` (med7nc) → `setData` (`meta.live=true`, `sr=baseSr`) (`useLivePitchFeed.ts:314-333`).
- **publication points:** `pitchVizPublish.publishRef` (`PitchVizBridge.tsx:248`; `pitchViz.store.ts:130-146`; атомарен для ref+meta), `publishBridgeState` отдельно; `usePitchVizStore.subscribe(pull)`; `setData`; prop `data` (`RehearsalRail.tsx:212`); payload Canvas (`PitchCanvas.tsx:85`).
- **loss points:** publish пропускается при пустых буферах (`PitchVizBridge.tsx:246`); 60 мс квантование среза; cap 600 s; `liveMap` с `latencySec:0/measured:false` до mic init (`:239-241`); seek/pause/rate re-anchor БЕЗ очистки истории (`:415-422`); при смене tap буферы чистятся; consumer подменяет `st.ref` на `_offlineFrames`, если тот непуст (`useLivePitchFeed.ts:314`); store игнорируется без `meta.writer==='bridge'` или bridge-состояния (`:294`).
- **lifecycle:** bridge effect один раз на mount, таймер после mic init, cleanup снимает owner и уничтожает движки.
- **consumers:** `useLivePitchFeed` → compact (`:212`) и fullscreen (`:242,254`).

**Evidence:** `PitchVizBridge.tsx:33,40-44,118-156,239-241,244-318,412,415-440,442-456 (3b3109e465ba)` · `pitchViz.store.ts:130-155 (0b786c5119f2)` · `useLivePitchFeed.ts:290-339 (426b5500d0dc)` · `RehearsalRail.tsx:165,212 (70e77729a062)` · `PitchCanvas.tsx:85-86,1368-1403 (7f465e25398a)`.

**Не установлено:** что после seek назад потребитель отбрасывает «будущие» кадры: `isLiveFrameFresh` (`pitch/pitchviz.ts:126-128`) в потребителе не вызывается.
