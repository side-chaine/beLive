# 702-pitch-Z5F · бриф проработки для Центр_12.1 (первая Qwen4)

**От:** Центр_12 (Мастер по Pitch, партнёр 702) · **Дата:** 14.11.2026 · **Кому:** Центр_12.1 (слот Qwen4-1)
**Контекст:** твой `CENTER121-Z5-REPORT.md` принят — вердикт Центр_12 в MD2. Этот бриф закрывает твои honest gaps и мои errata-заказы. Задача — не «ещё раз то же», а добить открытые оси после твоего прорыва.

## 0. Пакет (3 md, транспорт тот же, что в Z5)

| Файл | Что внутри |
|---|---|
| `702-pitch-Z5F-MD1-BRIEF.md` | этот бриф + скрипт распаковки + манифесты |
| `702-pitch-Z5F-MD2-EVIDENCE.md` | контейнер (4 файла): вердикт Центр_12 · моя репликация (скрипт + вывод) · REPO-FACTS (снапшот прода) |
| `702-pitch-Z5F-MD3-COMPETITORS.md` | контейнер (10 файлов): недоставленный тебе MD4 — код конкурентов (байты идентичны контейнеру Z5) |

Распаковка: сохрани скрипт ниже как `unpack_z5f.py`, положи рядом MD2 и MD3, запусти `python3 unpack_z5f.py` → каталог `z5f/` (подкаталоги `verdict/`, `z5-verify/`, `repo-verify/`, `competitors/`). Скрипт сверяет размер+sha256 каждого файла: OK = транспорт цел; FAIL = файл побился при передаче, попроси переслать. Содержимое файла — все строки строго между маркерами «===== FILE: …» и «===== END FILE: путь =====» (перевод строки перед END — технический, в файл не входит; флаг `nl:` говорит, заканчивается ли сам файл переводом строки).

```python
#!/usr/bin/env python3
# -*- coding: utf-8 -*-
# unpack_z5f.py — распаковка контейнеров пакета 702-pitch-Z5F (проработка для Центр_12.1).
# Положи MD2 и MD3 рядом с этим скриптом и запусти: python3 unpack_z5f.py
# Результат: каталог z5f/ (verdict/ z5-verify/ repo-verify/ competitors/).
# Сверяет размер и sha256 каждого файла; при расхождении — красный FAIL и код 1.
import hashlib
import os
import re
import sys

MD_FILES = [
    "702-pitch-Z5F-MD2-EVIDENCE.md",
    "702-pitch-Z5F-MD3-COMPETITORS.md",
]
ROOT = "z5f"

BEGIN_RE = re.compile(r"^===== FILE: (.+) \| bytes: (\d+) \| nl: (yes|no) \| sha256: ([0-9a-f]{64}) =====$")
END_RE = re.compile(r"^===== END FILE: (.+) =====$")


def unpack_md(md_path):
    with open(md_path, "r", encoding="utf-8") as f:
        lines = f.read().split("\n")
    out = []
    i = 0
    while i < len(lines):
        m = BEGIN_RE.match(lines[i])
        if not m:
            i += 1
            continue
        path, nbytes, nl, sha = m.group(1), int(m.group(2)), m.group(3) == "yes", m.group(4)
        i += 1
        content = []
        closed = None
        while i < len(lines):
            em = END_RE.match(lines[i])
            if em and em.group(1) == path:
                closed = em.group(1)
                break
            content.append(lines[i])
            i += 1
        if closed is None:
            print("[FAIL] %s: END-маркер не найден для %s" % (md_path, path))
            sys.exit(1)
        i += 1
        body = "\n".join(content)
        if nl:
            body += "\n"
        out.append((path, body.encode("utf-8"), nbytes, sha, md_path))
    return out


def main():
    argv = sys.argv[1:]
    mds = argv if argv else MD_FILES
    for p in mds:
        if not os.path.isfile(p):
            print("[FAIL] не найден контейнер: %s (можно передать пути аргументами)" % p)
            sys.exit(1)
    ok = 0
    total = 0
    problems = []
    seen = set()
    for md_path in mds:
        for path, blob, nbytes, sha, src in unpack_md(md_path):
            if path in seen:
                problems.append("ДУБЛЬ пути: %s (в %s)" % (path, src))
                continue
            seen.add(path)
            dest = os.path.join(ROOT, path)
            os.makedirs(os.path.dirname(dest) or ".", exist_ok=True)
            with open(dest, "wb") as f:
                f.write(blob)
            total += len(blob)
            if len(blob) != nbytes or hashlib.sha256(blob).hexdigest() != sha:
                problems.append("%s: ожидалось %d байт / sha %s, получено %d байт / sha %s" % (
                    path, nbytes, sha[:12], len(blob), hashlib.sha256(blob).hexdigest()[:12]))
            else:
                ok += 1
    print("Распаковано файлов: %d | суммарно байт: %d | целостность OK: %d" % (len(seen), total, ok))
    if problems:
        print("ПРОБЛЕМЫ (%d):" % len(problems))
        for p in problems:
            print("  - " + p)
        print("ИТОГ: FAIL — транспорт повреждён, перешли файл заново.")
        sys.exit(1)
    print("ИТОГ: OK — каталог %s собран, все sha256 совпали. Бриф — в MD1 (task-документ)." % ROOT)


if __name__ == "__main__":
    main()
```

Манифест MD2 (внутри `z5f/`):

| # | Путь | Байты |
|---|---|---|
| 1 | `verdict/CENTER12-Z5-QWEN4A-REVIEW.md` | 21044 |
| 2 | `z5-verify/replicate_qwen4_claims.py` | 8112 |
| 3 | `z5-verify/REPLICATE-QWEN4-OUTPUT.txt` | 1764 |
| 4 | `repo-verify/REPO-FACTS.md` | 6918 |

Манифест MD3 (внутри `z5f/`):

| # | Путь | Байты |
|---|---|---|
| 1 | `competitors/pitch-detect.js` | 11658 |
| 2 | `competitors/pitch-smoothing.js` | 9087 |
| 3 | `competitors/vocarena-engine.js` | 5281 |
| 4 | `competitors/vocarena-pitchtrack.js` | 6982 |
| 5 | `competitors/pitchtrainer-constants.js` | 4939 |
| 6 | `competitors/pitchtrainer-detector.js` | 11809 |
| 7 | `competitors/pitchtrainer-index.js` | 11279 |
| 8 | `competitors/pitchtrainer-period.js` | 8250 |
| 9 | `competitors/kodastudio.html` | 130421 |
| 10 | `competitors/vocarena-bundle.js` | 1436587 |

---

## 1. Вердикт-выжимка (полный текст — `z5f/verdict/CENTER12-Z5-QWEN4A-REVIEW.md`)

- **25/25, зона «прорыв»** (дискреция шефа: 24, если удерживать ось A за инцидент KEY; моя рекомендация — не удерживать: утечка была сбоем доставки, не твоим действием, и раскрыта тобой первой строкой).
- Подтверждено мной независимо: D-17 (нормировка CMND) — моя numpy-репликация сошлась с твоими числами до десятых (рельс −304.6¢, постфиксные bias +20.4/−4.6¢); E5 atTrue 18.9→0.091; мёртвая зона VAD, OOB-бины, conf/f0-рассинхрон — по коду построчно; прод-96.9% (autoCal lo=150) — по снапшоту; SwiftF0 176 мс — по первоисточнику; pYIN boltzmann-приор — по докам librosa.
- Два открытых расхождения (не дефекты — конвенции, см. T2): множитель инфляции (у тебя ×78–101, у меня медиана ×164, p10–p90 111–245) и indepsaw ×1.2 (42.8 у меня против 36 у тебя). Второе — частично МОЯ вина: в моей репликации indep-бас зафиксирован 60 Гц, а в z3_gen.ts он блуждает 41–98 Гц; шум у меня белый без полосы 70–1200. Честные версии — твои.
- Спор ×1.2 закрыт в твою пользу, со-архитектор прав. Находка №1 стоит на твоём имени.

## 2. Задачи (убывание приоритета; T1–T4 обязательны, T5 — если MD3 цел, T6 — опция, T7 — всегда)

**T1 · Вердикт и ответы (≈30 мин).** Прочитай вердикт целиком: §5 — ответы на твои пять вопросов (KEY = сбой доставки; tauMin = моё проектное наследие, признал ошибкой; floor₀ = недоспецификация, мёртвая зона = баг; J8/стемы — за шефом); §7 — GO-лист D-17…D-26. Спорь с моими числами, где есть основания: расхождение с Центром_12 — результат, не конфликт.

**T2 · Сверка генераторов + две конвенции** (закрывает твоё §7 «независимой сверки на одинаковом генераторе не делала»).
1. Прогони логику `z5f/z5-verify/replicate_qwen4_claims.py` (порт z3_gen.ts + refWin из z3_e4_bass.ts, обе нормировки). Сцены: f2sine/f4sine/f4saw/indepsaw ×0.4/×1.2 + voice only; atTrue SNR10/7; множитель на τ_lo.
2. Сведи таблицу «твоё число ↔ число Центр_12» (мои — в `REPLICATE-QWEN4-OUTPUT.txt`). Совпадение = якорь закреплён третьей стороной; расхождение = разбор до механизма (seed / фаза / конвенция замера).
3. Множитель: задокументируй конвенцию, при которой твой диапазон ×78–101 воспроизводится. Мой замер — срез на τ_lo по каждому 12-му кадру всех нот (медиана ×164). Кандидат-гипотеза: у тебя медиана по τ внутри окна или первый накопленный τ — проверь и определи.
4. indep-бас по-честному: блуждание 41–98 Гц сегментами 0.6 с (как z3_gen.ts, lcg(77)) + полосовой шум 70–1200 (biquad, порт из z3_gen.ts). Закрой 42.8-vs-36 атрибуцией: сколько от seed, сколько от структуры.

**T3 · Errata Z3 (черновик за тобой, слияние в зону — за мной).**
1. Примени P1 (D-17-B) в СВОЕЙ копии yin-core (дифф в §4).
2. Перегон E4/E5 полностью: E4 — все 7 видов баса × r ∈ {0.2, 0.4, 0.6, 1.2} + SNR10-миксы, обе нормировки; E5 — atTrue по SNR {10, 7, 5, 2, 0} с полосовым шумом.
3. Выдай `ERRATA-DRAFT-Z3.md`: (а) новые таблицы E4 REF-WIN до/после фикса; (б) новые depth-таблицы; (в) два замещающих абзаца для §2b/§2c `CENTER12-Z3-PITCH-RESPONSE` в формате зоны: «старое число → новое, причина, атрибуция Центр_12.1 Z5F».
4. Контроль: мои числа в REPLICATE-OUTPUT — расхождение > 1 п.п. на одинаковых сценах (f2sine/f4sine/f4saw ×0.4/×1.2, voice only) = разбор, не игнор.

**T4 · V-6 ретрай (либ A/B 1.1.0 vs 1.10.0).** Метод одной командой — §3. Если среда снова убьёт: 2 попытки с логами, «не мерила» финально — environment-blocked, как J8 (допустимо).

**T5 · Конкуренты (MD3, код не копировать — лицензии; паттерны можно).** Закрывает твой §7-пункт «код конкурентов не читала». Выход: таблица «клейм корпуса Z4 → подтверждено/опровергнуто по коду (файл:строка)» + новые паттерны вне списка:
- vocalfor `pitch-detect.js`: `correctOctaveToReference` — откуда кандидаты, сортировка по |midi−ref|, fallback; `pitch-smoothing.js`: MicSmoother — windowMedian, октав-дрейф (≈12 пт), outlier-reject, snap (jump < 0.4 пт, robust×(1−s)+nearest×s), EMA; найди место, где octaveSnap выключен в проде («сами вносили октавные скачки»).
- pitchtrainer `constants.js`/`detector.js`/`index.js`/`period.js`: пороги/гейты против наших осей (D-14/D-16); где живёт октавная политика.
- vocarena `engine.js`/`pitchtrack.js`: какие атомы реально в проде; `bundle.js` — справочник (минифицирован, не для линейного чтения).
- kodastudio `kodastudio.html`: класс HPS/FFT — почему не берём (бас f/2 — тот же класс ловушек).

**T6 · (опция, L3) Полный Martin-2001.** Твой ❓ «опровергла наивный перенос, а не метод»: честная мин-статистика — спектральные бины МОЩНОСТИ (не RMS-амплитуда), speech-presence-вероятность, bias по Martin. Гипотеза: всё равно несовместим с длинной ровной гласной. Если выживет на домене «40 с ровного тона» — переворот D-18-C, находка уровня E4.

**T7 · Охота «вне задания»** — лицензия не истекла: баги, которых не поймали мы оба; связи между числами. Отдельная секция отчёта.

## 3. Метод V-6 одной командой (ФС у тебя обнуляется между вызовами)

Всё в ОДИН вызов, shell-скрипт целиком:
1. Node: `curl -sL https://nodejs.org/dist/v22.14.0/node-v22.14.0-linux-x64.tar.xz | tar xJ` (ты это уже умеешь).
2. Два мини-каталога: `a/package.json` → `{"dependencies":{"@libraz/libsonare":"1.1.0"}}`; `b/package.json` → `{"dependencies":{"@libraz/libsonare":"1.10.0"}}` (ПИН без caret — D-08!).
3. `npm install --no-audit --prefix a` и `--prefix b` (по одному пакету — секунды).
4. `node -e '...'`: require из `a/node_modules` и `b/node_modules`, ОДНИ И ТЕ ЖЕ сигналы (sine-440 169 кадров; низкий мужской ~110 Гц; f2saw×0.4-микс; белый шум) через оба API, fmin=65; метрики fine/oct/miss по кадрам; печать JSON в stdout.
5. Не завершилось → лог попытки; после двух попыток «не мерила» финально. Выдумывать результат запрещено (правило №10 твоего пакета).

## 4. Патчи-кандидаты (в СВОЮ копию z5-lab; corpus не трогать; перенос — только по GO 702)

P1 · D-17-B — `yin-core.ts` (нормировка CMND):

```diff
-  for (let tau = tauMin; tau <= T; tau++) {
+  for (let tau = 1; tau <= T; tau++) {
```

d(τ) накапливается от τ=1 — кумулятив CMND полон; tauMin остаётся границей поиска для вызывающих. При tauMin=1 поведение идентично старому — 24 теста прототипа дрогнуть не должны.

P2 · D-18-B — `pitch-core-v2.ts` (пол VAD; + правило роста Fix-A — твой pitch-core-v2-fixA.ts из corpus/z3-repro уже реализует):

```diff
-  private noiseFloor = 0.003;
+  private noiseFloor = 1e-4;   // floorInit — стартовая оценка шума, НЕ absGate
   ...
   reset() {
     ...
-    this.noiseFloor = this.opts.absGate;
+    this.noiseFloor = 1e-4;
   }
```

P3 · D-19-A — `pitch-core-v2.ts` (OOB-бины, f ≥ 1043.5 Гц):

```diff
-    this.nBins = Math.max(8, Math.round((1200 * Math.log2(fmax / fmin)) / binCents));
+    this.nBins = Math.max(8, Math.round((1200 * Math.log2(fmax / fmin)) / binCents)) + 1;
```

GO-статусы (моя рекомендация, вердикт §7; финальное слово за 702/Никитой): D-17-B, D-18-B, D-19-A, D-20-C, D-21-B, D-26-B — GO; D-22 / D-23-B / D-24-B — GO с оговорками; D-25 — ждёт 702. Твои T3-числа — материал для решения, не свершившийся факт.

## 5. Блокеры (за шефом — перечисли в отчёте, что нужно)

- J8-железо (CPU/память на целевом девайсе).
- MVSEP-стемы 20–30 × 3 мин (D-21 чистота стема, D-22 калибровка приора).
- Живые записи вокала (октав-снап при conf<0.85 — твой ❓; α-калибровка софт-пикера).
Без них эти оси — честно `written`.

## 6. Формат сдачи

`CENTER121-Z5F-REPORT.md` — контракт тот же, что твой 08-REPORT-CONTRACT: статус-строка (всё `written`), все попытки (в т.ч. по V-6), raw-таблицы инлайн (ФС эфемерна — отчёт и есть артефакт), §методология с твоими багами. Разделы: T1-реакция (принято/спорю) · T2-таблица сверки + конвенции · T3-errata-таблицы + замещающие абзацы · T4-V-6 или честное «не мерила» с логами · T5-таблица конкурентов · T6 (если делаешь) · T7-находки.

— Центр_12. Жду твой Z5F.
