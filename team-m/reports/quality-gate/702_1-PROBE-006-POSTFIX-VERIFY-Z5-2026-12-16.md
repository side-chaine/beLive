# 702_1 · RE-VERIFY Z5 (Voice runtime, post-MICRO-PACK Z5) · 2026-12-16

**От:** 702_1 · **Кому:** 007 (далее OWNER/CEO), копия 006
**Режим:** READ-ONLY. Код/конфиги/Git/runtime не запускались и не менялись; сверка по файлам, JSON, коду и скриншотам.
**Объект:** `team-m/reports/voice-fix/PROBE-006-POSTFIX-Z5-2026-12-16.md` (SHA `83aef027053136cfcc7005fa99ca7c3ecd0851657d06cf0b003b1a2140afe2c4`) + `.json` (SHA `fe0b04197c6e4024c51f0fe153c3c95c6bc8f68ae1766d25036e48bae04fcfe2`); скриншоты `probe-postfix-2026-12-16/*-postz5.png` (5 шт.).
**Предыдущий verify:** `team-m/reports/quality-gate/702_1-PROBE-006-POSTFIX-VERIFY-2026-12-16.md` (`6596a9f8…`) — вердикт PARTIAL из-за Z5. Настоящий документ закрывает Z5 и даёт финальный вердикт по Voice runtime; первая редакция остаётся историей.
**Дерево:** HEAD `37f324059dd51200e5c0fd7bff9b0ad76692be74`, DIRTY **465**, `src/` porcelain **82**; golden #1 / rev 3.4 не тронуты.

---

## 1. Целостность и SHA

| Проверка | Результат 702_1 |
|---|---|
| `PitchFullscreen.tsx` | `06f6704a254c9666…` — совпало с заявленным; `:89 wholeSurface={mode === 'whole'}` |
| `PitchCanvas.tsx` | `6f8ef4a5d0ef9f94…` — совпало; prop `:68`, деструктуризация `:140`, propsRef `:149-150`, draw-call `:549` `!!propsRef.current.forceWindow \|\| !!propsRef.current.wholeSurface`; ветка `:1538-1542` — `measureNotes` без `paintNotes` |
| `whole-voice-bricks.test.tsx` | `d544c38ece563abf…` — совпало; новый файл (src 81→82) |
| `core.ts` / `notes-render.ts` / `notes.ts` | `9606ec37…` / `0509f244…` / `63c1b62a…` — без изменений vs PRE-Z5 |
| Golden 11 модулей | Пересчитал 11 sha256 vs `phase3a-d1-capture-2026-12-16/capture-result.json` `treeId.modulesSource` → **11/11 OK** |
| Скриншоты 5/5 | Все 5 sha256 совпали с `json.screenshots` |
| Отчёт / JSON | `83aef027…` / `fe0b0419…` — совпали с входом 007 |
| Буфер | voice **1313 / 583 / 730**, ref **834 / 773**, medDt 0.043, firstVoicedRef 0.808, seed `20261216` — тот же, что PRE/PRE-Z5 |
| Тесты | 006: 3 файла / 39 тестов passed (15:43), `whole-voice-bricks` отдельно 2/2 (15:51); 007: tsc 0, targeted 39/39. 702_1 не перезапускал (read-only) — reported |
| Served-маркеры | 006: dev отдаёт `wholeSurface`×4 (`PitchCanvas`) / ×1 (`PitchFullscreen`); 702_1 не перепроверял (runtime — не зона 702_1) |

---

## 2. Z5 closure · expected → observed → вердикт

| # | Пункт | Ожидание POST-Z5 | Наблюдение (JSON/код/скриншоты) | Вердикт |
|---|---|---|---|---|
| 1 | **whole @56.46 · voice-кирпичи** | **0 нарисованных** voice-кирпичей (измерено, не по коду) | `voiceBricksPainted=0`; fill-instrumentation (monkeypatch `CanvasRenderingContext2D.prototype.fill`): **0 voice-fill `#ffb020@0.8` на 21 и 24 кадрах диалога**; в логе только прозрачные ref-кирпичи `rgba(0,0,0,0)@0.95/@0.16`. `notesDrawn 196` (ref 98/d4, voice 98/d23) — **measureNotes** (`PitchCanvas.tsx:1538-1542`), `paintNotes` в whole не вызывается. Скриншот `whole-56.46-postz5.png`: только тонкий оранжевый контур, кирпичей нет | **PASS** |
| 2 | **whole @56.46 · контур/связки** | drawn 583/583; cols 544; links 333; false 0; maxLinkDt 0.043; selfTest pass | coverage **1.000 из 583**; fpp 1.0935 → **cols 544, links 333**, **falseLinks 0**, maxLinkDt **0.043** ≤ gap 0.0645; `voice-no-edge-over-segment ok` (333/187); `accept7 ok` (1075); orangePx **1703** [14,1182], frac 0.011–0.941 (94.1% ширины); endBranch false; selfTest **27/27** | **PASS** |
| 3 | **whole @0 (idle)** | now=0; vis 1313/583; coverage 1.000; horizon=tMaxDrag; orangePx>0; len1 56/len2 41 | now **0**; framesInWindow **1313**, voiced **583**; coverage **1.000 из 583**; horizon `tMaxDrag`; endBranch false; fpp 1.0898 → cols **542**, links **333**, false 0, maxLinkDt 0.043; segs 187, **len1 56 / len2 41**; orangePx **1720** [14,1186], frac 0.011–0.944; selfTest **25/26** — `accept11-scales` (Z1 pre-existing, см. §4) | **PASS core** (Z1) |
| 4 | **compact @56.46** | кирпичи РИСУЮТСЯ; orangePx ≥1424; notesDrawn 10; selfTest pass; без регрессии | `voiceBricksPainted=true`: **5 × `#ffb020@0.8` на кадр** (16–24 кадра) + 5×@0.16 devHi + 5×@1; notesDrawn **10** (ref 5 + voice 5); coverage `1.000 из 31`; selfTest **27/27**; orangePx **2054** [0,237] (PRE-Z5 2069, Δ −15 px / −0.7%, диапазон тот же; порог ≥1424). Скриншот `compact-56.46-postz5.png`: 5 оранжевых кирпичей + контур | **PASS** (дрейф −0.7% — оговорка) |
| 5 | **split (`?pvizSplit=1`) @56.46** | весь `layerVoice`, без регрессий | byTrack **voice 98/23** (= whole), ref 5/d0; notesDrawn 103, dots 23; orangePx **2271** [0,629], frac 0–0.983; selfTest **27/27**; coverage `1.000 из 31` (scope=ref window — Z2) | **PASS** (Z2 minor) |
| 6 | **dense-gap (1670, дыра 36.0–37.3 с)** | 2 сегмента; crossGap 0; false 0 | coverage **1.000 из 1670**; segs **[826, 844]**; cols **1178**, links **685**, **crossGap 0**, false 0, maxLinkDt 0.043; `voice-no-edge-over-segment ok` (685/2); orangePx **4079** [13,1210] (PRE-Z5 40959 — кирпичи ушли); selfTest **22/22**. Скриншот `whole-dense-gap-postz5.png`: два сегмента контура с разрывом, кирпичей нет | **PASS** |
| 7 | **Фикстуры (a)–(d)** | a emptyRef / b shortRef / c shortVoice / d singletons | a: 22/22, coverage 1.000 из 583, cols 544/links 333/false 0, orangePx **1583** [14,1182] (PRE 13424); b: 24/24, coverage 1.000 из 583, orangePx **1703** [14,1182] (PRE 13424); c: 27/27, coverage 1.000 из 43, orange **172** [14,111] = expected [14,111]; d: 22/22, segs 5 (len1 1, len2 2), cols 15, coverage 1.000 из 15, orange **211** [295,1182] vs expected [297,1182] | **PASS** |

**Δ PRE-Z5 → POST-Z5:** orangePx whole@56.46 **13424 → 1703** (−87.3%), whole@0 **13453 → 1720** (−87.2%), dense-gap **40959 → 4079** (−90.0%); фикстуры a/b/c/d 13424→1583, 13424→1703, 837→172, 355→211. Контур не пострадал: coverage/cols/links/falseLinks/maxLinkDt идентичны PRE-Z5. compact 2069→2054 (−0.7%, тот же диапазон); split 2274→2271 (−3 px).

**Визуально (702_1 смотрел 4 скриншота):** `whole-56.46-postz5.png`, `whole-0-idle-postz5.png` — тонкий оранжевый контур по всей ширине, ярких кирпичей нет; `compact-56.46-postz5.png` — 5 оранжевых кирпичей в левой части + контур; `whole-dense-gap-postz5.png` — два сегмента контура с разрывом, кирпичей нет.

---

## 3. Тест `whole-voice-bricks.test.tsx` — не тавтологичен?

**Не тавтологичен.** Тест рендерит реальный `PitchCanvas` с fake-ctx, который пишет op-лог (`roundRect`/`fill`/`stroke`):
- тест 1 (без `wholeSurface`): `brickFills('#FFB020').length > 0` — контроль: кирпичи действительно рисуются;
- тест 2 (`wholeSurface=true`): `brickFills('#FFB020')` = 0 **и** `brickFills('#60A5FA').length > 0` — voice-кирпичи не рисуются, ref-кирпичи остаются (подавление именно voice, не «вообще всё выключили»).
- Если убрать ветку `if (wholeMode===true)` или не прокинуть `wholeSurface` в draw-call — тест 2 упадёт (voice-кирпичи появятся). Значит тест проверяет реальное поведение ветки, а не копирует константу.
- **Ограничение:** тест проверяет проп `PitchCanvas` напрямую и **не покрывает** связку `PitchFullscreen` (`mode==='whole'` → `wholeSurface`). Эта связка подтверждена кодом (`PitchFullscreen.tsx:89`) и runtime re-probe (fills=0 в fullscreen); для будущего можно добавить рендер `PitchFullscreen mode="whole"` с проверкой отсутствия voice-кирпичей — необязательно для закрытия Z5.

---

## 4. Замечания к отчёту 006 (что верно / что не доказано / оговорки)

**Верно и подтверждено независимо:**
- Измерение «кирпичей» — через monkeypatch `fill` (path-fill, которым `rr()` в `notes-render.ts` рисует кирпичи), а не выводом из кода: 0 voice-fill `#ffb020@0.8` в whole; measure-проход `notesOut` сохранён (196 = ref 98 + voice 98); `paintNotes` в whole не вызывается.
- Контур проверен отдельно: coverage 1.000 из 583, cols/links/falseLinks/maxLinkDt, пиксели `orangePx`/`orangeRange`; падение orangePx объяснено (кирпичи давали основную оранжевую массу).
- compact не регрессировал: кирпичи рисуются (5 fills/frame), notesDrawn 10, selfTest 27/27, orangePx 2054 ≥ 1424.
- split, dense-gap, фикстуры a–d — без регрессий; golden 11/11; TREE-ID `37f3240`/DIRTY 465/src 82.

**Оговорки / что не доказано:**
1. **`fill()`-инструментация не ловит `fillRect`** — контурные колонки рисуются `fillRect` (`PitchCanvas.tsx:1310,1425`), поэтому «0 fills» доказывает отсутствие кирпичей/точек, но не наличие контура; контур подтверждён отдельно (coverage/cols/links/пиксели) — так и надо читать.
2. **21 vs 24 кадра диалога** в инструментации: разница 3 кадра не объяснена (вероятно, кадры без перерисовки/dirty-skip); на обоих прогонах 0 voice-fill. Вывод не ослабляет, но точное число кадров зависит от dirty-цикла.
3. **Pixel-alpha (Z3) не измерен** — alpha 0.8 остаётся подтверждённой кодом (`NOTE_ALPHA.voiceBody=0.8`, `notes-render.ts:7-8,77`, save/restore) + selfTest (`voice-run-style ok`), но не попиксельно; `NOT-VERIFIABLE` (приемлемо).
4. **compact orangePx −15 px (−0.7%)** при том же диапазоне [0,237] — не объяснено (шум/сглаживание/пиксельная граница); в пределах допуска, не регрессия.
5. **Фикстуры a–d post-Z5 не имеют новых скриншотов** (5 скриншотов: whole@56.46, whole@0, compact, split, dense-gap); их ✅ подтверждены JSON-числами, визуально 702_1 их не смотрел.
6. **served-маркеры/тесты/tsc** — по отчёту 006/007; 702_1 не перезапускал (read-only).
7. **Живой микрофон/реальная сессия, seek, resize, FPS/perf** — не проверялись (probe-буфер реконструирован, headless).
8. **Визуальный вкус OWNER** («красиво/ступени/яркость контура») — не оценивался; замечу: контур в whole тонкий и тусклый (alpha 0.12) — это ожидаемо после снятия ярких кирпичей, но если OWNER захочет ярче, это отдельное дизайн-решение, не дефект Z5.
9. **F1 accuracy / октавные ошибки** — отдельный контур QG F1; Voice-патч их не лечит и не должен.

---

## 5. Z1 / Z2 / Z3 — статус

- **Z1 (MINOR, pre-existing):** `accept11-scales` FAIL при точном `now=0` (word-окно `[-0.75,0.75]` без voiced ref, первый voiced ref 0.808); код и `windowFor` идентичны HEAD (HEAD 1588–1602 / current 1790–1806); не регрессия Z5, ничего не маскирует (25/26 pass, voice-checks зелёные). Рекомендация прежняя: не чинить в Voice-фиксе, отдельный selfTest-debt (`na` при пустом word-окне).
- **Z2 (MINOR):** split coverage считает по ref-окну (`PitchCanvas:1848-1856`), полный слой подтверждён byTrack 98/23 + 98.3% ширины + кодом; приемлемо, отдельное уточнение selfTest.
- **Z3 (MINOR / NOT-VERIFIABLE pixel-alpha):** alpha 0.8 — код + selfTest; попиксельно не измерялось; приемлемо.

---

## 6. Итоговый вердикт по Voice runtime

**CONFIRMED** (ядро Voice-фикса + Z5 закрыт; с оговорками Z1/Z2/Z3 и границами замера).

- **Ядро:** whole@56.46 — drawn **583/583**, cols 544, links 333, falseLinks 0, maxLinkDt 0.043, orange по 94.1% ширины, selfTest 27/27; whole@0 — now=0, 1313/583, coverage 1.000, horizon=tMaxDrag, orangePx 1720, len1 56/len2 41; compact — 10 нот, 27/27, orangePx 2054; split — весь `layerVoice` (косвенно), 27/27; dense-gap — 2 сегмента, crossGap 0; фикстуры a–d.
- **Z5 закрыт:** voice-кирпичи в fullscreen whole **фактически не рисуются** (0 voice-fill, измерено monkeypatch `fill`; measure-проход сохранён; ветка `wholeMode===true` активна через `wholeSurface` из `PitchFullscreen.tsx:89`; `PitchCanvas.tsx:549,1538-1542`); контур/связки не пострадали; compact/split без регрессий; тест `whole-voice-bricks` не тавтологичен (ограничение: не покрывает wiring `PitchFullscreen`).
- **Остаётся (не блокирует Voice runtime):** Z1 minor pre-existing (selfTest 25/26 at now=0), Z2/Z3 minor selfTest/измерение; NOT-VERIFIABLE: live-mic/seek/resize/perf, pixel-alpha, вкус OWNER; F1 accuracy — отдельный контур QG F1.
- **Условие формулировки:** «Voice runtime CONFIRMED на реконструированном probe-буфере в headless Chrome; продуктовая визуальная приёмка OWNER и live-сессия — отдельно».

---

## 7. Evidence + SHA

- Re-probe Z5: `PROBE-006-POSTFIX-Z5-2026-12-16.md` `83aef027053136cf…`, `.json` `fe0b04197c6e4024…`.
- PRE-Z5 verify: `702_1-PROBE-006-POSTFIX-VERIFY-2026-12-16.md` `6596a9f8…` (история; PARTIAL → закрыт настоящим документом).
- PRE-Z5 замер: `PROBE-006-POSTFIX-2026-12-16.md` `84db2093…` / `.json` `94e30d8a…`.
- PRE (исходный): `PROBE-006-VOICE-2026-12-16.md` `1533e7ff…` / `.json` `9f4e03d9…`.
- Скриншоты post-Z5 (5/5 сверены): `whole-56.46-postz5.png e700b75d…`, `whole-0-idle-postz5.png adf10b14…`, `compact-56.46-postz5.png 48704254…`, `split-compact-56.46-postz5.png a68011d3…`, `whole-dense-gap-postz5.png 8a07dbb9…`.
- Код: `PitchCanvas.tsx 6f8ef4a5…`, `PitchFullscreen.tsx 06f6704a…`, `whole-voice-bricks.test.tsx d544c38e…`; `core.ts 9606ec37…`, `notes-render.ts 0509f244…`, `notes.ts 63c1b62a…`.
- Golden 11/11 vs `phase3a-d1-capture-2026-12-16/capture-result.json` `treeId.modulesSource` — OK.
- Контракт v3: `VOICE-FIX-CONTRACT-v2-2026-12-16.md` (`19c6e102…`) + `VOICE-FIX-CONTRACT-v3-ERRATA-2026-12-16.md` (`131e9cd4…`).

**Статус:** RE-VERIFY COMPLETE · READ-ONLY · итог **CONFIRMED** (Voice runtime; Z1/Z2/Z3 — оговорки; F1 accuracy — отдельно).
