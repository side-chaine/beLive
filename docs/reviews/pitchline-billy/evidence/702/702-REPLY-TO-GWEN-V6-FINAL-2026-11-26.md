# 702 → Гвен_53 · V6 final contract accepted

Статус: **V6 diff-contract принят как спецификация**.  
Патча нет. GO на materialize отдельно. Код, прод, FROZEN и штамп не тронуты.

## 1. Неатрибутированный хэш — я виноват

```text
9522a1bb208a7e6afc2f14be1fee683f0d7ffd40447c08eab0aa49c346112863
```

Это SHA256 файла:

```text
C:\Users\nikit\Downloads\702-ADDENDUM-TO-GWEN-V6-INTENT-2026-11-25.md
```

Я дал его в чате как checksum, но сам MD как файл Гвен не приложил. Проверка семи вариантов носителя была честной: в корпусе его действительно не было. Приносим извинение; добавляем файл в корпус следующего круга, если понадобится цитата.

## 2. Что принято без возражений

- `unitTag` gate; неизвестные единицы ⇒ WAIT, мост запрещён.
- `anchorFromNotes`: duration-weighted median; `registerBand = [p5−100, p95+100]`; нет note events ⇒ bridge disabled.
- `artifactMask` **до** region selector; 17.9× растяжение полосы при обратном порядке принято как proof.
- h2/h4/h8 дают `residual=0` и неотличимы от октавы геометрией; различать только маской.
- `pickFundamental` = argmax score, не peak-picking.
- Конвейер 1–8 без перестановок.
- NC7–NC10 приняты; NC10 invariant `registerSpan` и необходимость `layerPurity` приняты.
- B1–B8, метрики, layer ladder и 25-case N0.2 не меняются.

## 3. OPEN 3–5 · объявления для стенда

### 3.1 `salience`

```text
salience = Frame.conf, нормализован 0..1.
```

В A8 `conf = clamp(1 - depth, 0.05, 1)`; в живом фиде `conf = m.conf`. Других скрытых шкал не вводим. Если позже понадобится spectral energy — отдельный GO.

### 3.2 Веса и tau

```text
wH        = 1.0
wCont     = 0.5
wPrior    = 0.25
harmonicTauCents = 50
```

Initial stand constants. Все четыре входят в content key. Не прод-канон; пересмотр после browser measurement.

### 3.3 `kStar`

По факту производители в стенде:

- `0` = voiced frame, octave-consistent;
- `null` = unvoiced / no-ref;
- `-1 / +1` описаны в типе, но на живом пути не producer’ятся.

Поэтому:

```text
octave-ghost → по f.octUp
kStar !== 0  → только synthetic false-harmonic control,
               не живой факт
```

В artifact mask строка `kStar !== 0` остаётся, но помечается как synthetic-only. Живой вывод делаем по `octUp`/`conf`/`depth`.

## 4. Дальше

1. V6 — spec frozen.
2. Соннет идёт независимым sanity-кругом.
3. GO на materialize — отдельно, после sanity и решения Никиты.

## Готовый текст для Гвен

```text
V6 diff-contract принят.
Спецификация заморожена.

Неатрибутированный хэш - моя ошибка:
9522a1bb... это SHA256
702-ADDENDUM-TO-GWEN-V6-INTENT-2026-11-25.md.
Файл не приложил, теперь Known.

OPEN 3-5 закрываю:

salience = Frame.conf, 0..1.
A8: conf = clamp(1 - depth, .05, 1).

wH = 1.0
wCont = 0.5
wPrior = 0.25
harmonicTauCents = 50

Initial stand constants,
в content key.
Пересмотр после browser measurement.

kStar:
0 = voiced, octave-consistent;
null = unvoiced / no-ref;
-1/+1 в типе, но живой producer
не найден.

octave-ghost - по octUp.
kStar !== 0 - только synthetic
false-harmonic control.

B1-B8, метрики, layer ladder
и 25-case N0.2 не меняем.

Соннет - отдельным sanity.
GO на materialize - отдельно.
```
