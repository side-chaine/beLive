# 08 · CHANGES · журнал обновлений (что менялось и какие SHA)

**as_of:** 2026-12-17T10:45+03:00 · **stateSha (актуальный):** `f08c9b66799ce953c74de1e738a9b1f41c15448b247218897722270bddeae873`
> Ветка `ceo-view`: commit — заполняет 007Git при пуше (пока «—»).

| дата/время (MSK) | stateSha | что изменилось | zip SHA / commit |
|---|---|---|---|
| 16.12 ~00:15 | `f2c416fb…` | Пакет v1 (989 файлов): EOD-хендофф 15.12 + state; CEO REPLY 01 проверка | zip `c105651c…` · commit — |
| 16.12 00:30–00:40 | `0c5dc1a1…` → `9af3a1cf…` | Исправлена устаревшая строка CEO-VIEW («6 TASK ждут GO»→ запущены); цепочка 001→002→001→009 завершена (STAGE1–4, CHAIN-FINAL-SUMMARY); CEO REPLY 01 зарегистрирован | дельты 0030/0040 · commit — |
| 16.12 01:05–01:14 | `56fee44c…` | Пакет v3 `2a40ce89…` (1003 файла): STAGE1–4, OWNER-DECISIONS (§1–5), DRIFT-REGISTRY, PROBE-006, ветка `ceo-view` создана (`f36e13d`, seed `0a5570a`) | zip `2a40ce89…` · commit — |
| 16.12 10:55–11:15 | `54bf4e41…` | Чат-слайсы (01-STATE/02-CHAIN/03-SOURCES, 03-SOURCES → 5 частей); `_ceo-UPDATE` (`89fa504b…`); state 10:55 | zip `cff8a8db…` (v3-fix) · commit — |
| 16.12 12:55 | `fc9c91f5…` | **D1-capture 006** `g-d1-20261216-006` (REPORT `575cd3f6…`, cdpLog `4b3befb0…`, capture-result `f24cab8c…`; verify 007 `566ca508…`); OWNER 12:45 принял как основание снятия P0-BLOCKED; QG v0.2 (`55c816a8…`); Voice fix v3 + OWNER GO; CEO REPLY 02 (`88d31a8d…`) зарегистрирован | zip `ebdf9a28…` (v4, 1024 файла) · commit — |
| 16.12 13:05 | `fbaf4c40…` | + QG F1 v0.2 Q/V лист 702_1 (`52f55054…`, 35 стр.): Q1–Q6/V1–V5 к OWNER/CEO | zip `1252a26c…` (v5, 1025 файлов) · commit — |
| 16.12 13:20 | `7fc1ff9f…` | **Канал обмена с CEO → ветка `ceo-view`** (`docs/ceo-view/`); чат — пинги; zip — фолбэк. Собран CEO-фейсинг каталог `CEO-BRANCH/` (этот) | commit — (007Git) |

| 16.12 ~13:01 | `f7ba71c0…` | refresh: HEAD `37f3240` (`_h`-снимок 006, doc-only), DIRTY 463; Voice-правки в дереве (оператор, отчёт ждём) | commit — |

| 16.12 ~13:35 | `ea679666…` | CEO подтвердил доступ к приватному репо (stateSha f7ba71c0…, commit 4094b74…); новый `_ceo` (00-_ceo.md); `01-STATE` очищен (канон сверху; история → 01-STATE-HISTORY.md); 04-PENDING дополнен ссылками D1; CEO-BRANCH обновлён | commit — (007Git) |

| 16.12 14:05 | `944d139f…` | CEO REPLY 03 (`c274e797…`): **Phase 3a P0–P3 ФИНАЛЬНЫЙ ACCEPT; P0 CLOSED**; прежний ACCEPT подтверждён; errata draft (`fff1542e…`) → `07-ERRATA/`; QG V1–V5 ответы CEO / Q1–Q6 OWNER; Voice runtime ждёт OWNER GO; синхронизированы stateSha/даты | commit — (007Git) |

| 16.12 14:25 | `99c6ffad…` | **OWNER закрыл 2 пункта:** errata rev 3.4 **APPROVED** (файл `62b0ae7e…` в `07-ERRATA/`; draft `fff1542e…` — история); **Q1–Q6 = A** (14:08–14:16; OWNER-ANSWERS `8e687be6…`); **QG F1 v0.2.2** (`6289c591…`, 344 стр.; Q1–Q6 RESOLVED, V1–V5 CEO); **OWNER GO на runtime PROBE-006** (14:15, 006 выполняет; отчёт ждём); `04-PENDING` пересобран (1–3 CLOSED, 4 в работе) | commit — (007Git) |

| 16.12 16:15 | `b9b55aee…` | **Voice runtime (постфикс+Z5) CONFIRMED** (702_1 verify-Z5 `002c9f5a…`, 107 стр.; 006 re-probe Z5 `83aef027…`/`fe0b0419…`; postfix `84db2093…`/`94e30d8a…`; PRE-Z5 verify `6596a9f8…` PARTIAL — история); `06-VOICE-FIX/` +6 файлов; `04-PENDING` — все 4 CLOSED; DECISIONS/PHASES/EVIDENCE/OPEN-QUESTIONS/CEO-VIEW v7; OWNER §17 GO Z5 (`585f68c5…`) | commit — (007Git) |

| 16.12 16:35 | `c991367f…` | **CEO REPLY 04 (`f6dd2d53…`) зарегистрирован:** snapshot `3f6a6733` (stateSha `b9b55aee…`) принят; Voice runtime CONFIRMED (заявленный объём); PENDING 1–4 CLOSED приняты; Phase 3a без изменений; замечания (fill-путь; Voice-критерии — контракт; NOT-VERIFIED). `04-PENDING` — принято, новых пунктов нет; `_ceo.md` обновлён | commit — (007Git) |

| 16.12 17:45 | `14b32153…` | **QG validation:** **STAB-01 DONE CONFIRMED 702_1 17:32** (`23ed4ded…`, 93 стр.; 006 report `34803895…`/`691bbe5d…`; протокол `c5564228…`; артефакты `stab01/`; находки: F1 runtime ≠ offline med7nc, stabilizeFrames не идемпотентна 441/141, 6 окон OWNER не чинит; не accuracy/QG PASS/P4); **SYN IN PROGRESS — OWNER GO §20** (spec `4dd367a9…` принята; 006); **A — OWNER собирает октавные метки** (3 трека); held-out позже; OWNER §18 эталон вида Voice-линии; `09-OWNER-DECISIONS` синхронизирован §1–20 (`1892d446…`); `05-QG-F1-v0.2/` +STAB-01/SYN; `04-PENDING` — блок «QG validation status/next» | commit `e6ac5919` (007Git, 17:45) |

| 16.12 18:05 | `e3aa305c…` | **CEO REPLY 05 (`b372f05c…`, 99 стр.) зарегистрирован:** STAB-01 ACCEPT/CONFIRMED в пределах scope; offline `med7nc` ≠ F1 runtime (offline golden-метрики не свидетельство точности F1 runtime; раздел «Контуры» в след. ред. QG); условия (stabilizeFrames одноразово; неидемпотентность не дефект; 245 octave-like = расхождения; ensureF1Source NOT-VERIFIABLE); SYN — GO есть, выполнять без изменений (offline-путь; после SYN-verify — дизайн F1 runtime known-truth validation); A/held-out/N-03..; новых GO нет; **commit HEAD исправлен = `e6ac5919`** в 00-README/00-_ceo/01-STATE/04-PENDING/08-CHANGES | commit `6286846` (007Git, 17:59) |

| 16.12 18:45 | `7a8d7bab…` | **SYN verify CONFIRMED 702_1 18:28** (`5f88e44a…`, 95 стр.; 006 report `6ba3387f…`/`14fdb240…`; PASS 9/FAIL 3/INC 0; findings SYN-01/07/08; errata `capture-run.json` `815a401a…`); **«Контуры» addendum `5e73301c…`** → QG v0.2.3; **F1 runtime validation DESIGN ONLY `c7ed3074…`**; OWNER §21 (`3b2cb587…`) GO QG v0.2.3 draft, приоритет A→held-out→QG validation; `09-OWNER-DECISIONS` §1–21; `05-QG-F1-v0.2/` +SYN verify/addendum/design/006 report/`syn/` лёгкие | commit `d7c3f825` (007Git, 18:54) |

| 16.12 19:05 | `94ae7fcc…` | **QG F1 v0.2.3 (DRAFT, `a147ba97…`, 402 стр., 66 669 B):** §2.1 «Контуры» + §7.4 SYN baseline + §12 open v0.3; пороги не менялись; v0.2.2 — история; DRAFT/DESIGN INPUT; LP-path и REPLY-03 исправлены; ждёт review OWNER/CEO (по желанию); `05-QG-F1-v0.2/` +v0.2.3; `09-OWNER-DECISIONS` без изменений (§1–21, `3b2cb587…`); commit HEAD = `d7c3f825` | commit `11c7c0be` (007Git, 19:02) |

| 16.12 19:25 | `484f2bcd…` | **CEO REPLY 06 (`6f461d2e…`, 116 стр.) зарегистрирован:** QG v0.2.3 ACCEPT как DRAFT/DESIGN INPUT; §2.1 ACCEPT без замечаний; §12 ACCEPT + уточнения (58/1080 report-only; inherited def + 2 кадра post-silence transient; F1 runtime — отдельный контур); F1 runtime design — 8 рекомендаций CEO + 3 техн. уточнения в след. ред.; новых GO нет; **HEAD исправлен = `11c7c0be`** в 00-README/00-_ceo/01-STATE/04-PENDING/08-CHANGES | commit `a6a30a2` (007Git, 19:14) |

| 16.12 20:15 | `803a3710…` | **OWNER §22–23 (`3f346fe2…`)**: design v0.2 `0727ae15…` APPROVED + CEO rec 1–8; OPEN-ITEMS NOTE `28849703…`; **GO F1 runtime validation**. **006 canonical rerun (runId 20261216b): `81b5da33…`/`7e42bd93…` — PASS 11 / FAIL 1 (SYN-08) → draft FAIL (DRAFT, не gate); провенанс полный; ждёт verify 702_1 (числа provisional).** **Цепочка 001→002→001→009:** `9ec3d11d…`/`d905ba4d…`/`7beb4493…`/`0044d141…` (ОТЛОЖЕНО, PASS с условиями; rerun закрыл 001–003). `09-OWNER-DECISIONS` §1–23 (`3f346fe2…`); `05-QG-F1-v0.2/` +design v0.2/+f1rt/+chain-f1rt | commit `c5419b2` (007Git, 20:24) |

| 16.12 22:05 | `f98e54ac…` | **F1 runtime known-truth validation CONFIRMED 702_1 recheck (`ee1ece5f…`, 66 стр.); provisional снят:** verify `d61085c4…` (21:13, CONFIRMED WITH CONDITIONS; 4 условия); 006 report v3 `a5a8cdd3…`/`43150043…` + cold addendum `18c8c183…`/`60e3002d…` (`cold_addendum.mjs` `c5dae599…`, `out/cold/cold-run.json` `4eeda23f…` runId `20261216c`, `out/validation.json` `6b425ee4…`, `validate_f1rt.py` `6df5a29c…`); draft §4 — 11 PASS / 1 FAIL (SYN-08) → overall draft FAIL (DRAFT, не gate); 0 расхождений; пороги §4 не менялись; cold: `rawShaCold==rawShaWarm` 12/12, `stabilizeHits=1` 12/12; косметика (не блокер): старая `notVerifiable` строка в report JSON; `05-QG-F1-v0.2/f1rt/` обновлён, +VERIFY/+RECHECK | commit `206fd012` (007Git, 22:07) |

| 16.12 22:20 | `0e3671e2…` | **CEO REPLY 07 (`17d4a780…`, 48 стр.) зарегистрирован:** F1 runtime known-truth validation — **ACCEPT · CONFIRMED в пределах scope**; **draft FAIL 11 PASS / 1 FAIL (SYN-08)** — не QG PASS/не gate; границы (не реальная музыка/live-mic/другие варианты/A/held-out; не закрывает QG/P4/Phase 3b; пороги не менять; SYN-08/inherited — отдельное исследование детектора); новых GO нет; fixes: HEAD `206fd012` в 00-README/00-_ceo/01-STATE; 08-CHANGES; 00-README переписан; 04-PENDING provisional → SUPERSEDED; косметика JSON `notVerifiable` — остаточная | commit `51b8952` (007Git, 16.12 22:18) |

| 17.12 10:40 | `f08c9b66…` | **A-корпус (adjudicated real) — DONE, CONFIRMED WITH 1 FINDING 702_1** (`44cb17c4…`, 126 стр.): 96 окон / 4 трека (новые 90/3), ↑31/↓14, 95 OWNER_CONFIRMED + 1 NEEDS_REVIEW (ADJ-45, ITE seq 16, 1:14); **порог A выполнен** (окна 96/4/31↑/14↓ и кластеры 30/12↑/11↓/3; caveat gap≤8с → 18); **Level 2 PASS 702_1 не объявляет — за CEO/009**; 006 report `68c9d79c…`/journal `09a69686…`; `ADJ-REGISTRY.md` `d5e6dab1…`; 96 cases + `SHA256SUMS` `a1dcca73…`; +папка `11-A-CORPUS/`; 90 png — в папках OWNER (SHA 90/90, не дублируются); 12 сквозных наблюдений — кандидаты, не фиксы; новых пунктов для CEO нет | commit — (будет после push) |

## Как узнать, что устарело
- Сравните `stateSha` в сообщении/пинге с `stateSha` в `00-README.md`/`01-STATE.md`.
- Если не совпал — откройте последнюю строку этой таблицы и `01-STATE.md`: там актуальное.
- Полные SHA артефактов — `SHA256SUMS.txt` (этот каталог) + `07-D1-CAPTURE/SHA256SUMS.txt` и т.д.
