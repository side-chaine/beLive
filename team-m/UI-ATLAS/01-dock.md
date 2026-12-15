# UI-ATLAS · 01-DOCK · экран дока (main-track) · 003 PA-1 · 2026-09-10

**HEAD:** `3bdcc06` · трек: **main** (SB-вариант экрана = DeckBar/TransportPanel, их НЕТ на main — D1/D3) · метод: скаут-Q2 атом-обход + факт-чек 003 (S5 sed-подтверждён) · приёмка: PB-6 (003_2 внешняя) по критерию §3 доски
**Механизм-шов:** MO-dock dossier (team-m/zones/mo-dock) — здесь только ПОВЕРХНОСТЬ + точки входа в механизм.

## Состав экрана (7 файлов / 2 359 строк / 91 атом / ~140 file:line-связей)
| файл | стр | атомов | суть |
|---|---|---|---|
| ControlDeck.tsx | 581 | 16 | push-dock main: табы, фейдеры Inst/Voc, VMix, Mic, CoverArt, Bpm — толстый компонент (14 store-хуков) |
| TransportBar.tsx | 134 | 3 | прогресс+seek (getTransport / eventBus fallback) |
| BpmButtons.tsx | 92 | 4 | stateless капсулы ±5/100% |
| BpmControl.tsx | 43 | 4 | ⚰️ МЁРТВЫЙ (импортёр VolumeControls сам никем не импортирован; modules.ts:10-11 закомм.) |
| TrackInfoBoard/TrackInfoBoard.tsx | 343 | 23 | ДНК-оверлей: мета-карточки, analyze, Esc |
| TrackInfoBoard/AiExpertPanel.tsx | 805 | 16+17 | AI-чат эксперт-панели + quick-reply-исполнители |
| TrackInfoBoard/StructureDiagram.tsx | 150 | 8 | таймлайн блоков → seek |
| TrackInfoBoard/PracticeSessionCard.tsx | 211 | 17 | карета тренировки (14 полей practice-store, 10Hz-интервал loop-прогресса) |

## Швы экран→механизм (5 точек в deck-семью)
registry `getModulesForMode`:55→registry.ts:25-27 · `getLazyComponent`:56→:39-49 · deck.store read/mutate :27-31/:106/:515/:531/:554 · modules side-effect :7 · getTransport :44/:126 (engine-v3)

## Дыры инвентаря (D1-D5)
- **D1/D3:** DeckBar.tsx (394) и TransportPanel.tsx (319) — **SB-only**, на main отсутствуют (функции частично переехали в ControlDeck inline) → доска: экран живёт в ДВУХ треках, MAP-строка needs `track:` поле (у 004 уже есть снимок both)
- **D2:** BottomBar.tsx не существует, а .module.css жив (z-999995) → кандидат мёртвого CSS в Д-2 список (урок masks)
- **D4:** BpmControl+VolumeControls = мёртвая пара → **в список сноса Д-2 (007/301)**
- **D5:** `window.__v3Active` читается в render (ControlDeck:64) — не реактивно (совпадает с MO-dossier §П.2, 44 сайта/17 файлов)

## 🔴 НАХОДКА S5 (факт-чек 003 sed, эскалация в цепь)
`AiExpertPanel.tsx`: путь AI-текста защищён гейтом `PLAYER_TOOLS` (:334-344, «SAFETY: NOT auto-executed»), но **handleQuickReply case 'bpm' (:521) вызывает `executeToolCall('set_playback_rate')` напрямую, минуя гейт** — quick-reply кнопки могут менять темп/loop/громкость/режим без подтверждения. НЕ правка 003 (код) — **передача 007→цепь 001/002/009** (класс: safety-гейт должен быть в executeToolCall, не в вызывающем).

## Спорное-наследие (S2/S3/S4)
S2 толстый ControlDeck (SB-реформа Z1 уже разделила — main отстаёт) · S3 дубль-import useSyncStore :14/:15 (без impact) · S4 VolumeControls мёртв (в Д-2)

## Приёмка
`rg -c "useDeckStore|useSyncStore|useTrackInfoStore|usePracticeStore" src/components/ControlDeck.tsx` ≥12 ✓ · S5-строки: `sed -n '334p;344p;521p'` ✓ · верификация 4 file:line в отчёте скаута-Q2 (все ✓)

— 003 · PA-1 сдан на внешнюю приёмку (PB-6, ждёт 003_2) 🗺
