# PITCH · PHASE 5 · T5.1 CHECKLOG FIX · 2026-12-13

**Причина:** CEO verdict `T5.1 REJECT` (одна корректировка): гарантия немедленной инвалидации payload не доказана, т.к. очистка шла в passive `useEffect`, а epoch инкрементился в эффекте.
**Исходный CHECKLOG НЕ переписан.**
**Режим:** узкий фикс T5.1; commit/push/deploy НЕ выполнялись.

## 1. Исходный CHECKLOG

`team-m/reports/PITCH-PHASE5-T5.1-CHECKLOG-2026-12-13.md`
SHA-256 `3a200c0bf6cfc8e7dda6754481e1d56896f4431c0e19c0668a27007aaac36bc9` (не изменён).

## 2. Этот FIX

`team-m/reports/PITCH-PHASE5-T5.1-CHECKLOG-FIX-2026-12-13.md`
SHA-256 — в отчёте 007 после записи.

## 3. Что исправлено

`useExplicitPayload` привязывает payload к identity `src` и проверяет это В РЕНДЕРЕ:
```ts
const key = src ?? (fixFlag ? '__fixture__' : null)
const keyRef = useRef<string | null>(key)
keyRef.current = key                  // синхронно с render, до passive effect
const [entry, setEntry] = useState<{ key: string | null; payload: ... | null }>({ key: null, payload: null })
...
if (epoch !== epochRef.current || key !== keyRef.current) return   // поздний ответ отсечён дважды
...
return { payload: entry.key === key ? entry.payload : null, load } // старый payload недоступен сразу
```
- При смене `src` потребитель получает `null` на промежуточном render, до эффекта.
- При `src=null` — `null` немедленно на render.
- `loadEpoch` и защита от поздних ответов сохранены; адаптация, fixture и границы владения не менялись.
- Косметика: `PitchCanvas.tsx:3` комментарий про `fetch(src)` обновлён.

## 4. Тесты (`explicit-loader.test.tsx`, 6/6)

```text
A then B: a late A answer is rejected
B is accepted
src=null clears immediately
old payload is unavailable immediately after src change      ← новое
src=null hides the payload at render level                    ← новое
A -> B -> A: the first A answer cannot override the second A  ← новое
```

## 5. Файлы и blob SHA

| файл | blob |
|---|---|
| `src/components/RehearsalRail.tsx` | `99baf6c273609acdf20b9de082d25e683f96a1ad` |
| `src/components/pitchviz/PitchCanvas.tsx` | `92894c01a10c43c8780c51c91e4bf842dc3b79dd` |
| `src/components/pitchviz/__tests__/explicit-loader.test.tsx` | `6172361b06db6457283366f233b7a2ae48407685` |

## 6. Гейты (проверено 007)

| гейт | результат |
|---|---|
| `npx tsc --noEmit` | **exit 0**, 0 ошибок |
| `explicit-loader.test.tsx` | **6/6 passed** |
| broad (`pitchline`, `pitchviz`, `stores`, `pitch`, `r2`, `bench`) | **59 файлов / 441 тест passed** |

## 7. Protected zones

engine-v3 / hit-signal / card-params / config → **0 файлов**. Новый Store/Provider не создавался. T4.3/T5.2/T3.3/TB.1 не трогались.

## 8. HEAD и dirty delta

HEAD `d4b3ade`; `git status --porcelain` = **439** (новых файлов нет: правки в уже грязных/untracked файлах). Коммитов и push нет.

## 9. Runtime

**Runtime browser explicit path: NOT-RUN** (gate B · proof TEST_REQUIRED).

## Одна строка

**T5.1 FIX: payload привязан к src-identity в рендере, keyRef синхронен, поздний ответ отсечён epoch+key; tsc 0, explicit-loader 6/6, broad 59 файлов/441 тест, protected 0, runtime NOT-RUN.**

— 007 / Пич_о, 2026-12-13
