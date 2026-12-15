# IMMERSION-REPORT · MO-session-SP «Сессия-Хранитель» · 2026-09-17 14:3x

> Собрано 004 по HANDOFF-MO-session-SP.md (12.09 12:1x). Замечание: погружение агентом ещё не проводилось — этот отчёт = **карта семейства по живому коду** (рекогносцировка фабриканта), не отчёт агента-владельца.

## §1 СЕМЬЯ — src/Rehearsal/ (9 файлов, структура проверена 17.09)

| файл | LOC | класс MAP | роль |
|---|---|---|---|
| `src/Rehearsal/store/rehearsal-session.store.ts` | ~44 | L3-ядро | состояние сессии Студент-Педагог |
| `src/Rehearsal/services/signaling-client.ts` | 55 | L3-ядро | сигналинг (WebSocket-клиент) |
| `src/Rehearsal/services/peer-connection.ts` | ? | L3-ядро | WebRTC peer-connection |
| `src/Rehearsal/services/deep-link.service.ts` | ? | L3-ядро | проникновение в сессию по ссылке |
| `src/Rehearsal/bridge/rehearsal-trigger.bridge.ts` | ? | L3-ядро | триггер-мост (event-bus) |
| `src/Rehearsal/bridge/sync-primitives.ts` | ? | стык | синхро-примитивы |
| `src/Rehearsal/types/protocol.types.ts` | ? | стык | типы СО-протокола |
| `src/Rehearsal/workers/clock-scheduler.worker.ts` | ? | стык | воркер часов (latency-компенсация?) |
| `src/Rehearsal/.gitkeep` | — | — | папка-скелет |

> ⚠️ LOC по 5 файлам не замерены (signaling-client=55, rehearsal-session.store=44 известны из хендофа). Агент-владелец при первом входе обязан перемерить **все 9** и проставить LOC.

## §2 СОСТОЯНИЕ = КАРКАС, ОСТАНОВЛЕННЫЙ НА V3 (база)

- Папка существует, 9 файлов заложены — **но оживление остановлено** из-за v2→v3 миграции (PRODUCT-VISION-MAP §C-5: «база заложена, остановлена из-за v2→v3 — правильно; оживление на V3»)
- Бэкенд-сосед: `gateway/rehearsal/src/index.ts` 71 (Durable Object «rehearsal-DO») — вне src/, вне MAP-167, волна backend-семьи
- H-5-аудит 003_2 = главный источник (сигналинг/DO/peer каркасы)

## §3 ЧТО ДЕЛАТЬ АГЕНТУ-ВЛАДЕЛЬЦУ (первый вход)

1. Перемерить LOC всех 9 файлов семейства
2. Проверить `rehearsal-trigger.bridge.ts` на main vs SB (SB-only wrapper?)
3. Карта стыков: deep-link · event-bus · B01-HUB (центральная плашка) · MO-usage (будущий биллинг) · mode.store
4. Строка в TRIGGERS/003.md «семья session-SP закрыта: N L3-единиц»
5. СТОП — ждать план Никиты

## §4 РЕЖИМ = DRAFT

Журналы — только `team-m/zones/mo-session-SP/drafts/`. Боевой MAP — до маркера.
