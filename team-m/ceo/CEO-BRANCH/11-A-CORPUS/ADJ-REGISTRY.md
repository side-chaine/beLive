# ADJ-REGISTRY · A-CORPUS (adjudicated real) · 2026-12-17

**Владелец реестра:** 702_1 · **Проход с OWNER:** 006 (FULL, вариант Y, dev `http://localhost:3000/beLive/`) · **Канон:** QG F1 v0.2.3 §7.2 (`702_1-QUALITY-GATE-F1-v0.2.3-2026-12-16.md`, `a147ba97…`).
**Источники:** 006 REPORT `team-m/reports/quality-gate/acorpus-006-REPORT-FOR-007-2026-12-17.md` (`68c9d79c2537153356f11bdc30371490696469323437ad774a36df1fa883f1d2`); 006 JOURNAL `team-m/reports/quality-gate/acorpus-006-2026-12-16.md` (`09a69686e9887a46dea054de77ee02025eef006914ec9c1ee60ea85788837c0a`); `_WINDOWS.md` в папках треков; verify `702_1-A-CORPUS-VERIFY-2026-12-17.md`.
**Границы:** READ-ONLY продукт; оригиналы OWNER (`C:\Users\nikit\Desktop\Референсы`) не перемещены; скриншоты остаются в папках треков, их SHA-256 зафиксированы в `cases/ADJ-xx.json` и `_WINDOWS.md`; `excluded_from_training: true`; P (pYIN) и S (SYN) с A не смешиваются.

## 1. Счётчики A-корпуса (2026-12-17)

| Трек | Код | Окна | Октава ↑ | Октава ↓ | Двуголосье / расщепление / na | Кластеры | Статусы | ADJ |
|---|---|---:|---:|---:|---:|---:|---|---|
| legacy: Metallica — The Unforgiven II | MET | 6 | 5 | 1 | 0 | 6 (по одному) | OWNER_CONFIRMED 6 | ADJ-01..06 |
| Linkin Park — From the Inside | FTI | 23 | 18 | 2 | 3 (двуголосье 2, расщепление 1) | 8 (FTI-C1..C8) | OWNER_CONFIRMED 23 | ADJ-07..29 |
| Linkin Park — In The End | ITE | 44 | 1 | 5 | 38 (отскоки без напр. 11; хорошо/эталон 11; полифония/пропуски 15; без подписи 1) | 12 (ITE-K1..K12, derived) | OWNER_CONFIRMED 43 + NEEDS_REVIEW 1 (seq 16, 1:14) | ADJ-30..73 |
| Linkin Park — Breaking the Habit | BTH | 23 | 7 | 6 | 10 (na/пропуски/наблюдения) | 10 (BTH-K1..K10, derived) | OWNER_CONFIRMED 23 | ADJ-74..96 |
| **ИТОГО A** | — | **96** (6 legacy + 90 новых) | **31** (26 новых + 5 legacy) | **14** (13 новых + 1 legacy) | 51 новых не-октавных | **30** новых кластеров | 95 OWNER_CONFIRMED + 1 NEEDS_REVIEW | ADJ-01..96 |

**По новым 3 трекам (без legacy):** 90 окон / 3 трека / октава ↑26 / ↓13 / не-октавных 51 (двуголосье 2, расщепление 1, наблюдения 48); OWNER_CONFIRMED 89 + NEEDS_REVIEW 1 (ITE seq 16, 1:14).

## 2. Порог Level 2 (QG F1 v0.2.3 §7.2): ≥20 окон / ≥3 трека / ≥8↑ / ≥5↓

| Счёт | Окон | Треков | ↑ | ↓ | Порог |
|---|---:|---:|---:|---:|---|
| Формальный по окнам (новые 3 трека) | 90 | 3 | 26 (окт.) | 13 (окт.) | **выполнен** |
| Формальный по окнам (все, с legacy) | 96 | 4 | 31 | 14 | **выполнен** |
| Без NEEDS_REVIEW (ITE-16 исключён) | 89 | 3 | 26 | 13 | **выполнен** |
| Кластеры: FTI 8 (C1..C8, 006) + ITE 12 (K1..K12, gap≤5с) + BTH 10 (K1..K10, gap≤5с) | 30 кластеров | 3 | 12 up-кластеров | 11 down-кластеров | **выполнен** (30/3/12/11) |
| Чувствительность: грубая кластеризация gap≤8с (FTI 8 + ITE 3 + BTH 7) | 18 кластеров | 3 | 10 | 9 | **<20 кластеров**; ≥8↑ / ≥5↓ / ≥3 трека выполнены |

**Вывод:** формальный порог Level 2 по окнам выполнен с запасом (90 новых окон / 3 новых трека / 26↑ / 13↓). При кластерном счёте (заявленное правило: FTI — кластеры 006; ITE/BTH — производные 702_1 по близости во времени gap ≤5 с) порог выполнен: 30 кластеров / 12 up / 11 down / 3 трека. При более грубой кластеризации (gap ≤8 с) число кластеров падает до 18 (<20), хотя ≥8↑ / ≥5↓ / ≥3 трека остаются выполненными. **Число окон ≠ независимость:** окна внутри кластера коррелированы; статистическая независимость по счёту окон не заявляется. Level 2 PASS (S+A+P) 702_1 не объявляет — это отдельный вердикт CEO/OWNER; здесь зафиксировано только достижение порога A.

## 3. Треки (синхронизация с шапками `_WINDOWS.md`)

| Код | Папка | mp3 | SHA-256 mp3 | MIDI SHA-256 | png | `_WINDOWS.md` |
|---|---|---|---|---:|---|---|
| FTI | `C:\Users\nikit\Desktop\Референсы\Linkin Park - From the Inside` | `10-from-the-inside._bs6stem_mt_0_vocals.mp3` | `bd8bbe8ac133eb42698ac0d79134e244f03a3d6900322ae6555a6c78c4f1080d` | `63ba6ccc46e91ed4ab1110a1abe8507ab42b6fd55b11461a9cffe22cbc619c31` | 23 | `…\_WINDOWS.md` |
| ITE | `C:\Users\nikit\Desktop\Референсы\Linkin Park - In The End` | `in-the-end._bs6stem_mt_0_vocals.mp3` | `463178096bcbeb785cb036974b7cfc1ce528c00101015bbba9dec79ced745583` | `2da9f63d6cafd10150b50fe08dd97c7f02c5c0eff8a4dfbed5f8784c888df13c` | 44 | `…\_WINDOWS.md` |
| BTH | `C:\Users\nikit\Desktop\Референсы\Linkin Park - Breaking the Habit` | `Linkin Park - Breaking the Habit_vocals.mp3` | `14f04e7b52f66f7499f92f736ad0d74e2b12bba9ceae912fff6b8082c4ad7c41` | `938050d28d34add696aba48e54b134c658bc57042035f1b2402f96bc606477b1` | 23 | `…\_WINDOWS.md` |
| MET | `C:\Users\nikit\Desktop\Референсы\Metallica - The Unforgiven II` | `Metallica - The Unforgiven II_vocals.mp3` | `875b92756902bdbc76cb2d977c153f643f2e2f7f581ee0be61d8cf784f6780a2` | — (legacy) | 9 MorningDaw_* | — (legacy QG §5.1) |

## 4. Кластеры (не считать окна внутри кластера независимыми)

**FTI (006, официальные C1..C8):**

| Кластер | seq | Состав |
|---|---|---|
| FTI-C1 (Pre-Chorus) | 01–04 | ↑3 + двуголосье 1 |
| FTI-C2 (Chorus 1) | 05 | ↓1 |
| FTI-C3 (Verse 2) | 06 | ↑1 |
| FTI-C4 (Pre-Chorus 2) | 07–08 | ↑1 + двуголосье 1 |
| FTI-C5 (Chorus 2) | 09–11 | ↑1 + расщепление 1 + ↓1 |
| FTI-C6 (Chorus 3) | 12–13 | ↑2 (один момент, 2 кадра) |
| FTI-C7 (Chorus 3) | 14–19 | ↑6 |
| FTI-C8 (Chorus 3, «You ×3») | 20–23 | ↑4 |

**ITE (производные 702_1, gap ≤5 с, K1..K12):** K1 [01,02,04]; K2 [03,05]; K3 [06–10]; K4 [11–18]; K5 [19–24]; K6 [25–29] (↓28); K7 [30–33] (↓30); K8 [34]; K9 [35–39] (↓37,↓39); K10 [40]; K11 [41,42] (↑42); K12 [43,44] (↓43).

**BTH (производные 702_1, gap ≤5 с, K1..K10):** K1 [01–05]; K2 [06,07] (↓07); K3 [08] (↓08); K4 [09] (↑09); K5 [10] (↑10); K6 [11] (↑11); K7 [12] (↓12); K8 [13–20] (↑13–16); K9 [21] (↓21); K10 [22,23] (↓22,↓23).

## 5. Классификация ITE (44) и BTH (23) — для сверки

- **ITE:** отскоки 17 = ↓ явно 5 (seq 28, 30, 37, 39, 43) + ↑ явно 1 (seq 42) + без направления 11 (seq 01, 02, 08, 14, 15, 19, 27, 29, 31, 32, 40); хорошо/эталон 11 (seq 10, 11, 13, 22, 33, 34, 35, 36, 38, 41, 44); полифония/мешкование/пропуски 15 (seq 03, 04, 05, 06, 07, 09, 12, 17, 18, 20, 21, 23, 24, 25, 26); без подписи OWNER 1 (seq 16, 1:14) → `NEEDS_REVIEW`.
- **BTH:** ↑7 (seq 09, 10, 11, 13, 14, 15, 16); ↓6 (seq 07, 08, 12, 21, 22, 23); na/наблюдения 10 (seq 01–06, 17–20).
- **FTI:** окт. ↑18 (seq 01, 02, 03, 06, 07, 09, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23); двуголосье 2 (seq 04, 08); ↓2 (seq 05, 11); расщепление 1 (seq 10).

## 6. Intake / аннулирование / дубли

- **FTI серия 1 (16.12 23:44–00:00, 7 кадров) — АННУЛИРОВАНА** (тайм-код замер `0:41 / 2:55`, TrackMap показывал только Pre-Chorus; перезагрузка). В счёт не входит; помечена в `_WINDOWS.md` и журнале; файлов на диске нет. Рабочая серия 2 = seq 01–23 (23 png).
- **FTI intake:** 35 строк = 23 окна (seq 01–23) + 12 не-оконных/дублей: серия 1 (7 кадров), 1:39 (не окно), 2:03 (не окно), 2:11 (не окно), 2:33 (референс), повтор seq 05 (#17, подтверждение). Все 23 seq присутствуют; пропусков нет.
- **ITE intake:** 44 строки = 44 окна (1:1). **BTH intake:** 23 строки = 23 окна (1:1).
- **Дубли SHA:** нет (90 уникальных SHA). **Пропущенные файлы:** нет (23/44/23 png = таблицы `_WINDOWS.md`). **Битые SHA:** нет (все 90 совпали). PNG: 1920×869 (87), 1920×1020 (3).

## 7. Legacy REG-01..06 (ADJ-01..06, QG v0.2.3 §5.1)

| ADJ | Legacy | Окно (с) | Напр. | Заметка |
|---|---|---|---|---|
| ADJ-01 | REG-01 | 372.67–373.10 | up | 6:12.7; 04 B4 vs B3; скриншот + zoom-пакет |
| ADJ-02 | REG-02 | 148.16–148.44 | up | 2:28.2; 04 B4 vs B3 |
| ADJ-03 | REG-03 | 302.93–303.17 | up | 5:03.0; 04 C#5 vs C#4 |
| ADJ-04 | REG-04 | 117.08–117.38 | up | 1:57.1; 04 C#5 vs C#4; заменяет CTRL-05 |
| ADJ-05 | REG-05 | 212.20–212.37 | down | 3:32.2; 04 D#3 vs D#4; = CTRL-01 |
| ADJ-06 | REG-06 | 230.30–230.40 | up | 3:50.3; 04 B4 vs B3; = CTRL-03 |

## 8. Легенда полей `cases/ADJ-xx.json`

- `id` (ADJ-01..96), `legacy_id` (REG-xx или null), `track_code` (FTI/ITE/BTH/MET), `track_title`, `track_file`, `track_sha256`, `seq` (1..N в треке), `time_start_s` (число, с), `time_end_s` (null — в проходе `TBD`, не фиксировался), `time_label`, `timecode` (как на плеере).
- `direction`: `up` / `down` / `na` (na = нет направления / наблюдение); `direction_raw` — как в `_WINDOWS.md` (`↑`, `↓`, `—`, `↑ (двуголосье)`, `— (расщепление)`).
- `window_class`: `octave` (чистое октавное окно: up/down) / `two_voice` (двуголосье) / `split` (расщепление) / `observation` (na/наблюдение); `is_octave_window` (bool).
- `cluster`: FTI-C1..C8 (006) / ITE-K1..K12, BTH-K1..K10 (derived 702_1, gap ≤5 с) / LEGACY-REG-xx; `cluster_source`.
- `label_status`: `OWNER_CONFIRMED` (89 новых + 6 legacy) / `NEEDS_REVIEW` (1: ITE seq 16, 1:14 — без подписи OWNER); `technical_status`: `CONFIRMED` (октава/двуголосье/расщепление) / `UNKNOWN` (na-наблюдения, NEEDS_REVIEW); `role`: `ADJUDICATED_REAL` (октавные окна) / `OBSERVATION` (не-октавные) / `REGRESSION_CONTROL` (legacy); `reference_source`: `OWNER_EAR` / `SCREENSHOT` (ITE-16); `excluded_from_training: true`.
- `screenshot_path` — абсолютный путь в папке трека OWNER; `screenshot_sha256` — SHA-256 файла (совпал с `_WINDOWS.md` 90/90).

## 9. Артефакты

- `adjudicated-real/cases/ADJ-01.json … ADJ-96.json` (96 файлов; 6 legacy + 90 новых) + `cases/SHA256SUMS.txt`.
- `team-m/reports/quality-gate/702_1-A-CORPUS-VERIFY-2026-12-17.md` — независимая верификация/оформление.
- 006: `acorpus-006-REPORT-FOR-007-2026-12-17.md` (`68c9d79c…`), `acorpus-006-2026-12-16.md` (`09a69686…`); копии в мосту `2026-12-17_1026__006__007__A-CORPUS-006-*`.
- Скриншоты: `C:\Users\nikit\Desktop\Референсы\<папка трека>\<КОД>-<seq>-<t_start>-<up|down|na>-<YYYYMMDD-HHMMSS>.png` (23/44/23) + `_WINDOWS.md`; `_playlist-2026-12-16.png` — контекст сессии (не окно).

## 10. Ограничения

- Один проход с OWNER (FULL, вариант Y, dev :3000), не повторяемость; LIVE-mic/перф/др. sr/hop не измерялись.
- A — OWNER-ear adjudication; P (pYIN) и S (SYN) не смешиваются с A; это не QG PASS и не gate Phase 3b.
- `time_end_s` не фиксировался (`TBD`); время начала — по тайм-коду плеера.
- Кластеры ITE/BTH — производные 702_1 (gap ≤5 с), не разметка OWNER; чувствительность к гранулярности указана в §2.
- Окно ITE seq 16 (1:14, ADJ-45) — `NEEDS_REVIEW` (нет подписи OWNER); на порог не влияет.
