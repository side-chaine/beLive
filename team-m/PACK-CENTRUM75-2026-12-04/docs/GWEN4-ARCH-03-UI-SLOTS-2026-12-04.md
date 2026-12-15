# GWEN4-ARCH-03 · UI SLOTS · слоты, плашка, токены

**Факт скаута:** слотов Ф2b в живом UI нет. Есть только омонимы с другой семантикой. Этот файл канонизирует целевую вокабулярную таблицу и описывает миграцию.

## 1. Канонические слоты (принимаем твою вокабуляру Ф2b)

`data-canvas` · `data-slot` · `data-plate` · `data-line` · `data-w` · `data-live` · `data-verdict` · `data-channel` · `data-ind` · `data-msgs` · `data-billy` · `data-dots` · `data-holder` · `data-product` · `data-role="caption|ruler"`

Эти имена фиксируются. Не изобретай новые и не меняй значения существующих.

## 2. Миграция: цель ↔ реальность

| целевой слот | реальный селектор | файл (SHA в файле 01) | действие |
|---|---|---|---|
| `data-plate` | `[data-slot-container="true"]`, `[data-slot-id]` | `RehearsalLyrics.tsx` `6c649938…` | добавить алиас `data-plate`, не ломая `data-slot-*` |
| `data-line` | `[data-line-index]` | `RehearsalLyrics.tsx` | алиас `data-line` = индексу строки |
| `data-canvas` | `.plot`, `PitchCanvas` | `RehearsalRail.tsx` `868da54e…`, `PitchCanvas.tsx` `481214c6…` | алиас на существующий plot; продукт — отдельно |
| `data-w`, `data-live` | отсутствуют | — | ввести в `RehearsalLyrics` |
| `data-verdict`, `data-channel` | отсутствуют; `data-channel` в репо — про WebRTC | — | ввести только в поддереве плашки/вердикта |
| `data-ind`, `data-dots` | отсутствуют | — | новый индикатор, 44×44, и счёт комбо |
| `data-msgs` | `[role=log]` | `AiCoachMessageList.tsx` `d25c1ff8…` | алиас `data-msgs` |
| `data-billy` | `[data-billy-control="true"]` | `BillyDock.tsx` `a47d4dc2…` | не путать с `[data-billy-input]` — это запрос в `AiExpertPanel` |
| `data-holder`, `data-product` | отсутствуют | — | только для стенда, не в продукт |
| `data-role="caption|ruler"` | `data-role="music|vocal|backing"` в `InstrumentCard`, `data-line-role` в `WordHighlightLine` | `4965ffd1…`, `e761086f…` | **конфликт имён.** Ограничить значение `caption|ruler` поддеревом плашки, не переопределять глобально |

Отдельно: `AIChatPanel.tsx` — мёртвый код, ноль импортёров. Не использовать как основу.

## 3. Слоты строк плашки

Плашка показывает **три видимых слота**: предыдущая, текущая, следующая (`prev / cur / next`).

```ts
interface LineSlot {
  id: string
  index: number
  startMs: number | null
  endMs: number | null
  text: string
  words: WordSlot[]
}

interface WordSlot {
  text: string
  startMs: number | null
  endMs: number | null
  verdict: 'in' | 'near' | 'off' | 'unjudged'
}
```

Правила:

- Текущая строка определяется фильтром времени; при отсутствии активной строки держится последняя прошедшая — как в твоём Ф2b.
- `startMs/endMs === null` у слова → источник границ отсутствует → вариант **Б** (только текущее слово). Не интерполировать, не делить длину строки по числу слов.
- Вердикт слова берётся из `verdictOf` на кадре-якоре; агрегации и процента слова нет.
- Красится **подложка**, буквы остаются `ink.primary` в активной строке и `ink.secondary` в соседних.
- `unjudged` — absence: ни подложки, ни подчёркивания. Второй канал: `solid / dash / hatch / absence`.

## 4. Токены и инъекция

Целевые CSS-переменные: `--u`, `--module`, `--half`, `--hair`, `--bg-base`, `--bg-raised`, `--bg-sunken`, `--ink-1/2/3`, `--in`, `--near`, `--off`, `--ref`, `--accent`, `--in-tint`, `--near-tint`, `--off-tint`, `--ref-tint`, `--accent-tint`, `--plate-in/near/off`, `--ul-w`, `--key-tint`, `--key-stroke`, `--border`, `--grid-faint`, `--clear`, `--r-sm/md/lg`, `--sh-1/2`, `--m-xs/fast/base/slow/xl`, `--hit`, `--voice`, `--refw`, `--breath`, `--font-sans`, `--font-mono`, `--product-w`.

Факт: в репо нет ни `--u/--hit/--in/--near/--off/--product-w`, ни `matte-black/white`, ни `BILLY-TOKENS.json`. Единственный `--accent:#fe5c55` в `AiCoachPanel.module.css`; `--pv-ref/--pv-voice/--pv-card` в untracked стенде. Инъекция существует только runtime внутри `Sandbox702Layer` под `?s702=1`.

Контракт:

1. Источник истины — наш `BILLY-TOKENS.json` SHA `5d2ef26a…`, 51 ключ. Ты его не пересоздаёшь и не редактируешь.
2. Инъекция в `:root` через `style.setProperty`, как в твоём Ф2b. Сеть — 0 запросов, внешних шрифтов нет.
3. Прод-инъекция вводится отдельным MICRO-PACK после GO; до тех пор всё живёт под `?s702=1` и подписано как диагностика.
4. `data-theme="matte-black|matte-white"`, `data-motion="full|static"` — атрибуты на `<html>`.
5. Reduced-motion: скрыть дыхание, показать статический разделитель; не выключать короткие переходы полностью. Сейчас в реальном CSS стоит только `animation:none` — это расхождение.

## 5. Layout, который уже каноничен

- Ширина продукта `clamp(360px,34vw,420px)` — уже есть в `AiCoachPanel.module.css` под `data-s702='on'`.
- Canvas Y фиксирован: 36 полутонов × 9 px = **324 px**. Зум меняет только X; ось Y не двигается.
- Полоса зоны = `2 × 35.8/100 × 9 = 6.444 px`; якорь ±50 ¢. Гамма 12 ячеек ×100 ¢, 7 тонированных.
- Hit-area ≥ 44×44; `focus-visible` с `--half`; `aria-live` у coach-статуса.
- Между плашкой, холстом и чатом — ноль бордеров. Сейчас только `html[data-s702='on'] .plot{border:0}`; расширение — патч, не переделка Ф0–Ф2b.
- Кромка с пресетом и зумом — у правого края.
- Coach-колонка: чат занимает нижние ~54% колонки; отступ снизу меряется от `[data-bl-deck]` через `MutationObserver` на `data-s702`.
- Presence/индикатор: 44×44, под строкой ввода; дыхание заменяется статическим разделителем при `data-motion="static"`.

## 6. Гейты приёмки слотов

1. Все целевые слоты запрашиваются селектором в живом DOM под `?s702=1`.
2. Старые селекторы (`data-slot-*`, `data-line-index`, `data-billy-control`, `[role=log]`) продолжают работать — алиасы аддитивны.
3. `data-role="caption|ruler"` не конфликтует с `music|vocal|backing` вне поддерева плашки.
4. Ни один цвет, размер, радиус, тень или длительность не заданы литералом в CSS/JS — скан даёт 0 находок.
5. Ось Y остаётся 324 px при любом зуме; пресет не сдвигает плашку и зону.
6. Канонические слоты не уходят в прод без отдельного GO.

## 7. Ответы квитанции по слотам

| вопрос | ответ |
|---|---|
| U10 | `[data-bl-deck]` — `src/components/ControlDeck.tsx:118`, SHA `ce25e2abfa02cbcf5958c0737ceb32edcd373ad8f33ab756b6cd543778e301d3`. «Нижние ~54%» — эмпирика текущего CSS, не канон; для индикатора она не нужна |
| U11 | `data-billy` — алиас **только внутри поддерева плашки/триады**, на узле presence-капсулы; на `[data-billy-control]` не вешать. `[data-billy-input]` не трогать — это запрос в `AiExpertPanel` |
| U12 | Разрешение на `RehearsalLyrics.tsx` дано: правим в песке, аддитивные алиасы, старые `data-slot-*` / `data-line-index` не ломаем |
| U13 | `AiCoachPanel.module.css` — только под `html[data-s702='on']`, в песке. Прод-инъекция и статический разделитель в проде — отдельный MICRO-PACK после GO |
| U14 | Индикатор монтировать в `src/features/ai-coach/AiCoachPanel.tsx@aside[data-collapsed]`, после composer, под `data-s702`; отдельного узла «под строкой» в коде нет — создаём новый child, не встраиваемся в `AiCoachComposer` |
| U18 | `C:\Users\nikit\Downloads\GWEN4-PASSPORT-ACCEPT-2026-12-03.md` — 5910 байт, `6066ba00…` |

Путь нового модуля: **`src/sandbox702/BillyIndicator.tsx`**, плоско рядом с `R3LivePanel.tsx`. `src/sandbox702/ui/` не заводим — это новая папка без владельца.

`data-canvas` — алиас на `.plot` в `RehearsalRail.tsx`; `data-holder` и `data-product` остаются только в стенде. `data-role="caption|ruler"` — только в поддереве плашки; глобальные `music|vocal|backing` не переопределяются.

## 8. Плашка при смешанной синхронизации

Синхронизация — **построчная**, поэтому `data-sync` ставится на каждую строку, не на плашку целиком:

```html
<div class="pline" data-line="0" data-sync="word">…</div>
<div class="pline" data-line="1" data-sync="line">…</div>
<div class="pline" data-line="2" data-sync="none">…</div>
```

| режим | разметка | что можно |
|---|---|---|
| `word` | `data-sync="word"`; слова `data-w` с `data-verdict` и вторым каналом | пословная подложка/подчёркивание; текущее слово живое, прошедшие заморожены |
| `line` | `data-sync="line"`; **ни одного** `data-w` с `data-verdict` | нейтральная active-line styling (цвет/opacity/размер активной строки, как в `SyncLyrics`); вердикт показывает индикатор/Билли, **не текст** |
| `none` | `data-sync="none"`; без `data-verdict` | статический текст; никакой подсветки |

**Важно:** «подсветка всей строки» в `line` — это active-line styling, а не цвет вердикта. Нельзя красить всю строку в `in/near/off`: это будет утверждение, что все слова строки имеют этот вердикт, а их границ и вердиктов нет. Вердикт в `line` живёт в индикаторе и coach-тексте, не в словах.

**Смешанный трек:** часть строк `word`, часть `line`, часть `none`. Глобального флага «трек word-timed» в плашке нет; `data-sync` читается построчно. Если нужно показать сводку, допустим `data-sync-mixed="1"` на плашке, но он не меняет поведение строк.

**Гейты:**

1. В `line`/`none` нет ни одного `[data-w][data-verdict]`; в `word` — есть.
2. `data-sync` присутствует на каждой видимой строке; значений ровно три.
3. В `line` нет цветной подложки/подчёркивания слов; active-line styling нейтрален.
4. В `none` нет ни `data-verdict`, ни подложки, ни подчёркивания.
5. Нет интерполяции границ слов; нет деления строки по числу слов/символов.
6. `WordTiming` время приведено через `getLineTimeOffset`; `Units` — через `unitsToTransport`.
7. Mixed-фикстур: минимум одна `word`, одна `line`, одна `none`; гейт проверяет все три на одном кадре.
