# Track Loading Pipeline — End-to-End

**Status:** Architecture Reference  
**Version:** 1.1  
**Date:** 2026-04-29 · обновлено 2026-11-21 (§10)  
**Authors:** Центр16.1 + Agent 007 + Operator

---

## Overview

> 🗑️ track.orchestrator снесён Волной B 01.09 — пайплайн описывает живой track.loader.ts (W4-замена, self-sufficient).

beLive загружает трек в 5 фаз: от ZIP-файла до готового воспроизведения. Каждая фаза имеет чёткого владельца и зависимости.

> **Update 2026-07-17:** Parallel FileReader (concurrency 2) в `upload.service.ts`. Dedup guard для trackCatalog.push. TG download теперь через `fetch` + Stream API (`getReader()`) вместо XHR (см. `CatalogContent.tsx:43`).

```
ZIP Upload → Lyrics Acquisition → Sync & Alignment → Audio Engine → State Init
   (1)              (2)                 (3)              (4)          (5)
```

**Общее время загрузки:** ~1.5-3 секунды (зависит от размера аудио и устройства)

---

## §1. Phase 1: Upload & Classification

**Owner:** `upload.service.ts` + `upload.actions.ts`  
**Goal:** Accept files, classify stems, save to IDB

### Flow

```
ZIP file → JSZip.loadAsync() → classify files
  ├── Audio → instrumental / vocal / stems (residual principle)
  ├── Text → lyrics.txt / export.json
  ├── Cover → cover.jpg/png → Blob → IDB coverArtBlob
  └── Sync → markers + blocks from export.json
```

### Stem Classification (Residual Principle)

File WITHOUT stem keyword = instrumental. This is correct because instrumentals are named after the track.

**Details:** → `n-stem-architecture.md` §6

### Cover Art Pipeline

```
cover.jpg in ZIP → Blob → IDB coverArtBlob → URL.createObjectURL() → <img>
     (fallback) → coverArtUrl (HTTP) → <img>
     (no data)  → placeholder gradient
```

**Details:** → `zip-pipeline.md` §6

---

## §2. Phase 2: Lyrics Acquisition

**Owner:** `UploadPanel.tsx` + `auto-lyrics.service.ts`  
**Goal:** Get structure (Genius) + timings (lrclib)

### Flow

```
Genius text paste
  → parseTaggedLyrics() → blocks (structure) + cleanLines
  → lrclib fetch → LRC synced lines (timings)
  → blockFirstLineSync(geniusText, lrcResult) → blocks + markers + lyricsLines
```

### Genius-as-Scaffold Principle

```
Genius  = SCAFFOLD (boxes: Bridge, Chorus, Verse...)
lrclib  = TIMINGS (when each line sounds)
blockFirstLineSync = CONNECTOR (scaffold + timings = TrackMap)
```

**Details:** → `block-first-lyrics-sync.md` §10

### LRC Version Selection

lrclib may have multiple versions of LRC. LRC Picker allows user to select the best one.

**Details:** → `architecture-map-2.1.md` §6B

---

## §3. Phase 3: Sync & Alignment

**Owner:** `track.orchestrator.ts (удалён 01.09, Волна B)` (14-step pipeline)  
**Goal:** Apply markers, blocks, word-sync to loaded track

### Key Steps

| Step | What it does | Key file |
|------|-------------|----------|
| 8 | Load blocks/lyrics into LD | `lyrics.service.ts` |
| 11a | Apply markers + colors | `marker-manager.js` shell |
| 11a.5 | Vocal Onset Correction (VOC) | `vocal-onset.service.ts` |
| 11b | Word-sync hydration | `ai-lyrics-sync.service.ts` |
| 12 | Delayed block sanitization | `parsing.service.ts` |

### Two-Layer Timing Model

```
Layer 1: Marker-driven line sync (backbone) — ❄️ Frozen
Layer 2: Word-sync additive overlay — never replaces Layer 1
```

**Details:** → `marker-system-spec.md`, `sync-system.md`

### VOC (Vocal Onset Correction)

Async fire-and-forget. Corrects marker timing based on actual vocal audio. L2 (linear) or L3 (multi-anchor).

**Known Issue:** Systematic ~-5s offset on some tracks. Needs investigation (TC-VOC-01).

---

## §4. Phase 4: Audio Engine Loading

**Owner (🏭 V2-эра):** `AudioEngineV2.ts` + `patchV1.ts` *(оба снесены D-1/B — живой носитель: `track.loader.ts` W4 + `engine-v3/integration/V3DataInterceptor.ts`)*  
**Goal:** Load audio, build audio graph, prepare playback

### Loading Paths

| Path | Condition | Stems | Speed |
|------|-----------|-------|-------|
| Progressive | stemsMode=true | Phase 1 (inst) → Phase 2 (voc+stems) | Fast first-play |
| Non-progressive | stemsMode=false | inst + voc Blob URLs | Simple |

### Bus Architecture

```
Stem gainNode ──┬──→ VocalMix merger (primary)
                ├──→ Bus gainNode (parallel tap)
                └──→ AnalyserNode (metering, read-only)
```

**Details:** → `n-stem-architecture.md` §4, `audio-engine.md`

---

## §5. Phase 5: State Initialization

**Owner:** Bridges + Stores  
**Goal:** Sync React runtime with loaded track

### Key State Updates

| Store | Bridge → wrapper (Волна C) | What it mirrors |
|-------|--------|----------------|
| `track.store` | `track-events.ts` (замена track.bridge) | Track metadata |
| `blocks.store` | `blocks-events.ts` (замена blocks.bridge) | Blocks from LD.textBlocks |
| `markers.store` | `markers-events.ts` (замена markers.bridge) | Markers from markerManager |
| `audio.store` | `audio-events.ts` (замена audio.bridge) | Playback state, duration |
| `loop.store` | `loop-events.ts` (замена loop.bridge) | TrackMap loop intent |

### Event-Driven Sync

```
AudioEngineV2 → 'track-loaded' event
  → audio-events (mirrors state)
  → blocks-events (syncs blocks, 300ms delay)
  → markers-events (syncs markers)
  → track-events (syncs metadata)
```

---

## §6. Timing Breakdown

Typical load timing from `[OrchTiming]` logs:

| Step | Description | Time |
|------|-------------|------|
| 1-2 | IDB read | 0.2ms |
| 3-4 | Clear prev state | 2-5ms |
| 6-7 | RTF parse | 0.2ms |
| 8 | Load lyrics/blocks | 17-37ms |
| 9a | Blob URL creation | 1-2ms |
| 9b-10 | AudioEngine.loadTrack | 1400-2300ms ← **bottleneck** |
| 11a | setMarkers + colors | 1ms |
| 11b | Word-sync preparation | 3-6ms |

**Total:** ~1.5-3 seconds (audio decode dominates)

---

## §7. Error Recovery

| Error Point | Recovery |
|-------------|----------|
| IDB read fails | Use in-memory trackCatalog snapshot |
| LRC fetch fails | Manual sync required (show notification) |
| Audio decode fails | Retry via AudioLoader (3 retries + timeout) |
| Stale load protection | `_loadGeneration` increments on every load |
| Stale resume protection | `_transportGen` increments on play/pause/seek |

---

## §8. Related Documents

| Document | What it covers |
|----------|---------------|
| `block-first-lyrics-sync.md` | blockFirstLineSync algorithm + matching strategy |
| `auto-lyrics-master-architecture.md` | Genius ↔ LRC matching pipeline (карта + статус исследования) |
| `n-stem-architecture.md` | N-stem loading + bus routing |
| `audio-engine.md` | AudioEngineV2 transport + stem lifecycle |
| `marker-system-spec.md` | M1/M2 marker system |
| `zip-pipeline.md` | ZIP export/import roundtrip |
| `architecture-map-2.1.md` | Ownership matrix, event contracts |
| `sync-system.md` | Two-layer sync architecture |

---

## §9. Known Issues

| Issue | Status | Reference |
|-------|--------|-----------|
| VOC systematic ~-5s offset | Pending investigation | TC-VOC-01 |
| Bridge 8/9 lines (format difference) | Accepted limitation | block-first-lyrics-sync.md §12 |
| parseTaggedLyrics called twice | Optimization opportunity | UploadPanel + blockFirstLineSync |
| Перекрёстный шов подблоков (интерливинг) | Исследуется, см. §10 | `gwen43-seam-gate.test.ts` |
| Второй crossing V1/V2 на I Disappear | Исследуется (t9), не трогать заморозку | team-m/ research-backlog |

---

## §10. GWEN43 — оптимизация подблоков и шва (2026-11, СТАТУС: ИССЛЕДОВАНИЕ)

> 🔴 **Статус реализации — ИССЛЕДОВАНИЕ** (слово владельца 21.11.2026): «реализация будет находиться в статусе исследования! будем реагировать и оптимизировать систему по получаемым данным! треков миллиарды и все сразу не учесть!»
> Прогон на одном треке — факт прогона, **НЕ** маркер приёмки. Маркеры ПР/ЦП/ДГ/СТ/ЗГ — только по прямому слову владельца.

Три волны правок в rehearsal-ветке `806/gwen43-seam-gate`, замержены PR #97 в `origin/main = 4d02283` (цепочка `8eea6a2 → c87be66 → 5169cf3`). Код живёт в `src/blocks/c36/*`, `src/utils/subblocks.ts`, `src/components/WagonTrain.tsx`.

### Wave 0 — вес-кап по инструментальному зазору

**Проблема:** последний подблок блока получал `NULL`-вес (не оставалось `nextStart`), из-за чего UI падал на равноширинные сегменты. Хардкод-зазора (`3.6750`) быть не должно.

**Решение:** `subBlockWeights()` принимает `medianGap`, считаемый из **текущих** маркеров трека; для хвоста:
```ts
if (nextStart == null && from != null && medianGap != null && medianGap > 0) {
  const tLast = markerTime(sb.lineIndices[sb.lineIndices.length - 1]);
  if (tLast != null && (to == null || to - tLast > 4 * medianGap)) {
    to = tLast + medianGap;
  }
}
```
`WagonTrain.tsx` считает `medianGap` через `useMemo` и передаёт в функцию. Результат (Unforgiven): Chorus2 `14/86 → 50.3/49.7` (выброс 86 убран), Outro `NULL → 27.48/35.245`.

### Wave 1 — conf-gate по сплошности `lineIndices`

**Проблема:** несплошные `lineIndices` (интерливинг строк) давали уверенный результат с неверной структурой.

**Решение:** в `square-full.ts`:
```ts
if (!isContiguousLineIndices(lineIndices)) {
  return { ...fallbackResult(n, 'non-contiguous'), conf: 0 };
}
```
Покрытие сохраняется через fallback (`sum(units) === n`). Тест `gwen43-seam-gate.test.ts`: `conf=0`, `guard='non-contiguous'`, точный кейс `[38..48,50]/[49,51..56]`.

### Wave 2 — repair перекрёстного шва по argmax LRC-зазора

**Проблема:** старые фильтры `:99`/`:113` в `detectAttribution` отказывали на «перекрёстном» шве, когда два блока перекрываются (`Chorus3 = 38..48,50`, `Outro = 49,51..56`).

**Решение:**
- Новый `detectSeam()` в `src/blocks/c36/attribution.ts`; **не** трогает старые фильтры `detectAttribution`.
- Предикат crossings: `minPrev < minNext && minNext < maxPrev`.
- Окно ±3 вокруг `minNext`, выбор **argmax зазора** `gap(k) = T[k] − T[k−1]`, guards `ratio ≥ 1.2`.
- Конструктивный сплит (гарантия: нет дыр и дублей):
```ts
const U = [...new Set([...B_prev, ...B_next])].sort((a, b) => a - b);
const B_prev_ = U.filter((x) => x < best.k);
const B_next_ = U.filter((x) => x >= best.k);
```
- Вызов — mode 2c в `gate.ts` **после** отказа mode 2b. Режим `repaired-seam` добавлен в whitelist `apply.ts` (`APPLY_MODES_DEFAULT`).
- Токенайзер в доказательстве шва **не участвует** — только арифметика таймкодов (Гвен Q1).

**Замер Unforgiven (№1, не Unforgiven II):**

| k | gap |
|---|-----|
| 46 | 4.39 |
| **47** | **12.71 ← argmax** |
| 48 | 3.79 |
| 49 | 9.57 ← старая граница прода |
| 50 | 3.98 |
| 51 | 10.14 ← второй |

`ratio = 12.71 / 10.14 = 1.253`; `k=47 ≤ min(B_next)=49`. Результат: `Chorus3' = 38..46 (9)`, `Outro' = 47..56 (10)`, repair-set `{47,48,50}`.

### Прод-проверка (живой прогон владельца 21.11)

6 блоков / 57 маркеров / 57 строк. Шов `Chorus3 38..46 / Outro 47..56`: пересечение ∅, покрытие 19, сплошность `true`. Веса в DOM: Chorus2 `14.09/13.895` (50.3/49.7), Outro `27.48/35.245` (43.8/56.2) — пересчёт по таймкодам маркеров сошёлся. Дыр-скрипт: `[]`. Все три волны подтверждены на проде (исполняет `5169cf3`).

> Note: старое ожидание Outro `56.4/43.6` считалось на до-швовом блоке `49,51..56`; после repairs блок стал `47..56`, поэтому `43.8/56.2` — корректно.

### Границы (не трогать)

- ❄️ Frozen-зоны и приватные `_`-поля — не изменялись.
- Двойной oracle (I Disappear / Unforgiven II / MJ / Runaway): `repaired-seam` **не** срабатывает, AC1c byte-exact.
- **t9:** второй crossing V1/V2 на I Disappear осознанно отложен — типовой исследовательский кейс, не «долг перед релизом».
- Направления research: Period + accumulator; N3 — unification токенайзера `c36 words()` ↔ `block-utils normalizeText` (сдвиг ID Bridge `0.8000 → 0.6667` при podobном пересечении порога θ=0.8).

---

*Track Loading Pipeline v1.1 | 2026-04-29, §10 — 2026-11-21 | Центр16.1 + 806 (research)*
