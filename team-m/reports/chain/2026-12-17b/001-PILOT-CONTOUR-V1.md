**1) ВЫБОР (P1, render-only)**
Показывать voiced-сегменты без ноты (короче `minNoteMs=6 hop`) тонкими «штрихами» — без плашки и кривой; объект «нота» (R1/R1 plate+curve) не меняется. Минимально: только слой отрисовки, `buildContour`/параметры/кэш не трогаем; видно OWNER (короткие/фрагментированные ноты BTH 2:25/2:28, short notes перестают исчезать). На ITE 0:54 честно: по E3/E5 ADJ-38 `refActive=1/47`, voiced-точек почти нет — штрих там не появится, это и покажет, что случай не фрагментация, а «нет voiced».
Отвергнуто: **P2** — меняет `f1Params.gapBreakMs` (`f1-source.ts:91`, пинован `f1-source.test.ts:51`) и выход контура/кэш ради пилота, который не покрывает ITE 0:54; **P3** — в F1-оси `point.voiced` уже = conf≥0.5 (`PitchCanvas.tsx:436,481`), «скученность» скорее `f1OwnView` min/max (`:105-106`) и hold 900мс — отдельная разведка; **P4** — детектор/порог, вне пилота.

**2) ИЗМЕНЕНИЕ (operator, не код)**
- `src/components/pitchviz/core.ts`: чистая функция `unnotedSegments(contour)` — сегменты, у которых `pointIndexStart` не совпадает с `note.pointIndexStart` (в `buildContour.ts:142-165` нота 1:1 от сегмента; `buildContour.test.ts:128-133` прямо фиксирует «minNoteMs фильтрует ноты, но сегменты остаются»).
- `src/components/pitchviz/PitchCanvas.tsx`, `paintF1Reference` после цикла нот (`:1295-1352`): для каждого unnoted-сегмента с ≥2 voiced-точками (та же конвенция, что `:1256`) — одна тонкая прямая от первой к последней voiced-точке через `Xv/Yv`; цвет #60A5FA, alpha ~0.35, width 1.5, без плашки/сглаживания/коридора. `drawnRef` (`:1252-1290`) не менять.
- F1 runtime контур (`buildContour`/`f1Params`/`f1-source` defaults) **не затрагивается** → golden #1, `contract.test.ts`, `buildContour.test.ts`, `r2`, persistent-кэш, `F1_ALGORITHM_VERSION` — без изменений.

**3) НЕ ТРОГАЕМ**
Детектор/октавы/tolerance/дефолты/`F1_ALGORITHM_VERSION`/`upcoming-notes.ts`/пороги §4/golden #1/rev 3.4/подписанные артефакты/held-out/corridor/jumpCents/hold 900ms/quant 200¢.

**4) ТЕСТЫ/КРИТЕРИИ**
- Новый: `src/components/pitchviz/__tests__/f1-fragments.test.ts` — сегмент <128мс без ноты попадает; сегмент с нотой — нет; 1 voiced-точка — отсечка; пустой контур — пусто; границы сегментов не меняются.
- Прогнать: `buildContour.test.ts`, `contract.test.ts`, `f1-source.test.ts`, `options-key.test.ts`, `voice-render-contract.test.ts`, `whole-voice-bricks.test.tsx`, `f1-own-view.test.ts`, targeted + baseline.
- Ретест OWNER+006 (те же 3 трека): окна ITE 0:54; BTH 2:25, 2:28; BTH 0:28; short notes; сверка fixed/worsened/new/unchanged. Успех: штрихи видны в short/fragment-окнах, число нот/высоты/плашки 1:1 как до, новые ноты не появились. Ухудшение: визуальная «пыль» на согласных/переходах, штрихи конфликтуют с плашками или ломают контракт/геометрию.

**5) РИСКИ/ОТКАТ**
Риск: визуальный шум (согласные, короткие creak-кадры `depth≤0.5`), мелкие штрихи на широком окне; геометрия не затронута, т.к. ось/вьюпорт не меняются. Откат: `git revert` одного коммита; флаг не заводим (новый toggle без нужды — поражение); правка по умолчанию безопасна для оффлайн-контура.

**6) ПОРЯДОК/УСЛОВИЯ**
001 → (опц. 002 quick-check) → OWNER GO → **operator MICRO-PACK** (2 файла + 1 тест) → прогон списка §4 → OWNER+006 ретест тех же 3 треков → закрыть или докрутить (если штрихов нет и ITE 0:54 пуст — фиксируем факт «не фрагментация» и переходим к измерению depth/rms). Файлы в этом ходе не менялись; если OWNER хочет видеть не штрих, а полноценные короткие ноты — это уже P2/`minNoteMs`-слой, отдельный шаг с обновлением легитимных ожиданий `f1-source.test.ts`.