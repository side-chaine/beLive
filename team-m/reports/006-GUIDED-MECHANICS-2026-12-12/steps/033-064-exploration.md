# Exploration log · steps 033–064 · Rehearsal autonomous watch

**Вахта:** 13:34 → (идёт) · модель `opencode-go/subq-savant-1.4-free` · isolated Playwright.

| N | действие | результат |
|---:|---|---|
| 032 | клик блок `Verse 2` | seek 2:05 → 1:21 |
| 033 | клик `II` в Verse 2 | seek 1:21 → 1:35 |
| 034 | клик `∞`, DNA | ∞ меняет внутренний текст; DNA открыл STRUCTURE |
| 035-036 | попытки AI Coach | не найдено, пока DNA открыт |
| 037-038 | закрытие DNA | `ESC ✕` = BUTTON; закрылось |
| 039-040 | `✦` кнопка | AI Coach снова развёрнут |
| 041 | подсказка «Разбери структуру трека» | `✦ Failed to fetch` (внешний сервис) |
| 042-043 | док `▾` / `▴` | сворачивание/разворачивание OK |
| 044 | слайдеры Inst/Voc | 0×0, клик невозможен (ANOMALY-011) |
| 045-046 | 🎤 / VMix | 🎤 timeout (overlay); VMix ON↔OFF OK |
| 047 | режим Karaoke | Voc 0, только текст, `2→4` |
| 048-049 | режим Live / назад | Live timeout; Rehearsal OK |
| 050 | 🤖 | timeout (overlay) |
| 051 | seek-бар / #ai-input | seek не найден; #ai-input 0×0 |
| 052-053 | плейлисты Prev/Next; 🎤 Гость | Prev/Next timeout; Гость OK |
| 054 | сводная диагностика контролов | 0×0 vs overlay подтверждено |
| 055 | Space / ← → | Space play/pause OK; стрелки ±2 s (замер на паузе) |
| 056 | Shift+→ | позиция не изменилась |
| 057-059 | Styles / Close catalog | Styles видимого эффекта не дал; каталог закрылся |
| 060 | Notes | панель тейков `V1 · старый · vocal · C2-C6` |
| 061 | Quest | запись тейков `Take 1-3 ● RECORD`, `COMPARE Off/Solo` |
| 062 | Show | «Сценарий презентации · Начать сценарий» |
| 063 | попытка RECORD | локатор не найден (клика не было) |
| 064 | Split | routing/mix: `ROUTE`, `SPLIT 15%`, `TIMING`, `LINE UP 🔒`, `Back Vocal 30%`, уровни секций |

## Сводка по механикам

- Работает и подтверждено: транспорт (Play/Pause/Space), seek по блокам и подсегментам, ±2 s стрелками, режимы Concert/Karaoke/Rehearsal, Studio-микшер M/S, VMix, док-панели Quest/Show/Split/Notes, Sync-редактор, DNA, Тон, сворачивание дока.
- Недоступно/сломано в это�� среде: темп, громкость, `#ai-input`, Prev/Next (все 0×0); 🎤/🤖/Live перекрыты слоем; AI Coach и внешние сервисы падают по сети; микрофон запрещён.
- NOT-VERIFIED: Styles-панель, запись тейков, solo `S`, работа `Space/↑↓/←→` в Тоне, семантика `I/II/III`.
