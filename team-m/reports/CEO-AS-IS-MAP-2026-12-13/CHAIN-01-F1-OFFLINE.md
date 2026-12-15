# CHAIN-01 · F1 OFFLINE

`f1-precompute.service → f1-source → persistent cache → RehearsalRail → PitchCanvas`

- **owner:** module-singleton `f1-precompute.service` (`state`, `listeners`, `activeController`); читатель — `RehearsalRail.useF1Reference`; persistent record владеет `f1-persistent-cache` поверх `services/idb.service`.
- **source identity:** `F1TrackUrlsReady {trackId, generation, instrumentalUrl, vocalsUrl}` из `window.__belive.trackUrlsReady` / события `belive:track-urls-ready` (`RehearsalRail.tsx:36-53`); `F1Identity {trackId, url, optionsKey, sampleRateHz, hopSamples, frameSize, generation}` (`f1-source.ts:27-35`).
- **time domain:** sample clock декодированного вокала: `f1SampleClock = round(timeSec * sampleRateHz)` (`f1-source.ts:50-52`); transport-offset НЕ применяется.
- **transformations:** `decodeVocals` (fetch → OfflineAudioContext, PCM-кэш) → `analyzeVocalsFrames` (frameStream + evidencePass, chunked) → `stabilizeFrames` (медиана ±2, заливка дыр, midiF snap) → `f1RowsToFrames` (`midiF*100`, `conf=1−depth`) → `buildF1Source` → `buildContour`.
- **publication points:** `setState` loading/ready/error → listeners → `useF1Precompute` → `useF1Reference` → prop `f1Reference` (`RehearsalRail.tsx:168,213`) → `paintF1Reference` (`PitchCanvas.tsx:1097,1371`); `saveF1PersistentRecord` → IDB.
- **loss points:** на HEAD `installF1Precompute` не имеет прод-вызова (см. P0 #10); persistent read/write только при `octMode==='off' && abVariant==='Y'` (`f1-precompute.service.ts:167,205`); persistent key строится с `PRECOMPUTE_PARAMS = f1Params(48000,1024)`, а запись — с фактическими rate/hop identity (`:49,158-164`); персистится только contour, не frames; in-memory `f1Cache` — одна запись (`f1-source.ts:125`); `draw()` возвращается до F1 при null payload (`PitchCanvas.tsx:672`).
- **lifecycle:** install один раз (`installed`), replay snapshot, abort предыдущего контроллера по ключу, dedupe loading/ready, `disposeF1Precompute` абортит и чистит.
- **consumers:** compact Canvas (`RehearsalRail.tsx:213`) и оба fullscreen (`:243,255`); progress-бар.

**Evidence:** `RehearsalRail.tsx:36-53,59-72,168,213 (blob 70e77729a062)` · `f1-precompute.service.ts:49,107-235,241-256 (3a288a0719a2)` · `f1-source.ts:27-64,96-118,131-182 (f71f2b04562b)` · `f1-persistent-cache.ts:79-101,152-162 (5b640a1640ba)` · `PitchCanvas.tsx:672,1097,1371 (7f465e25398a)` · `upcoming-notes.ts:847-913,954-965 (4ce50f5e176b)`.

**Не установлено:** равенство content-clock и transport-clock; точное поведение IDB.
