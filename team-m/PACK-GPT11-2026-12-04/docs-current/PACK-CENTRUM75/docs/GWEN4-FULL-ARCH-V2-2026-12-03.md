# Гвен4 · полная архитектура единого Билли · V2

**Версия:** 2026-12-03 19:55 · **Автор:** 702 · **Заказчик:** Никита
**V1:** `GWEN4-FULL-ARCH-2026-12-03.md`, SHA `61aa26c366e813b394f5c3e7a69bab7124599646808fcc849fbbbce0119d7dfd` — Никитой Гвен4 **не передавался**.

---

## 0. Вердикт

V1 оставил 23 значения незаполненными — ошибка. V2 полный: 51 токен, контракты, state machine, геометрия, приёмка.

**Что изменилось в V2 после первого вывода Гвен4:** её значения стилей приняты как рабочие (они проходят контраст строже моих), её оболочка `{v, status, num, check}` принята, её словарь второго канала `solid / dash / hatch / absence` принят. Структура 28 + 23 не тронута. Гвен4 **не переделывает Ф0 с нуля**: она сверяет V2, пишет три файла на диск и проставляет SHA.

---

## 1. Файл 1 · `BILLY-TOKENS.json`

```json
{
  "version": "1.0.0",
  "invariant": {
    "state.in.hue": "green",
    "state.near.hue": "blue",
    "state.off.hue": "red",
    "state.unjudged.ink": "absence",
    "ref.hue": "amber",
    "priority": "zone-over-key",
    "near.forbidden": "red",
    "off.forbidden": "green|blue",
    "red.reserved": "off|p0",
    "key.cells": "12x100c-7-tinted",
    "second.channel": "required-for-4-states",
    "contrast.graphics.min": 3.0,
    "contrast.text.min": 4.5,
    "hitArea.min": 44,
    "reducedMotion.staticDivider": true,
    "motion.scale": "fast|base|slow",
    "elevation.steps": 3,
    "accent.hue.count": 1,
    "border.between.panels": 0,
    "grid.base": 8,
    "axis.y.semitones": 36,
    "axis.y.pxPerSemitone": 9,
    "axis.x.seconds": 10,
    "voice.stroke": 2.5,
    "ref.stroke": 1.5,
    "number.ruler": "required",
    "live.numbers": 0,
    "combo.unit": "note",
    "combo.budgetMs": 1500
  },
  "bases": {
    "matte-black": {
      "bg.base": "#0B0B0C",
      "bg.raised": "#16161A",
      "bg.sunken": "#060607",
      "ink.primary": "#F3F1EC",
      "ink.secondary": "#B4B1A9",
      "ink.tertiary": "#8A877F",
      "state.in": "#46D39A",
      "state.near": "#60A5FA",
      "state.off": "#F2555A",
      "ref": "#FFB020",
      "key.tint.alpha": 0.10,
      "key.cell.stroke.alpha": 0.38,
      "grid.line": "#66666E",
      "accent": "#C77DFF",
      "radius.sm": 4,
      "radius.md": 8,
      "radius.lg": 12,
      "border.alpha": 0.22,
      "shadow.step1": { "y": 2, "blur": 4, "spread": 0, "color": "#000000", "alpha": 0.55 },
      "shadow.step2": { "y": 8, "blur": 24, "spread": 0, "color": "#000000", "alpha": 0.6 },
      "motion.fast": 96,
      "motion.base": 144,
      "motion.slow": 216
    },
    "matte-white": {
      "bg.base": "#F4F2EE",
      "bg.raised": "#FBFAF7",
      "bg.sunken": "#E9E5DE",
      "ink.primary": "#1A1814",
      "ink.secondary": "#4A463D",
      "ink.tertiary": "#67625A",
      "state.in": "#12805A",
      "state.near": "#1D4ED8",
      "state.off": "#C81E1E",
      "ref": "#8A5A00",
      "key.tint.alpha": 0.08,
      "key.cell.stroke.alpha": 0.50,
      "grid.line": "#858178",
      "accent": "#86198F",
      "radius.sm": 4,
      "radius.md": 8,
      "radius.lg": 12,
      "border.alpha": 0.18,
      "shadow.step1": { "y": 2, "blur": 4, "spread": 0, "color": "#2A2620", "alpha": 0.12 },
      "shadow.step2": { "y": 8, "blur": 24, "spread": 0, "color": "#2A2620", "alpha": 0.16 },
      "motion.fast": 96,
      "motion.base": 144,
      "motion.slow": 216
    }
  }
}
```

Контраст V2 пересчитан мной по формуле WCAG и совпал с расчётом Гвен4 до четвёртого знака:

| токен | чёрный (base / raised / sunken) | белый (base / raised / sunken) |
|---|---|---|
| `ink.primary` | 17.43 / 15.99 / 17.94 | 15.85 / 16.98 / 14.12 |
| `ink.secondary` | 9.18 / 8.42 / 9.45 | 8.41 / 9.00 / 7.49 |
| `ink.tertiary` | 5.48 / 5.03 / 5.64 | 5.41 / 5.80 / 4.82 |
| `accent` | 7.31 / 6.71 / 7.53 | 7.37 / 7.89 / 6.56 |
| `state.in` | 10.35 / 9.49 / 10.65 | 4.41 / 4.72 / 3.93 |
| `state.near` | 7.74 / 7.10 / 7.97 | 5.99 / 6.42 / 5.34 |
| `state.off` | 5.83 / 5.35 / 6.00 | 5.13 / 5.50 / 4.57 |
| `ref` | 10.76 / 9.87 / 11.07 | 5.30 / 5.68 / 4.72 |
| `grid.line` | 3.458 / 3.171 / 3.559 | 3.473 / 3.720 / **3.093** |
| `key.cell.stroke` (α) | 3.232 / 3.301 / 3.179 | 3.294 / 3.351 / 3.211 |

Минимум графики **3.093:1**, минимум текста **4.82:1** — оба порога проходят.

Пары вердиктов: чёрный `in/ref` **1.0397**, `in/near` 1.3372, `in/off` 1.7750, `near/off` 1.3274, `off/ref` 1.8454; белый `off/ref` **1.0331**, `in/ref` 1.2026, `in/off` 1.1641. Цвет один не читается ни в одной базе — **второй канал обязателен**.

Правило ролей: `state.*` и `ref` — только графика (белый `in` = 4.41 < 4.5), подписи вердиктов идут чернилами. Заливка ключа контекстная и дублирована буквой клетки.

---

## 2. Файл 2 · контракты `billy-contracts.ts`

Чистые функции, без DOM, без зависимостей, без сайд-эффектов. Это не код для репозитория — это контракт, по которому Гвен4 видит, что она проектирует.

```ts
export type Reason = 'ok' | 'gap' | 'not-ref' | 'octave' | 'pending' | 'aperiodic'
export type Zone = 'in' | 'above' | 'below' | 'unclear'
export type Verdict = 'in' | 'near' | 'off' | 'unjudged'

export interface Frame {
  reason: Reason
  zone: Zone
  keyMember: boolean
  octaveFlag: boolean
}

/** VERDICT — только замороженные вердикты. Удержанная зона при reason=gap здесь не проходит. */
export function verdictOf(f: Frame): Verdict {
  if (f.reason !== 'ok') return 'unjudged'
  if (f.zone === 'in') return 'in'
  return f.keyMember ? 'near' : 'off'
}

export type BillState =
  | 'asleep' | 'awaiting-input' | 'listening-pause'
  | 'singing-in' | 'singing-off' | 'combo'

export function billStateOf(args: {
  trackLoaded: boolean
  inputPresent: boolean
  heightPresent: boolean
  micBlind: boolean
  verdict: Verdict
  comboActive: boolean
}): BillState {
  if (!args.trackLoaded) return 'asleep'
  if (args.micBlind) return 'awaiting-input'
  if (!args.inputPresent) return 'awaiting-input'
  if (!args.heightPresent) return 'listening-pause'
  if (args.comboActive) return 'combo'
  return args.verdict === 'in' ? 'singing-in' : 'singing-off'
}

export interface ComboState { streak: number; firstMs: number | null; awarded: boolean }
export const HOP_MS = 1024 / 48000 * 1000
export const COMBO_BUDGET_MS = 1500

/** Единица — нота. Пять кадров = 106.7 мс, фармится мгновенно. */
export function comboAdvance(s: ComboState, nowMs: number, noteHit: boolean): ComboState {
  if (!noteHit) return { streak: 0, firstMs: null, awarded: false }
  if (s.firstMs === null) return { streak: 1, firstMs: nowMs, awarded: false }
  if (nowMs - s.firstMs > COMBO_BUDGET_MS) return { streak: 1, firstMs: nowMs, awarded: false }
  const streak = s.streak + 1
  return { streak, firstMs: s.firstMs, awarded: streak === 5 }
}

export interface MetricRow {
  line: 'layerOff' | 'layerOn'
  denominator: 'addressed' | 'judged'
  coverage: number | null
  notJudged: number | null
  inShare: number | null
}

export const EMPTY: MetricRow = {
  line: 'layerOff', denominator: 'addressed',
  coverage: null, notJudged: null, inShare: null,
}

/** judged=0 ⇒ null, не ноль. Печать: «—». */
export function metricRow(line: MetricRow['line'], addressed: number, judged: number | null, inn: number | null): MetricRow {
  const ok = judged !== null && judged > 0 && addressed > 0
  return {
    line, denominator: 'addressed',
    coverage: ok ? (judged as number) / addressed : null,
    notJudged: ok ? (addressed - (judged as number)) / addressed : null,
    inShare: ok && inn !== null ? inn / (judged as number) : null,
  }
}

/** WCAG 1.4.11. Приёмка считает числом, не глазом. */
export function contrastRatio(a: string, b: string): number {
  const lum = (hex: string): number => {
    const h = hex.replace('#', '')
    const ch = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    const f = (c: number) => c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
    return 0.2126 * f(ch[0]) + 0.7152 * f(ch[1]) + 0.0722 * f(ch[2])
  }
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}
```

`HOP_MS` записан явно для читаемости: `1024 / 48000 = 21.3333 мс`. В реальном коде 702 заменит на константу из канона.

---

## 3. Файл 3 · state machine

| состояние | вход | Билли | индикатор |
|---|---|---|---|
| `asleep` | трек не загружен | статичен, приглушён | пусто |
| `awaiting-input` | `mic=blind` или сигнала нет | дышит медленно | прочерк |
| `listening-pause` | вход есть, высоты нет | дышит, не красит | нейтрально |
| `singing-in` | `reason=ok` ∧ `zone=in` | в такт, ярче | зелёный |
| `singing-off` | `reason=ok` ∧ not in | не награждает | синий / красный |
| `combo` | 5 нот внутри 1.5 с | краевой штрих ≤ 1200 мс | зелёный + 5 точек |

Тайминг: `hopSec = 21.3333 мс`, 46.875 кадра/с, `commitLatency = 149.3333 мс`. Индикатор опережает по референсу, не реагирует на голос с опозданием. На 164 кадрах `reason=gap` с удержанной зоной цвет не берётся.

---

## 4. Файл 4 · геометрия

```
┌─ единая поверхность, ноль бордеров между чатом и холстом ─────┐
│  сетка 36 полутонов × 9 px = 324 px                            │
│  голос 2.5 px · цвет по вердикту · референс 1.5 px янтарь     │
│  кромка: + / −  (только X, подпись «окно 10 с»)                │
│                                                               │
│  AI Coach · Online              ← без шапки-полоски           │
│  сообщения             [маскот]                               │
│  ┌─ строка ввода ──────────────────────────────┐              │
│  └─────────────────────────────────────────────┘              │
│  [индикатор]  высота строки, ширина кнопки                    │
└───────────────────────────────────────────────────────────────┘
```

Правила: сетка 8 px, три лестницы elevation, один акцентный hue, hit-area ≥ 44 × 44, `prefers-reduced-motion` даёт статический разделитель (не «выключить анимацию»).

---

## 5. Файл 5 · доска `BILLY-SPEC-BOARD.html`

Десять кадров: 2 базы × 4 состояния + P0 + комбо. Каждый кадр показывает:
- состояние, вердикт, долю в решётке;
- пару контраста, посчитанную функцией из §2, а не глазами;
- второй канал вердикта (штрих / вес / метка).

**Запрет:** ни одного hex, rgba, px или ms внутри HTML — всё берётся из JSON через CSS-переменные. Нарушение = Ф0 не принят.

---

## 6. Фазы

| фаза | выход | штамп |
|---|---|---|
| Ф0 | JSON + контракты + доска | 702 |
| Ф1 | 3 wireframe: пусто / поёт / после | Никита |
| Ф2 | спека 4 состояний + эталон | 702 |
| Ф3 | state machine + тайминги | 702 |
| Ф4 | раскадровка комбо 0–1200 мс | Никита |
| Ф5 | 5 стилей (2 базовых + 3), по 40 пар каждый | оба |
| Ф6 | 12 пунктов приёмки | 702 + Никита |

---

## 7. Приёмка (12)

1. 51 ключ на месте, структура не изменена.
2. 28 инвариант сохранены по смыслу.
3. Второй канал у всех 4 состояний.
4. Контраст графики ≥ 3.0:1 формулой.
5. Контраст текста ≥ 4.5:1.
6. Hit-area ≥ 44.
7. Reduced-motion со статическим разделителем.
8. Длительности из одной шкалы.
9. Один акцентный hue.
10. Ноль бордеров между панелями.
11. Зум подписан X-only.
12. Каждое число помечено «замер» или «предложение».

---

## 8. Что принято из первого вывода Гвен4

Она работала по старому пакету `GWEN4-F0-TOKENS-SPEC`, полный V1 ей не давался. Её `packageSha256Verified = false` — корректно, не дефект.

Принято без правки:
- оболочка записи `{v, status, num, check}` и легенды `meta.statusLegend` / `meta.numLegend`;
- словарь второго канала `in=solid, near=dash, off=hatch, unjudged=absence`;
- тёмные чернила белой базы и новый `accent` (фиолетовый, вне семейств вердиктов);
- шкала 96 / 144 / 216 с отношением 1.5 (производные 64 и 324 токенами не стали);
- `key.cell.stroke` как α-композит, посчитанный формулой, а не на глаз;
- 164 кадра удержания = 3498.6667 мс;и p50/p90/p99/max комбо = 5 / 23 / 55 / 197 кадров.

Проверено мной независимо: все её значения контраста, доли решётки, 29.6703 % зелёного против опубликованных 29.6707 %, размах эталона и арифметика комбо сошлись. Замечания к первому выводу:
- HTML и отчёт остались в чате, SHA для них `null` — **записать на диск и проставить хеши**;
- внешние шрифты через CDN ломают автономность доски — либо встроить, либо явно объявить fallback;
- множители зума `0.5 / 1 / 2 / 4` захардкожены в JS — это Ф1, но источник чисел надо назвать;
- красный маркер «отказ приёмки» формально попадает под `red.reserved = off|P0` — это диагностика доски, не продукт; пометить явно.

## 9. Формат сдачи V2

**Не переделывать Ф0 с нуля.** Открыть V2, сверить 51 ключ, записать три файла на диск, проставить SHA-256 каждого в отчёте и вернуть короткий ответ: «V2 принят / расхождение N». Новые пороги, пересчёт знаменателей и код в репозиторий — запрещены.
