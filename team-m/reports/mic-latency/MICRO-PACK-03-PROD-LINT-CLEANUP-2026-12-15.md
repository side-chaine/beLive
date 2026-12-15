# MICRO-PACK · PROD PR #105 · LINT CLEANUP (new warnings in DeviceManager) · 2026-12-15

**Кому:** operator · **От:** 007 · **Где:** worktree `/home/nikit/projects/beLive-mic-latency-prod` (ветка `fix/mic-latency-prod-2026-12-15`, НЕ канон!).
**Причина:** PR Gate / Lint (ratchet, baseline) красный: `DeviceManager.ts` warning count 7 → 14 (7 новых из наших строк).
**Файл (ТОЛЬКО этот):** `/home/nikit/projects/beLive-mic-latency-prod/src/audio/engine-v3/monitor/DeviceManager.ts`
**Не трогать** другие файлы; каноническое дерево `/home/nikit/projects/beLive` не трогать; коммиты/пуш не делать (007 сам).
**Задача:** убрать 7 НОВЫХ eslint-warnings (no-empty / curly) в НАШИХ новых строках, не меняя поведения:
- `catch {}` в новых `try` (localStorage.getItem/removeItem) → непустой блок с `console.warn(...)` в стиле файла (как существующие catch), либо комментарий+braces — но лучше `console.warn`.
- Новые однострочные `if (...) ...` (в наших новых ветках) → добавить `{}`.
- НЕ трогать существующие 7 warnings исходного файла (строки не наших изменений): они в `scripts/lint-baseline.json` разрешены.
После правки: `cd /home/nikit/projects/beLive-mic-latency-prod && node scripts/verify-lint-baseline.mjs` → должно быть exit 0 (✓ lint-baseline ...); `npx tsc --noEmit` → exit 0; `npx vitest run src/audio/engine-v3/monitor/__tests__/MonitorAwaken.test.ts` → 13/13 PASS.
Проверка: `npx eslint src/audio/engine-v3/monitor/DeviceManager.ts` (warnings ≤7, совпадают с baseline).
Отчёт: изменённые строки, warnings count до/после, tsc/vitest, SHA файла.
