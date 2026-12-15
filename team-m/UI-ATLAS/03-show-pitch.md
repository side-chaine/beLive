# UI-ATLAS · 03-SHOW+PITCH · главный экран сценариев + питч-таб (main) · 003 PA-3 · 2026-09-10

**HEAD:** `3bdcc06` · метод: скаут-Q4 атом-обход + верификация 4/4 sed/wc · приёмка PB-6 003_2 · швы механизмов: show.editor.store (→ план MO-show B03), pitch-engine/note-quantizer (→ MO-pitch zone team-m/zones/pitch)

## Состав (10 файлов / 3 098 строк / ~126 атомов / ~88 стыковых file:line)
| файл | стр | атомов | суть |
|---|---|---|---|
| ShowEditor.tsx | 153 | 15 | shell сценария: хлебные крошки, keydown-навигация (:42-81), feature/record кнопки |
| StepWorkspace.tsx | 886 | 45 | редактор шага: HTML/Feature/Content ветки, sub-slide карточки (ColorPicker×3), image/html IDB-сервисы |
| PointList.tsx | 130 | 10 | список пунктов: inline-edit, ↑↓×+, **direct setState :58** |
| ShowEntry.tsx | 25 | 5 | точка входа «Начать сценарий» |
| StepStrip.tsx | 214 | 16 | лента шагов + picker-портал в data-show-root, **direct setState :80/:114** |
| FeatureOverlay.tsx | 49 | 5 | оверлей активной фичи + REC-индикатор, Escape :15-24 |
| PresenterDock.tsx | 655 | 30 | презентатор: draggable-dock, slide-overlay (sub-slide/carousel/HTML), lightbox, **capture-Escape :132-143** |
| PianoKeyboard.tsx | 164 | 4+49 | 29 белых/20 чёрных клавиш, CSS-data-привод, **двойной API (legacy-путь единственный живой)** |
| BlockScenesModal.tsx | 450 | 15 | сцены-по-блокам: trackMap-колонки, pack-upload, **custom-таб мёртв (:423-441 без переключателя)** |
| PitchTab.tsx | 372 | 8 | питч-таб: mic toggle, ноты-в-крыльях, piano-мост :369, **локальные PitchEngine :233/:294** |

## Ключевые швы (экран→механизм — адреса для MO-show/MO-pitch)
- show.editor.store: selectors во всех 7 show-файлах (:12-17/:52-55/:10-15/:11-16/:32-42) · actions: activateFeature→featureRegistry→deck.store (:129-135), startPresentation, next/prevScreen (sub-slide aware :600-619)
- **show.presentation.store: экспортируется (show.store.ts:3), НЕ импортируется НИ ОДНИМ из 10 файлов** — presentation-state продублирован в editor → вопрос в MO-show dossier
- pitch: PitchEngine/NoteQuantizer/midiToNote (imports :4-7) + **window.__belive__.pipeline.vocalReferenceTap :222** (V3-пайплайн, ARC-2e) + CustomEvents track-fully-loaded/track-stem-ready/playback-state-changed (:251/:256/:263)
- blockScene: block-scene.service IDB CRUD + `tracks-changed` ×7 (:166…:304) → useBackgroundManagers+track-events
- CSS-мост `--bl-deck-height`: ShowEditor:20-30 ResizeObserver → третий издатель переменной (после SyncEditorPanel:93-99 и ControlDeck:90 — см. PA-2 п.5!)

## 🔴 НАХОДКИ (эскалация-класс S5, всего 8)
| # | Находка | Класс | Приорит |
|---|---|---|---|
| S1 | **Escape-конфликт ×4 слушателя** (ShowEditor:79 bubble + FeatureOverlay:22 + PresenterDock:206 bubble + PresenterDock:141 **capture** при lightbox) — capture глохнет всех, остальные зависят от порядка mount | safety-конкурентный | **HIGH** → цепь |
| S8 | **Запись в V3 = ТИХИЙ ОТКАЗ:** recording.store:50-53 `if (engineMode==='v3') return;` — без set({error}); PresenterDock:309 показывает «Начинаем запись…», isRecording остаётся false → пользователь ждёт запись, которой нет | user-visible silent | **HIGH** → цепь (класс «гейт-в-одном-пути-мимо-в-другом», старший брат S5 из PA-1) |
| S2 | direct setState в PointList:58/StepStrip:80,114 **минуя actions** → activeSubSlideIndex/activeBulletIndex не сбрасываются = stale-состояние навигации | store-гигиена | MED |
| S3 | PitchTab создаёт **локальные new PitchEngine()** (:233/:294) вместо синглтона — pitch-engine.ts:22-25 сам помечен «МИНА»; destroy-on-unmount гонка | singleton-конфликт | MED → MO-pitch dossier |
| S4 | BlockScenesModal custom-таб мёртв (состояние+JSX есть, переключателя нет) → 2 хендлера + 3 импорта тянут код в пустоту | dead code → Д-2 | LOW |
| S5 | PianoKeyboard двойной API: NoteDisplay[]-путь НЕ被执行 (PitchTab:369 лает legacy-строку) → фазы onset/release не видны | dead path | LOW |
| S6 | useStableVocalData/useStableNote — дубль throttle/quantizer логики (×2 хука) | refactor-заметка | LOW |
| S7 | PresenterDock:238-239 дубль комментария | косметика | LOW |

## Состояние
атомов 126 · file:line 88 · store-сайтов 8 · listeners 13 · CustomEvent×7 · сервисов 6 · дыр 8 · трек-нюанс 0 (main-only) · **швов MO-семьям: show.editor (+вопрос presentation), pitch (4 импорта + tap-мост + 3 события), blockScene, recording**

## Приёмка (PB-6)
4 верификации скаута sed ✓ · **S1/S8 перепроверить независимым sed** (главные) · `rg -c "presentation" src/components/Show/` → 0 (проверка шва-отсутствия) · `sed -n '50,53p' src/stores/recording.store.ts` (S8 ядро)

— 003 · PA-3 сдан · ждёт внешней приёмки 003_2 · находки S1/S8 в LOG-эскалации 🗺🔴
