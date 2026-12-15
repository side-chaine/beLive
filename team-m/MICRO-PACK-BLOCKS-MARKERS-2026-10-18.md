# MICRO-PACK A+B — ФИНАЛ (круг 3) · «Блоки → Маркеры» · 2026-10-18

**Роль:** 001 (спека, круг 3) · **Сохранено:** agent-sync 18.10 (у 001 нет write) · **HEAD** `67e5e92` · канон-снапшот `tsc=181` · `vitest=841/70` · P0-маркеры незакоммичены
**РЕШЕНИЕ:** A = фильтр пустых строк + seed блоков с сохранением id; B = чистый `resolvePostUploadFlow` + тонкий оркестратор, вызываемый в ОБЕИХ ветках upload; `sync.store` в flow не импортируется.
**ПОЧЕМУ НЕ Y:** не оживляем `openSyncEditor` — мёртвый флаг и второй вход в редакторы.

## 1. СТРУКТУРА И ПОРЯДОК ПРАВОК (extents = текущее дерево)

| # | Файл | Extents | Δ |
|---|---|---|---|
| 1 | `src/blocks/store/blockEditor.store.ts` | 34-59; 75; 119-120; 146; 175-188; 197-216; 220-223; 328-370 | A-фикс; seed+overlay; `_onSaved`; cancel try/finally; Save guard |
| 2 | `src/services/track.actions.ts` | 11-40; 94-121 | `loadTrack→Promise<void>`; `saveLyricsBlocks→Promise<boolean>` + cross-track guard + `idMap` |
| 3 | `src/blocks/bridge/blockEditor.service.ts` | 16-125 | `openBlockEditor(opts): boolean`; line-space=`ld.lyrics`; seed=`track.blocksData`; теги — оверлей; await persist; runtime apply только если трек тот же |
| 4 | `src/blocks/bridge/postUploadFlow.ts` | новый ~90 строк | `resolvePostUploadFlow` (чистый) + `openPostUploadFlow` (in-flight, load, id-сверка) |
| 5 | `src/services/upload.service.ts` | 455-489; 596-597; 618-623; 638-673 | origin маркеров; flow в JSON и non-JSON ветках ДО return; удалить `waitForCache`-гейт |
| 6 | `src/blocks/store/blockEditor.store.test.ts` | новый | A: 10 кейсов |
| 7 | `src/blocks/bridge/postUploadFlow.test.ts` | новый | B: 22 кейса (resolve/orchestrator/save) |

**A (store, минимум):** L35 `filter(l=>l.length>0)`; L75 порог tagged `>=2` → `>=1`; L146/L175-188 опциональный `extras {seedBlocks, tagText, onSaved}` + `_onSaved` в EMPTY; L197-216 seed: id/type/lineIndices сохраняются, текст из line-space; L220-223 `try { _onCancel } finally { set(EMPTY) }`; L328-370 Save: guard «0 блоков и 0 строк» → не звать `onSave`; при успехе `set(EMPTY)` → затем `_onSaved()`.
**B (контракт):** `resolvePostUploadFlow(input) → {action:'open-blocks'|'open-sync'|'none', reason}`; `openPostUploadFlow(input, deps) → 'opened'|'busy'|'blocked'`; `deps={loadTrack, openBlockEditor, onSaved, onCancel}`. Высокая уверенность: `origin==='json'` ИЛИ `confidence≥0.8`; `dataVersion===2` (локальный LRC) = 1.0; `0.5–0.79` = НЕ готово → blocks. Пустая лирика → `blocked/no-lyrics`. `feed|showActive|featureActive` → `blocked`. Индекс загрузки — `tc.tracks.findIndex(id)`, после `await` повторная сверка id; current не перезагружать. `_autoSyncedTrackId`/`shouldSkipEditorsForTrack` в flow НЕ входят.

## 2. ТЕСТЫ — 32 кейса / 2 файла

**A · `blockEditor.store.test.ts` (10):** A1 untagged 2 абзаца с пустой строкой → `[[0,1],[2,3]]`; A2 ведущие/хвостовые/CRLF → индексы непрерывны; A3 пустой/whitespace → `[]/[]`; A4 seed сохраняет id/type/lineIndices, текст из line-space; A5 seed OOB-индекс отброшен, блок жив, без throw; A6 tag-overlay без seed → типы и индексы в line-space, тегов в строках нет; A7 одиночный tag-блок + whitespace-разделители → блок жив; A8 Save: `onSave` awaited → EMPTY → `onSaved` ровно 1; A9 reject → модалка открыта, `isSaving=false`, `onSaved` нет; A10 cancel throws → EMPTY; пустой редактор → `onSave/onSaved` не званы.

**B · `postUploadFlow.test.ts` (22):**
resolve (11): R1 нет трека; R2 пустая лирика; R3 feed/show/feature; R4 редактор уже открыт; R5 нет блоков+маркеров → blocks; R6 LRC-origin, маркеры есть, блоков нет → blocks (LRC-in-ZIP); R7 JSON-origin + blocks+markers → none; R8 confidence 0.6 → blocks; R9 0.8 → none; R10 blocks без маркеров → sync; R11 маркеры без блоков → blocks.
orchestrator (6): O1 open-blocks: индекс из `tc.tracks`, `loadTrack` awaited, затем editor; O2 current id → без reload; O3 после await id сменился → `blocked/stale-track`, editor не зван; O4 параллельный вызов → `busy`, finally освобождает; O5 editor вернул false → blocked; O6 cancel → `onSaved` нет, повторного открытия нет.
save (5): S1 success → `true`, `blocksData/lyrics/lastModified` обновлены; S2 IDB нет/reject → `false`, частичных мутаций нет; S3 cross-track: сохраняется правильный id, чужой трек не тронут; S4 пустой/whitespace `newLyricsText` → старый `track.lyrics` сохранён; S5 `idMap` переписывает `M2.afterBlockId` до записи.

## 3. ПРИЁМКА (факт пересчёта — только после прогона Оператором)

```bash
npm run typecheck
# ожидание: 181 (0 NEW; TS2554 не появляется)
npx vitest run src/blocks/store/blockEditor.store.test.ts src/blocks/bridge/postUploadFlow.test.ts
# ожидание: 32/32, 2 файла
npx vitest run
# ожидание: 841+32=873 passed · 70+2=72 files · 0 failed
git diff --stat
# ожидание: только 5 src-файлов + 2 теста
```

**НЕ ПРОВЕРЕНО:** живой браузерный прогон, HMR, реальная IDB-ошибка, точные 841/70 (взяты из диспатча).

## 4. SCOPE GUARD

НЕ трогать: `markers-events.ts*` и его тест, `main.tsx`, `markers.store.ts`, `js/marker-manager.js`, `SyncEditorPanel`, `WaveformCanvas`, `parsing.service.ts`/`sanitizeBlocks`, C/B09, TS2554. Не менять `blockFirstLineSync`, `detectedBlocksToPersistedBlocks`, LRC-парсер. В `postUploadFlow.ts` запрещён импорт `sync.store`/`auto-lyrics.service`.

## 5. ЦЕНА / РИСКИ (3)

1. Удаление 5-сек `waitForCache` меняет UX: при позднем lrclib пользователь раньше увидит Block Editor; prefetch остаётся, авто-перезаписи нет — возможна ручная повторная работа.
2. Правка текста в редакторе не пересчитывает `lineIndices` (политика этого пакета): сдвиг строк → дрейф маркеров; в DEV — invariant-warning, полноценно закрывается в C.
3. Seed старых битых `blocksData`: OOB-индексы отбрасываются, блок-оболочка сохраняется; осиротевший M2 не удаляется автоматически — нужен ручной ревью.

## 6. ЧЕК-ЛИСТ 009 (12)

1. Diff — только 5 src + 2 теста; forbidden-файлы не тронуты.
2. Нет записи в `lyricsOriginalContent` из A/B; теги только читаются.
3. После Save id seed-блоков идентичны; каждый `M2.afterBlockId` ∈ ids; `lyrics=''` не пишется.
4. A-регрессия `[[0,1],[2,3]]`; одиночный tag-блок выжил; пустых строк в line-space нет.
5. Пустая лирика: модалка не открыта; Save — no-op.
6. IDB-fail: модалка открыта, success-тоста нет, `onSaved` нет; success: EMPTY → `onSaved` один раз.
7. Cross-track: переключение во время save не применяет runtime к новому текущему.
8. LRC-in-ZIP: `hasJsonMarkers` по `session.jsonMarkers` (origin), flow вызван в обеих ветках до return.
9. Feed/showActive/featureActive → модалки нет; 0.5–0.79 не считается готовым.
10. `_autoSyncedTrackId`/`shouldSkipEditorsForTrack` в flow отсутствуют.
11. Индекс из `tc.tracks`; после await id сверен; current не перезагружается; cancel останавливает.
12. В `postUploadFlow.ts` нет импорта `sync.store`; `onSaved` — колбэк; `tsc` без новых ошибок.

— 001 (круг 3) · финал · 2026-10-18

---

## 7. ОБЯЗАТЕЛЬНЫЕ УСЛОВИЯ 009 (круг 4) — вшито в финал

**Вердикт 009: РЕШЕНО С УСЛОВИЯМИ.** Условия обязательны к исполнению:

- **У-1 (A7/preamble):** оставить порог tagged `>=2`; если делать `>=1` — сохранять строки до/вне первого тега. Тест A7b: `preamble + [Verse]` → preamble остаётся в `lyricsLines` и в Save. Иначе data-loss (`parser:204-238`, `store:80-98,358`).
- **У-2 (IDB seam):** `_onSave` обязан бросить при `saveLyricsBlocks()===false` (или store трактует `false` как ошибку). Тест: reject и `false` → модалка открыта, `isSaving=false`, `onSaved` не зван (`store:360-364`).
- **У-3 (open-sync исполнитель):** добавить инжектируемый `openSync` dep в `deps` (или вернуть `none/load-only` и переписать R10). `loadTrack` вызывать с `{autoplay:false}`; `track.actions.loadTrack` → `return await orchestrateLoadTrack(...)`. Тест O1 проверяет opts + тест обёртки (`track.actions:39`).
- **У-4 (обе ветки upload):** покрыть JSON-return и non-JSON-end моками (`idbService/trackCatalog/lyricsDisplay/markerManager`) либо явным ручным гейтом. `shouldSkipEditorsForTrack` держать ВНЕ flow (один call-site); удалить только `waitForCache`-гейт (`upload:596-623,638-673`).
- **У-5 (сегментация untagged/no-seed):** сохранить 2-line chunker (или raw+A-remap) и добавить service-тест: `ld.lyrics` без пустых → блоки по 2 строки, индексы совпадают (`service:59-90`).
- **У-6 (пустая лирика):** guard по `lyricsLines.length===0` (а не «0 блоков и 0 строк»); `addBlock+Save` не должен писать `lyrics=''`.
- **У-7 (M2/checklist):** исключить/переписать fallback `block-0` (`main.tsx:622-624`) в чек-листе 3; A5 согласовать с `sanitizeBlocks:419-423` (OOB-блок отбрасывается при reload).
- **У-8 (confidence):** `confidence ?? 0` (НЕ `?? 1`); R12: `confidence:undefined` → blocks (кроме `origin==='json'`).

**Свои удары 009 (зафиксировать):**
- `tagText`-overlay — лишняя движущаяся часть; если seed/2-line chunker закрывает структуру, overlay не вводить.
- `updateBlockText` не обновляет `lyricsLines` (`store:277-283` vs `:358`) — правки текста в редакторе не сохраняются; в этом пакете — документировать/DEV-warn, полный фикс в C.
- `saveLyricsBlocks=false` + store-успех — закрывать модалку только после `true` (см. У-2).
- Приёмка `git diff --stat` должна быть path-фильтрованной (B08-фикс уже в дереве; новые тесты untracked).

**Приёмка (уточнённая):**
```bash
npm run typecheck                     # 181, 0 NEW
npx vitest run src/blocks/store/blockEditor.store.test.ts src/blocks/bridge/postUploadFlow.test.ts
# ожидание: 32/32 (+A7b = 33), 2 файла
npx vitest run                        # 841+33=874 / 72 files / 0 failed
git status --short src/blocks src/services/track.actions.ts src/services/upload.service.ts src/components/UploadPanel.tsx
# ожидание: 5 src + 2 теста; B08-файлы (markers-events*) не в этом списке
```

— 009 → финал · 2026-10-18

---

## 8. ДЕЛЬТА D1 (live-тест Босса, 18.10): зашить flow в paste-путь UploadPanel

**Симптом:** повторная загрузка с вставкой лирики — блок-редактор не открылся. Лог: `[AutoLyrics] auto-sync not applied, opening Sync Editor` (старый мёртвый путь), `[ZIP-DIAG] hasBlocks:false, hasMarkers:false`. DB ни при чём — блоков там нет.
**Причина:** финальный пакет A+B не включил call-site в `src/components/UploadPanel.tsx` (pastе-поток); flow вызывался только из `upload.service`. `openBlockEditor` не вызывался вовсе.
**Правка (ровно 1 файл): `src/components/UploadPanel.tsx:711-728`** — заменить блок `if (!autoSyncApplied) { ...loadTrack(..., {openSyncEditor:true})... }` на вызов `openPostUploadFlow`:
- динамически импортировать `openPostUploadFlow`, `useSyncStore`, `useUIStore`, `useShowStore`, `useBlockEditorStore`, `openBlockEditor`;
- input: `trackId: pendingTrackId`, `hasLyrics: typeof idbFields.lyrics === 'string' && idbFields.lyrics.trim().length > 0`, `hasBlocks: Array.isArray(idbFields.blocksData) && idbFields.blocksData.length > 0`, `hasMarkers: Array.isArray(idbFields.syncMarkers) && idbFields.syncMarkers.length > 0`, `origin: matchResult ? 'lrc' : 'plain'`, `confidence: matchResult?.confidence ?? 0`, `dataVersion: (idbFields as any).dataVersion`, `feed: useUIStore.getState().appMode === 'feed'`, `showActive: <как upload.service>`, `featureActive: useShowStore.getState().featureActive`, `editorOpen: useBlockEditorStore.getState().isOpen`;
- deps: `loadTrack: (i,o) => loadTrack(i,o)`, `openBlockEditor`, `openSync: () => { useSyncStore.getState().openSync(); return true; }`.
- **НЕ трогать** остальной paste-flow (clean lyrics, TC-002, confidence-tier логика, legacy apply, `onSaved`).
**Ожидание:** при no-lrclib/no-blocks → Block Editor (чистый текст, seed из `blocksData` при наличии) → Save → Sync Editor. Лог старого пути исчезает.
**Приёмка:** `tsc=181`; полный vitest `874/72`; `git status` = UploadPanel.tsx (1 файл). Живой смоук: повторный upload+pasted lyrics → Block Editor открывается.

**Наблюдения вне D1 (не чиним здесь):**
- `[LyricsPaste] waitForCache: 17092ms` — 17с ожидания lrclib в paste-пути; отдельное решение (B09).
- `[TC-002] INVARIANT VIOLATION! track.lyrics contains bracket tags:` — `[Testo di …]` не срезается `extractCleanLyrics`; B09.

---

## 9. ДЕЛЬТА D2 (live-тест Босса, 18.10): блоки — из Genius-структуры, а не 2-строчные чанки

**Симптом:** Block Editor показывает блоки по ~2 строки («КУПЛЕТ» ×N), хотя Genius-текст разделён абзацами (7–8 блоков). Плюс строки слиплись («Sei come me La vita ci ha insegnato…» — следы intelligent-split).
**Корень (регрессия A+B):** `blockEditor.service.ts:125-129` — при no-seed `editorText = twoLineChunks(lines).join('\n\n')`, а `lines` уже без пустых строк ⇒ структура абзацев Genius потеряна. До A+B при наличии `\n\n` редактор брал `lyricsOriginalContent` — абзацы сохранялись.
**Правка (1 M + 1 new + 1 test):**
1. **NEW `src/blocks/parser/paragraph-blocks.ts`** — pure `buildParagraphEditorText(sourceText): string | null`:
   - CRLF normalize; если `[mm:ss]` → `null` (не song-text);
   - split `/\n\s*\n/` → абзацы; внутри — trim/non-empty; **убрать bracket-only metadata** (`[Testo di …]`, `[ti:…]`, `[ar:…]`);
   - если содержательных абзацев < 2 → `null`;
   - вернуть `paragraphs.map(lines.join('\n')).join('\n\n')`.
2. **`src/blocks/bridge/blockEditor.service.ts`** — в no-seed ветке:
   - если `parseTaggedLyrics(original)` даёт `hasStructure && blocks>=2` → `editorText = original` (tags-путь store сам даст блоки+типы);
   - иначе `const fromSource = buildParagraphEditorText(original) ?? buildParagraphEditorText(track.lyrics)`; `editorText = fromSource ?? lines.join('\n')` (**один блок**, без 2-строчных чанков);
   - **удалить `twoLineChunks`** (мёртвая после правки; tsc noUnusedLocals);
   - seed/tagText/onSaved пути — не трогать.
3. **NEW `src/blocks/parser/paragraph-blocks.test.ts`** — 5 кейсов: (1) текст Босса (header + 7 абзацев) → 7 блоков, первый абзац начинается с «Mi sto lavando…», header срезан; (2) CRLF; (3) нет пустых строк → `null`; (4) LRC с `[mm:ss]` → `null`; (5) whitespace-only разделители (`\n  \n`) → абзацы.
**Ожидание:** Block Editor открывает Genius-абзацы (7 блоков), типы — КУПЛЕТ по умолчанию (Босс меняет на Chorus/Bridge), header не блок. Save → Sync.
**Внимание:** line-space пересобирается из source (правильные строки Genius) ⇒ существующие маркеры могут сместиться — после Save проверить/переставить (порядок «блоки → маркеры» остаётся верным).
**Приёмка:** `tsc=181` · `npx vitest run src/blocks/parser/paragraph-blocks.test.ts` 5/5 · полный **879/73** · `git status`: `blockEditor.service.ts` M + `paragraph-blocks.ts` + `paragraph-blocks.test.ts` (Δ0 прочих).

---

## 10. ДЕЛЬТА D3 (live-тест Босса): после Genius — блоки АВТО, редактор блоков НЕ открывать, только Sync; типы/цвета по абзацам

**Требование Босса (дословно по смыслу):** Genius — источник блоков. После Genius блок-редактор открывать НЕ надо: блоки формируются автоматически. Открывать сразу **Sync**, ставить маркеры 1/2, сохранять ZIP→TG. Если lrclib ничего не дал, а Genius есть → **только Sync** (маркеры вручную). Блоки разных типов — разными цветами.

**Правка (4 файла):**
1. `src/blocks/parser/paragraph-blocks.ts` + **`buildParagraphBlocks(sourceText, lineSpace): PersistedBlock[]`**:
   - абзацы как D2 (bracket-метаданные срезаются); маппинг строк в `lineSpace` через `indexOf` от курсора;
   - **тип-инференс:** fingerprint = нормализованные первые 2 непустые строки абзаца (lowercase, non-letters→space, collapse); если fingerprint встречается ≥2 раз → **`chorus`** для ВСЕХ вхождений, иначе **`verse`**; `name` = `Куплет N` / `Припев N`;
   - абзацев <2 → `[]`.
2. `src/components/UploadPanel.tsx` (paste-save):
   - если `matchResult` нет и `tagResult.blocks` пуст → `idbFields.blocksData = buildParagraphBlocks(pastedText, cleanLyricLines)` (если ≥2 блоков);
   - `waitForCache` **17000 → 5000** (убрать 12с простоя; lrclib-префетч остаётся).
3. `src/services/auto-lyrics.service.ts` — `extractCleanLyrics` plain-ветка: отбрасывать bracket-only строки (`/^\s*\[[^\]]+\]\s*$/`) → `[Testo di …]` срезается, TC-002 invariant закрывается.
4. `src/services/upload.service.ts` (ZIP-ветка, консистентность): если `blocksData` пуст, лирика не LRC и содержит ≥2 абзаца → `blocksData = buildParagraphBlocks(lyricsText, cleanLines)`; иначе как сейчас.

**Flow не меняем:** `hasBlocks && !hasMarkers` → `open-sync` (уже так). `hasBlocks` теперь есть → после Genius блок-редактор авто НЕ открывается; кнопка Blocks остаётся ручной.

**Тесты:**
- `paragraph-blocks.test.ts`: текст Босса → **8 блоков**; типы: v,v,c,c,v,v,c,c (P3=P7, P4=P8 по fingerprint); lineIndices в lineSpace без header; `<2` абзацев → `[]`; seed/lineSpace с дублями строк — курсор вперёд.
- `auto-lyrics` clean: header-only строка отброшена (2 кейса; новый `auto-lyrics.clean.test.ts` или добавить в существующий match-test).

**Приёмка:** `tsc=181` · targeted N/N · полный `879+N` / `74` · scope: `paragraph-blocks.ts`, `UploadPanel.tsx`, `auto-lyrics.service.ts`, `upload.service.ts` (+2 тест-файла), Δ0 прочих.
**Ожидание live:** повторная загрузка Genius-текста → **открывается Sync** (не Block Editor); блоки уже в БД (8, цвета куплет/припев); маркеры 1/2; ZIP→TG.

---

## 11. ДЕЛЬТА D4 (live-тест Босса, 18.10): Sync открывается поверх каталога + волна «No audio URLs available»

**Симптом (после Apply с Genius-текстом):** D3 сработала (лог: `D3 auto-blocks from paragraphs: 8`, `hasBlocks:true`, 58 строк, 5с), Sync открылся — но 1) **каталог остался открыт поверх** (пользователь видит CATALOG, а не трек), 2) центральная область: **«No audio URLs available»** — волна смонтировалась раньше, чем V3 опубликовал `window.__belive.trackUrls` (гонка: Sync открывается сразу после `loadTrack`, стемы приходят через ~2с).
**Корни:** (а) пост-upload flow открывает Sync, не закрывая каталог (закрытие — событие `catalog-close`, `CatalogLayout.tsx:88`); (б) `useWaveformData.ts:36-57` читает `ae.hybridEngine.instrumentalUrl/vocalsUrl` ОДИН раз на mount; если URL ещё нет → ошибка без ретрая (`js/audio-facade-v3.js:42-48` читает `window.__belive.trackUrls`).
**Правка (3 файла):**
1. `src/sync/hooks/useWaveformData.ts` — ретрай URL: poll 200мс до 6000мс, пока `instrumentalUrl/vocalsUrl` не появятся (или timeout → прежняя ошибка); при успехе — fetch/decode как сейчас; `cancel` на unmount чистит таймер; ошибка не выставляется в окне ожидания (`loading` остаётся true).
2. `src/services/upload.service.ts` — в `openSync` dep: перед `useSyncStore.getState().openSync()` → `document.dispatchEvent(new CustomEvent('catalog-close'))`.
3. `src/components/UploadPanel.tsx` — то же в `openSync` dep (paste-путь).
**Тесты:** hook — ручной смоук (window/audio); гейт — tsc + полный vitest без регрессий. (При желании 001 может выделить `resolveTrackUrls` pure-помощник; в этой дельте — минимум.)
**Приёмка:** `tsc=181` · полный `886/74/0` · scope: 3 файла. **Live:** Apply Genius → каталог закрывается, открывается трек с Sync; волна появляется через ~1-2с (вместо красной ошибки).
