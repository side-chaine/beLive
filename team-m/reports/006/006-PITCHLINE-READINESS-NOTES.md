# 006-PITCHLINE-READINESS-NOTES

**Дата:** 2026-12-14 · **Версия:** v0.1 · **Статус:** documentation only
**Вход:** CR-01 report (`744f3ad4…`), capability inventory Charter, STAND-READINESS-2026-12-14.

---

## 1. Какие тесты действительно полезны сейчас

| Тест | Полезность | Почему |
|---|---|---|
| T01 launch | высокая | дешёвый детектор «сцена не монтируется» |
| T03 transport play/pause/resume | высокая | измеряется числами `transport.currentTime`, ловит регрессии ядра |
| T08 explicit-error terminal | высокая | терминальное поведение проверяемо по state (`empty`, payload null) |
| T07 compact (structural only) | средняя | видимость Reference без F1/vocals/vision не доказать визуально |
| T07 Fullscreen | средняя | проверяется факт открытия/закрытия и совпадение presentationMode |
| T03 rate | низкая сейчас | фактический rate не измерить: контрол темпа недоступен (0×0) |

---

## 2. Что требует mic / vocals / T3.3

| Блок | Требование |
|---|---|
| user contour, отсечение плейхэда, silence→attack, disconnect/reconnect | микрофон (OTP PCM) |
| F1 accuracy, октавные ошибки, медиана YIN | vocals stem + трасса |
| split visual (две полосы) | mic + `?pvizSplit` под GO |
| причинность скачков, F0 ↔ время, publish → render | T3.3 |
| реальные sample rates 44.1/48k | контроль устройства/браузера |
| DEV V2 live path | vocals tap |

Материал для будущих vocals-тестов существует: `C:\Users\nikit\Desktop\Референсы` содержит vocals mp3 + MIDI для нескольких песен (например, Metallica, Linkin Park). Использование всё равно требует GO.

---

## 3. Что избыточно после ручного прогона OWNER

- субъективная плавность / stutter / «дёргается ли» — глаз OWNER точнее моего без vision;
- эстетика и расположение элементов;
- разовые скриншоты «как выглядит» без критерия;
- любой шаг, где ground truth = мнение OWNER, а не число/состояние.

Автоматизировать имеет смысл только то, что можно проверить числом, состоянием или SHA.

---

## 4. Минимальный полезный автоматизированный набор

```text
AUTOMATION-MIN = T01 launch + T03 play/pause/resume + T08 explicit-error
                 + structural snapshot T07 (presentationMode/hasF1/source)
```

Это регрессионная сеть. Всё остальное — либо ручное, либо NOT-REACHABLE до mic/vocals/T3.3.

---

## 5. Что нельзя вывести из скриншотов

```text
- причину скачка контура (нужен T3.3 или сырые кадры)
- виновен ли Reference-слой или clean-mode (смотреть structural state)
- точность F1 (нужен эталонный контур)
- фактический playbackRate (нужно измерение transport vs wall)
- наличие/отсутствие stale данных после смены источника (смотреть payload/state)
```

Скриншот = visual evidence. Причина = structural evidence + измерения.

---

## 6. Возможен ли human-free replay сейчас?

По подтверждённым способностям (browser control, screenshots, console/network, transport time, structured writes):

```text
T01 / T03 / T08:  human-free replay ВОЗМОЖЕН в принципе (нужен OWNER GO на прогон)
T07:              только structural, visual NOT-VERIFIED
T03 rate:         NOT-REACHABLE (нет доступного контрола)
seek / split / mini / mic: NOT-REACHABLE
```

Важно: «возможен в принципе» ≠ разрешён. Живые прогоны стартуют только по отдельному OWNER GO.

---

## 7. Открытые вопросы

1. Каталог `T01…T12` CEO всё ещё не предоставлен → мэппинг ID черновой.
2. Стенд NOT READY FOR LAYER 0 по `STAND-READINESS-2026-12-14.md`; в этой сессии на `:3000` сцена с треком монтируется → расхождение условий нужно разрешить.
3. Reference clean-mode: `?r3=1` запрещён; как легитимно увидеть Reference — решение OWNER.
4. Микрофон: fake-audio device или разрешение — решение OWNER.
5. Нужен ли `?pvizSplit` в будущих сессиях (сейчас NOT-REACHABLE).
