# MICRO-PACK · ORANGE USER LINE · fromNow tail (mic latency) · 2026-12-15

**Кому:** operator · **От:** 007 / Пич_о · **Основание:** OWNER «Go» (15:45) на фикс оранжевой user-линии;
диагноз 006/702_1 `OWNER-MIC-RUN` + 007 verify кода: `PitchCanvas.tsx:831-832` (`fromNow` строго `>= now`) отрезает
100% voice-кадров, т.к. mic-кадры приходят с задержкой (`deltaMs` 191.5–231.5 мс + publish 60 мс).
**Файл (ТОЛЬКО этот):** `/home/nikit/projects/beLive/src/components/pitchviz/PitchCanvas.tsx` (канон-дерево; не FROZEN;
не в 11 модулях Phase 3a). Другие файлы не трогать; git-коммиты/пуш не делать (007/007Git).
**Правка:**
- В `draw()` рядом с `fromNow` (около строк 828-832) заменить строгий фильтр на окно свежего хвоста:
```ts
  // OWNER 19:25 + mic-latency #1: mic-кадры приходят с задержкой latency (~0.19–0.23 c) + publish 60 мс,
  // поэтому «>= now» отрезал все voice-кадры. Показываем свежий хвост у плейхэда, историю не копим; split не режем.
  const VOICE_TAIL_SEC = 0.5
  const fromNow = <T extends { tContent: number }>(fr: T[]): T[] =>
    splitMode ? fr : fr.filter((f) => f.tContent / sr >= now - VOICE_TAIL_SEC)
```
- Больше НИЧЕГО не менять: `paintVoiceLayer`, `wideVoice`, `split`, другие вызовы `fromNow` — как есть (один `fromNow`
  используется для `voiced` и `wide` в `:1454-1455`). Комментарий над `fromNow` обновить (можно как в сниппете).
**Проверки (на канон-дереве):**
1. `npx tsc --noEmit` → exit 0.
2. `npx vitest run src/components/pitchviz/__tests__/canvas-reference-integration.test.tsx src/components/pitchviz/__tests__/canvas-split-temporal-safety.test.tsx src/components/pitchviz/__tests__/canvas-payload-clear.test.tsx` → все PASS (если какие-то пути/тесты не найдены — прогнать `npx vitest run src/components/pitchviz/__tests__` и зафиксировать числа).
3. `git diff -- src/components/pitchviz/PitchCanvas.tsx` → только эта правка; зафиксировать SHA файла и DIRTY (было 458, файл уже был M — счётчик не должен вырасти).
**Отчёт:** изменённые строки, SHA `PitchCanvas.tsx`, результаты tsc/vitest, DIRTY; ничего иного не тронуто.
