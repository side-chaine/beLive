# PITCH · PHASE 2 CHECKLOG FIX / ADDENDUM · 2026-12-13

**Причина:** независимый review 702_1: `PHASE 2 CONDITIONAL REJECT · 1 BLOCKER` (T2.4).
**Исходный CHECKLOG НЕ переписан.**
**Режим:** узкий T2.4 fix; commit/push НЕ выполнялись. Phase 3 BLOCKED.

## 1. Исходный CHECKLOG

`team-m/reports/PITCH-PHASE2-CHECKLOG-2026-12-13.md`
SHA-256 `8c68b8466fefbccb4e063f11079a93f2fbfd0687fcc96db89dc327e5705a7607` (не изменён).

## 2. Этот addendum

`team-m/reports/PITCH-PHASE2-CHECKLOG-FIX-2026-12-13.md`
SHA-256 — в отчёте 007 после записи.

## 3. Блокер и корень

Resolver считал readiness по `live.ref / live.voice`, а Canvas рисует `live.presentation.ref / voice`.
Blind-only сценарий: legacy ref = blind-кадры, presentation.voice = перенесённые кадры, presentation.ref = [].
Результат: `referenceReady=true`, `voiceReady=false` → `reference-only` → presentation voice не рисуется.
Нарушение: blind microphone is Voice, never Reference; Voice не должен исчезать без Reference.

## 4. Правка

`src/components/RehearsalRail.tsx` — новая экспортируемая чистая функция:

```ts
/** T2.4 fix: readiness считается по тем же слоям, что рисует Canvas.
 *  presentation, если существует, — единственный источник истины (даже пустой). */
export function presentationFromData(input: {
  live: PresentationLayers | null
  f1Reference: F1ReferenceInput | null
  f1Error: string | null
  temporalCompatibility: TemporalCompatibility
}): PresentationMode {
  const pRef = input.live?.presentation?.ref ?? input.live?.ref ?? []
  const pVoice = input.live?.presentation?.voice ?? input.live?.voice ?? []
  return resolvePresentation({
    referenceReady: input.f1Reference !== null || pRef.length > 0,
    referenceFailed: !!input.f1Error && input.f1Reference === null,
    voiceReady: pVoice.length > 0,
    voiceFailed: false,
    temporalCompatibility: input.temporalCompatibility,
  })
}
```

Fallback на legacy разрешён только при полном отсутствии `presentation` (оператор `??` после optional chain: существующий пустой массив не даёт fallback).
В компоненте: `const presentationMode = presentationFromData({ live, f1Reference, f1Error, temporalCompatibility })`.

## 5. Новые тесты (`presentation-resolver.test.ts`, +4)

1. `blind-only presentation is voice-only, never reference-only` → **voice-only**.
2. `falls back to legacy layers only when presentation is absent` → **reference-only**.
3. `an existing but empty presentation cannot resurrect legacy blind frames` → **empty**.
4. `reference-only and reference+voice do not regress` → **reference-only / split**.

## 6. Файлы и blob SHA

| файл | blob |
|---|---|
| `src/components/RehearsalRail.tsx` | `4a735c9a2f5a0e19e97757c3cffb07d8b1a88e5c` |
| `src/components/pitchviz/__tests__/presentation-resolver.test.ts` | `9272412cce30d8cb0a949eb02e6f37edf06cc783` |

## 7. Гейты (проверено 007)

| гейт | результат |
|---|---|
| `npx tsc --noEmit` | **exit 0**, 0 ошибок |
| `npx vitest run .../presentation-resolver.test.ts` | **16/16 passed** (12 прежних + 4 новых) |
| broad (`pitchline`, `pitchviz`, `stores`, `pitch`, `r2`, `bench`) | **55 файлов / 408 тестов passed** |

## 8. Protected zones

`engine-v3 / hit-signal / card-params / config / pitch-алгоритмы` — не тронуты. Новый Store/Provider не создавался. Painter и `toPresentation` не переписывались.

## 9. Нет коммитов/пуша

HEAD остаётся `d4b3adedc2eda7b45dfa298a3c82829bd17fc483`; push не выполнялся.

## Одна строка

**T2.4 blocker исправлен: resolver читает presentation-слои (legacy только при их отсутствии), blind-only → voice-only; tsc 0, presentation 16/16, broad 55 файлов/408 тестов.**

— 007 / Пич_о, 2026-12-13
