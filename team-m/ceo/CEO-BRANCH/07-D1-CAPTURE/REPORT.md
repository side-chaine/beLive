# PHASE 3a · D1 PROVENANCE · NEW PRODUCER CAPTURE · 2026-12-16

**Автор:** 006 (producer capture) · **Режим:** read-only по коду/контракту/golden; артефакты — только в новой папке.
**Основание:** OWNER GO (вариант A) 2026-12-16; 007 task `MIC-LATENCY/PHASE3A-D1` (CEO REPLY 02: P0 Phase 3a BLOCKED по D1 — в golden #1 нет `callFrameId`); `PHASE3A-D1-PROVENANCE-CHECK-2026-12-16.md`.
**Контракт:** `PHASE-3A-CONTRACT-v2.md` rev 3.4 SHA `d48760827111a760dc6c111d46b4a11823a7662b10f22bd8f0b1f7f299363f09` (§2.6 D1, §3 CDP).

## 0. Новый артефакт (отдельный, НЕ замена golden #1)
- **captureId:** `phase3a-d1-capture-2026-12-16` · **goldenId:** `g-d1-20261216-006` · **роль:** producer-capture-d1 (006)
- **golden #1** (`team-m/reports/phase3a-golden-2026-12-15/`) и **контракт rev 3.4** не изменялись; golden #1 не переписывается задним числом; его прежнее отсутствие `callFrameId` остаётся фактом (D1 по golden #1 отдельно решает OWNER/CEO: принять ли новый capture как основание).
- **TREE-ID на момент захвата:** branch `pitch-solutions-2026-12-10`, HEAD `e0476d6bd2ea10a3fa47ed276543b593f01b807a`, DIRTY `459`, `git status --porcelain src/ | wc -l` = **76** (код не менялся).
- **Браузер/страница:** HeadlessChrome/160.0.0.0 (Playwright MCP), `http://localhost:3000/beLive/?rehearseTrack=1797413239441`, track `Metallica - The Unforgiven II` (id 1797413239441), dev :3000.
- **Стем:** тот же ZIP-путь, что capture #2: `.playwright-mcp/uploads/Metallica - The Unforgiven II.zip` → guest DEV IDB `TextAppDB_DEV.tracks`; `vocalsData` len 15 861 595, SHA-256 **`875b92756902bdbc76cb2d977c153f643f2e2f7f581ee0be61d8cf784f6780a2`** (совпал с golden #1).
- **PCM (full stem):** len 19 030 150, sampleRate 48000, byteLength 76 120 600, byteOffset 0, SHA-256 **`b95a18c05d2e2d8e538c3407285be04e31d1892718b5e7c98e619496f2392d6c`** (совпал с golden #1; вычислен в том же runtime после захвата через `decodeVocals(url,{})` из того же кэша/декода; B0 `pcm === dec.pcm` strictEq=true).

## 1. D1-поля по каждому хиту (реальные CDP значения)
| hitId | breakpointId (реальный) | callFrameId (реальный) | callerCallFrameId | url (served) | line (served/CDP) | functionName | caller | baseSr | shaC | shaL | sameCall |
|---|---|---|---|---|---|---|---|---|---|---|---|
| B0 | `br:2:396:0:.*upcoming-notes\.ts.*` | `-4299488440099380402.3.0` | `-4299488440099380402.3.1` | `http://localhost:3000/beLive/src/sandbox702/upcoming-notes.ts` | 397 / 396 | frameStream | analyzeVocalsFrames | — | — | — | — |
| B1 | `br:2:25:0:.*useLivePitchFeed\.ts.*` | `-4299488440099380402.3.0` | `-4299488440099380402.3.1` | `http://localhost:3000/beLive/src/components/pitchviz/useLivePitchFeed.ts` | 26 / 25 | toOfflineFrames | — | — | — | — | — |
| B2 | `br:2:99:0:.*reference-line-feed\.ts.*` | `-4299488440099380402.3.0` | `-4299488440099380402.3.1` | `http://localhost:3000/beLive/src/components/pitchviz/reference-line-feed.ts` | 100 / 99 | applyReferenceLine | pull | 1000 | — | dd5e37e933a38024… | — |
| B3 | `br:2:368:0:.*useLivePitchFeed\.ts.*` | `-4299488440099380402.3.0` | `-4299488440099380402.3.1` | `http://localhost:3000/beLive/src/components/pitchviz/useLivePitchFeed.ts` | 369 / 368 | pull | — | 1000 | 7558eb6fe188f421… | dd5e37e933a38024… | True |

**Дополнительно в hitLog:** B0 `strictEq=true`, `pcmSha256=b95a18c0…`, `sampleRate=48000`, `decSampleRate=48000`; B1 `rowsLength=18583`, `rowsSha256=74dbf938…`; B2 `framesLen=18583`, `outLen=18583`, `shaL=dd5e37e9…`; B3 `baseLength=18583`, `lineLength=18583`, `isOffline=true`, `shaC=7558eb6f…`, `shaL=dd5e37e9…`, `sameCall=true`.

**cdpLog.json:** `hits: 4`; `hitLog`: 4 записи (выше); `breakpointIds`: **4 непустых** (`br:2:396:…`, `br:2:25:…`, `br:2:99:…`, `br:2:368:…`); `breakpoints`: 4 детальных записи с `urlRegex`, `lineNumber`, `lineNumberServed`, `condition`, `resolvedLocations`; `servedModuleSha`: `useLivePitchFeed.ts b367e54f…`, `reference-line-feed.ts 5637a970…`, `upcoming-notes.ts be0da8aa…` (первые два = golden #1).

**Проверка `grep -c callFrameId`:** в `raw/capture-run.json` = 4 (hits), в `cdpLog.json` = 5 (4 hitLog + hits fields) → >0. В raw B0/B1/B2/B3 meta-файлах `callFrameId` нет по дизайну (они в `capture-run.json`/`cdpLog.json`; raw meta — точечные дампы).

## 2. D1 — выполнен ли по букве контракта (§2.6)
**Для НОВОГО capture — ДА (D1 CLOSED):**
- `lCapture.matchesRecomputedL = true` и `lCapture.sameCallAsC = true` **подкреплены** `cdpLog`: B2/B3 hitId, реальные `breakpointId`, `callFrameId`, `shaC` (`7558eb6f…`), `shaL` (`dd5e37e9…`), `sameCall=true`; B2 out raw SHA = L raw SHA (`b6a71ed0…`).
- `cdpLog.hits = 4` (B0…B3), `hitLog` содержит `callFrameId`/`breakpointId` на каждый хит; `breakpointIds` НЕ пустой (4); `servedModuleSha` присутствует; `rProvenance` содержит B1/B3 hitId, callFrameId, `rowsSha256`/`cSha256`.
- Нет предзаполненных `true` без `cdpLog`: все значения — из фактических `Debugger.paused`/`Debugger.setBreakpointByUrl`/`evaluateOnCallFrame` в этом прогоне.

**Golden #1:** НЕ изменён; его D1-пробел (`callFrameId` отсутствует) остаётся. Новый capture — отдельный артефакт/новый id, **не замена golden #1**; решение, принимать ли его как основание для снятия P0-BLOCKED, — за OWNER/CEO.

## 3. Сравнение нового capture с golden #1 (побайтно)
| Артефакт | Новый capture SHA-256 | Golden #1 SHA-256 | Совпало |
|---|---|---|---|
| layer-R.ndjson | `74dbf93827502f8be984d354e8ceada4d11f5cec111965c05e919455d647ace8` | `74dbf93827502f8be984d354e8ceada4d11f5cec111965c05e919455d647ace8` | ✅ SAME |
| layer-C.ndjson | `7558eb6fe188f421a010a1ec971b05639e6b6951e22a598c771b68057bec204a` | `7558eb6fe188f421a010a1ec971b05639e6b6951e22a598c771b68057bec204a` | ✅ SAME |
| layer-L.ndjson | `dd5e37e933a38024ab0a4679238e2eed2ed54a4003a0aa7b2fa777f86cffc768` | `dd5e37e933a38024ab0a4679238e2eed2ed54a4003a0aa7b2fa777f86cffc768` | ✅ SAME |
| layer-L-stats.det.json | `9a5759654b9164200d02f5a9292b1daff00dc7081fff4a4d214bb44dc4a18773` | `9a5759654b9164200d02f5a9292b1daff00dc7081fff4a4d214bb44dc4a18773` | ✅ SAME |
| raw/R.json | `9fcb9f569bc845ce09add0a73d53c42f187f6cf994bb930f0efb9a2025e3e401` | `9fcb9f569bc845ce09add0a73d53c42f187f6cf994bb930f0efb9a2025e3e401` | ✅ SAME |
| raw/C.json | `d76bc470337e9727ad17de31d01db7db63dd584eeab89af53e10c62ed29a6ecc` | `d76bc470337e9727ad17de31d01db7db63dd584eeab89af53e10c62ed29a6ecc` | ✅ SAME |
| raw/L.json | `b6a71ed02e64b333143ffc852a53c336c36ca2c394e2a77a0c6d09b7fcde729e` | `b6a71ed02e64b333143ffc852a53c336c36ca2c394e2a77a0c6d09b7fcde729e` | ✅ SAME |
| PCM full sha256 | `b95a18c0…2d6c` | `b95a18c0…2d6c` | ✅ SAME |
| B2-out.json == L.json (raw) | оба `b6a71ed0…` | — | ✅ SAME |

**Итог сравнения:** R/C/L/stats.det, raw R/C/L и PCM SHA **совпали побайтно** с golden #1 (детерминизм воспроизведён в новом capture); `stats.det` (канонический, без elapsedMs/appliedAt) = `9a575965…`. `B2-out.json` = `L.json` (raw), `lEq=true`, `statsDetEq=true`, `baseSr=1000`, `isOffline=true`.

**Валидаторы (новый capture):** rows.len 18583 = floor((19030150−2048)/1024)+1; first timeSec 0.021333333333333333 = 1024/48000; last 396.43733333333336 = 18583*1024/48000; шаг 1024/48000; nC=nR=nL=18583; D2 field-level R→C validator: bad=0 на 18583 кадрах; stats.det canonical равен файлу; excerptMap S0 10032128..11328512 (i0 9797, nLocal 1265, Nfull 19030150, nFull 18583).

## 4. TREE-ID / SHA
- HEAD `e0476d6bd2ea10a3fa47ed276543b593f01b807a`, DIRTY `459`, `src/` porcelain `76`.
- **11 модулей source-tree SHA** (полные значения в `capture-result.json` → `treeId.modulesSource`); от golden #1 отличаются **2 post-3a-подтверждённых OWNER**: `PitchEngineV2Adapter.ts` (`7957719a…`→`c997d79d…`) и `PitchVizBridge.tsx` (`5d242130…`→`c892a372…`); остальные 9 = golden.
- **Served SHA (dev :3000, 11 модулей):** полные значения в `capture-result.json` → `treeId.modulesServed`; ключевые: `useLivePitchFeed.ts b367e54f…` (= golden), `reference-line-feed.ts 5637a970…` (= golden), `upcoming-notes.ts be0da8aa…`; served-строки B0/B1/B2/B3 совпали с контрактными (served 397/26/100/369).

## 5. Файлы и SHA (полный список — `SHA256SUMS.txt`)
| Файл | SHA-256 |
|---|---|
| `capture-result.json` | `f24cab8ca44b903023d455c9a419b6aac1e837427e3270314eb3bea7f5c626bc` |
| `cdpLog.json` | `4b3befb01a59b0d7364d30789d76e8761b94a6973dcff630295cf810b98b5b7a` |
| `layer-R.ndjson` | `74dbf93827502f8be984d354e8ceada4d11f5cec111965c05e919455d647ace8` |
| `layer-C.ndjson` | `7558eb6fe188f421a010a1ec971b05639e6b6951e22a598c771b68057bec204a` |
| `layer-L.ndjson` | `dd5e37e933a38024ab0a4679238e2eed2ed54a4003a0aa7b2fa777f86cffc768` |
| `layer-L-stats.det.json` | `9a5759654b9164200d02f5a9292b1daff00dc7081fff4a4d214bb44dc4a18773` |
| `capture-d1.js` | `9efb83886aa02dbe1a1c6feecccd05f7b52d4207e10c6479b34cb1e36ede7867` |
| `canon.mjs` | `e93a93b5a5f84ce1caeb120d425028bac7c7d452cfba233632bc54dabb4c870b` |
| `raw/R.json` | `9fcb9f569bc845ce09add0a73d53c42f187f6cf994bb930f0efb9a2025e3e401` |
| `raw/C.json` | `d76bc470337e9727ad17de31d01db7db63dd584eeab89af53e10c62ed29a6ecc` |
| `raw/L.json` | `b6a71ed02e64b333143ffc852a53c336c36ca2c394e2a77a0c6d09b7fcde729e` |
| `raw/B2-out.json` | `b6a71ed02e64b333143ffc852a53c336c36ca2c394e2a77a0c6d09b7fcde729e` |
| `raw/B2-stats.json` | `74a052bf4927768f9a3d64fb146268f20ad95190d49e3266164495836143367c` |
| `raw/B0-meta.json` | `6a87ef7577f01803d10a6df671b366a2d9126920d87a074b7070341a4bab4a5a` |
| `raw/B0-caller.json` | `c849f2b081931dcf413eedd95947d2fb2af3851d3f0b00cbf2490f7f9982176a` |
| `raw/B0-f1.json` | `4e31ecc61cc90c40a9eda3bee8d824e49bebe14944f0749c7d0585cc92755d13` |
| `raw/B1-meta.json` | `5da1f356dc6a4fa0c2497d6b250d1170b9d471613f301958cd7c3d76ca1ca373` |
| `raw/B2-meta.json` | `ce2663b715a7002747a8fec2f65d2203e45329090f25525efe85e9dd94b322b9` |
| `raw/B3-meta.json` | `7fc236e1bb3251cffe0611e4cbb86907509e707f46604fbfccd306cb76046ed1` |
| `raw/capture-run.json` | `95a7eb77081eaf0478ef1c41152d25b6e773375d0c852d4eadc2dcc90ee407f9` |

## 6. Что NOT-VERIFIABLE / границы
- **Excerpt-slice PCM** в этом capture не дампился заново: full PCM sha/len = golden #1; excerpt slice sha (`65f4683c…`) из golden #1; геометрия excerpt (`excerptMap`) применена по контракту; отдельный SHA среза в этом прогоне не пересчитывался.
- `elapsedMs`/`appliedAt` в `B2-stats.json` — недетерминированные, исключены из `stats.det` и хешей.
- `reactCommit`/`displayDelivery` — NOT-VERIFIED (B3 = preCallSourceObserved; без изменений).
- M4/mutants в этом capture не запускались (preflight.M4: preRegisteredExpected FAIL, result null).
- Тот же runtime дал served SHA `upcoming-notes.ts`/`reference-line-feed.ts` = golden; `useLivePitchFeed.ts` served = golden `b367e54f…` (в успешном прогоне).
- P0-BLOCKED по D1 снимается только решением OWNER/CEO по новому артефакту; golden #1/rev 3.4 не переписываются.

— 006, 2026-12-16
