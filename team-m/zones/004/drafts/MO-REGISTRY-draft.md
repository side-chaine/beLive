# MO-REGISTRY-draft · реестр MO-агентов созвездия ПУЛЬСа · 004 «Реестр-Пульс» · DRAFT (до маркера «Z2-применена+cron»)

> **Состояние на 17.09 14:3x: 16 MO-агентов сформировано (5 live + 9 formed + 2 L2 formed).** Все 16 имеют HANDOFF + TRIGGERS + зону. Drafts-рекогносцировка: 14/16. Волны: 1-2 = 5 live на СТОП, волна-2/3 очередь = 9 formed, L2-семьи = 2 formed.

> Боевой реестр MO-*.md вне drafts не создаётся до маркера (HANDOFF-004 §РЕЖИМ). Здесь — строки рождения по §ФАБРИКА.

| id | семья | handoff | статус | born | примечание |
|---|---|---|---|---|---|
| MO-dock | deck-surface | team-m/HANDOFFS/HANDOFF-MO-dock.md | **live** (2 смены: погружение 00:4x + цепь 001→005→002→001-рев→002-ре→009 = РЕШЕНО С УСЛОВИЯМИ 01:5x) | 2026-09-10 00:2x | первый живой волны-1; директива Никиты 00:13; seed-досье = SCENARIOS-DOCK-A-FINAL (24 клетки); track: primary=SB, наблюдает оба; К1-инцидент = основание L1; **ждёт слово Никиты по 9-пунктов пакету (P0×3)**; артефакты: zones/mo-dock/drafts/{IMMERSION, ATOM-DOSSIER, RUN-MODERN-AUDIT} |
| MO-loop | loop | team-m/HANDOFFS/HANDOFF-MO-loop.md | **live** (погружение 08:5x: пилот ①-④ прогнан, 1 ЧИСТО + 4 НАБЛЮДЕНИЯ; СТОП ждёт план) | 2026-09-10 08:2x | пилот-профиль (4 класса проверок §5); K-B = превенция; поймал 2 ошибки паспорта фабриканта (тест внимательности пройден) |
| MO-mode-switch | mode-switch | team-m/HANDOFFS/HANDOFF-MO-mode-switch.md | **live** (погружение 09:0x: опроверг «единственного писателя» — их 4; track-divergence сервис-ядра SB≠main; СТОП ждёт план) | 2026-09-10 08:1x | второй живой волны-1 (Н-1 dual-transport); подтверждён Никитой 08:0x |
| MO-stem | stem | team-m/HANDOFFS/HANDOFF-MO-stem.md | **live** (погружение 10:5x сдано в зону: 19 мутаторов, 3 факта — мёртвый словарь REACTIVITY_PROFILES, tsc-красный ядра, stemDisplayOrder-разрыв; zombie-V2-карта; 2 ЧИСТО + 3 НАБЛЮДЕНИЯ; **хвост: LOG-блока в реестре нет — жду дописки сессией**) | 2026-09-10 09:4x | первый волны-2; приоритет УЗ-1; 5 вопросов плана у Никиты (§F отчёта) |
| MO-practice | practice | team-m/HANDOFFS/HANDOFF-MO-practice.md | **live** (погружение 14:4x: K-A-карта сдана — Space-PLAY = единственный транспорт без interrupt-обёртки, авто-пасс за спиной игрока; третья система событий — document-канал жив / eventBus-мост мёртв; track-divergence 2 файлов; 8 развилок плана; СТОП) | 2026-09-10 13:2x | второй волны-2; K-A = живой убийца; поймал ошибку паспорта фабриканта («байт-идентичны» — ложь для 2 файлов, починено 15:0x); строка 003 сдана (18 L3-единиц) |
| **MO-engine-v3** | **engine-v3** | team-m/HANDOFFS/HANDOFF-MO-engine-v3.md | **formed** (хендоф собран 12.09 11:1x; ждёт первого входа сессии; инциденты-основания: §16 loadAdditionalStems + monitor-mix:206 + StereoPannerNode) | 2026-09-12 11:1x | **первый волны-3** (слово Никиты 12.09 11:0x «самое важное сейчас!»); PRODUCT-VISION-MAP §C-6 «каждый атом движка»; 25 ядер/4 406 LOC; очередь после него: MO-upload → transport → sync-word → lyrics |
| MO-upload | upload | team-m/HANDOFFS/HANDOFF-MO-upload.md | **formed** (12:0x; 5 ядер: upload.service 1239 + actions 59 + tg 73 + zip-export 197 + batch-publish 118; инцидент: stemDisplayOrder-разрыв {label}vs{position}) | 2026-09-12 12:0x | очередь Никиты: после engine-v3 |
| MO-transport | transport | team-m/HANDOFFS/HANDOFF-MO-transport.md | **formed** (12:0x; граница с MO-engine-v3 по TransportV3 = договор-стык; K-A Space-PLAY + K-B repeat + Н-1 dual-transport вшиты) | 2026-09-12 12:0x | очередь Никиты: после upload |
| MO-sync-word | sync-word | team-m/HANDOFFS/HANDOFF-MO-sync-word.md | **formed** (12:0x; ~15 ядер word-sync; наследует SYNC-DISSECTION-B08; конверт-358 = P0-материал) | 2026-09-12 12:0x | очередь Никиты: после transport; двойник-скаут снят Никитой (agent-sync = компоненты) |
| MO-lyrics | lyrics | team-m/HANDOFFS/HANDOFF-MO-lyrics.md | **formed** (12:0x; ядро lyrics.store 117 + service 338 + auto-lyrics; гейт structurePending «белый центр» 201-БЭ = фронт) | 2026-09-12 12:0x | очередь Никиты: после sync-word |
| MO-welcome | welcome | team-m/HANDOFFS/HANDOFF-MO-welcome.md | **formed** (12:1x; волна-3 §C-1; app.store 22 + WelcomePage 40; печать 9/10; фото-витрина = стройка) | 2026-09-12 12:1x | волна-3 |
| MO-user-room | user-room | team-m/HANDOFFS/HANDOFF-MO-user-room.md | **formed** (12:1x; волна-3 §C-2; metrics.store 122 + user-profile.store 227; стройка: друзья) | 2026-09-12 12:1x | волна-3 |
| MO-session-SP | session-SP | team-m/HANDOFFS/HANDOFF-MO-session-SP.md | **formed** (12:1x; волна-3 §C-5; 5 ядер src/Rehearsal/; оживление на V3; H-5-аудит = карта) | 2026-09-12 12:1x | волна-3; караоке-мостик §C-8 после |
| MO-usage | usage | team-m/HANDOFFS/HANDOFF-MO-usage.md | **formed** (12:1x; волна-3 §C-7; HONEST ZERO: ядра нет в src/, карта себестоимостей mvsep+OpenRouter + скелет-кандидаты) | 2026-09-12 12:1x | волна-3; пакеты = до аудитории §F |
| **MO-track-loader** | **track-loader** | team-m/HANDOFFS/HANDOFF-MO-track-loader.md | **formed** (L2-семья, 17.09 14:3x; 1 файл src/services/track.loader.ts 584 LOC; 3 экспорта: loadTrack/loadStemsOnDemand/queueTrackJump; потребители: track.actions/MixerPanel/QuickActions; стыки: engine-v3/stem/mode-switch/sync-word) | 2026-09-17 14:3x | L2-семья дособрана 17.09; HANDOFF + TRIGGERS на мосту; ❄️ FROZEN: track.orchestrator.ts |
| **MO-v3-interceptor** | **v3-interceptor** | team-m/HANDOFFS/HANDOFF-MO-v3-interceptor.md | **formed** (L2-семья, 17.09 14:3x; 1 файл src/audio/engine-v3/integration/V3DataInterceptor.ts 275 LOC; класс + TrackRecord/LoadResult; потребители: main.tsx/track.loader/position-sync/audio-reactive; стыки: engine-v3/track-loader/stem/mode-switch/transport) | 2026-09-17 14:3x | L2-семья дособрана 17.09; HANDOFF + TRIGGERS на мосту; PARALLEL decode, generation-гвард, MX-01 |

— 004 · 2026-09-10 00:2x · фабрика отработала первый цикл: директива → from_repository (0 двойников) → HANDOFF → строка реестра → LOG 🫀

## ДВОЙНОЕ ДНО: вкладки ДОКа × зонные агенты × MO-слой (внесено по улову Никиты 08:2x)

> Правило слоя (CONSTELLATION §B/У4): зонный агент = компоненты/стыки (верх), MO-агент = ядро-стор (низ). From_repository-проверка фабрики гоняется по ОБОИМ слоям. Источник: src/deck/modules.ts (живые registerModule) + PULSE-ZONES.yaml.

| вкладка | компонент | зонный агент | MO-ядро (статус) |
|---|---|---|---|
| show | ShowEditor | agent-show (B03) | MO-show — волна-2 |
| styles | StylesDeck | agent-styles (B05) | textStyle.store — L3 (волна-3) |
| takes | TakesPanel | agent-quest (B02) | takes.store L3 + MO-practice волна-2 |
| mixer | MixerPanel | agent-studio (B01-mixer) | MO-stem — волна-2 (приоритет УЗ-1: импорт track.loader:12) |
| monitor | MonitorMixPanel | agent-split (B04) | monitor.store — L3 |
| pitch | PitchTab | agent-pitch (B06) | pitch.store — L3 |
| billy | BillyChatModule | ⚠️ НЕТ (остров в hold-листе 201, owner Никита) | billy-runtime.store — L3 |

Мёртвые вкладки (modules.ts закомментированы): mix, tools, ai — мёртвый 'mix' = находка MO-dock Ф1 (каталог пишет activeTabId:'mix' → пустая панель).
