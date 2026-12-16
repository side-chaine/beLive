# 006 · F1 RUNTIME KNOWN-TRUTH REPORT · DESIGN v0.2 · 2026-12-16

**Статус:** отчёт v3 — CANONICAL RERUN + **cold-context addendum**; закрывает условия verify 702_1 (`702_1-F1-RUNTIME-VERIFY-2026-12-16.md`, SHA `d61085c47f9fe1f4012673f58717752e9881915217eee1d8f2d601fc5ff86c47`, §5.1–5.5). Ранее: CONFIRM WITH CONDITIONS chain 001→002→001 (STAGE3-001-RECONCILE `7beb4493295eb1a9…`, STAGE2-002 `d905ba4de7e761bd…`).
**Автор:** 006 · **Основание:** 007 (2026-12-16 ~20:05); OWNER §22 (BLANKET GO); design v0.2 (`team-m/reports/quality-gate/702_1-F1-RUNTIME-KNOWN-TRUTH-VALIDATION-DESIGN-v0.2-2026-12-16.md`, SHA-256 `0727ae15f700e1b52cb3734485fcb4a77dfbceee99fd50b4f9cfbbe546bb6fec`, 132 стр.); CEO REPLY-06 (`6f461d2ee1810bf4…`).
**Контур:** `F1-runtime` · **вариант:** `Y` · **пороги §4:** **DRAFT** — отчёт даёт «draft-оценку», **не gate / не QG PASS**. R1 (Chrome) — основной; R0 (Node) — контроль; один raw input на пару R1/R0.
**Путь:** `team-m/reports/quality-gate/f1rt/006-F1-RUNTIME-REPORT-2026-12-16.md` (+`.json`) и аддендум `006-F1-RUNTIME-COLD-ADDENDUM-2026-12-16.md` (+`.json`) — **отмечается расхождение с design** (в дизайне указан путь `quality-gate/f1-runtime/`; фактически работали/лежим в `quality-gate/f1rt/`).
**Режим:** READ-ONLY для продукта — код/конфиги/`src/`/golden #1/rev 3.4 не менялись; артефакты только в `team-m/reports/quality-gate/f1rt/` (gitignored; не в `src/`, не в git).

---

## 0. Что исправлено в canonical rerun (ответ на условия STAGE3/STAGE2)

1. **Провенанс (УДАР 1).** Прошлый `r1-run.json` не соответствовал `r1_capture.mjs` на диске (ms.raw=0; разный набор полей; нет scriptSha/HEAD/pageUrl). Скрипт переписан как канонический и выполнен **один канонический R1-rerun** (`runId=20261216b`); `r1-run.json` теперь содержит `scriptSha` (**== sha256 файла `r1_capture.mjs`**), `tree.before/after` (branch/head/dirty/`src` porcelain), `pageUrl`, `locationSearch`, `ua`, `callOrder`, `rawBeforeEnsure: true`, `breakpoint`, `servedShas`/`sourceShas`/`d1`, `cases` (= per-case call-meta), `asserts`. После R1 — R0 и validator перезапущены на новых файлах.
2. **Порядок вызовов:** `fetch WAV` → **`analyzeVocalsFrames(blobUrl,{chunkSec:0.25})` [RAW, ДО `ensureF1Source`]** → `ensureF1Source #1` → `ensureF1Source #2` (cache-check, те же args). `ms.raw` > 0 во всех 12 (10–1698 мс); `ms.ensure` 2–4 мс — потому что `analyzeVocalsFrames` внутри ensure — cache-hit по тому же `optsKey` (`keysEqual: true` 12/12); `ms.cacheCheck` 0 мс.
3. **R1 meta (УДАР 5):** per case — `pageUrl` (`http://localhost:3000/beLive/`), `locationSearch == ""`, `devDiagnostics == true`, `variant == "Y"`, UA; `freshContext: true` (новый browser context/кейс); `trackUrlsReady == null` (12/12), события `belive:track-urls-ready` == 0 (12/12, слушатель через `addInitScript`); `indexedDB.databases()` = `["TextAppDB","TextAppDB_DEV","beLive_journal"]`, `idbTotalRecords == 0` (в т.ч. `app_state: 0` — persistent F1-кэш не читался; снимок `installF1Precompute` = `window.__belive.trackUrlsReady` = null); `cleared` все true; `trackId = f1rt-SYN-xx-20261216b` (уникальный), `generation: 1`, `opts: {chunkSec: 0.25}`; `stabilizeHits == 1`, `pauseFunctions == ["stabilizeFrames"]` (12/12, CDP); `wavSha256 == manifest` — механический assert 12/12; `keysEqual == true`; cache-check вернул тот же объект, новых pause нет (`cacheCheckExtraPauses == 0`).
4. **R0/identity (усиление 002):** `r0.test.ts` v2 читает `call-meta.json` и ассертит `sampleRateHz=48000/hopSamples=1024/frameSize=2048/generation=1/variant=Y/keysEqual` (не хардкодит), считает `f1Params(identity.sampleRateHz, identity.hopSamples)` и `variantContourParams(..., meta.variant)`; `rawShaR1` берёт из `r1-run.json` (+сверяет с `call-meta`), `rawShaR0` = sha `raw-frames.json`; пишет `rawShaR1`, `rawShaR0`, `rawShaEqual` в `r0-compare.json` и ассертит `rawShaR1 == rawShaR0`; `framesEqual && contourEqual && framesShaEqual && contourShaEqual` 12/12.
5. **Определения/метрики (УДАРЫ 2/3/4/6) заморожены:** `e_cents = point.cents − truthMidi*100` (¢), все MAE/bias/пороги в ¢; `truth.voiced = truth.frames[].voiced`; pairing строго по индексу; **hard assert `max|tSec − truth| ≤ 0.5 мс`** (`gridMaxAbsMs = 0.0`); `lag* = 0` фикс (argmin не пересчитывается); V3 events `n≥2/≥3/≥8`, `D_cov=((n−1)·1024+2048)/48000`; E-наборы (interior 50/100; SYN-10/11 — all; SYN-12 — inside truth segments; events — full sequence); F1 voiced = `contour.points[].voiced` (`cents!==null && conf>=0.5`) + отдельно `rowVoiced` и `depth>0.5 dropped`; **F-M6 primary** = design round-run n≥3, плюс отдельная диагностическая таблица **`contour.notes`** (product notes 300/2/128); **F-M7** — matched (overlap ≥50% truth-сегмента по interior-точкам, питч отдельно), gap-glue = точки до и после truth-тишины >50 мс и ≥1 внутри, печатаются `matchedF1Segments`, fragmentation, max unvoiced run; **F-M4b** — все truth-unvoiced + breakdown «край тона / чистая тишина»; **F-M5** — inherited разбивка ведущая/межтоновая, transient — первые 2 truth-grid кадра report-only; у каждого показателя N и знаменатель.
6. **Отчёт (формулировки):** `served SHA` — **3/13 = D1-база** (`upcoming-notes`, `reference-line-feed`, `useLivePitchFeed`), остальные **10/13 — «нет D1-базы»**; source vs served раздельно; пороги §4 — **DRAFT / draft-оценка** (не gate, не QG PASS); **−6 дБ — KNOWN-S-FINDING** (не gate-FAIL, не блокирует; общий draft-вердикт **FAIL** из-за SYN-08 — формулировано точно); 58/1080 — report-only; SYN-13 нет; X нет; не смешано с offline med7nc/SYN/STAB-01; Phase 3b — NOT-VERIFIABLE / не gate; путь `f1rt/` (расхождение с design `f1-runtime` зафиксировано).
7. **Числа:** canonical rerun дал те же raw-frames SHA (напр. SYN-01 `146041900bb5e4e8…`), те же R1/R0 frames/contour и те же F-M метрики/вердикты, что provisional-прогон (numbers unchanged; provisional-артефакт заменён).
8. **Закрытие условий verify 702_1 (отчёт v3):** (a) §5.1/§5.5 — **cold-context addendum** (отдельный отчёт `006-F1-RUNTIME-COLD-ADDENDUM-2026-12-16.md`): свежий context/кейс, **без raw pre-call**, только `ensureF1Source`; ensure исполнил decode+analyze (ms 18–2099), после ensure raw-cache-hit 0 мс, `rawShaCold == rawShaWarm` 12/12, frames/contour SHA cold == warm 12/12, `stabilizeHits=1` — заявление «ensureF1Source end-to-end (cold decode)» подтверждено; (b) §5.2 — явная строка «SYN-08 F-M5 inherited и F-M4b — **одна находка 2/117** (кадры [140,210], t=3.008/4.5013), два статуса: F-M4b report-only; inherited gate FAIL (порог 0)» (в md и json связаны); (c) §5.3 — исправлено: `pageErrors: 0` ×12, но `consoleErrors` содержит `401 Failed to load resource` в **10/12** (dev auth refresh; resource load, не F1-ошибка; не assert); (d) §5.4 — `lag* = 0` помечен как **declared (не measured)**.

---

## 1. TREE-ID, provenance и SHA

| Параметр | Значение |
|---|---|
| ветка / HEAD (run) | `pitch-solutions-2026-12-10` · `37f3240` (`37f324059dd51200e5c0fd7bff9b0ad76692be74`) |
| DIRTY / `src/` porcelain до → после | 465 → 465 / **82 → 82** (не выросло) |
| golden #1 (read-only) | не тронут: `raw/R.json` `9fcb9f569bc845ce…` · `layer-R` `74dbf93827502f8b…` · `layer-L` `dd5e37e933a38024…` |
| SYN входы (`syn/`) | `manifest.json` `e2218721…`, `SHA256SUMS.txt` `219fdcd3…` — `sha256sum -c` **26/26 OK** |
| design v0.2 | `0727ae15f700e1b52cb3734485fcb4a77dfbceee99fd50b4f9cfbbe546bb6fec` |
| CEO REPLY-06 | `6f461d2ee1810bf4c8796093193d52b61eeb6ef45df8dbc79ebc86159dd8374a` |
| **`r1_capture.mjs` (scriptSha)** | `c6e761fb1b21d1ee193b24b4be7cda07dbf0834f174cb8ce10e012f44a4a78b1` — == `r1-run.scriptSha` (`c6e761fb1b21d1ee193b24b4be7cda07dbf0834f174cb8ce10e012f44a4a78b1`) |
| `r0.test.ts` | `6d8c71f860b6c60851439cb7ab0f8d84a390d5b1b8f954dfa6acf45971782001` |
| `vitest.config.ts` | `21d998f5a7493a8254e21a374d5c117678c8ecc9753177e52e47c25fe4332352` |
| `validate_f1rt.py` | `6df5a29c1aac3988ecc418c1a632fca3d759193092c3005648e8f7e98dcd1768` |
| `out/r1-run.json` | `3aa35c01b52ab178e7d8306867cff465b89a6df0bc36ac8235e14533634c397c` |
| `out/r0-compare.json` | `49d73fb2b861b00e29e4bd49691c17d94cab742ec983ce0fb5b3ab75dc6a2b50` |
| `out/validation.json` | `6b425ee4f2a0122e3b732757562c25a55703807a47c5e3e8452ede7e8ea6beac` |
| `out/validation.log` | `60985a3a27dca421b762a44468db1d69da8dc460b89ce54dd9c79bb14a74b936` |
| `cold_addendum.mjs` | `c5dae5991927c2415a2cf250a55da7b00cfe057c13ad905d9777258c94cf382f` |
| `out/cold/cold-run.json` | `4eeda23f23c8d74982f2908e996bff4de48b5a22514441451ae55b83234e4a97` |
| `006-F1-RUNTIME-COLD-ADDENDUM-2026-12-16.md` | `18c8c183a4c93552d8d4298d003926bf6c600b97121048b109bd585380291b2b` |
| `006-F1-RUNTIME-COLD-ADDENDUM-2026-12-16.json` | `60e3002dc3d8ba8b84326f9990ba8f7bf25179f0941d9e9ab5648dcb2aa87bf9` |

**R1-прогон:** `runId = 20261216b`; started `2026-12-16T16:59:23.826Z` → ended `2026-12-16T16:59:56.656Z`; UA: `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/153.0.8010.12 Safari/537.36`; `pageUrl = http://localhost:3000/beLive/`; `locationSearch = ''`; `rawBeforeEnsure = True`.

**Breakpoint/счётчик:** `{"urlRegex": ".*sandbox702/upcoming-notes\\.ts.*", "lineNumber": 195, "lineText": "  const out = frames.map((f) => ({ ...f }));", "declLine0": 194}`.

### Source SHA vs Served SHA (раздельно; D1-база только у 3 модулей)

| файл | source SHA-256 | served SHA-256 | D1-база |
|---|---|---|---|
| `src/sandbox702/upcoming-notes.ts` | `ec4e4f900e7fbe27017e9396760c5ee1a1dd732a0d1b8e5c5e8c0f646045ccf4` | `be0da8aa771b95748e9c68b07986ab2e5fe0c889b8ec97dcbb2ea6d9f5ca1dd7` | **match** (golden/D1) |
| `src/sandbox702/pitch/yin-core.ts` | `1382fa6427569402f9f1c45eef0d642896b822cf9c128459f28705b35c82c5fc` | `df0625238d836c19712c210db12aeea18f2db146fe1fe1099259d2f163d5f4b9` | нет D1-базы |
| `src/sandbox702/pitch/octave-evidence.ts` | `11e915f4567efecb578c9661d6b48e0d27ae4046ea5bdc79890cf398645e0e83` | `6421520174c7a977c137b3dd1093693b0ce4706314d497bf857b22b61330ac7a` | нет D1-базы |
| `src/sandbox702/pitch/subharmonic-lift.ts` | `ebf865131ef65cddf44256dda510904ba383dce11e83963ab10e0beb5635a5fc` | `2662539f0ea95b1f2037c3c90462c1dd9234f9ec218a202302aa0bf296fc6eb8` | нет D1-базы |
| `src/sandbox702/pitch/period-gain.ts` | `016017b9d178c83e497f659a9258c2ef8f41f3c12dcdac5074b10ecd1e6dae4c` | `06b077a2e9a765e4e0177f214b4be7473096b28ff1f291e5066a0fd6fa312dbc` | нет D1-базы |
| `src/sandbox702/pitch/odd-comb.ts` | `01cd0c0fe436ba44d1263505bcc4091f0a1fc1ead99436669068bcb284b557b7` | `da73e420812582ffc661c06105915e78b143a71270da4bacc9fdd1570a075d4c` | нет D1-базы |
| `src/sandbox702/pitchline/f1-source.ts` | `76a67a6bc29437d726f84bc0a7e2fb53578e7c78ee49305209c6d67b9349890a` | `e5b45e49c65b307513b9d95c672b28dee5656c56eb036727467e9eaade689714` | нет D1-базы |
| `src/sandbox702/pitchline/buildContour.ts` | `6aad1aac756d01227d6acb11c9b005061f0327560131b549128bcccff249ee46` | `5e758b74c7511d1037abe8bf63f8b969927827d9701dcc2c68df1be27723179c` | нет D1-базы |
| `src/sandbox702/pitchline/ab-variant.ts` | `a82ef5d42f4604d1cf9813723e1eeb863980c68724fd65dd2a02986d13781f24` | `5097263d0f20c56fd317a234750e67597c795f14aea26b91cb49dd38dfb47e72` | нет D1-базы |
| `src/sandbox702/pitchline/dev-diagnostics.ts` | `c10df69cd7093f7a930ceee6e3b62793eadef91dcf85e0b0ffdbbcbe2aeec937` | `5f07c49b65ded721584c5c932f908afe7fcb23ff20bfec2be2df4ab51653282d` | нет D1-базы |
| `src/sandbox702/pitchline/contract.ts` | `e5b1beb03361c9245a0bd56a96c7ed2190d0d6d3ed220f33153b0a0721aef696` | `2a5f6571aed4ece2c9019a20c2ad911925f205c49d12905fc0878c07d80c9843` | нет D1-базы |
| `src/components/pitchviz/useLivePitchFeed.ts` | `c8777aeccab6109b2152823c7c111be086d92c236085e4ee79823a067d638f14` | `b367e54f8da3c3bb7beecfe8e38bd5b502292237d55665dd66a5386965e126d5` | **match** (golden/D1) |
| `src/components/pitchviz/reference-line-feed.ts` | `28dfbf2cd95f1b679a24c3291ea30eb7900de8842eaf98e828064462063b2820` | `5637a970b67d9547faf53143d6e30c36a8ca7f71769184159eaa26b9b6719c16` | **match** (golden/D1) |

**Итог:** source vs served — разные уровни доказательства; **3/13** модулей имеют D1-базу (`upcoming-notes`, `reference-line-feed`, `useLivePitchFeed`), все 3 совпали; **10/13 — «нет D1-базы»** (F1-модули и pitch-модули; D1 их не измерял). Не утверждать «served = golden/D1» для всех 13.

## 2. Команды

```
F1RT_RUN_ID=20261216b node team-m/reports/quality-gate/f1rt/r1_capture.mjs   # R1 canonical (Chrome headless, dev :3000) → out/SYN-xx/{raw-frames,f1-frames,f1-contour}.json + call-meta.json; out/r1-run.json
npx vitest run --config team-m/reports/quality-gate/f1rt/vitest.config.ts   # R0 v2 (Node pure tail, identity из call-meta) → out/SYN-xx/{r0-frames,r0-contour}.json; out/r0-compare.json
python3 team-m/reports/quality-gate/f1rt/validate_f1rt.py                 # F-M1..F-M8 + asserts + draft §4 → out/validation.json (+ out/validation.log)
```

## 3. R1 (Chrome, основной) — изоляция, счётчик, asserts (canonical rerun)

- Playwright headless Chromium (UA выше), dev Vite `http://localhost:3000/beLive/`; pageUrl `http://localhost:3000/beLive/`, locationSearch `''` → `readAbVariant(DEV_DIAGNOSTICS=true, params) = Y`; `devDiagnostics: true`.
- **Изоляция:** на каждый SYN-кейс — новый browser context (`freshContext: true`), затем явная очистка `clearF1Source()` + `clearVocalsFramesCache()` + `clearDecodedCache()` (`cleared` все true, 12/12). Уникальный `trackId = f1rt-SYN-xx-20261216b`, `generation: 1`, `opts: {chunkSec:0.25}`; identity `{sampleRateHz: 48000, hopSamples: 1024, frameSize: 2048, generation: 1, optionsKey: 48000|2048|1024|off|harm1|res0|off|dbg0|0.15|0.012|0.8|0.1|0.1|70|2|4|0.07|oct0|sub0|leg0|dip0|spk0}`; `identityKeys = [trackId,url,optionsKey,sampleRateHz,hopSamples,frameSize,generation]` → **`contentHash` / `algorithmVersion` отсутствуют** (явно `identityHasContentHash: false`, `identityHasAlgorithmVersion: false` 12/12).
- **Порядок вызовов:** `fetch SYN WAV → Blob URL` → `analyzeVocalsFrames(blobUrl,{chunkSec:0.25})` **[RAW, до ensureF1Source]** → `ensureF1Source({url: blobUrl, trackId, generation:1, opts:{chunkSec:0.25}})` [#1] → `ensureF1Source` с теми же args [#2, cache-check]. `ms.raw > 0` во всех 12 (таблица ниже); `ensure` 2–4 мс (analyzeVocalsFrames — cache-hit по тому же optsKey, `keysEqual: true`), `cacheCheck` 0 мс.
- **Счётчик `stabilizeFrames` (CDP):** breakpoint на served `upcoming-notes.ts` (lineNumber 195, `const out = frames.map(...)`); **`stabilizeHits == 1`, `pauseFunctions == ["stabilizeFrames"]` (12/12)**; cache-check: `cacheCheckSameObject == true`, `cacheCheckSameContour == true`, `cacheCheckExtraPauses == 0` → повторный вызов на том же ключе — кэш, без нового stabilize.
- **Механические assert'ы** (`r1-run.asserts`, `allPassed: true`): wavSha==manifest 12/12; rawLen==framesLen==pointsLen==truthFrames 12/12; stabilizeHits==1 12/12; pauseFunctions 12/12; cacheSameObject 12/12; keysEqual 12/12; trackUrlsReadyNull 12/12; readyEventsZero 12/12; identity 48000/1024/2048/gen1/variant Y/locationSearch=='' — per case; `assert failures: []`.
- **Изоляция — наблюдения (per case):** `trackUrlsReady == null` (12/12); `belive:track-urls-ready` events == 0 (12/12, слушатель через `addInitScript`); `indexedDB.databases()` = `["TextAppDB","TextAppDB_DEV","beLive_journal"]`; **`idbTotalRecords == 0`** (TextAppDB_DEV: app_state 0 / my_music 0 / temp_audio_files 0 / tracks 0; beLive_journal.practice_log 0; TextAppDB stores[]) → persistent F1-кэш не читался; `installF1Precompute` snapshot: `readReadySnapshot()` = `window.__belive.trackUrlsReady` = null (событий нет → state idle).
- `pageErrors: 0` ×12; **`consoleErrors`: `Failed to load resource: 401` (dev auth refresh endpoint /auth/refresh) в 10/12 кейсах** (без него: SYN-03, SYN-04) — resource load, не F1-ошибка; в asserts не входит. served/source SHA — §1. (В cold addendum — 401 в 9/12; pageErrors 0.)

| ID | trackId | rawLen=frames=points | truthFrames | segs/notes | fetch/raw/ensure/cacheCheck мс | stabilizeHits | cacheSame | keysEq | wavShaOk | readyEv | idbTotal | raw sha16 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SYN-01 | `f1rt-SYN-01-20261216b` | 1475/1475/1475 | 1475 | 13/13 | 53/1698/4/0 | 1 | true | true | true | 0 | 0 | `146041900bb5e4e8` |
| SYN-02 | `f1rt-SYN-02-20261216b` | 608/608/608 | 608 | 4/4 | 28/729/3/0 | 1 | true | true | true | 0 | 0 | `70ff834e5bfe7470` |
| SYN-03 | `f1rt-SYN-03-20261216b` | 116/116/116 | 116 | 2/2 | 8/112/3/0 | 1 | true | true | true | 0 | 0 | `9c901fe30ca51ab6` |
| SYN-04 | `f1rt-SYN-04-20261216b` | 209/209/209 | 209 | 2/2 | 10/223/3/0 | 1 | true | true | true | 0 | 0 | `c4f59f24a684a78f` |
| SYN-05 | `f1rt-SYN-05-20261216b` | 420/420/420 | 420 | 4/4 | 17/464/3/0 | 1 | true | true | true | 0 | 0 | `5c35cffb92f5a001` |
| SYN-06 | `f1rt-SYN-06-20261216b` | 420/420/420 | 420 | 4/4 | 18/467/3/0 | 1 | true | true | true | 0 | 0 | `3fe8ac0d47726294` |
| SYN-07 | `f1rt-SYN-07-20261216b` | 420/420/420 | 420 | 4/4 | 17/478/3/0 | 1 | true | true | true | 0 | 0 | `13bed6e9743f1d58` |
| SYN-08 | `f1rt-SYN-08-20261216b` | 350/350/350 | 350 | 5/5 | 16/334/3/0 | 1 | true | true | true | 0 | 0 | `a18a371a1530dab5` |
| SYN-09 | `f1rt-SYN-09-20261216b` | 631/631/631 | 631 | 25/5 | 24/716/4/0 | 1 | true | true | true | 0 | 0 | `811dfc482d472e6e` |
| SYN-10 | `f1rt-SYN-10-20261216b` | 92/92/92 | 92 | 0/0 | 8/10/2/0 | 1 | true | true | true | 0 | 0 | `d00b412a2011da76` |
| SYN-11 | `f1rt-SYN-11-20261216b` | 289/289/289 | 289 | 40/10 | 15/354/3/0 | 1 | true | true | true | 0 | 0 | `d3577a7f00905073` |
| SYN-12 | `f1rt-SYN-12-20261216b` | 280/280/280 | 280 | 7/7 | 15/277/3/0 | 1 | true | true | true | 0 | 0 | `8b51dd0efce85cc5` |

### 3A. Cold-context addendum (условие 1 verify 702_1 / 009 (a)) — отдельный отчёт `006-F1-RUNTIME-COLD-ADDENDUM-2026-12-16.md` (+`.json`)

- **Цель:** закрыть вопрос «круговой схемы»: в warm rerun raw снимался ДО ensure, поэтому внутри ensure `decodeVocals` (pcmCache hit) и `analyzeVocalsFrames` (vocalsFrameCache hit) были cache-hit — ensure исполнял только stabilize+buildContour. **Cold run:** свежий browser context на кейс, **без raw pre-call**, единственный F1-вызов — `ensureF1Source({url: blobUrl, trackId: f1rt-cold-SYN-xx-20261216c, generation: 1, opts: {chunkSec: 0.25}})`.
- **Результат (12/12, runId `20261216c`, scriptSha `c5dae599…` == файл):** `ms.ensure` **18–2099 мс** (Σ 7019; ≈ warm raw Σ 5862 + оверхед) — cold decode+analyze реально внутри ensure; после ensure `analyzeVocalsFrames` — **0 мс** (cache-hit) и её raw SHA == warm raw SHA **12/12**; frames/contour SHA cold == warm **12/12**; `stabilizeHits == 1` (pause `stabilizeFrames`) 12/12; `cleared` все true; `trackUrlsReady == null` 12/12; events 0 12/12; IDB records 0 12/12; `pageErrors: 0` 12/12 (console 401 9/12); `evalAttempts 1` 12/12; asserts `allPassed: true`.
- **Вывод:** `ensureF1Source` end-to-end (decode → analyzeVocalsFrames → stabilizeFrames → buildF1Source → buildContour) **подтверждён** cold-context addendum; warm rerun (20261216b) — валидный warm-путь (decode/analyze cache-hit квалифицированы). Числа не менялись.
- **TREE cold:** before head `37f3240` (dirty 466, src porcelain 82) → after head `e07b10b` (dirty 465, src porcelain 82) — HEAD сменился внешним `_h`-снимком 007 (`team-m/HANDOFFS/HANDOFF-CURRENT.md`; `git diff 37f3240 e07b10b -- src/` пуст; src porcelain 82→82).

## 4. R0 (Node, контроль) vs R1 — один raw input; identity из call-meta (v2)

- **`r0.test.ts` v2** читает `out/SYN-xx/call-meta.json` и ассертит: `identity.sampleRateHz=48000`, `identity.hopSamples=1024`, `identity.frameSize=2048`, `identity.generation=1`, `meta.generation=1`, `meta.variant=Y`, `meta.keysEqual=true`, `meta.trackId == f1rt-<cid>-<r1Run.runId>`; также ассертит `r1-run.scriptSha == sha256(r1_capture.mjs)`.
- **Raw SHA:** `rawShaR1` = `r1-run.cases[cid].sha256["raw-frames.json"]` == `call-meta.sha256["raw-frames.json"]`; `rawShaR0` = sha файла `raw-frames.json`, который читает R0; пишется `rawShaR1`, `rawShaR0`, `rawShaEqual`; assert `rawShaR1 == rawShaR0`.
- **Pure tail (identity из call-meta):** `stabilizeFrames(rows,{octaveDipLift:false}) → f1RowsToFrames(rows, identity.sampleRateHz=48000) → buildContour(frames, variantContourParams(f1Params(48000,1024), meta.variant=Y))` → `r0-frames.json`, `r0-contour.json`.
- **Результат (`out/r0-compare.json`): `allEqual: true`** — `rawShaEqual: true`, `framesEqual: true`, `contourEqual: true`, `framesShaEqual: true`, `contourShaEqual: true` — **12/12**.

| ID | identity (sr/hop/frame/gen/variant/keysEq) | rawShaR1 | rawShaR0 | rawShaEq | framesEq | contourEq | framesShaEq | contourShaEq |
|---|---|---|---|---|---|---|---|---|
| SYN-01 | 48000/1024/2048/1/Y/true | `146041900bb5e4e8` | `146041900bb5e4e8` | true | true | true | true | true |
| SYN-02 | 48000/1024/2048/1/Y/true | `70ff834e5bfe7470` | `70ff834e5bfe7470` | true | true | true | true | true |
| SYN-03 | 48000/1024/2048/1/Y/true | `9c901fe30ca51ab6` | `9c901fe30ca51ab6` | true | true | true | true | true |
| SYN-04 | 48000/1024/2048/1/Y/true | `c4f59f24a684a78f` | `c4f59f24a684a78f` | true | true | true | true | true |
| SYN-05 | 48000/1024/2048/1/Y/true | `5c35cffb92f5a001` | `5c35cffb92f5a001` | true | true | true | true | true |
| SYN-06 | 48000/1024/2048/1/Y/true | `3fe8ac0d47726294` | `3fe8ac0d47726294` | true | true | true | true | true |
| SYN-07 | 48000/1024/2048/1/Y/true | `13bed6e9743f1d58` | `13bed6e9743f1d58` | true | true | true | true | true |
| SYN-08 | 48000/1024/2048/1/Y/true | `a18a371a1530dab5` | `a18a371a1530dab5` | true | true | true | true | true |
| SYN-09 | 48000/1024/2048/1/Y/true | `811dfc482d472e6e` | `811dfc482d472e6e` | true | true | true | true | true |
| SYN-10 | 48000/1024/2048/1/Y/true | `d00b412a2011da76` | `d00b412a2011da76` | true | true | true | true | true |
| SYN-11 | 48000/1024/2048/1/Y/true | `d3577a7f00905073` | `d3577a7f00905073` | true | true | true | true | true |
| SYN-12 | 48000/1024/2048/1/Y/true | `8b51dd0efce85cc5` | `8b51dd0efce85cc5` | true | true | true | true | true |

Params Y (из identity SYN-01): `{"sampleRateHz": 48000, "hopSamples": 1024, "confFloor": 0.12, "lineConfFloor": 0.5, "jumpCents": 300, "confirmFrames": 2, "gapBreakMs": 32, "minNoteMs": 128, "windowMs": 149.33333333333331, "depthScale": 1, "transitionMs": 0}`.

## 5. Замороженные определения и знаменатели (design §3 / 002)

- `e_cents_i = point.cents_i − truthMidi_i · 100` **¢**; все пороги/MAE/bias — в ¢ (смешения st/¢ нет). `truthMidi` — `truth.frames[].midi`; `truth.voiced = truth.frames[].voiced` (не переопределяется). **Pairing строго по индексу**; hard assert `max|point.tSec − truth.timeSec| ≤ 0.5 мс` (по всем 12: `gridMaxAbsMs = 0.0`).
- **`lag* = 0` — declared (не measured)**: truth на той же сетке (pairing по индексу); argmin MAE не пересчитывался; ≠0 — только диагностика.
- **F1 voiced** = `contour.points[].voiced` (`cents !== null && conf >= lineConfFloor(0.5)`); отдельно `rowVoiced` = `f1-frames.json` `voiced` (`f1RowsToFrames`: `midi!==null`) и `depth>0.5 dropped` = row voiced c `depth>0.5` (conf<0.5); assert `rowVoiced − depth>0.5 = pointVoiced` (таблица §6.3).
- **V3 events:** строгие последовательные run парных octave-like точек одного знака (`950 ≤ |e_cents| ≤ 1450`); `n≥2` event / `n≥3` sustained / `n≥8` long; `D_cov = ((n−1)·1024+2048)/48000` мс; octave-like `[950,1450]¢`, gross `200<|e|<950`, far `|e|≥1450`.
- **E-наборы (заморожены):** interior `[t0+edge, t1−edge]`, edge 50 мс (SYN-02 — 100 мс); SYN-10, SYN-11 — все кадры; SYN-12 — кадры внутри truth-сегментов; frame-метрики — по E; events — по полной последовательности кейса.
- **Знаменатели (раздельно):** F-M1 / F-M2(frame) / F-M3 / F-M8-bias → **paired voiced points** (N); F-M4a coverage → **truth-voiced(E)**; F-M4b false voicing → **все truth-unvoiced кадры кейса** (+ breakdown edge/cleanSilence); F-M4c precision → **все F1-voiced**; F-M2 events / F-M5 / F-M6 / F-M7 → **truth-сегменты / truth-ноты / truth-шаги / truth-тишины**.
- **F-M5 (SYN-08):** gate = первый `contour.points[].voiced` с центром в truth-tone (t ≥ t0), `|e_cents| ≤ 25¢` по повторам (N = 5 tone-сегментов); **inherited** = F1 voiced с центром в truth-unvoiced (разбивка `leading` / `inter_tone`, знаменатель — truth-unvoiced кадры соответствующей тишины); **transient** = первые 2 truth-grid кадра после тишины (report-only, отдельная категория). SYN-12 delay — N=2 truth octave-jump steps.
- **F-M6 (SYN-11):** primary = design round-run (run voiced F1-точек с постоянным `round(cents/100)`, n≥3; match: overlap ≥50% + |Δmidi|=0 exact / ≤1 near / ≥9.5 octave-note; precision / detected, recall / truth notes); **`contour.notes` (product notes 300/2/128) — отдельная диагностическая таблица, не gate**.
- **F-M7:** matched truth = F1-сегмент покрывает ≥50 % truth-сегмента по truth-grid кадрам (interior-точки; питч отдельно); gap-glue = F1-сегмент имеет точки до и после truth-тишины >50 мс и ≥1 точку внутри неё (ден. N truth-тишин >50 мс); печатаются `matchedTruthSegments`, `matchedF1Segments`, fragmentation = N F1 / N truth, max unvoiced run (абс.).
- **F-M8:** `lag* = 0` (declared, not measured); `gridMaxAbsMs`; `biasMedianCents = median(e_cents)` / N paired.
- **Type-7 quantiles**; один прогон; всё в ¢.

## 6. Таблицы по 12 кейсам — R1 (F-M, draft-оценка)

### 6.1 F-M1 / F-M3 / F-M8

| ID | draft | E (n) | truth-voiced(E) | N paired | MAE ¢ | median ¢ | p95 ¢ | max ¢ | octave-like (n, %) | gross n (%) | far | bias ¢ | grid ms |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SYN-01 | PASS | interior 50 ms (1247) | 1247 | 1158 | 92.285 | 0.024 | 1199.899 | 1199.900 | 89 (7.69%) | 0 (0.00%) | 0 | 0.014 | 0.0 |
| SYN-02 | PASS | interior 100 ms (524) | 524 | 524 | 4.903 | 4.434 | 10.583 | 11.688 | 0 (0.00%) | 0 (0.00%) | 0 | 0.027 | 0.0 |
| SYN-03 | PASS | interior 50 ms (85) | 85 | 85 | 7.080 | 7.191 | 7.755 | 8.028 | 0 (0.00%) | 0 (0.00%) | 0 | 6.330 | 0.0 |
| SYN-04 | PASS | interior 50 ms (178) | 178 | 178 | 0.012 | 0.011 | 0.020 | 0.022 | 0 (0.00%) | 0 (0.00%) | 0 | 0.011 | 0.0 |
| SYN-05 | PASS | interior 50 ms (356) | 356 | 356 | 0.012 | 0.011 | 0.020 | 0.022 | 0 (0.00%) | 0 (0.00%) | 0 | 0.011 | 0.0 |
| SYN-06 | PASS | interior 50 ms (356) | 356 | 356 | 0.011 | 0.010 | 0.019 | 0.022 | 0 (0.00%) | 0 (0.00%) | 0 | 0.010 | 0.0 |
| SYN-07 | PASS | interior 50 ms (356) | 356 | 356 | 600.126 | 600.316 | 1199.998 | 1200.005 | 178 (50.00%) | 0 (0.00%) | 0 | -600.044 | 0.0 |
| SYN-08 | FAIL | interior 50 ms (210) | 210 | 210 | 0.025 | 0.017 | 0.017 | 0.383 | 0 (0.00%) | 0 (0.00%) | 0 | 0.017 | 0.0 |
| SYN-09 | PASS | interior 50 ms (534) | 534 | 406 | 24.842 | 4.211 | 103.356 | 549.646 | 0 (0.00%) | 2 (0.49%) | 0 | 2.889 | 0.0 |
| SYN-10 | PASS | all frames (92) | 0 | 0 | — | — | — | — | 0 (—) | 0 (—%) | 0 | — | 0.0 |
| SYN-11 | PASS | all frames (289) | 142 | 142 | 5.628 | 1.172 | 24.816 | 41.436 | 0 (0.00%) | 0 (0.00%) | 0 | 1.043 | 0.0 |
| SYN-12 | PASS | frames inside truth segments (197) | 197 | 197 | 0.600 | 0.017 | 2.847 | 38.935 | 0 (0.00%) | 0 (0.00%) | 0 | 0.017 | 0.0 |

> SYN-01: строка — весь interior (включая boundary probe 1080 Гц → 89 octave-like; 58 Гц → 0/89 paired); gate-числа in-range — §7.1. SYN-07: строка — весь interior (включая −6 дБ KNOWN-S-FINDING); gate −12 дБ — §7.2.

### 6.2 F-M4a/b/c (раздельные знаменатели) и F-M4b breakdown «край тона / чистая тишина»

| ID | F-M4a coverage: paired / truth-voiced(E) → % | F-M4b false voicing: F1v∩!truthv / all truth-unvoiced → % | F-M4b edge: n, false, % | F-M4b cleanSilence: n, false, % | F-M4c precision: paired / F1-voiced(all) → % |
|---|---|---|---|---|---|
| SYN-01 | 1158 / 1247 → 92.86% | 9 / 163 → 5.52% | 27, 9, 33.33% | 136, 0, 0.00% | 1216 / 1225 → 99.27% |
| SYN-02 | 524 / 524 → 100.00% | 5 / 47 → 10.64% | 7, 5, 71.43% | 40, 0, 0.00% | 561 / 566 → 99.12% |
| SYN-03 | 85 / 85 → 100.00% | 2 / 23 → 8.70% | 3, 2, 66.67% | 20, 0, 0.00% | 93 / 95 → 97.89% |
| SYN-04 | 178 / 178 → 100.00% | 0 / 22 → 0.00% | 3, 0, 0.00% | 19, 0, 0.00% | 187 / 187 → 100.00% |
| SYN-05 | 356 / 356 → 100.00% | 1 / 45 → 2.22% | 7, 1, 14.29% | 38, 0, 0.00% | 375 / 376 → 99.73% |
| SYN-06 | 356 / 356 → 100.00% | 1 / 45 → 2.22% | 7, 1, 14.29% | 38, 0, 0.00% | 375 / 376 → 99.73% |
| SYN-07 | 356 / 356 → 100.00% | 2 / 45 → 4.44% | 7, 2, 28.57% | 38, 0, 0.00% | 375 / 377 → 99.47% |
| SYN-08 | 210 / 210 → 100.00% | 2 / 117 → 1.71% | 9, 2, 22.22% | 108, 0, 0.00% | 233 / 235 → 99.15% |
| SYN-09 | 406 / 534 → 76.03% | 2 / 68 → 2.94% | 11, 2, 18.18% | 57, 0, 0.00% | 426 / 428 → 99.53% |
| SYN-10 | 0 / 0 → —% | 0 / 92 → 0.00% | 0, 0, —% | 92, 0, 0.00% | 0 / 0 → —% |
| SYN-11 | 142 / 142 → 100.00% | 28 / 147 → 19.05% | 78, 28, 35.90% | 69, 0, 0.00% | 142 / 170 → 83.53% |
| SYN-12 | 197 / 197 → 100.00% | 6 / 83 → 7.23% | 13, 6, 46.15% | 70, 0, 0.00% | 197 / 203 → 97.04% |

### 6.3 F1 voicing diagnostics: rowVoiced vs contour-points (cents!==null && conf>=0.5) vs depth>0.5 dropped

| ID | rowVoiced (`f1-frames` voiced) | pointVoiced (`contour.points` voiced) | depth>0.5 dropped (conf<0.5) |
|---|---|---|---|
| SYN-01 | 1228 | 1225 | 3 |
| SYN-02 | 566 | 566 | 0 |
| SYN-03 | 95 | 95 | 0 |
| SYN-04 | 188 | 187 | 1 |
| SYN-05 | 377 | 376 | 1 |
| SYN-06 | 377 | 376 | 1 |
| SYN-07 | 377 | 377 | 0 |
| SYN-08 | 235 | 235 | 0 |
| SYN-09 | 564 | 428 | 136 |
| SYN-10 | 0 | 0 | 0 |
| SYN-11 | 182 | 170 | 12 |
| SYN-12 | 204 | 203 | 1 |

### 6.4 F-M2 events (V3, полная последовательность)

| ID | runs | n1 | n≥2 | sustained n≥3 | long n≥8 | up≥3 / down≥3 | Σ D_cov мс | max D_cov мс |
|---|---|---|---|---|---|---|---|---|
| SYN-01 | 1 | 0 | 1 | 1 | 1 | 0 / 1 | 2005.33 | 2005.33 |
| SYN-02 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | 0.0 |
| SYN-03 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | 0.0 |
| SYN-04 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | 0.0 |
| SYN-05 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | 0.0 |
| SYN-06 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | 0.0 |
| SYN-07 | 2 | 0 | 2 | 2 | 2 | 0 / 2 | 4032.0 | 2026.67 |
| SYN-08 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | 0.0 |
| SYN-09 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | 0.0 |
| SYN-10 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | 0.0 |
| SYN-11 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | 0.0 |
| SYN-12 | 0 | 0 | 0 | 0 | 0 | 0 / 0 | 0 | 0.0 |

### 6.5 F-M7 contour structure (002-определения)

| ID | truth segs | F1 segs | matchedTruthSegs | matchedF1Segs | seg recall % | fragmentation | truth silences >50мс | gap-glue (seg) | gap-glue pairs | max unvoiced (кадров / мс) |
|---|---|---|---|---|---|---|---|---|---|---|
| SYN-01 | 14 | 13 | 13 | 13 | 92.86 | 0.929 | 14 | 0 | 0 | 106 / 2261.3 |
| SYN-02 | 4 | 4 | 4 | 4 | 100.00 | 1.000 | 4 | 0 | 0 | 11 / 234.7 |
| SYN-03 | 2 | 2 | 2 | 2 | 100.00 | 1.000 | 2 | 0 | 0 | 11 / 234.7 |
| SYN-04 | 2 | 2 | 2 | 2 | 100.00 | 1.000 | 2 | 0 | 0 | 12 / 256.0 |
| SYN-05 | 4 | 4 | 4 | 4 | 100.00 | 1.000 | 4 | 0 | 0 | 12 / 256.0 |
| SYN-06 | 4 | 4 | 4 | 4 | 100.00 | 1.000 | 4 | 0 | 0 | 12 / 256.0 |
| SYN-07 | 4 | 4 | 4 | 4 | 100.00 | 1.000 | 4 | 0 | 0 | 11 / 234.7 |
| SYN-08 | 5 | 5 | 5 | 5 | 100.00 | 1.000 | 5 | 0 | 0 | 23 / 490.7 |
| SYN-09 | 6 | 25 | 4 | 4 | 66.67 | 4.167 | 6 | 0 | 0 | 84 / 1792.0 |
| SYN-10 | 0 | 0 | 0 | 0 | — | — | 1 | 0 | 0 | 92 / 1962.7 |
| SYN-11 | 40 | 40 | 40 | 40 | 100.00 | 1.000 | 40 | 0 | 0 | 3 / 64.0 |
| SYN-12 | 7 | 7 | 7 | 7 | 100.00 | 1.000 | 7 | 0 | 0 | 12 / 256.0 |

## 7. Специальные срезы (design §2/§4, CEO rec 3-5)

### 7.1 SYN-01 — in-range gate (12 тонов 65.4…1046.5 Гц) и boundary probes (report-only)

- **in-range gate:** truth-voiced interior 1069, paired 1069, coverage **100.0%**; max |e| **0.3818 ¢**; median 0.0235 ¢; p95 0.3751 ¢; octave-like interior 0 / full 0 (из 1126 кадров in-range); sustained 0; segment recall 12/12 = 100 %, fragmentation 12 F1 / 12 truth = 1.0 (13 F1-сегментов всего).
- **boundary probes (report-only, вне gate):** 58 Гц — paired 0/89 (coverage 0 %); 1080 Гц — paired 89/89, octave-like 89, max/median 1199.9001/1199.899 ¢ — октава вниз. Вне `[65.04, 1066.67]` Гц (tauMin/tauMax `upcoming-notes.ts:220-223`); не gate (CEO rec 3).

### 7.2 SYN-07 — gate −12 дБ; −6 дБ KNOWN-S-FINDING (не gate, не gate-FAIL)

- **gate −12 дБ (s02, s04):** interior n=178, paired=178, median 0.2399 ¢, max **0.6417 ¢**, octave-like 0, sustained octave-down 0 → PASS.
- **KNOWN-S-FINDING −6 дБ (s01, s03):** interior n=178, paired=178, median 1199.9962 ¢, max 1200.0047 ¢, octave-like 178 / 178, sustained octave-down 2 (n=93). Статус — **KNOWN-S-FINDING** (CEO rec 4): показывается отдельно, **не** называется gate-FAIL и не блокирует общий вердикт; общий draft-вердикт FAIL — по SYN-08 (§8).

### 7.3 SYN-08 — F-M5: first voiced / inherited (ведущая vs межтоновая) / transient (report-only)

| повтор | attack, мс | firstVoiced index | e ¢ | ok ≤25 | post-silence transient (1-й / 2-й truth-grid кадр: e¢, conf) |
|---|---|---|---|---|---|
| 1 | 30 | 23 | 7.36 | yes | 7.36¢ / 0.9156; 0.99¢ / 0.9909 |
| 2 | 80 | 93 | 13.74 | yes | 13.74¢ / 0.8032; 3.12¢ / 0.9777 |
| 3 | 150 | 164 | 6.26 | yes | 6.26¢ / 0.9585; 0.92¢ / 0.992 |
| 4 | 30 | 234 | 11.91 | yes | 11.91¢ / 0.9268; 1.18¢ / 0.9926 |
| 5 | 80 | 304 | 26.26 | NO | 26.26¢ / 0.8438; 1.68¢ / 0.9804 |

**inherited (gate = 0):** total **2** / 117 truth-unvoiced кадров в тишине; разбивка: **leading** 0 / 23 (0.0 %) · **inter_tone** 2 / 94 (2.1277 %) — индексы [140, 210] (t = [3.008, 4.5013] с).
- **ОДНА находка — два статуса (verify 702_1 §5.2):** SYN-08 **F-M5 inherited и F-M4b** — одна находка **2/117** (индексы [140,210], t=3.008/4.5013); статусы: **F-M4b — report-only**, **inherited — gate FAIL (порог 0)**. В `validation.json`: `cases['SYN-08'].details.sameFinding`, `F-M4b.sameFinding` и `F-M5.inherited.sameFinding` (sameIndices=true).

### 7.4 SYN-09 — per-segment (F-M1/F-M4) и SNR0 (report-only INCONCLUSIVE)

| сегмент | шум | SNR дБ | n interior | paired | coverage % | p95 ¢ | median ¢ | max ¢ | octave-like |
|---|---|---|---|---|---|---|---|---|---|
| s01 | white | 20 | 89 | 89 | 100.0 | 5.9738 | 1.3473 | 7.7302 | 0 |
| s02 | white | 10 | 89 | 89 | 100.0 | 87.2337 | 39.2706 | 96.1105 | 0 |
| s03 | white | 0 | 89 | 1 | 1.1236 | 133.9699 | 133.9699 | 133.9699 | 0 |
| s04 | pink | 20 | 89 | 89 | 100.0 | 3.12 | 1.2579 | 4.9966 | 0 |
| s05 | pink | 10 | 89 | 89 | 100.0 | 15.1255 | 5.1736 | 20.5603 | 0 |
| s06 | pink | 0 | 89 | 49 | 55.0562 | 193.1908 | 96.4895 | 549.6457 | 0 |

- Gate: SNR20 p95 5.97/3.12 ¢ ≤50 PASS; SNR10 p95 87.23/15.13 ¢ ≤100 PASS. **SNR0 → INCONCLUSIVE (report-only)** по спеке: p95 white 133.97 ¢ / pink 193.19 ¢; F1 coverage при SNR0 падает — white 1.12 % (paired 1/89), pink 55.06 % (paired 49/89) — `lineConfFloor 0.5` отбрасывает точки при высоком depth (voicingDiag SYN-09: rowVoiced 564 → pointVoiced 428, depth>0.5 dropped 136).

### 7.5 SYN-11 — F-M6 primary (design round-run n≥3) + диагностическая таблица `contour.notes` (product notes 300/2/128)

| dur, мс | notes | exact | near | octave | missed | exact % | §4 статус |
|---|---|---|---|---|---|---|---|
| 40 | 10 | 5 | 0 | 0 | 5 | 50.0 | INCONCLUSIVE |
| 60 | 10 | 10 | 0 | 0 | 0 | 100.0 | report-only |
| 80 | 10 | 10 | 0 | 0 | 0 | 100.0 | gate: PASS |
| 120 | 10 | 10 | 0 | 0 | 0 | 100.0 | gate: PASS |

F-M6 primary summary: truth notes 40, detected 35, precision 100.0 %, recall 87.5 %, octave-note 0.

**Diagnostic `contour.notes` (product notes, params Y: minNoteMs 128, jumpCents 300, confirmFrames 2) — НЕ для gate:** count = 10; matched exact по длительностям: 40 мс: 0/10 (0.0%), 60 мс: 0/10 (0.0%), 80 мс: 0/10 (0.0%), 120 мс: 10/10 (100.0%).

### 7.6 SYN-12 — octave jumps (N truth octave-jump steps = 2)

| переход | tStep | iStep | firstCorrectFrame | delay (кадров) | max octave run в новом сегменте |
|---|---|---|---|---|---|
| 220→110 Гц | 4.0 | 187 | 187 | 0 | 0 |
| 110→220 Гц | 5.0 | 234 | 234 | 0 | 0 |

## 8. Критерии §4 (DRAFT) и draft-вердикты

| ID | draft-вердикт | gate-критерии: measured → threshold → pass |
|---|---|---|
| SYN-01 | **PASS** | inrange_coverage_ge_95pct: 100.0 → 95.0 → PASS; inrange_max_abs_e_le_10c: 0.3818 → 10.0 → PASS; inrange_octave_frames_eq_0: {interior=0, full=0, fullN=1126} → 0 → PASS; inrange_sustained_octave_ge3_eq_0: 0 → 0 → PASS; draft_segment_recall_ge_80pct_inrange: 100.0 → 80.0 → PASS (draft-structural) |
| SYN-02 | **PASS** | p95_abs_e_le_35c_interior100: 10.5834 → 35.0 → PASS |
| SYN-03 | **PASS** | gross_non_octave_le_5pct: 0.0 → 5.0 → PASS; sustained_octave_events_eq_0: 0 → 0 → PASS |
| SYN-04 | **PASS** | sustained_octave_up_events_eq_0: 0 → 0 → PASS |
| SYN-05 | **PASS** | sustained_octave_up_events_eq_0: 0 → 0 → PASS |
| SYN-06 | **PASS** | sustained_octave_up_events_eq_0: 0 → 0 → PASS |
| SYN-07 | **PASS** | gate_sub12_sustained_octave_down_eq_0: 0 → 0 → PASS; gate_sub12_max_abs_e_le_25c: 0.6417 → 25.0 → PASS |
| SYN-08 | **FAIL** | first_voiced_after_silence_le_25c_all_repeats: [7.36, 13.74, 6.26, 11.91, 26.26] → 25.0 → FAIL; inherited_frames_eq_0: {count=2, denominator_truthUnvoiced=117, breakdown={'leading': {'count': 0, 'denominator': 23}, 'inter_tone': {'count': 2, 'denominator': 94}}, indices=[140, 210]} → 0 → FAIL; draft_gap_glue_eq_0: 0 → 0 → PASS (draft-structural) |
| SYN-09 | **PASS** | snr20_p95_le_50c: [5.9738, 3.12] → 50.0 → PASS; snr10_p95_le_100c: [87.2337, 15.1255] → 100.0 → PASS |
| SYN-10 | **PASS** | false_voiced_le_1pct_truth_unvoiced: 0.0 → 1.0 → PASS; draft_gap_glue_eq_0: 0 → 0 → PASS (draft-structural) |
| SYN-11 | **PASS** | dur80ms_exact_ge_90pct: 100.0 → 90.0 → PASS; dur120ms_exact_ge_90pct: 100.0 → 90.0 → PASS |
| SYN-12 | **PASS** | octave_jump_delay_le_2_frames: [0, 0] → 2 → PASS; no_sustained_octave_error_gt_2_frames: [0, 0] → 2 → PASS; draft_gap_glue_eq_0: 0 → 0 → PASS (draft-structural) |

**Non-gate / подрежимы (по дизайну):** SYN-01 boundary probes 58/1080 — report-only; **SYN-07 −6 дБ — KNOWN-S-FINDING (не gate, НЕ gate-FAIL; общий draft-вердикт FAIL — из-за SYN-08)**; SYN-08 post-silence transient — report-only отдельная категория; SYN-09 SNR0 — INCONCLUSIVE (report-only); SYN-11 40 мс — INCONCLUSIVE, 60 мс — report-only.

**Итог draft-оценки:** `PASS 11` (SYN-01..07, SYN-09..12) · `FAIL 1` (SYN-08) · **общий draft-вердикт: `FAIL`** (PASS только если все gate-кейсы PASS). Пороги §4 — **DRAFT**, это **draft-оценка, не gate/не QG PASS**.

## 9. Находки / отклонения (для QG; код не менялся)

- **SYN-08 FAIL (единственный):** (a) первый voiced-кадр после тишины >25 ¢ на 5-м повторе (attack 80 мс): 26.26 ¢ (прочие 7.36 / 13.74 / 6.26 / 11.91); (b) inherited = 2 — оба **межтоновые** (leading 0/23; inter_tone 2/94: кадры 140 @3.008, 210 @4.5013 с — окно 2048 сэмплов (42.67 мс) задевает хвост предыдущей фразы). Прочее: coverage 100 %, F-M1 interior max 0.3829 ¢, gap-glue 0, segment recall 100 %.
- **SYN-08 — одна находка, два статуса (verify §5.2):** F-M5 inherited и F-M4b — одни и те же кадры 2/117 ([140,210], t=3.008/4.5013); F-M4b — report-only; inherited — gate FAIL (порог 0).
- **SYN-07 −6 дБ — KNOWN-S-FINDING** (не gate-FAIL): субгармоника f0/2 −6 дБ → октава вниз на всю фразу (178/178 interior, median 1199.996 ¢; 2 sustained octave-down n=93, D_cov 2026.67 мс). Gate −12 дБ PASS. На общий draft-вердикт не влияет (FAIL — по SYN-08).
- **SYN-01 boundary probes (report-only):** 58 Гц — 0/89 paired; 1080 Гц — 89/89 octave-down 1199.9001 ¢. In-range 12 тонов — PASS (coverage 100 %, max 0.3818 ¢, 0 octave, 0 sustained, recall 100 %).
- **SYN-09 SNR0 coverage-эффект:** F1 `lineConfFloor 0.5` отбрасывает 136 row-voiced точек (rowVoiced 564 → pointVoiced 428); при SNR0 coverage white 1.12 %, pink 55.06 %; SNR20/10 coverage 100 %. SNR0 — INCONCLUSIVE (report-only).
- **F-M4b breakdown:** весь false voicing сидит в «крае тона» (edge: напр. SYN-01 9/27, SYN-02 …; cleanSilence: 0 во всех случаях) — окно 2048 сэмплов у границы тона; cleanSilence=0 (таблица §6.2). Не gate (кроме SYN-10: 0.0 %).
- **SYN-11:** 80/120 мс 100 % PASS; 40 мс INCONCLUSIVE (50 %); 60 мс report-only (100 %); primary detected 35, precision 100 %, recall 87.5 %, octave-note 0; diagnostic `contour.notes` (product 300/2/128): 10 notes, matched только 120 мс (10/10), 40/60/80 — 0. **SYN-12:** delay 0/0, run 0/0 — PASS.
- **voicingDiag (rowVoiced vs pointVoiced vs depth>0.5):** напр. SYN-01 1228/1225/3; SYN-09 564/428/136; SYN-11 182/170/12; SYN-08 235/235/0 (таблица §6.3).

## 10. Что доказывает / НЕ доказывает; NOT-VERIFIABLE / ограничения

**Доказывает (F1 runtime known-truth, S):**
- `ensureF1Source` в реальном Chrome (dev :3000; served-модули; **3/13 = D1-база, 10/13 — нет D1-базы**) на 12 SYN WAV, вариант Y, без правок продукта; результат — `F1Source.frames/contour` с зафиксированными identity/optionsKey/generation; provenance: scriptSha==файл, tree before/after, pageUrl, callOrder, asserts (12/12). **End-to-end (decode → analyzeVocalsFrames → stabilizeFrames → buildF1Source → buildContour) подтверждён cold-context addendum:** в warm rerun decode/analyze внутри ensure были cache-hit (raw pre-call; keysEqual 12/12), в cold rerun (fresh context, без raw pre-call, только ensure) `ms.ensure` 18–2099 мс — decode+analyze внутри ensure, после ensure raw-cache-hit 0 мс == warm raw SHA 12/12, frames/contour SHA == warm 12/12, stabilizeHits 1.
- Изоляция R1: свежий context/кейс, явная очистка кэшей, `cleared` все true; trackId уникален; `generation:1`; `locationSearch=""`, DEV=true, variant=Y; trackUrlsReady==null, события `belive:track-urls-ready`=0, IDB пуст (records 0, app_state 0); **`stabilizeFrames` ровно 1 вызов/кейс** (CDP breakpoint; pause fn `stabilizeFrames`); cache-check — тот же объект, без нового pause.
- **R0 (Node pure tail) от того же raw input (rawShaR1==rawShaR0 12/12) == R1** (frames+contour, SHA-equal, 12/12); identity R0 берёт из call-meta; `ensureF1Source` не вносит отличий относительно pure tail.
- F-M1..F-M8 посчитаны с раздельными знаменателями; draft-оценка §4: 11 PASS / 1 FAIL (SYN-08); общий draft-вердикт FAIL — draft-оценка (пороги DRAFT, не gate/не QG PASS).

**НЕ доказывает / границы:**
- Не A (adjudicated real) и не held-out; **не замена QG validation** и **не gate Phase 3b** (CEO rec 8); не accuracy F1 на реальной музыке; не P4/pitch-core-v2. Не смешивать с Offline QG (med7nc/R/L), SYN offline PASS/FAIL и STAB-01.
- Пороги §4 — **DRAFT** (не gate без отдельного review); вердикты — draft-оценка. **Только Y** (X не запускался). SYN-13 не добавлялся.

**NOT-VERIFIABLE / ограничения:**
- X-вариант не запускался (design: только Y для основного QG) → X: NOT-VERIFIABLE. SYN-13 нет.
- live-mic путь (`yin-processor`/N-02), resize/визуальный рендер, производительность/латентность, другие sr/hop — не измерялись.
- R1 — один канонический warm-прогон на 12 кейсов (fresh context/кейс) + один cold-context addendum прогон (12 кейсов); повторных R1 не было (R0==R1 exact на том же raw). E-политика: interior 50/100 мс; SYN-10/11 all; SYN-12 inside truth segments; events — full sequence; `lag*=0` — declared (не measured). В warm rerun `raw-frames.json` снят `/analyzeVocalsFrames(blobUrl,{chunkSec:0.25})` ДО `ensureF1Source` — тот же optsKey (`keysEqual` true), поэтому внутри ensure decode/analyze — cache-hit (один raw input по дизайну C; cold addendum отдельно доказывает cold decode внутри ensure).
- `F-M4b false voicing` — по всем truth-unvoiced кадрам кейса (breakdown edge/cleanSilence) — report (не gate, кроме SYN-10 ≤1 %). `contour.notes` — диагностика, не F-M6 gate. `F-M6`-детекция — design round-run (упрощённая реализация QG M8: exact |Δmidi|=0, near ≤1 st отдельно).

## 11. Артефакты (`team-m/reports/quality-gate/f1rt/`, gitignored)

- Скрипты: `r1_capture.mjs` (sha ниже), `r0.test.ts`, `vitest.config.ts`, `validate_f1rt.py`
- `out/SYN-xx/`: `raw-frames.json` (вход R0), `f1-frames.json`, `f1-contour.json` (R1), `r0-frames.json`, `r0-contour.json` (R0), `call-meta.json` (trackId/generation/optionsKey/variant/served+source SHA/timings/stabilizeHits/asserts)
- Свод: `out/r1-run.json`, `out/r0-compare.json`, `out/validation.json`, `out/validation.log`
- **Cold addendum:** `cold_addendum.mjs`, `out/cold/SYN-xx/{raw-frames,f1-frames,f1-contour,call-meta}.json` (×12), `out/cold/cold-run.json`; отчёт `006-F1-RUNTIME-COLD-ADDENDUM-2026-12-16.md` (+`.json`)
- Отчёт: `006-F1-RUNTIME-REPORT-2026-12-16.md` (+`.json`); копии — bridge outbox и `board/006/`.

**SHA-256 (ключевые):**

| файл | SHA-256 |
|---|---|
| `r1_capture.mjs` | `c6e761fb1b21d1ee193b24b4be7cda07dbf0834f174cb8ce10e012f44a4a78b1` |
| `r0.test.ts` | `6d8c71f860b6c60851439cb7ab0f8d84a390d5b1b8f954dfa6acf45971782001` |
| `vitest.config.ts` | `21d998f5a7493a8254e21a374d5c117678c8ecc9753177e52e47c25fe4332352` |
| `validate_f1rt.py` | `6df5a29c1aac3988ecc418c1a632fca3d759193092c3005648e8f7e98dcd1768` |
| `out/r1-run.json` | `3aa35c01b52ab178e7d8306867cff465b89a6df0bc36ac8235e14533634c397c` |
| `out/r0-compare.json` | `49d73fb2b861b00e29e4bd49691c17d94cab742ec983ce0fb5b3ab75dc6a2b50` |
| `out/validation.json` | `6b425ee4f2a0122e3b732757562c25a55703807a47c5e3e8452ede7e8ea6beac` |
| `out/validation.log` | `60985a3a27dca421b762a44468db1d69da8dc460b89ce54dd9c79bb14a74b936` |
| `cold_addendum.mjs` | `c5dae5991927c2415a2cf250a55da7b00cfe057c13ad905d9777258c94cf382f` |
| `out/cold/cold-run.json` | `4eeda23f23c8d74982f2908e996bff4de48b5a22514441451ae55b83234e4a97` |
| `006-F1-RUNTIME-COLD-ADDENDUM-2026-12-16.md` | `18c8c183a4c93552d8d4298d003926bf6c600b97121048b109bd585380291b2b` |
| `006-F1-RUNTIME-COLD-ADDENDUM-2026-12-16.json` | `60e3002dc3d8ba8b84326f9990ba8f7bf25179f0941d9e9ab5648dcb2aa87bf9` |

— 006, 2026-12-16 (report v3: canonical rerun + cold-context addendum; conditions verify 702_1 закрыты)
