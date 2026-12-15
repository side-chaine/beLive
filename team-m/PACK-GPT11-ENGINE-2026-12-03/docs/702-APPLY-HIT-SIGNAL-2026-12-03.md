# 702 · применение `hit-signal.ts` в `src/`

**Дата:** 03.12.2026 · **Основание:** GO 702, MICRO-PACK 007 `3847483b3db5b09a` (rev.2). В Downloads лежит та же копия, SHA совпал.
**Статус:** применено, без коммита.

---

## 1. Файлы

| файл | SHA (16) | статус |
|---|---|---|
| `src/sandbox702/pitch/hit-signal.ts` | `c7617ad77bad4eb1` | совпадает с pack |
| `src/sandbox702/pitch/__tests__/hit-signal.test.ts` | `f69bfecef267f6df` | изменён на две сигнатуры `map` |

Модуль не менялся. Тест: `tsc` на реальном репо поймал `TS6133` — неиспользуемый `s` в двух `map` на строках 80/82. Исправлено только `(s) =>` на `() =>`; тело теста не тронуто. Pack-копия теста обновлена до того же SHA. Канон MICRO-PACK — 007 `3847483b3db5b09a`; в Downloads лежит он же, SHA совпал.

---

## 2. Проверки

### tsc

Первый прогон:

```
src/sandbox702/pitch/__tests__/hit-signal.test.ts(80,48): error TS6133: 's' is declared but its value is never read.
src/sandbox702/pitch/__tests__/hit-signal.test.ts(82,49): error TS6133: 's' is declared but its value is never read.
```

После минимальной правки:

```
npx tsc --noEmit -p tsconfig.json
exit 0
```

### vitest

```
npx vitest run src/sandbox702/pitch/__tests__/hit-signal.test.ts
Test Files  1 passed (1)
Tests       15 passed (15)
```

В stderr — известный шум `vite-tsconfig-paths` про `seo/tsconfig.json` и `astro/tsconfigs/strict`; к тесту не относится, exit 0.

### grep старых констант

```
grep -rn "27\.3\|22\.70\|THETA_GAP_CORPUS_V1" src/sandbox702/pitch
чисто
```

### git

```
?? src/sandbox702/pitch/hit-signal.ts
?? src/sandbox702/pitch/__tests__/hit-signal.test.ts
```

В `src/sandbox702/pitch` уже был грязный статус до этой правки (R1-файлы и другие untracked). Наши изменения — только два `??` выше. Коммита нет.

---

## 3. Что это значит

- R2-модуль лежит в `src/` в том виде, в котором прошёл 0/9191 и 15/15.
- `ZONE_IN_CENTS` уже подставляется дефолтом `hitParamsFrom`; явная передача остаётся предпочтительной.
- `no-pitch` / `no-target` недостижимы из `hitTrack` намеренно: `absent()` → `gap`. Не чинить.
- Потребителей в UI/бриджах пока нет — это отдельная задача.

---

## 4. Дальше

1. Пич_о собирает `judged_layerOn` (дамп `off + sublift(θ=0.02)`) и `voiced`.
2. После двух знаменателей — R3-пакет Гвен: карточка, пять параметров, три линейки.
3. Коммит/пуш — только по отдельному GO Никиты.

---

## 5. Текст для чата Пич_о

> Применил. Модуль `c7617ad77bad4eb1` без изменений. Тест пришлось поправить на две сигнатуры `map`: `tsc` на реальном репо дал TS6133 на строках 80/82, после правки exit 0. Тест 15/15. Grep старых констант — чисто. В git только два `??` файла, коммита нет. Pack-копию теста обновил: SHA `f69bfecef267f6df`. Канон MICRO-PACK — твой `3847483b3db5b09a`; в Downloads он же, SHA совпал. Дальше собирай `judged_layerOn` и `voiced`.
