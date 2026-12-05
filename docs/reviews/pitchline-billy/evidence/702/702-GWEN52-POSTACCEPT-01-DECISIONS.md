# Последние решения и байт-якоря · 24.11.2026

## R43 / P0-1

```text
FIX-v2 FINAL ACCEPT
  Center MD   a362ef96f8f28cbd511ee79c6ad0e8b4b192e46b54e5d186f5e933c837626d29
  Center ZIP  5d60dbfe884eb5197c1511498c4a0697c31c89795323693646704b4c789f8a26
  OK 48 · FAIL 0 · WARN 0
  код-круг ЗАКРЫТ · 11 SHA двойной снапшот · REGATE (2) исполнено

P0-1 DECISION VERDICT
  MD   34f530c42a5614dacec806c4b295c3c99933326f8ce72641cc44fff8bb0e84f1
  ZIP  61298d0e5628e2d431ec102a859c84493ede8bf76f14de0726cac39c63c51595
  OK 52 · FAIL 0
  Q1 = [A] ACCEPT 48 kHz append-only erratum

Erratum 702
  702-R43-P0-1-48K-ERRATUM-2026-11-24.md
  be8c923fabe80e23a7d7242e32d55a9179a5d0adb11c629e52575438aa5d679c
```

## Арифметика 48 kHz (принята Центром)

```text
9191 × 0.021333 ≈ 196.075 с
8444 × 0.023220 ≈ 196.069 с
9191/8444 = 48000/44100   (Δ 3×10⁻⁵)
octFixes = 152 = канон BTH, кросс-rate инвариант
живой rawHopSec 0.048 = брак; ожидание ≈0.021333
```

BTH = **Linkin Park «Breaking the Habit»**, не Bring To Halcyon.
Происхождение: `upcoming-notes.ts:607` — `OfflineAudioContext(..., opts.sampleRate ?? 48000)`.

## Заморозка 11 SHA

```text
215df7f1  PitchCanvas.tsx
a66f1dd7  a8-interpolate.ts
c2d94f19  a8-interpolate.test.ts
82e4a2ba  a8-raw-source.ts
882b0b28  a8-smoothing.ts
8bbac0fa  value-witness.ts      ← ваш контракт
e2d8d694  oct-event-ledger.ts   ← ваш контракт
95907546  uncertainty-lod.ts    ← ваш контракт
f6a9d4f7  r43-patterns.test.ts
8275a087  r43-diagnostics.ts
23c08e98  upcoming-notes.ts
```

Любая правка этих файлов = новый кодовый круг + vitest-full + re-gate.

## Что уже принято и что осталось открытым

```text
ПРИНЯТО
  FIX-v2 B1–B7 · re-gate · W1/W2/W3 · final acceptance
  OCT SH1 (shortRun=5, потолок 6) как диагностика, не как чистильщик
  LIVE-TAP vs OFFLINE-STAB: offline midi*100 квантован
  C4: DASHED/GAP — правда о данных; лечится CENTS-UPGRADE, не рендером
  a8interp — render-only opt-in, дефолт 0 до A/B Никиты

ОТКРЫТО (не блокирует штамп)
  N0.2 · split solid/dashed в SoloExpectation
  N1   · frozen baseline слепнет после смены регистра
  N2   · RETURN-GUARD глотает глитч обратно на старый уровень
  N3   · tolCents=25 не подтверждён продуктовым прогоном
  B7   · полный mutation re-run 18 ещё не сделан
  P0-1 · полный JSON + JPEG ещё не сняты
```

## Маршрут после штампа (Center Q4)

```text
FIX-v3          одним кругом, отдельный GO
SOLO и онсеты   двумя независимыми кругами, не вместе
dock A/B        только с замеренным приростом
Sonnet          recheck/mutation параллельно, в трейс до новой темы
```

## Старые якоря, которые больше не переоткрываем

```text
Center re-gate `00231d32…` + ERRATUM-1 `b7077ec3…`
FIX-v2 original Gwen test `7459ac3c…` (29378 B)
merged test `f6a9d4f7…` (5 hunks стыка 702)
verify package `82a6e19e…`
Sonnet recheck `1cbc71fa…`, verdict 702 `3cb03965…`
Sonnet handoff `aba9293b…`
roadmap `25abc04b…`
```
