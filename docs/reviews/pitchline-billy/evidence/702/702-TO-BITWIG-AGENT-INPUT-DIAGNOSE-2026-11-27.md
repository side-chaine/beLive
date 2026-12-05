# Prompt · Bitwig 6.1 не видит микрофон BOYA / Senary Audio

**Кому:** агенту/специалисту по Bitwig Windows audio.  
**Задача:** помочь Никите разобраться, почему Bitwig не принимает аудио с микрофона, хотя Windows и OBS микрофон видят.  
**Режим:** READ-ONLY до явного GO. Не переустанавливай драйверы, не меняй Windows/Bitwig без пошагового одобрения.

---

## 1. Что нужно в итоге

Найти причину и дать **пошаговую инструкцию**, как сделать так, чтобы в Bitwig record-armed аудиодорожка показывала метр от голоса в микрофон BOYA.

Ответ нужен простыми словами:

1. что именно не так;
2. какие именно пункты меню/иконки нажать;
3. как проверить, что сигнал пошёл;
4. если нужны скрины — какие именно.

**Обходное решение через OBS нам уже известно и не интересует.** Нужно починить именно Bitwig.

---

## 2. Окружение

```text
Windows 11
Bitwig Studio 6.1
Микрофон: BOYA (Senary Audio), USB
Windows Sound:
  Input  = BOYA (Senary Audio)      — работает, в OBS метр есть
  Output = Динамики (Senary Audio)
Privacy → Microphone: desktop apps разрешены (OBS получает микрофон)
ASIO4ALL 2.22 установлен 27.11.2026 с официального сайта
Bitwig audio driver: ASIO → ASIO4ALL v2
Sample rate: 44100 Hz
Block size: 480 samples / 10.88 ms
Recording offset: 0
```

Файлы ASIO4ALL на месте:

```text
C:\Program Files (x86)\ASIO4ALL v2\asio4all.dll
C:\Program Files (x86)\ASIO4ALL v2\asio4all64.dll
C:\Program Files (x86)\ASIO4ALL v2\a4apanel.exe
```

---

## 3. Что уже проверено

### Wasapi

В Bitwig при `Audio System = WASAPI` в dropdown были только output-устройства:

```text
System Out                 0-in, 2-out
Динамики (Senary Audio)    0-in, 2-out
Наушники (Senary Audio)    0-in, 2-out
```

По официальной статье Bitwig, **WASAPI не поддерживается для записи аудио в Bitwig на Windows**, поэтому перешли на ASIO/ASIO4ALL.

### ASIO4ALL / Bitwig

В Bitwig Settings → Audio после выбора ASIO4ALL:

```text
Inputs:
  Senary Audio capture 1
  Senary Audio capture 2
  Senary Audio capture 1/2 (stereo)
Outputs:
  Senary Audio output 1
  Senary Audio output 1/2
```

Панель ASIO4ALL показывает:

```text
Senary Audio
  Senary Audio capture      — включён (white power + white play)
  Senary Audio output       — включён (white power + white play)
  Senary Audio headphone    — выключен
  Senary Audio capture      — выключен
Camera 2.0                  — выключен
Buffer: 512
```

### Дорожка Bitwig

- Audio track `Audio 3` record-armed (красная кнопка).
- Input выбран `Senary Audio capture 1` / пытались `capture 2` / пытались `capture 1/2`.
- Monitoring OFF; temporary monitoring with headphones also tried.
- Track not muted, not solo.
- При разговоре в микрофон **метр не движется**.
- OBS с тем же микрофоном показывает уровень.
- OBS закрывался перед тестами — без эффекта.

---

## 4. Скриншоты

Можно посмотреть:

```text
C:\Users\nikit\.workbuddy-ai\clipboard-images\clipboard-2026-11-27T09-21-08-959Z-26b6f4e8.png  — Bitwig WASAPI device list
C:\Users\nikit\.workbuddy-ai\clipboard-images\clipboard-2026-11-27T09-22-50-032Z-25d0cea8.png  — Bitwig ASIO4ALL inputs
C:\Users\nikit\.workbuddy-ai\clipboard-images\clipboard-2026-11-27T09-23-44-104Z-e7bb14bb.png  — ASIO4ALL control panel
C:\Users\nikit\.workbuddy-ai\clipboard-images\clipboard-2026-11-27T09-28-31-386Z-3386b813.png  — Bitwig track, no input
C:\Users\nikit\.workbuddy-ai\clipboard-images\clipboard-2026-11-27T09-31-36-220Z-3acf1f25.png  — Bitwig input selected, no meter
C:\Users\nikit\.workbuddy-ai\clipboard-images\clipboard-2026-11-27T09-31-36-223Z-df204091.png  — OBS mic meter works
C:\Users\nikit\.workbuddy-ai\clipboard-images\clipboard-2026-11-27T09-33-54-043Z-17f12d10.png  — ASIO4ALL final panel
```

---

## 5. Что исключить в диагнозе

- Не «микрофон мёртв» — OBS его видит.
- Не «BOYA нет в системе» — Windows видит `Senary Audio`.
- Не «WASAPI надо включить» — Bitwig официально не поддерживает запись через WASAPI на Windows.
- Не «просто выбрать capture 1» — уже выбрано и не работает.
- Не «нужно просто включить monitoring» — проверялось.

---

## 6. Формат ответа

```text
ГИПОТЕЗА: 1–3 самые вероятные причины, с обоснованием по скринам.

ПРОВЕРКА: 3–5 быстрых тестов, каждый с точными действиями и ожидаемым результатом.

ФИКС: пошагово, что нажать в Bitwig/ASIO4ALL/Windows. Без перезагрузки и переустановки без отдельного согласования.

ПОДТВЕРЖДЕНИЕ: как понять, что проблема решена — метр, level, recording.

OPEN: если ничего не помогло — что именно прислать следующим скрином/логом.
```

Важно: не предлагай записать через OBS вместо Bitwig — это уже запасной путь. Нужна причина и фикс именно Bitwig 6.1 + ASIO4ALL + BOYA.
