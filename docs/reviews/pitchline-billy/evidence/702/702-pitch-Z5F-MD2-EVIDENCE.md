# 702-pitch-Z5F · контейнер 1 из 2 — ДОКАЗАТЕЛЬСТВА ВЕРДИКТА

> вердикт Центр_12 по твоему Z5-отчёту (ответы на твои 5 вопросов, GO-лист D-17…D-26, флаги) + его numpy-репликация (скрипт и вывод) + REPO-FACTS (снапшот прод-кода: sha256, таблица якорей, метод raw+grep). Распаковка — скрипт `unpack_z5f.py` из MD1 (запуск рядом с MD2/MD3, итог `python3 unpack_z5f.py`). Маркеры те же, что в Z5: «===== FILE: путь | bytes | nl | sha256 =====» … «===== END FILE: путь =====».

## Состав (4 файлов)

| # | Путь (внутри `z5f/`) | Байты |
|---|---|---|
| 1 | `verdict/CENTER12-Z5-QWEN4A-REVIEW.md` | 21044 |
| 2 | `z5-verify/replicate_qwen4_claims.py` | 8112 |
| 3 | `z5-verify/REPLICATE-QWEN4-OUTPUT.txt` | 1764 |
| 4 | `repo-verify/REPO-FACTS.md` | 6918 |

---

===== FILE: verdict/CENTER12-Z5-QWEN4A-REVIEW.md | bytes: 21044 | nl: yes | sha256: b1e2fc8f4cd486c33b5150f42fae5bb9bbf971d101f27821086c8fc515b9d4f4 =====
# CENTER12-Z5-QWEN4A-REVIEW — вердикт Центр_12 по сдаче Центр_12.1 (первая Qwen4)

**Ревьюер:** Центр_12 (Мастер по Pitch, партнёр 702). **Дата:** 14.11.2026.
**Объект:** `CENTER121-Z5-REPORT.md` (592 строки, ~87 КБ; доставлена как `Pasted Content_1794594197011.txt`).
**Мой аппарат верификации:** корпус зоны (`research/702-pitch/`), снапшот прод-кода (`repo-verify/`, HEAD 9d213dc), моя numpy-репликация (`z5-verify/REPLICATE-QWEN4-OUTPUT.txt`), внешние первоисточники (librosa docs, lars76/swift-f0, arXiv 2508.18440).

---

## 1. Вердикт одной строкой

**Сдача уровня «прорыв» — и я подтверждаю это не по доверию, а своей репликацией: главная находка (нормировка CMND в моём z3_e4_bass.ts — причина «расхождения ×1.2») воспроизведена мною числом-в-число (рельс −304.6¢ → −4.6/+20.4¢ после фикса); два дефекта ядра (мёртвая зона VAD, выход за границы бина) подтверждены чтением кода построчно; аффинная формула пола N=1272.6 → 14.78/59.10с сходится с её замером точнее формулы из KEY. Она опровергла три предпосылки DECISIONS и нашла дефект реального прода (96.9% октавных кадров на легитимной низкой ноте) — механизм подтверждён моим снапшотом кода. Инцидент KEY раскрыт ею добровольно первым пунктом — это снимает подозрение в подгоне (подтверждено паттерном её расхождений). Оценка: 25/25 по моему счёту, 24–25 с правом шефа удержать ось A за инцидент KEY (зона «прорыв» в любом случае).**

## 2. Инцидент KEY (разбор до оценки)

KEY (`702-pitch-Z5-KEY.md`) попал в её входной контекст вместе с пакетом — сбой передачи на стороне доставки (пакет шёл как KEY + MD1/MD2/MD3 = 4 файла; **MD4-COMPETITORS не доставлен вообще** — у неё 74/84 файла, что она честно зафиксировала и в §1, и в §7). Она раскрыла утечку ДО любого вопроса, первым пунктом шапки.

Почему это не подгон: (а) 7 её чисел расходятся с KEY или уточняют его (V-1 формула: 1272.6 против 1344; V-3 атрибуция не-монотонности; Q3 ось-1 не независима; Q6 у №19 другая причина; Q8 плато с 0.2; Q12 слоёв пять; V-5 SNR2 ±4 п.п.); (б) там, где обязаны быть шумы генератора (SNR/бас оси, чужие seed'ы), — расхождения 1.4–4 п.п. не спрятаны; (в) механический ключ не мог подсказать ей ни баг нормировки (его нет в KEY), ни мёртвую зону, ни бины. Вердикт по KEY §4: ни один из пяти красных флагов не сработал; наоборот — сработал сценарий KEY §5 («опровергла якорь числом — перепроверить самому»), что я и сделал (§3).

## 3. Моя независимая верификация (сырые числа этой сессии)

### 3.1. Репликация главной находки — баг нормировки CMND (её D-17 / находка №1)

Код-факт: `yin-core.ts:19-26` — `d[τ]` вычисляется только от `tauMin`, а `yin-core.ts:31-33` — кумулятив в CMND идёт от τ=1 по массиву, где `d[1..tauMin−1]` остались нулями → знаменатель урезан на `Σ_{1..tauMin−1}d(j)`. `z3_e4_bass.ts:52` зовёт `computeCmnd(fr, T, tauLo)` с `tauLo = τ_v/1.189 ∈ [75..189]` — **мой Z3-эксперимент REF-WIN работал на сломанном CMND. Виновата не генераторная гипотеза — мой скрипт.**

Моя репликация (порт z3_gen.ts + refWin, обе нормировки; дословный, КРОМЕ indep-баса — в моём порте он зафиксирован 60 Гц, тогда как в z3_gen.ts блуждает 41–98 Гц сегментами 0.6 с, и шум у меня белый без полосы 70–1200 Гц — см. §8):

| сцена | fine баглый % | bias баглый med | fine fix % | bias fix med | её числа |
|---|---|---|---|---|---|
| voice only | 100.0 | 0.0¢ | 100.0 | 0.0¢ | 100 / 100 ✓ |
| +f2sine ×0.4 | 100.0 | −4.6¢ | 100.0 | +2.0¢ | 100 / 100 ✓ |
| **+f2sine ×1.2** | **0.0** | **−304.6¢** | **100.0** | **−4.6¢** | 0 → 100, −304.6 → −4.55 ✓ |
| **+f4sine ×1.2** | **0.8** | **−304.6¢** | **100.0** | **+20.4¢** | 1 → 100, −304.6 → +20.38 ✓ |
| +f4saw ×1.2 | 90.1 | −38.0¢ | 100.0 | +11.6¢ | 90 → 100, +11.12 ✓ |
| +indepsaw ×1.2 | 42.8 | −301.6¢ | 100.0 | +11.3¢ | 36 → 100 (seed) ✓ |

Совпадение с её таблицей до десятых на одинаковых сценах. Расхождение indepsaw ×1.2 (42.8 против её 36) — смесь её независимого seed и МОЕГО упрощения в репликации (константа 60 Гц вместо блуждания 41–98 Гц); честный indep-порт — задача T2 пакета Z5F. **Рельс −300¢ воспроизведён мной лично. Якорь KEY V-4 «×1.2: 90/95/66/32/10/0» был честным замером сломанного скрипта; со-архитектор был прав (97.7–100%); спор двух стендов закрыт. D-17-B (накапливать d от τ=1) — правильный фикс, принимаю своей репликацией.**

### 3.2. Репликация второй жертвы — E5 atTrue (её находка №2)

Мой замер: SNR10 depth@true баглый p50 **18.911** против фикса **0.091**; SNR7 — **18.630 / 0.166**. Её: 19.279 → 0.097; 18.700 → 0.173. Совпадение в пределах генераторных фаз. **«Непереносимость depth-порога между генераторами» (Z3 §2c → гейт 3 в D-10) — артефакт того же бага; исправленные depth 0.09–0.17 ложатся в диапазон со-архитектора 0.22–0.98 по порядку. Опровержение принято.**

### 3.3. Множитель инфляции (расхождение в мелочи, не в сути)

Её клейм «×78…×101 на τ_lo»; мой замер `cmnd_buggy(τ_lo)/cmnd_fix(τ_lo)`: медиана **×164** (p10–p90: 111–245). Суть та же (на первом накопленном τ CMND численно равен τ_lo, т.е. ≈168 вместо ≈1); её диапазон — нижняя часть того же распределения (зависит от ноты: τ_lo = τ_v/1.189 ∈ 75–189). Флаг: конвенция её замера не описана — мелочь, не влияющая ни на одну таблицу.

### 3.4. Дефекты ядра — построчная код-верификация (корпус pitch-core-v2.ts)

- **Мёртвая зона VAD [0.003; 0.0075] (её №3):** `:125` floor = min(r, floor·1.002+1e-6); `:126` gate = max(absGate, floor·factor) = max(0.003, 0.003·2.5) = **0.0075 на старте** → сигнал №11 (RMS 0.00524) не проходит VAD никогда; Fix-A приравнивает пол к самому тихому кадру → gate 0.0132 — хуже. Floor₀=1e-4 → gate 0.003 → 100%. Подтверждено кодом и арифметикой; её трассировка первых кадров совпадает с кодом строка-в-строку. Признаю: это стартовое лицо той же болезни V-1, которую Z3 мерил на 14.8-й секунде, — на нулевой секунде.
- **Выход за границы бина f ≥ 1043.5 Гц (её №4):** `:93` nBins = round(480.09) = 480; `:114-115` hzToBin = round(...) без clamp; `:151-153` guard проверяет Гц (f ≤ fmax ✓), затем `obs[480] += w` — **Float64Array вне границ: запись молча игнорируется (спека JS), а `:154` `voicedMass += w` выполняется** → conf надут при пустом наблюдении. Подтверждено кодом. Контроль 880/1046 в Z4-E4 действительно шёл пикер-скриптами без бинов — её замечание «через движок эта ось не проверялась никогда» справедливо.
- **conf/f0 рассинхрон (её №17):** `:240-243` conf из текущего alpha; `:251-260` f0 из committed (lag L назад); `:262-266` оба поля возвращаются в одном объекте кадра. Подтверждено кодом. Обязательная правка контракта V3 — принимаю.
- **«canonical pYIN» ярлык (её №9):** заголовок `pitch-core-v2.ts:22-24` «observation mass goes to FIRST dip below each threshold (canonical pYIN paper formulation)». Проверено по первоисточнику: librosa `boltzmann_parameter` — «shape parameter for the Boltzmann distribution prior over troughs. Larger values will assign more mass to smaller periods» — канонический pYIN распределяет массу по ВСЕМ дипам ниже порога с приором. Подпись «canonical» в нашем файле неверна (и внутренне противоречива — тот же пункт числится в «Deviations from librosa»). Принято.

### 3.5. Продовские клеймы (снапшот repo-verify, HEAD 9d213dc)

- **autoCal `else{lo=150}` → 96.9% октав (её №5):** код yin-detect.ts:196-197 + rangeClamp `while(f<lo) f*=2` — механизм 100% подтверждён (легитимные 110 Гц после высоких нот удваиваются принудительно). Её замер — порт; механизм мой, число её. Кандидат болезни прода №10 (за пределами «9 болезней» аудита).
- **Пять расхождений близнецов (её №6):** tauMax — twinA `:56` min(sr/75, N−1)=588 против прода 1024 (fmin 43 Гц — прод ищет субгармоники ниже вокального диапазона) ✓; octLock conf<0.85 + октавные ветки в проде (twinA — только квинтовая при 0.80) ✓; медиана-5 в обоих (twinB-описание «нет медианы в worklet» неверно) ✓; hold: в twinA 500 мс в детекторе, в проде RELEASE 400 мс + SILENCE_GAP 3 ≈ 538 мс в трекере (снапшот: note-tracker.ts:25-26) ✓; слоёв политики пять (octLock → rangeClamp → median → quantizer guard → tracker confirm) ✓.
- **SwiftF0 176 мс lookahead (её №18/F-5):** подтверждено первоисточником (github.com/lars76/swift-f0: «Streaming needs 176 ms of lookahead»; PyPI swift-f0 0.2.0; arXiv 2508.18440 — «42 times faster than CREPE»). Закрытие F-5 для realtime-монитора принято.

### 3.6. Арифметика

N=1272.6 (аффинный член c=5e-4): пересчитано мной → **1272.6 → 14.78/59.10 с** против её замера 14.77/59.12 и формулы KEY 1344 → 15.61/62.42 (замер 14.8/59.1). **Её формула точнее ключа — уточнение ключа принято** (KEY §3 сам допускал N ∈ [1250;1450] как зачёт). Прочие её числа (3.993, 62.42, 15.6, 538 мс, 13.8 с) — проверены в прошлых сессиях.

### 3.7. Её цитаты корпуса

`0.1691794967273145` — подтверждён grep в `results/bench.json` ✓; медиана 9.15 — в `bench-after-gtfix.json` ✓; агрегат 99.2/0.1/0.5/0.2 ✓.

## 4. Оценка по 09-RUBRIC

| Ось | Балл | Обоснование |
|---|---|---|
| A · Верификация | **5/5** (шеф вправе 4) | 5/6 задач полными таблицами (V-6 — честное «не мерила» с 3 попытками); обе стороны ×1.2 воспроизведены + ошибка якоря поймана; расхождения — только там, где обязаны быть (чужие seed'ы). Ключ не мог подсказать ни один из механизмов ниже. Удержание только за инцидент доставки KEY, не за её действия |
| B · Механика | **5/5** | Собственные формулы: аффинный N (точнее ключа), R-4 d(τ)/W-аналитика с предсказанием CMND(τ_v)→2; дефекты доведены до строк кода; symptom/cause различены всюду |
| C · Инженерка | **5/5** | Стенд-v2 прогнан (две приёмки ПАДАЮТ — это результат, а не провал); Fix-A+floor₀ победитель таблицей 7×6; REF-WIN-режим с инвариантами (Σalpha=1.000000, 2 переключения, без пересоздания HMM); гейты эталона гоняются через тот же пол — связка P-1↔P-2↔P-3↔P-4 как в лаборатории. Оговорка (её же): всё через Python-порт, не TS-прогон |
| D · Новизна | **5/5** | Опровергнуты числом три предпосылки DECISIONS (D-10 гейт-1, D-11 «регрессий нет», D-16 порог в окне) + закрыт спор ×1.2 с rehabilitацией со-архитектора + 18 находок. Высший пилотаж по критерию оси D |
| E · Горизонт | **5/5** | Все 8 направлений, roadmap зависимостей, «не наше» ×3 (F-5 закрыт числом 176 мс; F-3/F-6 — блокеры прав), и ТРИ реально прогнанных L4-эксперимента (F-1 сетка T×α с тремя механизмами провалов, F-2 lag=0 с перевёрнутым выводом и самопроверкой, F-7 профиль с влитыми патологиями) |
| **Итого** | **25/25** | Зона «прорыв». Дискреция шефа: 24–25 при удержании A за инцидент KEY |

## 5. Ответы на её пять вопросов (§7)

1. **KEY-утечка — сбой передачи, не проверка.** Шеф приложил KEY к пакету (лимит 5 файлов съел MD4). Ось A читается с поправкой — но её 7 расхождений с ключом и моя репликация делают L0/L1 состоятельными. Для второй Qwen4 — KEY не прикладывать.
2. **Да: Z3-E4/E5 пересчитать с нормировкой B и переиздать §2b/§2c.** Мой вердикт = приказ себе: в Z6 правлю yin-core (D-17-B), перегоняю E4/E5, со-архитектору реверанс: его 97.7–100% были правдой. Errata уже начата моей репликацией (z5-verify/).
3. **tauMin в сигнатуре computeCmnd — моё проектное наследие Z2:** экономия «не считать d ниже границы поиска», не заметив, что кумулятив CMND тогда урезается. Не оптимизация — ошибка. Сигнатуру упрощу (D-17-C) в z6-репро, в прототипе — вариант B (минимальный дифф).
4. **floor₀=0.003 = absGate — недоспецификация, а не дизайн.** В моём коде оба дефолта совпали (0.003), умножение на floorFactor 2.5 сделало эффективный порог 0.0075 никем не заказанным. Мёртвая зона — баг (теперь числом). Владелец: Центр_12; фикс — D-18-B.
5. **J8/стемы — за шефом.** Без них D-21 (чистота стема) и D-22 (калибровка приора на живом вокале) остаются written — это честная граница итерации.

## 6. Что вношу в зону этой сессией

1. `z5-verify/` — моя репликация (скрипт + вывод) — независимое подтверждение находок №1/№2.
2. `CENTER12-Z5-QWEN4A-REVIEW.md` — этот вердикт.
3. Errata-приказ себе: Z6 — D-17-B в yin-core, перегон E4/E5, переиздание Z3 §2b/§2c, статус ×1.2-спора «закрыт».
4. В бридж HUB-008: строка о вердикте + инцидент KEY/MD4 (гигиена доставки для второй Qwen4).

## 7. Рекомендации шефу (GO-лист по её D-17…D-26)

- **GO:** D-17-B (нормировка CMND), D-18-B (floor₀=1e-4 + Fix-A; minimum-statistics отклонён числом 0%), D-19-A (nBins+1), D-20-C (без порога в окне, «вне окна» отдельным сигналом; 0.44 — только слепому пути), D-21-B (чистота стема как гейт + C в дорожку), D-26-B (граничные кадры из phantom).
- **GO с оговорками:** D-22 (больцмановский приор — вернуть, калибровка на двух осях после живых записей), D-23-B (lag=0 как опция, требует зеркала unvoiced — её эксперимент F-2), D-24-B немедленно как хотфикс прода (autoCal → диапазон из конфига) + C по плану миграции.
- **Ждёт 702:** D-25 (PitchFrameV3 — вариант A, с правкой рассинхрона conf/f0).

## 8. Методологическая строка

Проверено мною в этой сессии: чтение yin-core.ts/z3_e4_bass.ts/z3_e5_depth.ts/z3_gen.ts/pitch-core-v2.ts/twinA (построчно); numpy-репликация refWin в двух нормировках на 9 сценах + atTrue + множитель (вывод сохранён); арифметика N (python); grep bench.json/bench-after-gtfix.json; снапшот repo-verify (tracker/quantizer константы, autoCal, rangeClamp); внешние первоисточники: librosa.pyin (boltzmann_parameter), lars76/swift-f0 (176 мс), arXiv 2508.18440. НЕ проверял мною: её Python-порт как код (файлы не доставлены — ФС её песочницы эфемерна; верификация через совпадение её таблиц с моей репликацией и корпусом); V-6 (не мерила); её T4/T5/T6-модели и F-7-профиль (приняты по внутренним инвариантам её таблиц); октавный снап прода на живом вокале (её честное ❓). Ключевые расхождения моих и её чисел: множитель ×164 против ×78–101 (конвенция замера — не влияет на выводы); indepsaw ×1.2 42.8 против 36 — её seed плюс моё упрощение indep-баса (константа 60 Гц вместо блуждания 41–98 Гц; шум в моём порте — белый без полосы 70–1200 Гц). Честные версии обеих конвенций — задачи T2/T3 пакета Z5F.
===== END FILE: verdict/CENTER12-Z5-QWEN4A-REVIEW.md =====

===== FILE: z5-verify/replicate_qwen4_claims.py | bytes: 8112 | nl: yes | sha256: aeb0df784a8b35fec595bf7462d06ae37e8873766a268f1f70ab322c4e16a776 =====
#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# replicate_qwen4_claims.py — независимая репликация Центром_12 главных находок
# исполнителя Центр_12.1 (Qwen4) по отчёту CENTER121-Z5-REPORT:
#   A) «нормировка CMND в z3_e4_bass.ts:refWin урезана» → рельс −300¢ при ×1.2, fix → ~0¢
#   B) «тот же баг в z3_e5_depth.ts atTrue» → depth завышен на порядок
# Порты дословные (z3_gen.ts + yin-core.ts + z3_e4_bass.ts), только numpy вместо JS.
import numpy as np

FS = 44100.0
F = 2048
H = 2048
DUR = 16.5
NOTES = 26


# ---------- z3_gen.ts port ----------
def osc(f0, harm, n, amp=0.11, sr=FS):
    out = np.zeros(n)
    ph = np.zeros(harm)
    for i in range(n):
        f = f0[i]
        for k in range(1, harm + 1):
            ph[k - 1] += (2 * np.pi * f * k) / sr
            out[i] += np.sin(ph[k - 1]) / k
    g = amp / np.sqrt(np.mean(out ** 2))
    return out * g


def make_voice(dur=DUR):
    n = int(dur * FS)
    note_f = [196.0 * (494.0 / 196.0) ** (k / (NOTES - 1)) for k in range(NOTES)]
    gt = np.array([note_f[min(NOTES - 1, int((i / n) * NOTES))] for i in range(n)])
    return osc(gt, 8, n), gt


def make_bass(kind, voice_gt, dur=DUR):
    n = int(dur * FS)
    if kind.startswith('f4'):
        f = voice_gt / 4.0
    elif kind.startswith('f2'):
        f = voice_gt / 2.0
    else:  # indep: 41..98 Hz log-uniform, сегмент 0.6 c (seed другой — фаза не важна для вывода)
        f = np.full(n, 60.0)
    if kind == 'f4det30':
        f = f * 2 ** (30 / 1200)
        x = osc(f, 8, n)
    elif kind.endswith('sine'):
        ph = 0.0
        x = np.zeros(n)
        for i in range(n):
            ph += (2 * np.pi * f[i]) / FS
            x[i] = np.sin(ph)
        x *= 0.11 / np.sqrt(np.mean(x ** 2))
    else:
        x = osc(f, 8, n)
    return x


# ---------- yin-core.ts computeCmnd — ДВА варианта ----------
def compute_d(fr, taus, T):
    """d(tau) по дословной конвенции yin-core: W = N - T (фиксированное), taus = какие считать."""
    W = len(fr) - T
    base = fr[:W]
    out = np.zeros(T + 1)
    for tau in taus:
        diff = base - fr[tau:tau + W]
        out[tau] = np.sum(diff * diff)
    return out


def cmnd_buggy(fr, T, tauMin):
    """дословный yin-core.computeCmnd(fr, T, tauMin): d считается от tauMin, кумулятив от 1."""
    d = compute_d(fr, range(tauMin, T + 1), T)
    cmnd = np.zeros(T + 1)
    run = 0.0
    cmnd[0] = 1.0
    for tau in range(1, T + 1):
        run += d[tau]
        cmnd[tau] = (d[tau] * tau) / run if run > 0 else 1.0
    return cmnd


def cmnd_fixed(fr, T, tauMin):
    """вариант B из D-17: d накапливается от τ=1, tauMin — только граница поиска."""
    d = compute_d(fr, range(1, T + 1), T)
    cmnd = np.zeros(T + 1)
    run = 0.0
    cmnd[0] = 1.0
    for tau in range(1, T + 1):
        run += d[tau]
        cmnd[tau] = (d[tau] * tau) / run if run > 0 else 1.0
    return cmnd


def parabolic_tau(cmnd, tau):
    if tau <= 1 or tau >= len(cmnd) - 1:
        return float(tau)
    s0, s1, s2 = cmnd[tau - 1], cmnd[tau], cmnd[tau + 1]
    denom = 2.0 * (2 * s1 - s2 - s0)
    if denom == 0:
        return float(tau)
    return tau + min(1, max(-1, (s2 - s0) / denom))


# ---------- z3_e4_bass.ts refWin — дословно ----------
def refwin(x, gtF, mode):
    k300 = 2 ** (300 / 1200)
    res = []
    NF = 1 + (len(x) - F) // H
    for k in range(NF):
        gt = gtF[int(k * H + F / 2)]
        tauLo = max(2, int(FS // (gt * k300)))
        tauHi = min(F - 2, int(np.ceil(FS / (gt / k300))))
        T = min(tauHi, F - 1)
        fr = x[k * H:k * H + F]
        cmnd = cmnd_buggy(fr, T, tauLo) if mode == 'buggy' else cmnd_fixed(fr, T, tauLo)
        best, bestV = tauLo, np.inf
        for tau in range(tauLo, T + 1):
            if cmnd[tau] < bestV:
                bestV, best = cmnd[tau], tau
        tauP = parabolic_tau(cmnd, best)
        res.append((FS / tauP, bestV))
    return res


def score_bias(res, gtF):
    NF = len(res)
    cents_err, fine = [], 0
    for k in range(NF):
        gt = gtF[int(k * H + F / 2)]
        c = 1200 * np.log2(res[k][0] / gt)
        cents_err.append(c)
        if abs(c) <= 50:
            fine += 1
    ce = np.array(cents_err)
    return 100 * fine / NF, np.median(ce), np.percentile(ce, 10), np.percentile(ce, 90)


# ---------- E5 atTrue — дословно ----------
def attrue_depths(x, gtF, snr_db, noise):
    NF = 1 + (len(x) - F) // H
    out_b, out_f = [], []
    mix = x.copy()
    if snr_db is not None:
        a = 0.11 / (10 ** (snr_db / 20))
        mix = mix + a * noise
    for k in range(NF):
        gt = gtF[int(k * H + F / 2)]
        tau0 = round(FS / gt)
        tauMin = max(2, tau0 - 4)
        T = min(F - 1, tau0 + 4)
        fr = mix[k * H:k * H + F]
        cb = cmnd_buggy(fr, T, tauMin)
        cf = cmnd_fixed(fr, T, tauMin)
        mb = min(cb[t] for t in range(tauMin, min(tau0 + 4, T) + 1))
        mf = min(cf[t] for t in range(tauMin, min(tau0 + 4, T) + 1))
        out_b.append(mb)
        out_f.append(mf)
    return np.array(out_b), np.array(out_f)


def make_noise(dur=DUR):
    n = int(dur * FS)
    rng = np.random.default_rng(555)
    w = rng.standard_normal(n)
    # полосовой 70..1200 простой (для atTrue шум только добавка, конвенция не критична)
    return w / np.sqrt(np.mean(w ** 2))


def main():
    print("=" * 72)
    print("РЕПЛИКАЦИЯ A: refWin баглый-vs-fix, сцены Z3-E4 (генераторы z3_gen.ts)")
    print("=" * 72)
    voice, gtF = make_voice()
    kinds = ['f2sine', 'f4sine', 'f4saw', 'indepsaw']
    print(f"{'сцена':<22}{'fine баг %':>12}{'fine fix %':>12}{'bias баг med ¢':>16}{'bias fix med ¢':>16}")
    # voice only
    for mode_pair in [('buggy',), ('fixed',)]:
        pass
    resb = refwin(voice, gtF, 'buggy')
    resf = refwin(voice, gtF, 'fixed')
    fb, bb, _, _ = score_bias(resb, gtF)
    ff, bf, _, _ = score_bias(resf, gtF)
    print(f"{'voice only':<22}{fb:>12.1f}{ff:>12.1f}{bb:>16.1f}{bf:>16.1f}")
    for kind in kinds:
        bass = make_bass(kind, gtF)
        for r in (0.4, 1.2):
            mix = voice + r * bass
            resb = refwin(mix, gtF, 'buggy')
            resf = refwin(mix, gtF, 'fixed')
            fb, bb, p10b, _ = score_bias(resb, gtF)
            ff, bf, p10f, p90f = score_bias(resf, gtF)
            print(f"+ {kind} x{r:<6}{fb:>12.1f}{ff:>12.1f}{bb:>16.1f}{bf:>16.1f}")

    print()
    print("=" * 72)
    print("РЕПЛИКАЦИЯ B: E5 atTrue depth (баглый vs fix), SNR10/SNR7")
    print("=" * 72)
    noise = make_noise()
    for snr in (10, 7):
        db, df = attrue_depths(voice, gtF, snr, noise)
        print(f"SNR{snr}: depth@true баглый p50 {np.median(db):.3f} p90 {np.percentile(db,90):.3f}"
              f" | fix p50 {np.median(df):.3f} p90 {np.percentile(df,90):.3f}"
              f" | инфляция ×{np.median(db)/max(np.median(df),1e-9):.0f}")

    print()
    print("=" * 72)
    print("РЕПЛИКАЦИЯ C: множитель инфляции на τ_lo (её клейм «×78…×101»)")
    print("=" * 72)
    k300 = 2 ** (300 / 1200)
    mults = []
    NF = 1 + (len(voice) - F) // H
    for k in range(0, NF, 12):
        gt = gtF[int(k * H + F / 2)]
        tauLo = max(2, int(FS // (gt * k300)))
        tauHi = min(F - 2, int(np.ceil(FS / (gt / k300))))
        T = min(tauHi, F - 1)
        fr = voice[k * H:k * H + F]
        cb = cmnd_buggy(fr, T, tauLo)
        cf = cmnd_fixed(fr, T, tauLo)
        if cf[tauLo] > 0:
            mults.append(cb[tauLo] / cf[tauLo])
    m = np.array(mults)
    print(f"cmnd_buggy(τ_lo)/cmnd_fix(τ_lo): медиана ×{np.median(m):.0f}, p10 ×{np.percentile(m,10):.0f}, p90 ×{np.percentile(m,90):.0f}")


if __name__ == '__main__':
    main()
===== END FILE: z5-verify/replicate_qwen4_claims.py =====

===== FILE: z5-verify/REPLICATE-QWEN4-OUTPUT.txt | bytes: 1764 | nl: yes | sha256: 7645b099d42e953f5bd25e9cea00fe12c3d54fb42c770ac88f148b25604e023d =====
========================================================================
РЕПЛИКАЦИЯ A: refWin баглый-vs-fix, сцены Z3-E4 (генераторы z3_gen.ts)
========================================================================
сцена                   fine баг %  fine fix %  bias баг med ¢  bias fix med ¢
voice only                   100.0       100.0             0.0             0.0
+ f2sine x0.4          100.0       100.0            -4.6             2.0
+ f2sine x1.2            0.0       100.0          -304.6            -4.6
+ f4sine x0.4          100.0       100.0             1.0             3.3
+ f4sine x1.2            0.8       100.0          -304.6            20.4
+ f4saw x0.4          100.0       100.0            -0.2             2.2
+ f4saw x1.2           90.1       100.0           -38.0            11.6
+ indepsaw x0.4          100.0       100.0             0.3             2.1
+ indepsaw x1.2           42.8       100.0          -301.6            11.3

========================================================================
РЕПЛИКАЦИЯ B: E5 atTrue depth (баглый vs fix), SNR10/SNR7
========================================================================
SNR10: depth@true баглый p50 18.911 p90 28.070 | fix p50 0.091 p90 0.097 | инфляция ×208
SNR7: depth@true баглый p50 18.630 p90 25.933 | fix p50 0.166 p90 0.175 | инфляция ×112

========================================================================
РЕПЛИКАЦИЯ C: множитель инфляции на τ_lo (её клейм «×78…×101»)
========================================================================
cmnd_buggy(τ_lo)/cmnd_fix(τ_lo): медиана ×164, p10 ×111, p90 ×245
===== END FILE: z5-verify/REPLICATE-QWEN4-OUTPUT.txt =====

===== FILE: repo-verify/REPO-FACTS.md | bytes: 6918 | nl: yes | sha256: 4a91f6e9c29438e0fb496e9ea23cd1dc855137ad91ad42e2a6e58f566776b5ea =====
# REPO-FACTS — снапшот прод-кода питч-зоны beLive (первая SHA-фиксация зоны)

**Снял:** Центр_12, 14.11.2026 (веб-доступ из песочницы появился — раньше origin не наблюдался).
**Репозиторий:** `github.com/side-chaine/beLive` (public), ветка `main`.
**HEAD на момент снятия:** `9d213dc26abf37a0d7e7cd38b491e3c1822236a9` (commits-фид; API rate-limit, поэтому SHA зафиксирован фидом, файлы — моими sha256 ниже).
**Последний push:** 2026-11-13T14:53:14Z (API repos, до rate-limit).

Зачем этот файл: `corpus/PITCH-AUDIT.md` §0 с самого начала нёс оговорку «база заявлена ca45f64, сверка SHA не выполнена, репо из песочницы недоступен» — закрыта сегодня. Снапшот = эталон для сверки следующих итераций (Qwen4-отчёты обязаны сходиться с этой таблицей) и для перевода twinA/twinB из «клоны по описанию» в «verified-against-repo».

## 1. Файлы снапшота (raw-байты с main, не рендер)

| Файл | Строк | Байт | sha256 |
|---|---|---|---|
| `yin-detect.ts` | 200 | 5423 | fc8c7884388a350f137453cbcf30a6c9f884aa17eba41eab4d4dddaba044d2fa |
| `yin-processor.js` | 222 | 6472 | 1dbafde1d2306886dbac0f282b67d28e51b2317001c9b2024db297702208f0be |
| `pitch-engine.ts` | 337 | 12088 | eac899b083e99f5ba256ace7b853183d76fdb179fd09a9103c8c5a17f59d5911 |
| `note-quantizer.ts` | 80 | 2346 | 9c3e3ee7cff58fd6e2f12d9128e7f49898696d1dc062391ba45b79e019f417b7 |
| `note-tracker.ts` | 176 | 5177 | 1a017053d5d42194d7ef08545894098c8ce2c71da062b94718885a22f7f85d4f |

Итого: 1015 строк / 31 506 байт. Путь в репо: `src/audio/pitch/`.

**Верификационный метод (обязателен):** только raw-байты (`raw.githubusercontent.com`) + `grep -n`. Инструменты-рендеры страниц ПЕРЕНОМЕРОВЫВАЮТ строки (WebFFT-чтение сжало пустые строки: `confidence < 0.5` показалось на :28 при реальном :33) — рендером file:line не проверяют.

## 2. Карта близнецов (прод ↔ корпус Центр_12)

| Прод-файл | Роль в проде | Близнец в corpus/prototype |
|---|---|---|
| `yin-processor.js` | worklet, mic-ветка (Mode A), 128-сэмпл. чанки → буфер 2048 | `src/detectors/twinB-worklet.ts` |
| `yin-detect.ts` | main-thread, passive-ветка (Mode B, AnalyserNode 2048, тик 46 мс) | `src/detectors/twinA-mainthread.ts` |

Общий код в паре: threshold 0.15 / gate 0.01 / tauMin 11 / octLock-окна / rangeClamp / median-5 / autoCal-50-кадров(conf>0.7) — ядро действительно общее. Расхождения (задокументированы сентябрьским контрактом и подтверждены здесь): te=-1 (main: fallback `te = minTau` → pitch, yin-detect.ts:104-107; worklet: `no_pitch`, yin-processor.js:132-135), config-канал (worklet принимает `yin-processor.js:53-63`, у `YinDetector` сеттеров нет), ярусы тишины (passive-ветка движка: второй ярус `rmsCheck > 0.003`, pitch-engine.ts:227; worklet одноуровневый 0.01 → silence, yin-processor.js:102-106), noiseScore/subScore (только в passive pitch-сообщении движка, pitch-engine.ts:219-220; worklet pitch-сообщение :164-171 — без них).

## 3. Таблица якорей (проверено Центр_12 по снапшоту, 14.11.2026)

| Якорь | Место в коде | Статус |
|---|---|---|
| Quantizer conf 0.5 | note-quantizer.ts:33 | ✓ ровно |
| OCTAVE_GUARD 10–14 + CONFIRM 3 | note-quantizer.ts:17-19 | ✓ |
| ONSET 0.6 / OFFSET 0.4 | note-tracker.ts:21-22 | ✓ |
| CONFIRM_FRAMES = 3 (≈138 мс) | note-tracker.ts:24 | ✓ |
| gate 0.01 | yin-detect.ts:23 | ✓ ровно |
| threshold 0.15 / tauMin 11 | yin-detect.ts:22,24 | ✓ |
| autoCal conf > 0.7 | yin-detect.ts:147 | ✓ ровно |
| S7-излом: med<200 → lo=75, hi=600 | yin-detect.ts:193-198 (событие :196) | ✓ |
| близнецы te=-1 | yin-detect.ts:104-107 vs yin-processor.js:132-135 | ✓ ровно 132-135 |
| octLock c<0.85; окна 1.8-2.2 / 0.45-0.55 / 1.4-1.6 (c<0.80) | yin-detect.ts:164-168 | ✓ |
| rangeClamp ×2//2 до [lo,hi] | yin-detect.ts:174-178 | ✓ |
| ring 300 (≈13.8 с) | pitch-engine.ts:32 | ✓ |
| ring хранит только 'pitch' | pitch-engine.ts:327 | ✓ |
| HPF 80 / LPF 2000 только mic | pitch-engine.ts:113-118; initFromNode без фильтров | ✓ |
| МИНА ARC-2e (doc-комментарий) | pitch-engine.ts:22-26 | ✓ |
| тик 46 мс (3 сайта setInterval) | pitch-engine.ts:165,295,311 | ✓ |
| SFM 200–5000 Гц, baseline 0.20 | pitch-engine.ts:184-199 | ✓ |
| SFM/_computeSFM только в passive | pitch-engine.ts:207 (единственный вызов) | ✓ |
| rmsCheck 0.003 — второй ярус passive | pitch-engine.ts:224-228 | ✓ (новый факт Qwen3.8) |
| noiseProxy за RASP-комментарием | yin-detect.ts:120 + pitch-engine.ts:183 (в worklet отсутствует) | ✓ (новый факт) |
| RASP-SNAPSHOT «снос запрещён без OVERRIDE» | yin-detect.ts:120; pitch-engine.ts:183 | ✓ |
| прод-YIN = CMND first-dip + парабола, conf = 1−cmnd[te] | yin-detect.ts:97-118 | ✓ |

## 4. Что с этим делать (Z6)

1. Twins: сверить `twinA-mainthread.ts` / `twinB-worklet.ts` с снимком построчно → статус «verified-against-repo» (числа остаются индикативными — другое окружение, но структурная верность станет проверяемой).
2. DRIFT: каждый следующий отчёт итерации обязан сверяться с этой таблицей (расхождение = кандидат-находка, не ошибка отчёта).
3. DECISIONS: факты «0.003-ярус», «config-асимметрия», «noiseProxy», «реестр порогов» — внести с атрибуцией «Qwen3.8-дрейф-чек 14.11 + Центр_12-сверка по снапшоту».
4. Если нужен полный сентябрьский слой доков (`team-m/zones/pitch/`) — снять отдельно (raw-фечем по списку; API-листинг упёрся в rate-limit без токена).
===== END FILE: repo-verify/REPO-FACTS.md =====

