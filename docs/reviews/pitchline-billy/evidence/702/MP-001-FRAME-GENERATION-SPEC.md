# MP-001 · FRAME GENERATION TYPE CONTRACT — спецификация пакета

**Дата:** 2026-12-05
**Автор пакета:** 702 (по GO GPT_11/CEO, владелец Никита)
**Исполнитель:** `operator-702` (слепой)
**Рабочая копия:** `/home/nikit/mp-001/beLive` — изолированная, из snapshot `064f4ea4…`
**Режим:** type-level only. Runtime не меняется. Интеграции нет.

---

## 0. Зачем пакет существует

В runtime живой кадр **уже** получает поколение: `PitchVizBridge.tsx:317` вызывает `pushWindowed(buf, { ...f, generation })`. Но базовый тип `Frame` (`contract.ts:9-23`) поля не объявляет, а `RefFrame` (`pitchviz.ts:51`) объявляет его **опциональным**. Из-за этого TypeScript не может ни потребовать поколение у живого кадра, ни запретить его отсутствие.

Пакет закрывает ровно этот разрыв. Он не решает, что делать со старыми кадрами, не включает отбраковку и не трогает R2.

---

## 1. Source anchors (проверить заново на копии)

| Файл | Строка | Что там | SHA до правки |
|---|---|---|---|
| `src/sandbox702/pitch/pitchviz.ts` | 38 | `export interface RefFrame extends Frame {` | `c3ef2bca494bd0374ac64efc5f000c1657859facf8674be82fdeb6d31b6cd982` |
| `src/sandbox702/pitch/pitchviz.ts` | 51 | `generation?: number;` — опционально | то же |
| `src/sandbox702/PitchVizBridge.tsx` | 118 | `function toFrame(m: LiveMsg, cm: LiveClockMap, source: 'ref' \| 'blind'): RefFrame \| null` | `4aa633e89b117100f6e804d24a0a8556e9094e3dafe6f5adc4abe174e2815ff6` |
| `src/sandbox702/PitchVizBridge.tsx` | 317 | `pushWindowed(buf, { ...f, generation });` | то же |
| `src/components/pitchviz/contract.ts` | 9-23 | `export interface Frame {` — поля `generation` нет | `d09b48419cb3d89f92f1d48908fc1efd270638e890800fd22c509a0709b74f73` |
| `src/sandbox702/pitch/__tests__/pitchviz.test.ts` | 11 | `const mkFrame = (over: Partial<RefFrame> = {}): RefFrame => ({` | снять на копии |

**Оператор обязан снять SHA файлов на копии и сверить со таблицей. Расхождение SHA — STOP.**

---

## 2. Выбранная модель и почему именно она

```
Frame        — offline-кадр. Поля generation НЕТ. Читать его из Frame невозможно.
RefFrame     — live-кадр. generation: number, ОБЯЗАТЕЛЕН.
toFrame()    — возвращает Omit<RefFrame,'generation'> | null: он строит кадр ДО присвоения поколения.
```

Почему не `generation?: number`: опциональное поле не различает live и offline, то есть не решает задачу.

Почему не `generation?: never` в `Frame`: это запретило бы поколение у offline структурно, но потребовало бы объявить `RefFrame` через `Omit`, а не через `extends` — более широкая правка типа без выигрыша для runtime. CEO допустил формулировку «отсутствует **или** запрещён»; выбран вариант «отсутствует».

Почему `toFrame` меняет только сигнатуру: тело функции поколение не присваивает и не должно — оно присваивается в точке `:317`. Менять тело запрещено.

---

## 3. Точные правки

### 3.1 `src/sandbox702/pitch/pitchviz.ts`, строка 51

Было:
```ts
  generation?: number;
```
Стало:
```ts
  generation: number;
```
Комментарий над полем (`:47-50`) не трогать.

### 3.2 `src/sandbox702/PitchVizBridge.tsx`, строка 118

Было:
```ts
function toFrame(m: LiveMsg, cm: LiveClockMap, source: 'ref' | 'blind'): RefFrame | null {
```
Стало:
```ts
function toFrame(m: LiveMsg, cm: LiveClockMap, source: 'ref' | 'blind'): Omit<RefFrame, 'generation'> | null {
```
Тело функции не менять ни на строку.

### 3.3 `src/sandbox702/pitch/__tests__/pitchviz.test.ts`, строка 11

В объект, который возвращает `mkFrame`, добавить `generation: 0` (или `over.generation ?? 0`, если так удобнее сохранить переопределение). Ничего другого в тесте не менять.

### 3.4 Type-level тесты — новый файл

`src/sandbox702/pitch/__tests__/generation-type.test-d.ts` (или существующий механизм type-тестов проекта — выбрать тот, который уже настроен; если его нет, использовать `// @ts-expect-error` в обычном `.test.ts`).

Обязательные кейсы:

1. **positive:** объект `RefFrame` с `generation: number` — компилируется.
2. **negative:** объект `RefFrame` без `generation` — ошибка компиляции.
3. **positive:** объект `Frame` (offline) без `generation` — компилируется.
4. **observation:** `Frame` не позволяет прочитать `generation` как `number` (тип `undefined`/отсутствует) — зафиксировать фактическое поведение, а не желаемое.

Если кейс 4 ведёт себя иначе, чем описано, — **STOP и доложить**, не подгонять тест под результат.

---

## 4. Абсолютные запреты

- Не менять runtime-код, тела функций, поведение `PitchVizBridge`, `reanchor`, clock mapping.
- Не реализовывать `isLiveFrameFresh`, не вызывать его.
- Не менять `hit-signal.ts`, `card-params.ts`, `verdict-adapter.ts`, `R3LivePanel.tsx`, пороги, R2.
- Не менять `VoiceFrame`, `PitchVizData`, `Meta`.
- Не трогать `engine-v3/*`, `bridges/*`, `track.orchestrator.ts`, `patchV1.ts`, `vendor/*`, `AudioEngineV2.ts`.
- Не делать cleanup, форматирование, переупорядочивание импортов, рефакторинг рядом лежащего кода.
- Не коммитить, не мержить, не пушить, не деплоить, не копировать результат в `/home/nikit/projects/beLive`.
- Не создавать новых runtime-полей и дискриминаторов.

**Если для компиляции требуется правка вне §3 — STOP и доложить. Пак не расширяется на месте.**

---

## 5. Проверки и критерий приёмки

1. `npx tsc --noEmit` — 0 ошибок. Число ошибок до и после правки зафиксировать.
2. Тесты затронутых модулей: `pitchviz`, `r3-live-cadence`, `hit-signal` — все зелёные.
3. Type-level кейсы из §3.4 — как описано.
4. **Отсутствие runtime diff:** `git diff --stat` показывает только три файла из §3 плюс новый тест; ни одна строка тела функций не изменилась. Доказать: `git diff -U0` и глазами по каждому хунку.
5. Контрольная сумма: `git status --porcelain | sha256sum` до и после — должен отличаться **только** добавленными/изменёнными путями пакета.

---

## 6. Что сдать

1. SHA файлов до правки (сверка с §1).
2. `git diff` целиком.
3. Список изменённых файлов.
4. `tsc --noEmit`: было / стало.
5. Тесты: список и результат.
6. Доказательство отсутствия runtime-изменений.
7. Нерешённые вопросы — отдельным списком.

---

## 7. Известное ограничение, которое пакет НЕ закрывает

`VoiceFrame` (`contract.ts:24-27`) поколения не содержит, а `PitchVizData.voice: VoiceFrame[]` — это то, что видит потребитель. Значит на уровне UI отбраковка по поколению невозможна: поле теряется на границе `toVoice()`.

Это требует **runtime-правки** (копировать `generation` в `VoiceFrame`), а значит выходит за scope MP-001 и за запрет «не менять runtime». Фиксируется как открытый вопрос для CEO и Gwen5, не решается здесь.
