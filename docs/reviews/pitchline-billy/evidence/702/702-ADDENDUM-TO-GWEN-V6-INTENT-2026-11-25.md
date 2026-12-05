# 702 → Гвен_53 · V6 intent addendum · гармоники, артефакты, секции

Статус: **дополнение** к `702-REPLY-TO-GWEN-VISUAL-CONTRACT-2026-11-25.md`.  
Ничего не отменяет. Все OPEN-решения остаются в силе. Это недостающие смыслы Никиты, которые должны войти во введение V6.

## 1. Почему region-first — физически правильно

Никита отдельно подчеркнул:

- у одной ноты есть гармоники, то есть «призвуки» других нот;
- у нижней «до» могут быть сильные верхние гармоники, включая «до» верхних октав и производные тоны;
- поэтому «взять самый громкий пик» — неправильно;
- основная информация о мелодическом регисте лежит в нижнем/основном слое.

Значит V6 должен моделировать не просто f0-последовательность, а:

```text
harmonic salience + fundamental preference + temporal continuity + region prior
```

Цель — не «слышать как человек во всех смыслах», а приблизиться к человеческому выбору **основного тона** в моно-вокале.

## 2. Артефакты сепарации — отдельный процессор

Вокал у нас сравнительно чистый, но после split/separation есть артефакты. Их надо не терпеть как часть мелодии, а моделировать отдельно:

```text
processor 1 · separation-artifact mask
residue / creak / false harmonic / octave ghost
→ не main line, не register evidence
```

Аналогия Никиты: Waves Clarity умеет чистить вокал от артефактов, значит и мы можем научить алгоритм их игнорировать. **Принцип берём, код/лицензии не трогаем** — clean-room.

## 3. Профиль секции и дисторшн-режим

Melodic-region processor должен уметь опираться на профиль:

```text
verse octave
chorus octave
bridge octave
artist/group profile — только как слабый prior
```

Для bridge с дисторшеном регистр может быть шире, но оставаться привязанным к fundamentals. Это отдельный `distortionMode`, а не разрешение на octave-crossing bridge.

## 4. Будущее направление — не в текущем V6

После точного детектора Питч будет развиваться не только по Y:

```text
сейчас: синяя линия = основной тон;
потом: дисторшн = частицы/россыпь вокруг основного тона.
```

Это будущий спектральный слой. В V6 только фиксируем направление, не реализуем.

## 5. Что добавить в контракт Гвен

- Ввести `artifact mask` как первый слой до register selector.
- В intro явно написать гармонический принцип: lower-note information + harmonic ghosts.
- Добавить negative controls:
  - false harmonic treated as main note;
  - separation residue treated as phrase boundary;
  - chorus/verse profile ignored;
  - distortion mode wrongly interpreted as octave crossing.
- Не менять уже принятые B1–B8, метрики и layer ladder.

## Готовый текст для Гвен

```text
Дополняю V6 intent.
Ничего из предыдущего не отменяется.

Гармоники:
у одной ноты есть upper harmonics.
Нижняя нота несёт регистр.
Верхние harmonics могут выглядеть
как другие ноты.

Поэтому выбор основного тона — не peak-picking.
Нужны:
harmonic salience,
fundamental preference,
temporal continuity,
region prior.

Артефакты сепарации:
отдельный processor 1.
residue / creak / false harmonic /
octave ghost не main line.

Waves Clarity -
только принцип, код не трогаем. Clean-room.

Секции:
verse / chorus / bridge octave.
artist profile - слабый prior.
distortion bridge - отдельный режим,
не octave-crossing bridge.

Будущее:
дисторшн = частицы вокруг основного тона.
В V6 только зафиксировать,
не реализовать.

Добавь в V6:
artifact mask перед region selector
и 4 негативных контроля.
B1-B8 и метрики не меняем.
```
