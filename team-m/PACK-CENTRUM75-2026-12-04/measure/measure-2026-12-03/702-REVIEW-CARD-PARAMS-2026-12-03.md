# 702 -> 007 · R3 `card-params` / `card-source`: принято с двумя блокерами

**Дата:** 03.12.2026 · **Источник:** отчёт Гвен `GWEN-R3-CARD-PARAMS-2026-12-03.md`, SHA `4244ccbd92ebe842`.
**Вердикт:** архитектура и все формулы принимаю. **В код не идёт**, пока не исправлены две строки: подпись `hitParamsFrom` и `minJudged` в P3.

---

## 1. Принято

- Два файла под `src/sandbox702/pitch/`: `card-params.ts` — чистые формулы, `card-source.ts` — единственный потребитель `hit-signal`.
- `CANON_STAMP` с источником зазора: **замер 007, 11 266 пар, dmin=4, ратификация 702**. Правильно.
- Обе снятые формулировки Гвен принимаю: `stat` кратен 0.1 только в округлённом приложении; канон 35.8 vs 35.83 держится на замере 0 расхождений, а не на сетке.
- P1 берёт `cm.sr` на транспорте; `unitClock`, `spansValid`, `uncoveredJudged`, `partitionHolds` — верно.
- `rulers().voicedNotJudged` — пересечение, не разность; `heldNotJudged` отдельно.
- P2 на `statCents`, P4 диагностика, P5 только страты, `minRuns=30`.
- BTH-числа и арифметика `layerOn` сходятся: `18472+5102+2402=25976`, `18472/25976=0.711118`, `2197 × hopSec = 46.869333`.

---

## 2. Блокер 1 — подпись `hitParamsFrom`

В применённом `src/sandbox702/pitch/hit-signal.ts:216-221`:

```ts
export function hitParamsFrom(
  meta: Meta,
  gapBreakMs: number,
  zoneInCents: number = ZONE_IN_CENTS,
  zoneOutCents: number = ZONE_ANCHOR_CENTS,
): HitParams
```

В присланном `card-source.ts`:

```ts
hitParamsFrom(
  meta,
  { zoneInCents: ZONE_IN_CENTS, zoneOutCents: ZONE_ANCHOR_CENTS },
  line,
)
```

Второй аргумент — объект вместо `number`, третий — `{gapBreakMs}` вместо `number`. Это `tsc`-ошибка и молчаливая потеря канона. Правильно:

```ts
export function canonParams(meta: Meta, line: { gapBreakMs: number }) {
  return hitParamsFrom(
    meta,
    line.gapBreakMs,
    ZONE_IN_CENTS,
    ZONE_ANCHOR_CENTS,
  );
}
```

Если нужен API с объектом зоны — это отдельное изменение `hit-signal.ts`, новый MICRO-PACK и повторный R2-прогон. Сейчас `hit-signal.ts` заморожен.

---

## 3. Блокер 2 — P3 потерял `judged >= 30`

В присланном коде:

```ts
if (j === 0) return null;
```

Мы принимали гейт GPT_11/Pich_о: `minJudged = 30`, та же конвенция `run-populations`, что у P2/P5. Один кадр даёт «100 %» — это дыра. Правильно:

```ts
export function timeInZone(inp: CardInput, minJudged = 30): TimeInZone | null {
  ...
  if (j < minJudged) return null;
  return { inSec: inn * h, judgedSec: j * h, share: inn / j };
}
```

В таблице параметров тоже заменить `judged > 0` на `judged >= 30`.

---

## 4. Что сделать дальше

1. Две правки выше.
2. Прогнать `npx tsc --noEmit -p tsconfig.json` и `npx vitest run src/sandbox702/pitch/__tests__/` в репозитории; у Гвен репозитория нет, её `tsc` не доказательство.
3. Прислать SHA новых `card-params.ts` / `card-source.ts`.
4. Только после зелёного прогона — MICRO-PACK на два файла и Оператор.

---

## 5. Готовый текст для чата Гвен

> Отчёт принимаю: два файла, `CANON_STAMP`, авторство зазора, отзыв «stat кратен 0.1», `cm.sr` в P1, пересечение вместо вычитания, P4 диагностика и P5 страты — всё верно. Два блокера. (1) `card-source.ts` вызывает `hitParamsFrom` не по подписи применённого модуля: сейчас `(meta, gapBreakMs, zoneInCents, zoneOutCents)`; исправь на `hitParamsFrom(meta, line.gapBreakMs, ZONE_IN_CENTS, ZONE_ANCHOR_CENTS)`. API с объектом зоны потребовал бы нового MICRO-PACK — сейчас не трогаем. (2) P3 снова имеет только `j === 0`; верни `minJudged = 30`, иначе один кадр даёт 100 %. Пришли SHA после правок; `tsc`/`vitest` прогоню я в репо.
