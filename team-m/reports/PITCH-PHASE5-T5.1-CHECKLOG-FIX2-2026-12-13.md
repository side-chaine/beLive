# PITCH · PHASE 5 · T5.1 CHECKLOG FIX2 · 2026-12-13

**Причина:** CEO `CONDITIONAL ACCEPT · FIX REQUIRED`: убрать render-time `keyRef`-мутацию, синхронизировать committed identity в `useLayoutEffect`, различать поколения загрузки при одинаковом `src` (A→B→A).
**Предыдущие CHECKLOG НЕ переписаны.**
**Режим:** узкий фикс; commit/push/deploy НЕ выполнялись.

## 1. Цепочка CHECKLOG

| файл | SHA-256 |
|---|---|
| `PITCH-PHASE5-T5.1-CHECKLOG-2026-12-13.md` (исходный) | `3a200c0bf6cfc8e7dda6754481e1d56896f4431c0e19c0668a27007aaac36bc9` |
| `PITCH-PHASE5-T5.1-CHECKLOG-FIX-2026-12-13.md` (первый фикс) | `7e7bcf852ebb32da6b319b28e5fcd9177bdc86e8b12170734f91adb7c72b0673` |
| `PITCH-PHASE5-T5.1-CHECKLOG-FIX2-2026-12-13.md` (этот) | — в отчёте 007 после записи |

## 2. Что исправлено

- Удалена render-time запись `keyRef.current = key`.
- Committed request identity синхронизируется в `useLayoutEffect([key])`:
```ts
  const requestIdRef = useRef(0)
  const committedRequestRef = useRef(0)
  const [entry, setEntry] = useState<{ requestId: number; key: string | null; payload: ... | null }>({ requestId: 0, key: null, payload: null })
  useLayoutEffect(() => {
    requestIdRef.current += 1
    committedRequestRef.current = requestIdRef.current
  }, [key])
```
- Payload привязан к source key **и** поколению загрузки:
```ts
  payload: entry.key === key && entry.requestId === committedRequestRef.current ? entry.payload : null
```
- Поздние ответы отсекаются epoch **и** requestId:
```ts
  if (epoch !== epochRef.current || requestId !== requestIdRef.current) return
```
- Адаптация, fixture semantics, Canvas API, Store/Provider/ClockMap не менялись.

## 3. Сценарии

| # | сценарий | статус |
|---|---|---|
| 1 | A загружен → B committed → старый A скрыт | **PASS** (тест `old payload is unavailable immediately after src change`) |
| 2 | A → B → A → старый A не появляется и не принимается | **PASS** (`old A does not reappear on A -> B -> A before the new A resolves`) |
| 3 | первый A завершился после второго A → отвергнут | **PASS** (`the first A cannot be accepted as the second A result`) |
| 4 | второй A завершился → принят | **PASS** (тот же тест, A2 принят) |
| 5 | B committed → старый A Promise до passive effect → отвергнут | **PASS** (`A then B: a late A answer is rejected`) |
| 6 | interrupted render B → committed A → ответ A принят | **NOT-VERIFIABLE unit-тестом**: RTL `act` даёт синхронные коммиты, отброшенную render-фазу детерминированно не воспроизвести. Свойство структурное: ref пишется только в `useLayoutEffect`, после commit (`RehearsalRail.tsx:179-182`). |

## 4. Файлы и blob SHA

| файл | blob |
|---|---|
| `src/components/RehearsalRail.tsx` | `9075033e25bd9564a8bf40183b95342f2f6953ce` |
| `src/components/pitchviz/__tests__/explicit-loader.test.tsx` | `79f45d97591c26f99484cfb43150a14639d622f0` |

## 5. Гейты (проверено 007)

| гейт | результат |
|---|---|
| `npx tsc --noEmit` | **exit 0** |
| `explicit-loader.test.tsx` | **8/8 passed** |
| broad (`pitchline`, `pitchviz`, `stores`, `pitch`, `r2`, `bench`) | **59 файлов / 443 теста passed** |

## 6. Protected zones

engine-v3 / hit-signal / card-params / config → **0 файлов**. Новый Store/Provider не создавался. T4.3/T5.2/T3.3/TB.1 не трогались.

## 7. HEAD / dirty

HEAD `d4b3ade`; `git status --porcelain` = **439**. Коммитов и push нет.

## 8. Runtime

**Runtime browser explicit path: NOT-RUN.**

## Одна строка

**T5.1 FIX2: ref-синхронизация только в useLayoutEffect, payload = key + committed requestId, поздний ответ отсечён epoch+requestId; tsc 0, focused 8/8, broad 59 файлов/443 теста, protected 0; interrupted-render NOT-VERIFIABLE unit, runtime NOT-RUN.**

— 007 / Пич_о, 2026-12-13
