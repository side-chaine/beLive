# Гвен_53 · визуальные дефекты V1–V5 · ПичЛайн после first visual patch

## 0. Статус

- Это **новый фронт**, отдельный от N0.2 D1–D10.
- Патч Continuity в изолированном стенде **не принят как решение**. Он является **negative control**: показал, что простое склеивание.short gaps делает хуже.
- Прод, живой репо, FROZEN и штамп не тронуты. GO на materialize нет.
- Гвен: только текст.spec, без патча и без `[ЗАПУСК]` без лога.

## 1. Что видел Никита

Три изображения приложены отдельно:

```text
GWEN53-VISUAL-D11-BEFORE-LOAD-2026-11-25.png
sha256 0fbe518765715276b5db49868390067d0aa27209796f76ec1dc128c8ee413aaa

GWEN53-VISUAL-D11-AFTER-BRIDGE-2026-11-25.png
sha256 4c7fc875adc4345549c0c08547e286d499b900bc30c907a1be133ff7bc30cff2

GWEN53-VISUAL-D11-PITCHDOCK-REFERENCE-2026-11-25.jpg
sha256 411957c7831cbe603ae83dcf0976c3156e4f0767c60d6b140a65704480587bd0
```

Слова Никиты:

```text
до загрузки — линия нормальная;
после — хоть это и линия, но разрыв в контрасте;
похоже, что все ошметки октавные снизу и сверху
просто объединены линией;
стало как высотки города, а не линия вокала;
нет дыхания, нет пауз, неестественно;
главное — не решена проблема контраста;
в Пич_Док ноты хотя бы в одном диапазоне.
```

Статус этих наблюдений: **OBSERVED (Никита)** / **INFERRED (интерпретация 702)**.  
Гвен images пока не верифицировала; я не выдаю их за её OBSERVED.

## 2. V1 · склейка склеила несовместимые регистры

 patched `visual-continuity.ts` соединяет сегменты, если зазор ≤4 hop frames:

- на входе: раздельные octaved fragments/state;
- на выходе: один непрерывный path;
- эффект: нижние и верхние ошметки стали ступенчатыми «высотками».

Это не Continuous PitchLine. Это controller, который склеил incompatible evidence.

Требуется правило: **bridge допустим только внутри одного регистра/одного note-event/одного style-run**. Любой octave-crossing bridge — FAIL.

## 3. V2 · разлет регистра против Pitch_Dock

Pitch_Dock показывает ноты в одном вероятном регистре: C3/E3/F3/G3/A2/E3 и т.п.  
Основная линия после загрузки прыгает по всему вертикальному диапазону.

Значит основной тон должен выбираться не «всеми voiced кадрами», а **register selector**:
- якорь = note events / Dock-диапазон;
- octave-conflict evidence goes to separate layer;
- core line stays in one register.

Pitch_Dock не цель правки, но **эталон регистра**.

## 4. V3 · контраст и иерархия слоёв

До загрузки:
- тонкая, спокойная линия;
- естественный контраст к фону;
- есть дыхание.

После:
- линия яркая и сплошная;
- та же визуальная сила у main tone, uncertainty и octave evidence;
- сетка/фон не отделены от смысла.

Нужна иерархия:

```text
main fundamental line — основной видимый слой
uncertainty / folds — отдельный, тихий слой
note bricks / Dock — учёт, не main line
grid — фон
```

## 5. V4 · дыхание и паузы

Склейка через короткие разрывы убрала паузы. Это неприемлемо: пауза — частьmusic, не пропуск данных.

Правило: preserve respiratory pauses at phrase/note boundaries. Bridge только внутри фразы/ноты; между фразами — обрыв.

## 6. V5 · прямоугольные ступени

После continuous-патча появились прямоугольные подъёмы/спады: горизонтальные плато + вертикальные скачки. Это render-only interpolation по сырым кадрам, а не vocal contour.

Нужна проверка: line smoothness / staircase metric. Не «всегда continuous», а **witness-bounded continuity**.

## 7. FILE · byte-exact

```text
visual-continuity.ts  1023B  40L  blob8=27022243  sha256=3e0a0c3edb165e22b77bf19c0dda7156355c0ae13950bdcc02a939661974ce88
```

```ts
=== FILE: visual-continuity.ts ===
export const VISUAL_MAX_GAP_FRAMES = 4

export interface TimedFrame {
  tContent: number
  f0Cents: number | null
}

/**
 * Render-only bridging of short silent gaps.
 * No frames are invented: the last voiced point of a segment and the first
 * voiced point of the next one become endpoints of one visual run.
 */
export function joinVisualSegments<T extends TimedFrame>(
  segs: readonly T[][],
  sr: number,
  stepSec: number,
  maxGapFrames: number = VISUAL_MAX_GAP_FRAMES,
): T[][] {
  const out: T[][] = []
  let cur: T[] = []
  const maxGapSec = stepSec * Math.max(0, maxGapFrames)
  for (const seg of segs) {
    if (seg.length === 0) continue
    if (cur.length === 0) {
      cur = [...seg]
      continue
    }
    const prev = cur[cur.length - 1]
    const next = seg[0]
    const gapSec = (next.tContent - prev.tContent) / sr
    if (gapSec >= 0 && gapSec <= maxGapSec) {
      cur.push(...seg)
    } else {
      out.push(cur)
      cur = [...seg]
    }
  }
  if (cur.length > 0) out.push(cur)
  return out
}
=== END FILE: visual-continuity.ts ===
```

`PitchCanvas.tsx` в корпус не входит; continuous-ветка — **отчёт 702**, не OBSERVED Гвен. Граница корректно цитируется как `702-GWEN53-CODE-SCOPE-DECISION-2026-11-25.md:L35-35@5884bfa1`.

## 8. Запрос к Гвен

Не предлагать патч. Дать контракт процессора:

1. **Register selector** — как выбирать основной регистр по note events / Dock, не трогая Pitch_Dock.
2. **Continuity contract** — когда bridge allowed, когда обязательна пауза. Явно: octave-crossing bridge = FAIL.
3. **Layer contract** — main line / uncertainty / octave evidence / note bricks / grid differs by contrast and role.
4. **Negative controls** — минимум 6 мутаций:
   - octave-crossing bridge;
   - bridge across phrase boundary;
   - upper/lower evidence merged into main line;
   - stair-step interpolation;
   - contrast inversion;
   - Dock range ignored.
5. **Metrics** — что мерить: register span, bridge count, pause preservation, contrast ratio, staircase count. Имена и формулы.

Output contract: `[КОД]/[МОДЕЛЬ]/[ВЫВОД]`, OBSERVED/INFERRED/OPEN, полные цитаты `path:Lа-б@sha8`. `[ЗАПУСК]` только с логом.

## 9. PRE-CHECK перед отправкой

```text
FILE visual-continuity.ts: 1023 B, 40 lines, blob8=27022243, sha256=3e0a0c3e…
SCREENSHOTS: 3 files, sha256 в разделе 1
CITE TARGET: 702-GWEN53-CODE-SCOPE-DECISION-2026-11-25.md:L35-35@5884bfa1
```

Код, прод, FROZEN и штамп не тронуты.

Статус: READY FOR GWEN_53.
