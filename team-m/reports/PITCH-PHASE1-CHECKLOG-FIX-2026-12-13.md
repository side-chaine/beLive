# PITCH · PHASE 1 CHECKLOG FIX / ADDENDUM · 2026-12-13

**Причина:** независимый review 702_1 дал `PHASE 1 CONDITIONAL REJECT · 2 BLOCKERS`.
**Исходный CHECKLOG НЕ переписывался** (правило: не переписывать историю задним числом).
**Режим:** только фиксы B1/B2 в рамках Phase 1; commit/push НЕ выполнялись.
**HEAD:** `d4b3adedc2eda7b45dfa298a3c82829bd17fc483` (коммитов с Phase 1 нет).

## 1. Исходный CHECKLOG

`team-m/reports/PITCH-PHASE1-CHECKLOG-2026-12-13.md`
SHA-256 `33dc414d9790107df24e0957cfc38f7e6f66a2619b5949d184fe3214bb84de97` (не изменён).

## 2. Этот addendum

`team-m/reports/PITCH-PHASE1-CHECKLOG-FIX-2026-12-13.md`
SHA-256 — в отчёте 007 после записи (файл не может содержать собственный SHA).

## 3. B1 · T1.2 generation retention (REJECT → фикс)

Правило CEO: состояние с `vocalsUrl=null` не превращается в полное отсутствие generation; selector возвращает null только на чтении.

```diff
--- a/src/components/RehearsalRail.tsx
+++ b/src/components/RehearsalRail.tsx
@@ useActiveVocalsUrl · accept
-    if (typeof next.vocalsUrl !== 'string' || next.vocalsUrl.length === 0) return null
+    if (typeof next.vocalsUrl !== 'string' || next.vocalsUrl.length === 0) return next
```
Селектор в конце функции не менялся.

Новые тесты (`rehearsal-rail-f1-lifecycle.test.tsx`):
1. gen=2 null → gen=1 blob:A → **null**
2. gen=2 null → gen=2 blob:A → **blob:A**
3. gen=3 blob:A → gen=2 null → **blob:A**
4. gen=3 blob:A → gen=3 null → **null**

## 4. B2 · T1.4 voice-only publication (REJECT → фикс)

Выбран вариант 1 CEO: разрешить существующему `validatePublish` Reference-only / Voice-only / обе.

```diff
--- a/src/sandbox702/pitch/pitchviz.ts
+++ b/src/sandbox702/pitch/pitchviz.ts
@@ validatePublish
-  if (input.ref.length === 0) {errs.push('ref пуст: полотно останется мёртвым');}
+  // T1.4 (CEO): Reference-only, Voice-only и обе дорожки разрешены.
+  // Пустая публикация обеих дорожек = явная очистка состояния (см. тест стора).
```

Семантика: `publish({ref:[], voice:[...]})` принимается; `publish({ref:[], voice:[]})` = явная очистка обеих дорожек; `publishRef([])` = очистка Reference без изменения Voice.

Следствие для существующего теста: `R-2b` проверял удалённый отказ. Обновлён:
```diff
-  it('R-2b: publishRef([]) с ВАЛИДНОЙ meta даёт «ref пуст» и не убивает bridge state', ...)
-    expect(errs).toContain('ref пуст: полотно останется мёртвым');
+  it('R-2b: publishRef([]) с ВАЛИДНОЙ meta очищает ref и не убивает bridge state', ...)
+    expect(errs).toEqual([]);
+    expect(usePitchVizStore.getState().ref).toEqual([]);
     expect(usePitchVizStore.getState().bridge?.status).toBe('mic-only');
```

Новые store-тесты (`src/stores/__tests__/pitchViz.store.test.ts`):
- `voice-only publication is accepted`;
- `empty publication of both tracks is an explicit clear`;
- плюс прежние: один listener-call на ref+voice, `publishVoice([])` чистит, `sourceInstance` переживает публикацию.

## 5. Файлы и blob SHA (after fixes)

| файл | blob |
|---|---|
| `src/components/RehearsalRail.tsx` | `a0e6d73131d6cb9d2500be122c91c0920357a304` |
| `src/sandbox702/pitchline/f1-precompute.service.ts` | `b1a51eeb395deb8b77fbc23ba053ea00a858d694` |
| `src/sandbox702/pitchline/__tests__/f1-precompute.service.test.ts` | `38354817e67b8694905234de9b9131949af2a1ab` |
| `src/components/pitchviz/__tests__/rehearsal-rail-f1-lifecycle.test.tsx` | `46f38c0f85e5e95a2ba3b0dc4327a86646c4dec4` |
| `src/components/pitchviz/contract.ts` | `b864f3d7fbfb8cbe419f8010c48cfffcc01964b3` |
| `src/sandbox702/PitchVizBridge.tsx` | `232b3248dbad256cd758b3960a1eeb97c0c80a8c` |
| `src/stores/__tests__/pitchViz.store.test.ts` (new) | `7a7c10aebc9a379c962ba074561503cb8e176a90` |
| `src/sandbox702/pitch/pitchviz.ts` | `a98f8b327fd06ad182f94f6965417864a82dd006` |
| `src/sandbox702/pitch/__tests__/pitchviz.test.ts` | `2a2fd5a9994bdd51727ba943a23c3eb4bb6bd6a7` |

`pitchViz.store.ts` по-прежнему не изменён.

## 6. Focused tests

`npx vitest run src/stores/__tests__/pitchViz.store.test.ts src/components/pitchviz/__tests__/rehearsal-rail-f1-lifecycle.test.tsx`
→ **2 файла / 19 тестов passed**.

## 7. Store tests

В составе focused: `pitchViz.store.test.ts` — **5/5 passed**
(one-update, clear, sourceInstance, voice-only, empty-clear).

## 8. Broad gate

`npx vitest run src/sandbox702/pitchline/__tests__ src/components/pitchviz/__tests__ src/stores/__tests__ src/sandbox702/pitch/__tests__ src/sandbox702/__tests__/r2.test.ts src/sandbox702/__tests__/pitch-p1-bench.test.ts`
→ **52 файла / 384 теста passed** · `npx tsc --noEmit` → exit 0.

## 9. Protected zones

`git status --porcelain -- src/audio/engine-v3 src/sandbox702/pitch/hit-signal.ts src/sandbox702/pitch/card-params.ts src/sandbox702/pitch/config.ts` → **пусто (0 файлов)**.

## 10. Нет коммитов/пуша

`git log --oneline -1` → `d4b3ade pitch: publish current engine snapshot for CEO review`. Новых коммитов нет; push не выполнялся.

## Одна строка

**B1/B2 исправлены: generation сохраняется при null, Voice-only публикуется атомарно; tsc 0, focused 19/19, broad 52 файла/384 теста, protected 0, коммитов нет.**

— 007 / Пич_о, 2026-12-13
