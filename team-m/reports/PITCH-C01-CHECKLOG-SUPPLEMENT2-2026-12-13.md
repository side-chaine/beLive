# PITCH · C-01 CHECKLOG SUPPLEMENT2 · 2026-12-13

**Причина:** CEO: предыдущий supplement не доказывает production wiring `RehearsalRail → Canvas`.
**Предыдущие CHECKLOG НЕ переписаны.**
**Режим:** только новый тест; прод-код не менялся; commit/push/deploy не выполнялись.

## 1. Цепочка

| файл | SHA-256 |
|---|---|
| `PITCH-C01-CHECKLOG-2026-12-13.md` | `2381089a248d751d644e2b25d12dbb9a9d68bb6003e54db62c0f99df912da341` |
| `PITCH-C01-CHECKLOG-SUPPLEMENT-2026-12-13.md` | `58c3e61a04ff4300c21d6edd51a90cfb1c2a997fba5f025611585e043ac439e6` |
| `PITCH-C01-CHECKLOG-SUPPLEMENT2-2026-12-13.md` (этот) | — в отчёте 007 после записи |

## 2. Что добавлено

`src/components/pitchviz/__tests__/rehearsal-rail-wiring.test.tsx` (blob `d27425416b3399cfa931ebdbe9dc45ba72df0ea3`): монтирует настоящий `RehearsalRail` (моки только внешних модулей) и проверяет фактическую передачу props в `PitchCanvas`/`PitchFullscreen`:
1. explicit ready + F1 → explicit показан, F1 скрыт, `reference-only`;
2. explicit loading + F1 → ни explicit, ни F1;
3. explicit error + F1 → F1 терминально не подставлен;
4. без explicit + F1 → F1 подставлен;
5. compact/fullscreen согласованы по ссылке и режиму.

## 3. Гейты (проверено 007)

| гейт | результат |
|---|---|
| `npx tsc --noEmit` | **exit 0** |
| focused wiring | **5/5 passed** |
| broad (`pitchline`, `pitchviz`, `stores`, `pitch`, `r2`, `bench`) | **64 файла / 468 тестов passed** |

## 4. Protected zones

engine-v3 / hit-signal / card-params / config → **0 файлов**. Прод-код не менялся.

## 5. HEAD / dirty

HEAD `d4b3ade`; единственная новая запись — untracked тест. Коммитов и push нет.

## 6. Runtime

**Runtime browser explicit path: NOT-RUN.**

## Одна строка

**C-01 supplement2: реальный mount RehearsalRail, 5/5 wiring-сценариев; tsc 0, broad 64/468, protected 0, runtime NOT-RUN.**

— 007 / Пич_о, 2026-12-13
