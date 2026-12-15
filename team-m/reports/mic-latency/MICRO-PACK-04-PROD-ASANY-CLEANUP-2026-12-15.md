# MICRO-PACK · PROD PR #105 · AS-ANY CLEANUP (tests) · 2026-12-15

**Кому:** operator · **От:** 007 · **Где:** worktree `/home/nikit/projects/beLive-mic-latency-prod` (ветка `fix/mic-latency-prod-2026-12-15`, НЕ канон!).
**Причина:** PR Gate / As-any ratchet красный: `node scripts/verify-asany.mjs` → 656/651 (+5 строк с ` as any` в новом тесте).
**Файл (ТОЛЬКО этот):** `/home/nikit/projects/beLive-mic-latency-prod/src/audio/engine-v3/monitor/__tests__/MonitorAwaken.test.ts`
**Не трогать** другие файлы, canon; коммиты/пуш не делать (007 сам).
**Правки (убрать новые `as any` без потери смысла тестов):**
- N-1: вместо `(router as any)._micDelay...` / `_micCompensationMs` / `_mainDelay` завести локальный тип и один каст
  `const ri = router as unknown as { _micDelay: { delayTime: { value: number } }; _micCompensationMs: number; _mainDelay: { delayTime: { value: number } } }`
  и использовать `ri._micDelay`, `ri._micCompensationMs`, `ri._mainDelay` (строки 149-157).
- N-3: `(dm as any).onLocalRouteChange?.(true/false)` → `dm.onLocalRouteChange?.(true)` / `dm.onLocalRouteChange?.(false)` (поле публичное optional; каст не нужен) — строки 174, 176.
- Убедиться, что в файле больше нет подстроки ` as any` (grep).
**Проверки:** `cd /home/nikit/projects/beLive-mic-latency-prod && node scripts/verify-asany.mjs` → ≤651; `node scripts/verify-lint-baseline.mjs` → exit 0; `npx tsc --noEmit` → exit 0; `npx vitest run src/audio/engine-v3/monitor/__tests__/MonitorAwaken.test.ts` → 13/13.
**Отчёт:** строки, `verify-asany` число, lint/tsc/vitest, SHA файла.
