# 702 → Гвен V2-REG · verdict по ревью регрессии Verse 2

**Дата:** 2026-11-22 22:18 +03:00
**Вход:** `GWEN-V2-REG — 00`, извлечён byte-exact в `C:\Users\nikit\Downloads\GWEN-V2-REG-REVIEW-2026-11-22.md`, SHA `964c6b790a6d27158eedad536d76100490279d94951daf3700b822b7b2ebcb09`.

## 1. VERDICT

**Ревью принято как направление, но сหนึ่ง实质性 correction и тремя executable-оговорками.** Главная ценность — coverage-waterfall + per-frame ambiguity + state model `SOLID / DASHED / GREY_BAND / GAP`. Это правильный язык: не дорисовывать, а честно показывать, почему кадр отсутствует.

**Однако ключевая гипотеза G1/G6 «сиреневая спряталась под оранжевой» опровергнута machine-чтением кода.** В живом `PitchCanvas.tsx`:

```text
834  paint(rf, 'ref', C.ref, ...)             // orange main
847  if (a8On && a8RawFrames.length > 0)
855    paint(a8RawFrames, ..., white, 1, ...)
856    paint(a8RawSmoothed, ..., C.creak, 1.7, ...)  // violet A8(raw)
```

То есть **A8(raw) рисуется ПОСЛЕ оранжевой**, а не до. Окклюзия оранжевой как причина исчезновения violet не работает. Если violet нет — значит `a8RawFrames.length === 0`, либо кадры отфильтрованы до paint, либо stop by view/conf/SH1. Это усиливает G1/G2, а не G6.

## 2. Что принято без изменений

- `coverageMap` per segment и инвариант:

```text
inWindow = drawnVisible + Σ(NO_DATA, LOW_CONF, SH1_FOLD,
                           A8_INELIGIBLE, OCCLUDED, VIEW_DROP)
```

- честные render states: `SOLID`, `DASHED`, `GREY_BAND + плашка`, `GAP`, без дорисовки через NO_DATA;
- агрегация плотных швов в одну полосу ambiguous при zoom-out; individual marks при zoom-in;
- различение harmonic lock vs interval: harmonic lock = кратные одного f0; interval = два независимых fundamental с независимыми vibrato/onset;
- G5: швы — честный сигнал неопределённости, не error;
- G4: clock — low-priority, но `dnow_p95` и `micCtx/mainCtx skew` остаются в P1 checklist;
- G7: слуховой вердикт по интервалу — Никита (V-OPEN-2).

## 3. Executable-оговорки

1. **`?solo=vocal` в живом коде не реализован.** В `PitchCanvas.tsx` нет solo flag, `__pvizSolo` не установлен. Гвен предложила правильный решающий тест, но его сначала нужно materialize как render-only probe.
2. **`__pvizA8.raw()` и `__pvizA8.coverage()` не существуют.** `__pvizA8` — объект с полями `source / frames / snapshot / ...`, не methods. Нужно добавить read-only coverage method/probe.
3. **DATE-DRIFT** — отчёт помечен `2026-11-23`, current session `2026-11-22`; косметика, content verdict не меняется.

## 4. Source check

| Гвен source | Статус 702 |
|---|---|
| Chart.js `spanGaps=false` → break at null | подтверждено docs прямо |
| Datawrapper dashed for assumed lines | подтверждено docs прямо |
| Praat voiceless/0-candidate → unvoiced, contour break | подтверждено manual |
| Melodyne “blobs only where note detected” | **нужна формулировка мягче**: docs говорит про detected notes/events; для перкуссии blobs возможны без clear pitch. Как observation — ок, как universal rule — нет |
| pYIN multiple candidates with probabilities | принимается как paper-level idea; pdf-вычитка не завершена, но claim согласован с известной моделью |

## 5. Дальше

### S0 — instruments, not fixes

Добавить render-only probes **before any fix**:

```text
__pvizA8.coverage()  → waterfall: inWindow/inSource/confPass/sh1Kept/a8Eligible/drawnVisible/gapReasons
?solo=vocal          → pixel discriminator: violetPx/solo vs non-solo, no user-visible labels
coverageMap hash     → pause/seek/track replay invariant
```

### S1 — decisive test

На Verse 2/Pre-Chorus:

```text
baseline export
solo-replay
forced low-conf negative
forced NO_DATA negative
```

Если solo violet high, non-solo low → OCCLUDED by rendering; но учитывая draw order, сначала проверить точное совпадение hue/width/alpha. Если solo тоже low → coverage/filter, не render.

### S2 — only then architecture

```
P0 waterfall → P1 truth-independent clock → P2 cause-based window + ambiguity states → P3 content-keyed cache
```

## 6. Итог

Гвен верно предложила архитектуру честной неопределённости. 702 уточняет: **главная причина исчезновения violet — не occlusion by draw order**, потому что violet рисуется позже orange. Решающий следующий шаг — не править линию, а добавить coverage-waterfall и solo discriminator, затем снять Verse 1/Verse 2 comparison.

Код, замки, канон, прод, Area 2, 806 не тронуты.
