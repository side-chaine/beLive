# SyncWord V1.2

**Дата:** 2026-12-23
**Состав:** LRCLIB word-timed alignment + min-hold 0.16 s + нормализация VOC-сдвига (`getLineTimeOffset`) + C-G7 usable-gate
**Основание:** план 702_1 `702_1-PLAN-SYNCWORD-1.2-PUSH-PACKAGES-2026-12-22.md` (`661a6641…`), отчёт 702 (`ea2ed252…`, сверен 702_1); OWNER GO на отдельный PR SyncWord 1.2.

## Что это
Подсветка слов по словам: источник `ai-aligner | lrclib`, режим `word-timed`. LRCLIB `lyricsfile` → `AlignmentResult`, DP-remap под display-строки, min-hold, VOC-сдвиг ≤ 3 с, C-G7 usable.

## Поведение
- Хук при загрузке трека: ZIP-текст (UploadPanel), `saveTrack` (upload.service), Step 11b remap (track.loader). Срабатывает только на новую загрузку без артефакта: существующие `ai-aligner`-артефакты не перезаписываются.
- `MIN_WORD_VISIBLE_SEC = 0.16` — только отображение; исходные тайминги не меняются.
- `getLineTimeOffset(lineIndex)`: маркеры в runtime сдвинуты VOC-сдвигом, слова LRCLIB — нет; дельта ≤ 3 с нормализует запрос (Rehearsal + SyncEditor), артефакт не мутируется.
- C-G7: строка usable только при `words.length > 0 && shouldEnableWordHighlight(confidence)`.

## Ограничения 1.2 (честно)
- LRCLIB — crowd-тайминги, не GT.
- `confidence = 1` — константа.
- `VITE_LRCLIB_OFFSET_SEC` по умолчанию 0; в прод-конфиг 1.2 не добавлять.
- Приоритет источников (наш `ai-aligner` > LRCLIB) — будущая версия.
- С 1.2.1: приоритет ai-aligner > LRCLIB и backfill при-open реализованы.
- P3 (LRC-picker без artist/title) и P4 (`gateway-align:missing` stub) — вне 1.2.
- off-by-one `i=43` — зона Гвен/TrackMap, не SyncWord.

## Не тронуто
effectiveVocals/P5, auto-lyrics removal, P8/P4-ханки, F1/R2/engine-v3, FROZEN, package.json.

## История
- **1.2 · 2026-12-23** · LRCLIB word-timed alignment, min-hold, VOC-нормализация, C-G7; отдельный PR (не часть PitchLine 1.1).
- **1.2.1 · 2026-12-23** · backfill LRCLIB word-sync при открытии уже загруженного трека; приоритет ai-aligner > LRCLIB; 6 тестов.
- **1.2.2 · 2026-12-23** · Unicode-aware `textTokens` (кириллица/не-латиница в LRCLIB DP-remap), защита от пустого `alignmentData`.
- **1.2.3 · 2026-12-27** · P0: anti-collapse без интерполяции (`origin:'absent'`/`line-only`), real quality (`alignmentQuality` + `timingConfidence`, `acousticConfidence:null`), L0–L4, `confidence` = `timingConfidence` для совместимости гейта, CSS-перенос длинных строк плашки.
- **1.2.4 · 2026-12-27** · P0.1 mapping (anchors + monotone subsequence + E1), F-1 YAML-unescape, F-4 zero-duration filter, единая таймбаза word-sync, миграция `mappingVersion: 2`.


## 1.2.3 · P0 (2026-12-27)

**Основание:** SW deep-dive `97c20e78…`, SW response `8274283e…`, OWNER GO-I на P0 (18:59), верификация 702_1 `P0 PASS · SANDBOX`.

**Что сделано в `lrclib-word-alignment.service.ts`:**
- anti-collapse: при `tokens.length !== slice.length` (нет доказательства 1:1) слово/строка получает `origin:'absent'` → `line-only`, `words: []`; интерполяция (`floor(wi*slice.length/tokens.length)`) удалена;
- real quality: `alignmentQuality` + `timingConfidence` (раздельные оси, не складываются), `acousticConfidence: null`;
- `origin` как факт: `exact | dp-remapped | line-only | absent`;
- `confidence = timingConfidence` — совместимость с гейтом `shouldEnableWordHighlight(line.confidence)`;
- fallback `parsed.map` помечает `origin:'exact'`, `confidence = timingConfidence`.

**Проверка (worktree 7ab9676):** `tsc --noEmit` 0; `vitest run` 237 файлов / 2417 тестов PASS; CASE0 49 строк / 263 слова byte-identical; CASE2/2b/4 collapse 0; CASE4 53 строки (45 exact + 8 line-only), 0 выдуманных.

**Вне 1.2.3:** offset-калибровка (P1), G2P/фонемный prior (P2), MMS (P3), детектор/F1/R2/FROZEN не тронуты.

## 1.2.4 · P0.1 mapping + единая таймбаза (2026-12-27)

**Что сделано:**
- P0.1 `buildAlignedLines`: блоки по якорям (`ANCHOR_SIM = 0.9`), contiguous span E1 для блоков длиннее 1, жадный монотонный subsequence display-токенов по словам источника (`MIN_BLOCK_RATIO = 0.5`), нормализация апострофов (`normToken`), строгое «все токены смапились» (иначе `line-only`), `origin = exact | dp-remapped`, `srcIndex` у слова, `start/end = null` у `line-only` (F-3).
- F-1: YAML-unescape `'' -> '` в `parseLyricsfile` (строка `- text:` и слово).
- F-4: фильтр слов источника с `end <= start` до subsequence.
- `mappingVersion: 2` в `fetchLrclibWordAlignment` (aligned и fallback) и `remapLrclibArtifact`; миграция старых артефактов в `track.loader.ts` (`needsMappingMigration`).
- Единая таймбаза: `getLineTimeOffset` → 0 при `status === 'ready'` / `timebaseSource === 'word-sync'`; новый `getLineStartTime`; детектор `lyrics-events` и `resolveLineByTime` (`position-sync`) используют `effectiveLineStarts` (words[0].start → marker fallback → монотонная склейка `eff[i] = max(eff[i], prev + 1e-3)`).
- Типы: аддитивные `WordTiming.srcIndex?`, `AlignmentResult.mappingVersion? / timebaseSource? / calibrationOffsetSec?`.

**Проверка (worktree 7ab9676, ветка feat/syncword-1.2.4):** `tsc --noEmit` 0; `vitest run` PASS; `vite build` 0; `git diff --check` 0; harness 702_1: FTI_LIVE 256 слов (exact 29 / dp-remapped 13), FTI_BRIDGE 123.083/124.968, BTH_CASE0 49/263 mismatch 0, WORD27_HONEST 6932 (line-only 5), WORD27_PLAIN 6234 (line-only 72), collapse 0.
