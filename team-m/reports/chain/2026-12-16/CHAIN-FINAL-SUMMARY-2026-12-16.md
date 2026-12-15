# CHAIN 001 → 002 → 001 → 009 · FINAL SUMMARY · 2026-12-16

**Режим:** READ-ONLY, вся цепочка на `opencode-go/deepseek-v4.1-flash` (DeepSeek V4.1 Flash 1214).
**Брифинг:** `team-m/reports/chain/2026-12-16/CHAIN-BRIEF-NEXT-STEPS.md` (SHA `9dc8f2c3…`).
**Статусы/файлы (все прошли, exit 0):**
- `STAGE1-001.md` — 29 524 B, SHA `15e853d10f982588d41c31439fd16113b75a08891bec4e348eeedcd4aaaf9edb`
- `STAGE2-002.md` — 32 848 B, SHA `27ee860fcc112e9b63ed92db9f3a0ae3a0cccf3a033d33540c86f805fb66c72b`
- `STAGE3-001-RECONCILE.md` — 17 262 B, SHA `99eaa4f28b130335c5657dad428feadf8a56db901f3491d72d5c90d76b6e1f3a`
- `STAGE4-009.md` — 22 327 B, SHA `2fa3973d13ecbc9b91719c8f0e3ad01009eb0e19cfdbffb6a332e55dfcdc969c`

## Вердикты 009 (финал)
| TASK | Вердикт | Условие/суть |
|---|---|---|
| TASK-01 WHOLE-VOICE-RENDER-TRACE | **PASS** | условие фрагментации в коде воспроизводится (null-кадры + fpp-не-включение + stepSec=1 с); в замер добавить `now` в момент наблюдения OWNER (ветка `PitchCanvas.tsx:364-366`) |
| TASK-02 VOICE-RENDER-REFERENCE-DESIGN | **PASS (усл.)** | контракт не интерполирует; зафиксировать: полная семантика Voice требует GO на golden-модуль (`source/analyzed` теряются в `useLivePitchFeed`/`contract`); `Contour`-образец указать точным путём |
| TASK-03 QG-F1-V0.2-REVIEW | **PARTIAL** | дыры признаны, но таблицы знаменателей/margins в артефакте нет → доработка в v0.2; held-out 92 локальных кадра статистически слаб (~4 события при 4.9%), нужен порог размера; voicing-agreement 82.8% не связан с M3/M6; лаг-поиск фиксировать на R |
| TASK-04 YIN-N01-N02-N03-CAUSAL-REVIEW | **PARTIAL** | N-01/N-02/N-03 статически подтверждены, но в проде `createPitchEngine` возвращает V1 (V2 только DEV), а профиль F1 8.69% идёт через `yin-core`, не via ворклет; добавить oracle предела задержки и тест центрового смещения timestamp (~21 мс); приоритет зависит от DEV/PROD |
| TASK-05 PHASE3A-REMAINDER-CLOSURE | **PASS (усл.)** | найдено **второе** расхождение 11 модулей: `PitchVizBridge.tsx` golden `5d242130…` → текущий `c892a372…` (в паре с OWNER-confirmed adapter `7957719a…`→`c997d79d…`); «10/11 = golden» неверно (≥2/11 отличаются). Нужен read-only `sha256sum` всех 11 и решение OWNER, какой набор (source tree vs served в META) — эталон |
| TASK-06 SYSTEM-WIDE-ROADMAP-AND-RISK-REVIEW | **PASS (усл.)** | порядок изменён: (0) Optimus read-only baseline → (1) решение TASK-02 + малый фикс A в не-golden файлах → (2) QG v0.2 pre-reg → (3) Phase3a остатки/errata → (4) детектор/Phase 3b; R7: неизвестная SHA-база golden; если зонд покажет причину в golden `PitchVizBridge.tsx`/`useLivePitchFeed.ts` — STOP + OWNER GO; `PitchCanvas.tsx` нельзя править параллельно двумя исполнителями |

## Ключевые находки/возражения 009 (не предложены сторонами)
- **«Только в самом начале»:** при транспорте на нуле `PitchCanvas.tsx:364-366` ставит `now = время первого voiced-кадра ref`, а `fromNow` (`:833-834`) режет Voice по `now+0.05` → на whole-полотне оранжевая остаётся только в начале — совпадает со словами OWNER «есть! в самом начале!» и объясняет баг без кирпичей/null.
- `notes-render.ts:47` жёстко `globalAlpha = track==='ref'?0.95:0.8` → `PitchCanvas.tsx:1461` `0.16` мёртв; `notes.ts:20-22` дефолт `confFloor 0.5` vs бридж `octConfFloor`.
- `session-viewport.ts:74-76` whole окно `[-0.3, tMax+0.3]`, а `tMax` в `PitchCanvas.tsx:380/425` берётся только из `ref` (при пустом/коротком ref окно схлопывается).
- `PitchVizBridge.tsx:309` `hopSamples=1000, sr=1000` → `stepSec=1 с`, порог разрыва `1.5 с` (`core.ts:70`) вакуумен при каденции ~43 мс.
- `core.ts:58` рвёт сегмент на `f0Cents===null`; при 730 null из 1313 — сотни коротких run; `run.length>1` — одиночные не рисуются.
- `contract.ts:28-35` `VoiceFrame` без `source/unconfirmed/residue`; `PitchCanvas.tsx:1441` `source:'source' in f ? ... : 'ref'`; `useLivePitchFeed.ts:277-282,290-293` режут `source`; `analyzed` есть в `contract.ts:22`/`PitchVizBridge.tsx:150`, но теряется в `toVoice`/`toPresentation`.
- `createPitchEngine.ts:18`: `if (!useV2 || !import.meta.env.DEV) return new PitchEngine()` → в проде V2-адаптера нет; N-01..03 относятся к V1/ворклету, а не к F1-профилю 8.69%.
- `yin-processor.js`: `timestamp: currentTime` — начало текущего рендер-кванта, а блок 2048 сэмплов центрирован ~1024 сэмпла раньше → систематический сдвиг ≈21 мс; `:78 if (!ch) return true` не сбрасывает `_pos`; `pcm-capture.processor.js:18-22` не сбрасывает `_filled/_blockStartFrame`.
- `META.md` содержит два набора SHA (source tree `c8777aec/28dfbf2c` и served `b367e54f/5637a970`); 009 считает это противоречием; 007 проверил: served — Vite-трансформированный артефакт (не source); `reference-line-feed` served совпал с META; `useLivePitchFeed` served сейчас `22678b75…` (dev-сервер) — эталоном надо считать source-tree SHA.

## Что это значит для OWNER/CEO
- Немедленно: **OWNER CONFIRMED нужен и по `PitchVizBridge.tsx`** (post-3a: `5d242130…` → `c892a372…`) — как по адаптеру; golden #1/rev 3.4 не тронуты, Phase 3a ACCEPT остаётся для исходного снимка.
- До любых правок кода: read-only `sha256sum` 11 модулей + решение OWNER, какой набор SHA — эталон (source tree).
- A (Voice whole): сначала минимальный замер/`TASK-02` контракт, правки — только в не-golden файлах; если причина в `PitchVizBridge.tsx`/`useLivePitchFeed.ts` — STOP + OWNER GO (это Phase3a/11-модульная зона; для `PitchVizBridge` уже есть post-3a дрейф).
- B (QG F1): v0.2 сначала закрывает таблицы знаменателей/margins/held-out size; N-01..03 — отдельные проверяемые тесты; правки детектора не разрешены.
- Перед оптимизацией — read-only baseline (Optimus).

— 007, 2026-12-16 ~00:35 MSK
