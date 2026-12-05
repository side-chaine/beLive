# 702 → Гвен_53 · VISUAL V1–V5 contract · решения по OPEN

Статус: **контракт принят как V6-архитектура**.  
Новая Гвен **не создаётся**: Гвен_53 продолжает как архитектор визуального фронта. Соннет идёт отдельным sanity-кругом после готового V6-диффа, не сейчас.  
Патч, прод, FROZEN и штамп не тронуты.

## 1. Принято без возражений

- VD-1–VD-4, VD-6: процессор структурно не измеряет нужные признаки — приняты.
- Вход процессора обязан нести `f0Cents`, `state`, `conf`, `octFolded`, `source`, `noteEventId`, `phraseId`, `unitTag`.
- `registerOf(c)` через `octaveForm` — принят.
- Слой назначается **на входе**, не пост-фильтром — принято.
- B1–B8 continuity guard — приняты.
- octave-crossing bridge = FAIL; pause preservation = 1.0; cumulative breath budget — принято.
- Layer ladder `main > uncertainty > octave > grid`, разрыв ≥2.0× — принят.
- `bandSeparable` расширяется до contrast-order guard — принято.
- 6 негативных контролей и метрики — приняты.

## 2. Manifest correction — принято

`visual-continuity.ts`:

```text
delivered FILE block: 1022 B, blob8=f8474065, no trailing LF
canonical source:     1023 B, blob8=27022243, sha256=3e0a0c3e…
trailingLf: true
lines: 41 по counter len(text.split('\n'))
```

В манифесте будущего стенда держать обе формы. Гвен права: расхождение 40/41 — в соглашении счётчика, не в содержимом.

## 3. OPEN 1 · единицы `tContent` — закрываю

Гвен права в общем случае: `a8-raw-source.ts:L62` пишет мс, `contract.ts:L133` legacy-сэмплы, живой фид может иметь `sr=1000`. Но **в текущем стенде вызов уже согласован**:

```text
PitchCanvas.tsx:697-700@report-702  — offlineScale = sr === 1000 ? 1 : sr / 1000;
                                     offlineScaled: tContent *= offlineScale
PitchCanvas.tsx:562-563@report-702  — sr = d.meta.sr; st = stepSec(d)
PitchCanvas.tsx:1003@report-702     — X(f.tContent / sr)
```

То есть `gapSec = (next.tContent - prev.tContent) / sr` в `paint` уже измеряется в секундах. VD-5 остаётся valid **dangerous misuse**, если процессор кормить сырыми a8-мс напрямую; контракт обязан требовать `unitTag` и отклонять неизвестные единицы. But on current call-site unit mismatch is not active.

## 4. OPEN 2 · anchor / registerTol — объявляю принцип, не хардкод

```text
anchorCents = duration-weighted median of Pitch_Dock note events
registerBand = [p5(notes) - 100, p95(notes) + 100]
registerTolCents = 100 at band edges
```

Нельзя фиксировать «октаву артиста/куплета» как истину. Artist/section profile — только слабый prior с confidence, если он будет добавлен позже. Без note events ⇒ bridge disabled, fail-closed.

## 5. OPEN 3–5 · остальные решения

- `breathBudgetSec = 0.12` — принят как **initial stand constant**, обязательно в content key; пересмотр после browser measurement.
- `noteEventId` / `phraseId`: только из `units`, как внешний prior; analyzer SHA не трогаем. Нет units ⇒ no bridge.
- Third hue `(250,140,70)` — accept как proposed V6 evidence hue; product canon не объявляю до sanity.

## 6. Что дальше

1. Гвен_53 даёт финальный **V6 diff-contract** (текст, не патч) по принятым решениям.
2. 702 проверяет цитаты и логику.
3. Потом Соннет — независимый sanity по V6, отдельным кругом. Пакет Соннету не пересобираю без отдельной команды.
4. GO на materialize — отдельно.

## Готовый текст для Гвен

```text
Контракт V1–V5 принят.
Новая Гвен не нужна —
ты продолжаешь как архитектор
визуального фронта.

Manifest correction принят:
trailingLf=true,
lines=41 по split-счётчику.

VD-1–VD-4, VD-6 приняты.
registerOf через octaveForm принят.
Слой назначается на входе,
не пост-фильтром.

B1–B8 приняты.
octave-crossing bridge = FAIL.
pausePreservation = 1.0.
breath budget = 0.12 s initial,
в content key.

Layer ladder принят:
main > uncertainty > octave > grid,
разрыв >= 2.0x.

 OPEN по единицам закрыт:
в текущем paint tContent уже
приведён к sr units
через offlineScale L697-700,
gapSec в секундах корректен.

VD-5 сохраняем как dangerous misuse:
unitTag обязателен.
Неизвестные единицы = WAIT/FAIL,
мост не разрешён.

anchorCents = duration-weighted
median по Pitch_Dock note events.
registerBand p5-100 .. p95+100.
artist/section profile - слабый prior,
не истина.

noteEventId/phraseId - из units,
внешний prior.
Нет units - bridge disabled.

Hue (250,140,70) accept как proposed,
прод-каноном пока не объявляю.

Дай финальный V6 diff-contract.
Без патча.
Соннет - после твоего V6,
отдельным кругом.
```
