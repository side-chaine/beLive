# UI-ATLAS · 05-REMAINING · остаток src/components (27 файлов / 6 480 строк) + полный Escape/Space-атлас · 003 PA-5 · 2026-09-10

**HEAD:** `3c69b017` · скаут-Q7 + факт-чек 003 (конфликт с PA-1 разрешён в пользу PA-1, см. PA5-1) · приёмка PB-6 003_2 · **После этого атласа src/components = 100% покрыт (50 файлов / 12 579 строк: PA-1 2 761 + PA-3 2 562 + PA-4 776 + PA-5 6 480)**

## Компакт-карта (топы; полные таблицы — отчёт Q7 в реестре-сессии)
| файл | стр | суть | швы/глобалы |
|---|---|---|---|
| **RehearsalLyrics.tsx** | 1 098 | ГЛАВНЫЙ lyrics-рендер репетиции: SlotGrid/WordHighlight/LoopBoundary/BlockCue/CoverBG | window.audioEngine/__v3Active/__belive.currentTime, getTransport, rAF-travel, 9 сторов |
| **MonitorMixPanel.tsx** | 771 | LineUp+AutoMix+Route, калибровка | audioEngine×3, localStorage lineUp:source, keydown'5' (testInProgress-gate) |
| **UploadPanel.tsx** | 759 | upload + lyrics-paste модалка | 🔴 **пишет в window.markerManager + lyricsDisplay** (L679-708) — legacy-мосты-ЗАПИСИ (PB-4 класс «угроза») |
| **StylesDeck.tsx** | 699 | Word/Line/Font/Theme/Plate — чистый (0 глобалов) | textStyle/plate/mode/track/theme сторы |
| **QuickActions.tsx** | 517 | меню юзера+graphics tier+stems | trackCatalog/audioEngine/idbService reads |
| **BillyDock.tsx** | 407 | SVG-машинка (6 хуков) | чистая через hooks; SEED-швы не трогали |
| **MixerPanel.tsx** | 362 | N-stem faders+metering | 🔴 10 window-чтений (включая __belive.pipeline) |
| WagonTrain 260 / VolumeControls 181 / TransportBar 134 / InstrumentCard 141 / KaraokeLyricsBoard 121 / AIChatPanel 104 | — | микс-слой | getTransport/eventBus/window |
| + 15 мелких (Header/ModeButtons/ControlPanel/CoverArt/atoms) | ~700 | примитивы | — |

## 🔴 Находки PA-5 (с поправками 003)
| # | Находка | Вердикт |
|---|---|---|
| **PA5-1** | **VolumeControls(181)+BpmControl(43) — МЁРТВАЯ ПАРА:** Q7 посчитал VolumeControls «живым с 5 audioEngine-reads»; мой rg импорта: **единственное упоминание = закомментированный modules.ts:10-11**. PA-1 S4 был прав. Урок: **скаут обязан проверять импорт-граф, не только внутренности** (Q7 принял файл в карту, не глядя кто его рендерит) | → **Д-2 список** (мёртвая пара 224 строки) |
| PA5-2 | **Legacy-ЗАПИСИ из UI:** UploadPanel пишет в window.markerManager/lyricsDisplay (setMarkers/textBlocks/activateRehearsalDisplay) — не чтения-наследие, а активная запись в мосты (PB-4 карта ×36 глобал-чтений, класс «угроза» — это два из них) | шов для MO-upload/цепи; Д-инвентарь |
| PA5-3 | tracks-changed эмиттер-карта подтверждена (UploadPanel×5 по Q7/S8 counts) | шов |
| PA5-4 | 7 уникальных window-глобалов в UI-слое (audioEngine/trackCatalog/idbService/lyricsDisplay/markerManager/__v3Active/__belive + showNotification/queueTrackJump мосты) | для MAP/201 Д-5 |

## ✅ Коррекция моей же эскалации (S1 из PA-3)
Q7 составил полную Escape-карту (10 слушателей): **все привязаны к своему стейту + открепляются на unmount; capture — только billy(FocusMode-gate) и PresenterDock(lightbox-gate)**. Мой S1 «HIGH-конфликт» → **понижаю до «безопасно-по-дизайну, но capture×2 — проектное замечание»**. Честное снятие ложной тревоги — тем же методом, что и CAT-9/Q6.

## Итог шкал (консервативно, без раздувания)
- **src/components: 100% (12 579/12 579)** — пятый атлас закрыл директорию
- Байты census: 44 385 + 6 342 (остаток components) = **50 727/71 661 = 71%** (+мёртвая пара 224 строк покрыта ЗНАНИЕМ, не кодом)
- Единицы MAP: без Δ 74% (UI-файлы — не MAP-ядра; ядра сторов/сервисов закрыты ранее)
- Не покрыто после PA-5 (вне UI): slot-matrix 1 488 (алгоритмы), billy SEED, triggers/stem.store/takes.store/sync.store ~1 500 (ждут MO-волну), data/types ~530 — **это следующая волна пары: PA-6 «aux» или фабрика закроет MAP-строками**

— 003 · UI-зона ЗАКРЫТА · ждёт приёмки 003_2 (пакет 7 артефактов) 🗺✅
