# Загрузка TrackMap v1.3

**Дата:** 2026-12-28 · **Ветка:** `feat/syncword-1.2.4` · **База:** `a18b80f`

## Что такое «Загрузка TrackMap»
Механизм построения и загрузки блоков лирики (`blocksData` / `lineIndices`) из Genius-разметки и LRC-маркеров при заливке и воспроизведении трека. Отвечает за разбиение текста на блоки (Verse/Chorus/Bridge/…) и привязку каждой строки к индексу отображаемых LRC-строк.

## Первопричина v1.3
- Genius даёт Bridge в 2 строки (`I won't waste myself on you, you, you` / `Waste myself on you, you, you`), а LRC/LRCLIB — 6 строк (26–31, `You` отдельно).
- До `repaired-seam` (c36, коммит `5169cf3`, 2026-11-21) `blockFirstLineSync` выдавал переплетённые `lineIndices`: Chorus 2 `[22,23,24,25,27,28]`, Bridge `[26,29,30,31]`.
- Текущий код на свежем заливе чинит шов (`Chorus 2 22..28→22..25; Bridge 26..31→26..31`), но у `blocksData` не было версии алгоритма: `TAXONOMY_VERSION=1` чинит только отсутствие полей, `migratePersistedBlock` делает early-return, `track.loader.ts` отдаёт старый `blocksData` как есть → битый артефакт живёт в IDB бессрочно.

## Что изменилось
- `TRACKMAP_VERSION = 1.3` в `src/blocks/parser/block-taxonomy.ts` (отдельно от `TAXONOMY_VERSION`, который не менялся).
- Аддитивное поле `trackMapVersion?: number` в `PersistedTextBlock`, `ParagraphBlock`, `SavedBlock`.
- Штамп `trackMapVersion: TRACKMAP_VERSION` во всех 4 точках создания блоков: `blockFirstLineSync`, `detectedBlocksToPersistedBlocks`, `buildParagraphBlocks`, сохранение из редактора (`blockEditor.store.ts`).
- Новый сервис `src/services/trackmap-migration.service.ts` (`migrateTrackMapBlocks`): оффлайн-пересчёт `blocksData` через `blockFirstLineSync` по `lyricsOriginalContent` + `syncMarkers`, без сети.
- `src/services/track.loader.ts` Step 8 (до `loadImportedBlocks`): вызывает миграцию, пишет обновлённые блоки через `updateTrackField`, передаёт в `loadImportedBlocks` `effectiveBlocks`.

## Инварианты
- `res.markers` не трогаются (`syncMarkers` могут быть VOC-скорректированы, `dataVersion=4`): миграция обновляет только `blocksData`.
- Покрытие не ухудшается: если число замапленных строк после пересчёта меньше, чем до (`after < before`), миграция отклоняется с `coverage-drop`.
- Нет источника (`lyricsOriginalContent` / `syncMarkers`) → `migrated: false, reason: 'no-source-for-offline-recompute'`, блоки остаются как есть.
- Актуальная версия (`trackMapVersion >= TRACKMAP_VERSION` у всех блоков) → `null`, пересчёт не запускается.
- Ошибка пересчёта не ломает загрузку трека (try/catch, `console.warn`).

## Гейты
`npx tsc --noEmit`, `npx vitest run`, `npx vite build`, `git diff --check`, проверка штампа `grep -c "trackMapVersion: TRACKMAP_VERSION"`; регрессия `src/services/__tests__/trackmap-v13.test.ts` на реальном Genius FTI + 42 маркерах.
