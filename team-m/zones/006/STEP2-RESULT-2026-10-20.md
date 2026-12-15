# STEP 2 · CONTENT GRID · 2026-10-20

## Что сделано

Точный grid 1672×941. Одна причина правки: center-панель была шире stage на 65px
(пустая часть после `stage max-width:940`), плюс P5-effect в AppShell ставил left 277 / right 358.

### Файлы (только разрешённые)

```text
src/layout/AppShell.tsx     EDIT  (className="workspace-grid" на Group; удалён P5-effect)
src/styles/pulse-skin.css   EDIT  (gap 26→0; новый media-блок P5.1; удалён P7 max-width:940)
```

`AppShell.tsx`:

```diff
- <Group groupRef={groupRef} orientation="horizontal" onLayoutChanged={onLayoutChanged}>
+ <Group groupRef={groupRef} orientation="horizontal" onLayoutChanged={onLayoutChanged} className="workspace-grid">
```

Удалён блок `// P5 reference geometry: ...` c `leftRef.current?.resize(277)` /
`rightRef.current?.resize(358)` (`grep resize(277)|resize(358)` по `src/` — пусто).
`defaultSize={rails.left.size}` / `right` — как есть.

`pulse-skin.css`:

```diff
- .shell .workspace { gap: 26px; }
+ .shell .workspace { gap: 0; }
```

Блок `/* P5: reference rails on desktop ... */` заменён на `/* P5.1 / Step 2: exact 1672 grid. */`
(group `calc(100% - 10px)`, `#left` 300, `#center` flex 1 1 auto, `#right` 356,
`#sep-l` 18, `#sep-r` 16, `.stage` max-width none / width 100%).

Блок `/* P7 · final geometry + primary */ @media (min-width:1500px){ .shell .stage { max-width: 940px; } }`
удалён (комментарий `/* P7 · final geometry + primary */` оставлен, правила — нет).

Компоненты, текст, ReportCard, содержимое left/right, fixture-логика, package.json — не тронуты.

## Проверки

```text
npm run typecheck   exit 0
npm run build       exit 0
```

Build печатает css-warning `Unexpected "}"` — он **до шага 2**: проверено `git stash` только
`pulse-skin.css` — warning остаётся. Источник — `src/styles/skeleton.css:36` (лишняя `}`),
файл вне разрешённого списка, не чинил. Баланс скобок в `pulse-skin.css` после правок: 426/426.

### DOM-боксы · 1672×941 (`?fixture=reference`, chromium 1243, --no-sandbox, wait 2500ms)

```text
group   x16   y214  w1630   (target 1630)   ✓
#left   x16   y214  w300                  ✓
#center x334  y214  w940                  ✓
.stage  x334        w940                  ✓
#right  x1290       w356                  ✓  (right edge 1646)
#sep-l  x316        w18                   ✓
#sep-r  x1274       w16                   ✓
gap left→center 18 · center→right 16      ✓
h-overflow: нет (docScrollW 1672 = innerW 1672)
```

Дыры 65px нет: stage == center == 940.

### DOM-боксы · 1920×941

```text
group   x16   y214  w1878
#left   x16   y214  w300    ✓
#center x334  y214  w1188   ✓ (забирает остаток)
.stage  x334        w1188   ✓ (stage w == center w)
#right  x1538       w356    ✓
#sep-l  x316  w18 · #sep-r  x1522 w16
h-overflow: нет (docScrollW 1920 = innerW 1920)
```

### Fixture-факты

```text
?fixture=reference (1672 и 1920):
  .report-card   1
  .report-row    4
  .agent-sub     «Свободен»
  .rail 2 · .splitter 2

production URL без query (1672):
  .report-card   0 (live, fixture выключен)
  .agent-sub     «003_Dock · live»
  pageerror: 0
```

Прогоны воспроизводимы (два подряд — те же числа).

## Screenshot

```text
team-m/zones/006/artifacts/reference-grid-1672x941.png   1672×941  171135 B
team-m/zones/006/artifacts/reference-grid-1920x941.png   1920×941  (дополнительно)
team-m/zones/006/artifacts/step2-grid-measure.json       (сырые замеры)
```

## Deviations — честно

1. **Console 404 в одном из прогонов 1672** — `Failed to load resource: 404` на
   `http://127.0.0.1:4097/event?directory=…` (SSE live-bridge к opencode serve).
   В других прогонах 4xx нет вообще. К grid отношения не имеет.
2. **Pre-existing css-warning** в build (`skeleton.css:36`) — до шага 2, вне разрешённых файлов.
3. **Дополнительно снят** `reference-grid-1920x941.png` и `step2-grid-measure.json` — сверх
   минимального требования, для сверки шага 3.
4. **Коммит не делал** (`git status` — 2 изменённых файла плюс незакоммиченная работа шага 1,
   всё в `pulse-harness/src`; ничего не staged).

## Следующий шаг

Шаг 3 — header / roadmap / right rail (по `PROPOSAL-PULSE-SKIN-2026-10-18.md`).

## 007 verification · pixel delta

Замер после grid (reference-grid-1672x941.png):

| Метрика | Step 1 fixture | Step 2 grid | Δ |
|---|---:|---:|---:|
| luma >24 | 8.99% | **8.96%** | −0.03 |
| SSIM | 0.6432 | **0.6451** | +0.0019 |
| MAE | 13.09 | **13.02** | −0.07 |

Почти не сдвинулось — это ожидаемо: grid убрал 65px-дыру и выровнял три колонки, но
header, roadmap, left-rail и right action-card всё ещё старой композиции. Основной diff
живёт там, а не в геометрии. Grid-задача закрыта по boxes (0px), не по проценту.

Следующий шаг — header/roadmap/right rail, а не погоня за pixel %.
