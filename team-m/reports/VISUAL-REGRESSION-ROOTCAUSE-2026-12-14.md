# VISUAL REGRESSION ROOT-CAUSE · 2026-12-14

**От:** 007 / Пич_о · **Для:** 702_1 → CEO + OWNER
**Режим:** READ-ONLY. Ничего не исправлялось. Operator, 006, 001/002/009, Astra, runtime, mic/PCM, `?r3=1`, `?s702PitchV2=1`, `?pvizRaw` не запускались. Код, конфиг, Git, frozen-зоны не менялись.
**SHA ниже — префиксы SHA-256 (12 hex) файлов рабочего дерева.**

## 1. TREE-ID recheck

```text
PitchCanvas.tsx   02c643f98718  MATCH
RehearsalRail.tsx 3a16af09c332  MATCH
pitchviz.ts       60143857cffc  MATCH
config.ts         2723a912466d  MATCH
agent 001         f9c806b752af  MATCH
agent 002         491eb33a33d5  MATCH
agent 007         0684511ad1fa  MATCH
agent 009         6fb7eca47960  MATCH
```

Mismatch нет. Ветка не переключалась; каноническое дерево HEAD `b2c77fc`, DIRTY 453.

## 2. Symptom → code-path

| Симптом | Код-путь | file:line · SHA |
|---|---|---|
| Оранжевая F1/Reference вместо синей | палитра + жёсткие литералы F1 | `PitchCanvas.tsx:79` · `02c643f98718`; `:1242,:1247,:1259` · тот же |
| Легенда оранжевая Reference / синий voice | CSS | `RehearsalRail.module.css:144-150` · `764827232b83` |
| Split с нижней полосой вместо одной области | резолвер + геометрия | `RehearsalRail.tsx:44,417` · `3a16af09c332`; `PitchCanvas.tsx:739-745` · `02c643f98718` |
| Синяя Reference не видна надёжно | цвет + paint order + clean-режим | `PitchCanvas.tsx:79,755,1466-1468` · `02c643f98718` |
| mini PitchLine не идентифицируется | компонент не найден | `NOT-VERIFIABLE` |

## 3. Color root cause

Цепочка: `palette object → F1 paint → Canvas stroke/fill → screenshot`.

1. **Палитра:** `PitchCanvas.tsx:79` · `02c643f98718` — `ref: '#FFB020'` (оранжевый), `voice: '#60A5FA'` (синий).
2. **F1-покрытие (плашки нот):** `PitchCanvas.tsx:1242` `ctx.strokeStyle = '#FFB020'`; заливка `:1247` `rgba(255,176,32,0.13)`.
3. **F1-кривая:** `PitchCanvas.tsx:1259` `ctx.strokeStyle = '#FFB020'`.
4. **Легенда:** `RehearsalRail.module.css:144-150` · `764827232b83` — `.swRef { background:#ff8c00 }`, `.swVoice { background:#60a5fa }`.
5. **HEAD-сравнение:** в `b2c77fc` F1 рисовался синим `#60A5FA` (`:1167`,`:1184` в HEAD — проверено `git show`), а палитра уже была `ref:#FFB020`. То есть синий F1 в HEAD был исключением из палитры, а теперь F1 приведён к палитре (оранжевый) — визуально «Reference стал оранжевым».

**Где `ref` стал `#FFB020`:** в палитре `:79` (и всегда был), плюс F1 теперь использует его же на `:1242/:1259` вместо синего.
**Где `voice` стал `#60A5FA`:** `:79`, без изменений.
**Что противоречит контракту OWNER** (`blue=Reference, orange=user/mic/rehearsal`): палитра и легенда инвертированы относительно контракта. Это цветовая семантика, не расположение.
**Какие строки должны измениться при будущем фиксе (intent, не патч):** `PitchCanvas.tsx:79` (ref↔voice), `:1242`, `:1247`, `:1259` (F1 → цвет Reference), `RehearsalRail.module.css:144-150` (swRef/swVoice).
**Один ли и тот же константы у mini/Fullscreen/inline:** Fullscreen рендерит тот же `PitchCanvas` (`PitchFullscreen.tsx:77` · `e9bf3e15902d`) → да. Inline (рейл) — тот же Canvas → да. Mini-компонент не найден → `NOT-VERIFIABLE`.
**Тесты, которые держат цвета и потребуют обновления вместе с фиксом:** `canvas-split-temporal-safety.test.tsx:139-140,149-152,171-172`; `canvas-payload-clear.test.tsx:108-114`. Не удалять и не скипать.

## 4. Source-selection root cause

1. **Где выбирается видимый Reference:** несколько мест без единого арбитра:
   - Canvas: `explicitPayload` перебивает `data` (`PitchCanvas.tsx:199-210` · `02c643f98718`);
   - внутри draw: при `showRef && f1Reference` рисуется F1 и ref-слой пропускается (`:1466-1468`);
   - feed: `_offlineFrames.length>0 ? _offlineFrames : st.ref` (`useLivePitchFeed.ts:334-335` · `c8777aeccab6`).
2. **Может ли offline-подмена перебить синий F1 источник:** нет — F1 приходит отдельным пропом `f1Reference` (`RehearsalRail.tsx:269,273` · `3a16af09c332`), а offline-подмена меняет только `data.ref`. Она не перебивает F1, но **фальсифицирует provenance ref-слоя**, наследуя `meta` бриджа (`stemSha`, `analyzerSha`) при `sr=1000` и `jumpCents=600` (`useLivePitchFeed.ts:337-347`).
3. **Provenance из Bridge до Canvas:** Bridge пишет `sessionId`, `stemSha`, `analyzerSha` в meta (`PitchVizBridge.tsx:277-279` · `5d242130668c`). Feed при offline-подмене сохраняет meta (`...meta`) → Canvas получает чужую provenance. То есть provenance **не выживает правдиво**.
4. **Кто реально питает `paintF1Reference`:** проп `f1Reference` ← `f1ForCanvas = arb.allowF1 ? input.f1Reference : null` (`RehearsalRail.tsx:269`) ← `sessionPitchModel`; F1 никогда не приходит из `data.ref`.
5. **Классификация «синяя линия отсутствует»:** **COMBINED**, а не один источник:
   - color mapping: Reference (и live ref, и F1) оранжевый (`:79`,`:1242`,`:1259`);
   - paint order: F1-ветка прячет live ref (`:1466-1468`);
   - clean-режим песочницы: `refInvisible = clean && !r3Ref` (`:755`) вообще не штрихует live Reference;
   - source selection: влияет на происхождение показываемого ref (offline подмена), но не на цвет и не на F1.

## 5. Split root cause

```text
presentationMode source: sessionPitchModel → presentationFromData (RehearsalRail.tsx:75-90,271-277)
resolver:                 :44  shared только при temporalCompatibility === 'VERIFIED', иначе split
temporalCompatibility:    :417 литерал 'PROVISIONAL'
geometry:                 PitchCanvas.tsx:739-745 (mode ?? 'split'; полосы H/2)
Fullscreen:               RehearsalRail.tsx:504,528 передаёт тот же presentationMode
```

- **Почему `shared` недостижим:** при PROVISIONAL резолвер возвращает split; VERIFIED заблокирован протоколом MTA §5, единственный источник значения — литерал `:417`.
- **Почему split по умолчанию:** и резолвер (`:44`), и Canvas (`:739`) выбирают split при двух готовых источниках.
- **Минимальное изменение для one-area default (intent):** ввести явный признак «пользователь включил split» и возвращать `split` только при нём; иначе одна область. Возможные формы:
  - (a) дефолт `reference-only`, когда Reference готов (P1 — Reference quality);
  - (b) дефолт `voice-only`, когда Reference не готов;
  - (c) UI-toggle «split» в рейле (новый элемент интерфейса).
  Это продуктовое решение OWNER: варианты (a)/(b) меняют видимость голоса, (c) требует нового контрола.
- **Как split остаётся явной опцией:** флаг в сторе/URL (существующего флага нет, новый не выдумывается до решения OWNER) → вход резолвера → split только true.
- **Нужен ли `App.tsx`:** нет. Всё в `RehearsalRail.tsx`/`PitchCanvas.tsx`. `App.tsx` (`71464973a81f`) относится к монтированию сцены, не к выбору режима.
- **Frozen задет?** Нет: `RehearsalRail.tsx`, `PitchCanvas.tsx`, CSS — не frozen. Если фикс захочет менять `V3StatePublisher` (engine-v3) ради now/seek — это отдельный OVERRIDE, в этом плане не предлагается.

## 6. Mini Billy status

**NOT-VERIFIABLE.** Поиск `minipitch|pitch.?mini|mini.?pitch` по `src` (без тестов) не нашёл компонента; в `src/billy`, `src/features/ai-coach`, `src/components/BillyDock` нет импортов `PitchCanvas`/`RehearsalRail`. Единственное совпадение — CSS-комментарий в `AiCoachPanel.module.css:440`. Компактный режим того же Canvas в Billy кодом не подтверждён; компонент не выдумывается.

## 7. Minimal fix proposal (НЕ применён)

| Файл | Intent old → new | Ожидаемый эффект | Побочные эффекты |
|---|---|---|---|
| `PitchCanvas.tsx:79` | `ref` оранжевый / `voice` синий → `ref` синий / `voice` оранжевый | Reference синий, user оранжевый во всех местах палитры | меняются все использования C.ref/C.voice, включая тесты |
| `PitchCanvas.tsx:1242,1247,1259` | жёсткие оранжевые F1 → цвет Reference (синий), заливка синяя | F1-контур и плашки читаются как Reference | F1 перестаёт отличаться от live Reference цветом — нужен другой признак (пунктир/толщина) |
| `RehearsalRail.module.css:144-150` | swRef оранжевый / swVoice синий → инверсия | легенда соответствует контракту | — |
| `RehearsalRail.tsx:44` + новый явный флаг | split только при явном выборе; иначе одна область | one-area default, split опционален | нужен UI-контрол или решение OWNER о дефолте (reference-only vs voice-only) |
| `PitchCanvas.tsx:739` | `presentationMode ?? 'split'` → безопасный дефолт одной области | Canvas не включает split сам | режим должен всегда приходить от владельца |
| тесты цвета/режима | обновить ожидания + добавить тест «по умолчанию одна область, split явный» | регресс закреплён | без обновления тесты упадут — это ожидаемо, не скипать |

**Не применять пакетом «на глаз»:** каждый пункт меняет видимую семантику, а пункт split требует решения OWNER о том, что показывать по умолчанию (Reference или user).

**Что перезапустить после будущего фикса:** `npx tsc --noEmit`; PitchLine vitest set; визуальный Browser QA (после починки стенда) с проверкой обоих режимов и Fullscreen.

## 8. Acceptance criteria для будущего фикса

```text
1. blue Reference видна
2. orange user / mic / rehearsal
3. one-area default
4. нижней split-полосы по умолчанию нет
5. split доступен только явно
6. Fullscreen и inline следуют одному правилу
7. нет новых octave errors и jitter (проверять отдельно; цветовой фикс их не доказывает)
```

## 9. NOT-VERIFIABLE

- Существование mini-компонента Billy: в коде не найден.
- Реальный визуальный результат после фикса: runtime не запускался.
- Происхождение скриншотов OWNER (какое дерево/режим): не установлено.
- Наличие `_offlineFrames` в реальной сессии: runtime.
- Тождество `stemSha` показываемому контуру: runtime.
- Видимость Reference в clean-режиме песочницы: `refInvisible` скрывает намеренно.
- Величина epoch-сдвига и причинность скачков: runtime.

## 10. Заявление об отсутствии изменений

Код, конфигурация, Git state, agent-файлы, frozen-зоны и engine-v3 не менялись. Operator, 006, 001/002/009, Chain A/B, GO1, Layer 0/T3.3, Astra, runtime, mic/PCM не запускались. `?r3=1`, `?s702PitchV2=1`, `?pvizRaw` не открывались. Скриншоты не подменялись, тесты не скипались. DIRTY остаётся 453.

— 007 / Пич_о, 2026-12-14
