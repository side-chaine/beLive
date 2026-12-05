# 702-pitch-Z5 · контейнер 3 из 4 — КОД И ЭКСПЕРИМЕНТЫ — prototype + z3-repro + z4-repro

> npm-пакет прототипа (src/test/results, 24 теста), скрипты E1–E8 и их выводы, Fix-A патч, пикеры Z4. Как распаковать всё — см. `702-pitch-Z5-MD1-TASKS.md` (скрипт `unpack_z5.py` там в шапке). Маркеры: «===== FILE: путь …» … «===== END FILE: путь».

## Состав контейнера 3 (53 файлов)

| # | Путь | Байты |
|---|---|
| 1 | `corpus/prototype/README.md` | 5895 |
| 2 | `corpus/prototype/package.json` | 554 |
| 3 | `corpus/prototype/package-lock.json` | 36498 |
| 4 | `corpus/prototype/vitest.config.ts` | 210 |
| 5 | `corpus/prototype/src/detectors/yin-core.ts` | 2092 |
| 6 | `corpus/prototype/src/detectors/pitch-core-v2.ts` | 11396 |
| 7 | `corpus/prototype/src/detectors/twinA-mainthread.ts` | 4622 |
| 8 | `corpus/prototype/src/detectors/twinB-worklet.ts` | 2236 |
| 9 | `corpus/prototype/src/ref/reference.ts` | 6312 |
| 10 | `corpus/prototype/src/ref/snap.ts` | 2801 |
| 11 | `corpus/prototype/src/bench/signals.ts` | 9973 |
| 12 | `corpus/prototype/src/bench/runner.ts` | 8085 |
| 13 | `corpus/prototype/src/bench/metrics.ts` | 2793 |
| 14 | `corpus/prototype/src/display/snap.ts` | 3830 |
| 15 | `corpus/prototype/test/bench.test.ts` | 4449 |
| 16 | `corpus/prototype/test/cpu.test.ts` | 5275 |
| 17 | `corpus/prototype/test/detectors.test.ts` | 4301 |
| 18 | `corpus/prototype/test/reference.test.ts` | 3486 |
| 19 | `corpus/prototype/test/snap.test.ts` | 2626 |
| 20 | `corpus/prototype/test/snap-display.test.ts` | 1982 |
| 21 | `corpus/prototype/results/bench.json` | 65751 |
| 22 | `corpus/prototype/results/bench-after-gtfix.json` | 1617 |
| 23 | `corpus/prototype/results/bench-libsonare-1.10.0.json` | 65869 |
| 24 | `corpus/prototype/results/cpu.json` | 1734 |
| 25 | `corpus/z3-repro/README.txt` | 3012 |
| 26 | `corpus/z3-repro/z3_gen.ts` | 4608 |
| 27 | `corpus/z3-repro/z3_e2_floor.ts` | 6354 |
| 28 | `corpus/z3-repro/out_e2_floor.txt` | 1213 |
| 29 | `corpus/z3-repro/z3_e3_jitter.ts` | 5070 |
| 30 | `corpus/z3-repro/z3_e3b_check.ts` | 1859 |
| 31 | `corpus/z3-repro/out_e3_jitter.txt` | 989 |
| 32 | `corpus/z3-repro/z3_e4_bass.ts` | 6697 |
| 33 | `corpus/z3-repro/out_e4_bass.txt` | 3807 |
| 34 | `corpus/z3-repro/z3_e5_depth.ts` | 4725 |
| 35 | `corpus/z3-repro/out_e5_depth.txt` | 1068 |
| 36 | `corpus/z3-repro/z3_e7a_lib110.ts` | 2417 |
| 37 | `corpus/z3-repro/out_e7a_lib110.txt` | 1135 |
| 38 | `corpus/z3-repro/out_e7b_lib1100.txt` | 1136 |
| 39 | `corpus/z3-repro/z3_e8_bench.ts` | 2264 |
| 40 | `corpus/z3-repro/bench-after-gtfix.json` | 1617 |
| 41 | `corpus/z3-repro/pitch-core-v2-fixA.ts` | 12060 |
| 42 | `corpus/z3-repro/out_e1_toljs.txt` | 474 |
| 43 | `corpus/z3-repro/lib110/z3_e7b.ts` | 2430 |
| 44 | `corpus/z3-repro/lib110/package.json` | 97 |
| 45 | `corpus/z4-repro/README.txt` | 3554 |
| 46 | `corpus/z4-repro/z4_e1_snap.ts` | 6744 |
| 47 | `corpus/z4-repro/out_z4_e1_snap.txt` | 1849 |
| 48 | `corpus/z4-repro/z4_e2_drift.ts` | 7034 |
| 49 | `corpus/z4-repro/out_z4_e2_drift.txt` | 5220 |
| 50 | `corpus/z4-repro/z4_e3_confgate.ts` | 5938 |
| 51 | `corpus/z4-repro/out_z4_e3_confgate.txt` | 2426 |
| 52 | `corpus/z4-repro/z4_e4_yintol.ts` | 8866 |
| 53 | `corpus/z4-repro/out_z4_e4_yintol.txt` | 1982 |

---

===== FILE: corpus/prototype/README.md | bytes: 5895 | nl: yes | sha256: 585a60d845c9a6ccef76b8d6c94d3b51c3a634022d85d27f96e964ed48bb6711 =====
# Центр_12 — Pitch Prototype (песочница)

Статус: **written** (не wired, не verified — verified только с браузера/устройства по протоколу).
База: `origin/main = ca45f64` (сверка не выполнена: репозиторий недоступен из песочницы — см. PITCH-AUDIT.md §0).

## Что это

Минимальный прототип архитектуры питч-движка + измерительный стенд, доказывающий контракт:

| Модуль | Файл | Роль |
|---|---|---|
| YIN-core | `src/detectors/yin-core.ts` | CMND + параболическая интерполяция + все дипы (общий для всех) |
| twinA | `src/detectors/twinA-mainthread.ts` | as-described клон `yin-detect.ts` (main-thread, tap-ветка) |
| twinB | `src/detectors/twinB-worklet.ts` | as-described клон `yin-processor.js` (ворклет-близнец) |
| **PitchCoreV2** | `src/detectors/pitch-core-v2.ts` | **новый движок**: full-CMND кандидаты → VAD (адаптивный пол + 0.003) → pYIN-lite HMM (Beta(2,18) пороги, 2-слойный fixed-lag Viterbi) → музыкальный слой (нота+центы) |
| Эталон | `src/ref/reference.ts` | офлайн траектория по стему: гэп-филл, трим, гейты, JSON, хеш, сверка с GT |
| Снап | `src/ref/snap.ts` | хроматический vs диатонический снап к тональности |
| Стенд | `src/bench/signals.ts`, `metrics.ts`, `runner.ts` | 14 синтетических сигналов с эталоном по построению + метрики |

## Запуск

```bash
npm install            # @libraz/libsonare@1.1.0 (ПИН, как в репо beLive) + vitest
npm run bench          # полный прогон: 9 детекторов x 14 сигналов x 2 конфига
npm run unit           # юнит-тесты движка/эталона/снапа
npm run cpu            # CPU/память + J8-модель (пишет results/cpu.json)
```

Ожидаемый прогон: **19 тестов зелёные** (проверено standalone-запуском 2026-11-10 и повторным прогоном после чистой переустановки `node_modules`), бенч пишет `results/bench.json` (~26 с на Xeon-классе).

⚠️ Версия ПИНОвана на 1.1.0: если поставить `^` — npm поднимет 1.10.0 и строки либы в таблицах изменятся (см. `results/bench-libsonare-1.10.0.json` — A/B-прогон уже сохранён там).

## Ключевые результаты (Intel Xeon, песочница, 2026-11-10)

Полные таблицы — в `../PITCH-BENCH.md`. Снимка достаточно:

- **PitchCoreV2 (hop 512, 10ц-bins):** octave 0.10%, fifth 0.00%, gross 0.71%, phantom **0**, recall@−30дБн **100%**, settle 0 кадров, CPU 1.15 мс/кадр.
- **PitchCoreV2 dec4 (11.025 кГц):** та же точность, **0.11 мс/кадр** (≈0.8% ядра desktop; оценка J8 1.2–2.4% при каденсе 46 мс).
- twinA (as-descr): **100% фантомов на шуме**, settle 93 мс при as-shipped каденсе.
- libsonare `pitchPyin`: **27–31% октавных ошибок** (системный субоктав-лок при fmin=65; fmin=150 чинит чистые тона, но 100% ошибок на слабой фундаментали и 17% miss на низком мужском).
- Эталон по 12-с стему: coverage 78.5%, meanConf 0.954, медиана |центов| vs GT **0.2**, JSON 62 КБ.

## Перенос в beLive (маппинг)

1. `src/detectors/yin-core.ts`, `pitch-core-v2.ts` → `src/audio/pitch/core/` (plain-модули, без DOM-зависимостей — импортируются и в main-thread, и бандлятся в AudioWorklet через vite `?worklet`).
2. `src/ref/reference.ts` → `src/services/reference/` (офлайн-путь, вызывается из `audio-analysis.service.ts` рядом с `detectKey`).
3. `src/ref/snap.ts` → `src/audio/pitch/music/` (музыкальный слой: key уже в `TrackMeta`).
4. Тесты → `src/audio/pitch/__tests__/` (vitest уже в стеке).
5. `yin-detect.ts` / `yin-processor.js` **не сносить**: RASP-SNAPSHOT-сырьё (`subharmonicRatio`, `yin-detect.ts:120`) остаётся; близнецы выключаются диспатчем после A/B на стенде.
6. FROZEN-зоны не затронуты: патч не правит `engine-v3/*`, `bridges/*`, `vendor/*`.

## Отклонения от канона (задокументированы в коде)

- K порогов = 16 (librosa 100) — то же распределение Beta(2,18), дешевле наблюдение.
- max-переход: формула librosa `35.92 окт/с` с капом 12 полутонов/кадр.
- VAD-гейт с адаптивным шумовым полом — в librosa нет.
- bp-массив аллоцируется на кадр (3.2 КБ/кадр, удержание 0) — оптимизация кольцом описана в PITCH-ARCHITECTURE.md.

## Z3-обновление (13.11.2026)
- `src/bench/signals.ts`: GT vocal-formant-220 теперь по мгновенной f0 (errata джиттера ±66¢ — см. PITCH-BENCH.md и CENTER12-Z3-PITCH-RESPONSE.md); `results/bench-after-gtfix.json` — прогон после фикса (медианы трекинга 8.5-10¢, лаг медианы-5 twinA 14.6¢).
- Скрипты проверок Z3 и Fix-A пола V2 — в `../z3-repro/`.
===== END FILE: corpus/prototype/README.md =====

===== FILE: corpus/prototype/package.json | bytes: 554 | nl: yes | sha256: 0735881ab7626a4dba71d69368aa8556c7af4aaab8ba781893351ae0a4891ec7 =====
{
  "name": "belive-pitch-prototype",
  "version": "0.1.0",
  "private": true,
  "description": "Центр_12 pitch prototype: unified engine core + bench stand + reference + snap (for beLive pitch zone, base ca45f64)",
  "scripts": {
    "test": "vitest run",
    "bench": "vitest run test/bench.test.ts",
    "unit": "vitest run test/detectors.test.ts test/reference.test.ts test/snap.test.ts",
    "cpu": "vitest run test/cpu.test.ts"
  },
  "dependencies": {
    "@libraz/libsonare": "1.1.0"
  },
  "devDependencies": {
    "vitest": "^5.1.0"
  }
}
===== END FILE: corpus/prototype/package.json =====

===== FILE: corpus/prototype/package-lock.json | bytes: 36498 | nl: yes | sha256: 62b29599a1662798108143a2a3c47c2eece43a1989a14b5b6ff63e8d025b60b8 =====
{
  "name": "belive-pitch-prototype",
  "version": "0.1.0",
  "lockfileVersion": 3,
  "requires": true,
  "packages": {
    "": {
      "name": "belive-pitch-prototype",
      "version": "0.1.0",
      "dependencies": {
        "@libraz/libsonare": "1.1.0"
      },
      "devDependencies": {
        "vitest": "^5.1.0"
      }
    },
    "node_modules/@jridgewell/resolve-uri": {
      "version": "3.1.2",
      "resolved": "https://registry.npmjs.org/@jridgewell/resolve-uri/-/resolve-uri-3.1.2.tgz",
      "integrity": "sha512-bRISgCIjP20/tbWSPWMEi54QVPRZExkuD9lJL+UIxUKtwVJA8wW1Trb1jMs1RFXo1CBTNZ/5hpC9QvmKWdopKw==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=6.0.0"
      }
    },
    "node_modules/@jridgewell/sourcemap-codec": {
      "version": "1.6.0",
      "resolved": "https://registry.npmjs.org/@jridgewell/sourcemap-codec/-/sourcemap-codec-1.6.0.tgz",
      "integrity": "sha512-T7jf+5zgsZHwNJ4lvQ7/aezbyk0nNX+zJVWpmHA7VYsEx7a7qr5Rg5IbtJFqkgze5Y2sruq1RUY8Q837Od7iFw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/@jridgewell/trace-mapping": {
      "version": "0.3.31",
      "resolved": "https://registry.npmjs.org/@jridgewell/trace-mapping/-/trace-mapping-0.3.31.tgz",
      "integrity": "sha512-zzNR+SdQSDJzc8joaeP8QQoCQr8NuYx2dIIytl1QeBEZHJ9uW6hebsrYgbz8hJwUQao3TWCMtmfV8Nu1twOLAw==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@jridgewell/resolve-uri": "^3.1.0",
        "@jridgewell/sourcemap-codec": "^1.4.14"
      }
    },
    "node_modules/@libraz/libsonare": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/@libraz/libsonare/-/libsonare-1.1.0.tgz",
      "integrity": "sha512-J6xPM7aDas7BkQd8XmVuYxYQMOe7uOGHi+cPev2zYEfJ4ZFDIQX4pRTAwlwOv/2dx00wgGL4KWqw95WwrXabyQ==",
      "license": "Apache-2.0",
      "engines": {
        "node": ">=18.0.0"
      }
    },
    "node_modules/@oxc-project/types": {
      "version": "0.156.0",
      "resolved": "https://registry.npmjs.org/@oxc-project/types/-/types-0.156.0.tgz",
      "integrity": "sha512-1Duyg48TdJNdyhEB8Xn1L36bT9Pv6GUtlKjHxOys8xkaF/rQq3XJE+bAurSK/AgIz5mGFsb77cn9Pb20+WCScw==",
      "dev": true,
      "license": "MIT",
      "peer": true,
      "funding": {
        "url": "https://github.com/sponsors/oxc-project"
      }
    },
    "node_modules/@rolldown/binding-android-arm-eabi": {
      "version": "1.2.18",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-android-arm-eabi/-/binding-android-arm-eabi-1.2.18.tgz",
      "integrity": "sha512-ubTG+4KlidvioxjOFdsdEa2F6JVGZb8m2ByJUqQ7fYzUeT1cEn194POcsQ10PKH4p//q0YQn4SB3YpSuzcA1Yg==",
      "cpu": [
        "arm"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "android"
      ],
      "peer": true,
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-android-arm64": {
      "version": "1.2.18",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-android-arm64/-/binding-android-arm64-1.2.18.tgz",
      "integrity": "sha512-2Xa1t/JeFGTZn5TbzgPppcCftF8sCVnTNvrIvoSdcZhoFzAuVy1L3xxQUQ4sfWDtwVzg1u6Yi1R3SlJugRNV2Q==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "android"
      ],
      "peer": true,
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-darwin-arm64": {
      "version": "1.2.18",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-darwin-arm64/-/binding-darwin-arm64-1.2.18.tgz",
      "integrity": "sha512-iUzw9HshVvrWci9gVXjxWS7/M/IcLvNo67vu2c/w9zKBz4hIvPRixdUpIW/iCfhldLaq9ER2hecsI9UY5z0/yA==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "darwin"
      ],
      "peer": true,
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-darwin-x64": {
      "version": "1.2.18",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-darwin-x64/-/binding-darwin-x64-1.2.18.tgz",
      "integrity": "sha512-XuDHFzbFEtZl0QGJi92+fmG67tfnp1iZ9VOeDkwasGyTq2VG3/5PnJnvAr+MTzFh/rNScJ3VhN+XpZyyGsN7Jw==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "darwin"
      ],
      "peer": true,
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-freebsd-x64": {
      "version": "1.2.18",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-freebsd-x64/-/binding-freebsd-x64-1.2.18.tgz",
      "integrity": "sha512-MM8opLfsLK15oEXDz6iBc0t3ahu+ew9jsAmha+ovZ33hSwYgqo7YmpRITqFTfW7xA71BLEQ3jJdTsaCmhB1c9w==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "freebsd"
      ],
      "peer": true,
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-linux-arm-gnueabihf": {
      "version": "1.2.18",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-arm-gnueabihf/-/binding-linux-arm-gnueabihf-1.2.18.tgz",
      "integrity": "sha512-J6EoCWiy5RnFQzHrKyHXXevZ9lukQfGpnchX/zG/k/WC2nc9O9XyS1JgA8kI9VxMFggMbCPjpv7LcikriXfehw==",
      "cpu": [
        "arm"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "peer": true,
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-linux-arm64-gnu": {
      "version": "1.2.18",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-arm64-gnu/-/binding-linux-arm64-gnu-1.2.18.tgz",
      "integrity": "sha512-HIkFuLF7CdDeki+1aCZLLbLq0hk/PHntb+z4/YCTo47JbksTD6jJEELIz92tYROmDmvMrNqUMqBi71BkJLDR+A==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "libc": [
        "glibc"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "peer": true,
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-linux-arm64-musl": {
      "version": "1.2.18",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-arm64-musl/-/binding-linux-arm64-musl-1.2.18.tgz",
      "integrity": "sha512-4oqWItLLYt7IceOnElCct8T2ek5p7PmD7LN04TRJRXGo5f3HtKTgGH6PhYRFK4C2ICkq/LMUU0BVPvvlAKhm8g==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "libc": [
        "musl"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "peer": true,
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-linux-ppc64-gnu": {
      "version": "1.2.18",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-ppc64-gnu/-/binding-linux-ppc64-gnu-1.2.18.tgz",
      "integrity": "sha512-+AkRly5SrCEgnPhGRfub7pucASYEC2fTsxZg7VCcnozpA2+Wn/gCYy1t7LuJS67/xyJu/7noYBJncDUkbwgw2A==",
      "cpu": [
        "ppc64"
      ],
      "dev": true,
      "libc": [
        "glibc"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "peer": true,
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-linux-s390x-gnu": {
      "version": "1.2.18",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-s390x-gnu/-/binding-linux-s390x-gnu-1.2.18.tgz",
      "integrity": "sha512-Ttg1r9vVykMnQrE/GwYO9icKtXiuiMfRe/w74xJkeoVuvhRG+WtT6LEMOf58Yl63yd77lhHzO8Y55R8CC3XALA==",
      "cpu": [
        "s390x"
      ],
      "dev": true,
      "libc": [
        "glibc"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "peer": true,
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-linux-x64-gnu": {
      "version": "1.2.18",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-x64-gnu/-/binding-linux-x64-gnu-1.2.18.tgz",
      "integrity": "sha512-xX1Tt4o5jUMma0vJsXp5eRZA9nOuyigb2dKJMMzZRmzMxLYGE9PaKKSqHPzPvSQgM8ZOEacSTQwDQcwWfh0xmQ==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "libc": [
        "glibc"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "peer": true,
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-linux-x64-musl": {
      "version": "1.2.18",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-linux-x64-musl/-/binding-linux-x64-musl-1.2.18.tgz",
      "integrity": "sha512-4VVlGI5K2kociZlW3lSN8VjG3TW5yQIlAcfCdBXMgGjJxZll15Fa4ocRHXHvIVVnwlibCw/NQajJrNDiqqpiiw==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "libc": [
        "musl"
      ],
      "license": "MIT",
      "optional": true,
      "os": [
        "linux"
      ],
      "peer": true,
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-openharmony-arm64": {
      "version": "1.2.18",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-openharmony-arm64/-/binding-openharmony-arm64-1.2.18.tgz",
      "integrity": "sha512-PApTsgH1jLYuyy3tSCz9De82Gq5qXwi7vImVZhEzTgX1C4150Cp5M2ZfL3pLvbCvbEHL0oJeC6pd6podtv8Y5w==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "openharmony"
      ],
      "peer": true,
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-win32-arm64-msvc": {
      "version": "1.2.18",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-win32-arm64-msvc/-/binding-win32-arm64-msvc-1.2.18.tgz",
      "integrity": "sha512-J2XjWjx/SP+4x0H4r6dz3Vzb5WVkg7re40Do9K7HJ3sK2/xcmZrWwakXlSwaMvOkvruLJCD4CL/3wqsIR/thgg==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "win32"
      ],
      "peer": true,
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/binding-win32-x64-msvc": {
      "version": "1.2.18",
      "resolved": "https://registry.npmjs.org/@rolldown/binding-win32-x64-msvc/-/binding-win32-x64-msvc-1.2.18.tgz",
      "integrity": "sha512-XwRJxRQvkuEtS0hIIt29QrqPJ+JzMJSNYHJw4ae/mc6uEarfRG1ceyg4HmmWiBdL/YCb6g7N5BLbSvmRJRYZHw==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "win32"
      ],
      "peer": true,
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      }
    },
    "node_modules/@rolldown/pluginutils": {
      "version": "1.1.0",
      "resolved": "https://registry.npmjs.org/@rolldown/pluginutils/-/pluginutils-1.1.0.tgz",
      "integrity": "sha512-K+NU2HDCEem4sClgHH4ZZXwdJeNFkJo+hRk479DIwdIviAPN2hFJH1KHHwg8CxHQXvi0M5XY4deTXINfIiSG6w==",
      "dev": true,
      "license": "MIT",
      "peer": true
    },
    "node_modules/@types/chai": {
      "version": "5.2.3",
      "resolved": "https://registry.npmjs.org/@types/chai/-/chai-5.2.3.tgz",
      "integrity": "sha512-Mw558oeA9fFbv65/y4mHtXDs9bPnFMZAL/jxdPFUpOHHIXX91mcgEHbS5Lahr+pwZFR8A7GQleRWeI6cGFC2UA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@types/deep-eql": "*",
        "assertion-error": "^2.0.1"
      }
    },
    "node_modules/@types/deep-eql": {
      "version": "4.0.2",
      "resolved": "https://registry.npmjs.org/@types/deep-eql/-/deep-eql-4.0.2.tgz",
      "integrity": "sha512-c9h9dVVMigMPc4bwTvC5dxqtqJZwQPePsWjPlpSOnojbor6pGqdk541lfA7AqFQr5pB1BRdq0juY9db81BwyFw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/@types/estree": {
      "version": "1.0.10",
      "resolved": "https://registry.npmjs.org/@types/estree/-/estree-1.0.10.tgz",
      "integrity": "sha512-lTyOMnOcmRBzdCv6/4zUZCrEhV0xrqQiUZBZtVcbmLHBXKLnN8q89v/wKRF/Q0HbwVsqbIG3o5HDoFl9sduM+g==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/@vitest/mocker": {
      "version": "5.1.0",
      "resolved": "https://registry.npmjs.org/@vitest/mocker/-/mocker-5.1.0.tgz",
      "integrity": "sha512-5umB9/jlWcqVS6fsrFmv5Gdnpu6wAUio/lEOwAmvB7v+lFo/IW2B9FhAD0p19GCULTgMzLCdUmuCDCnAzWgppQ==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@jridgewell/trace-mapping": "0.3.31",
        "@vitest/spy": "5.1.0",
        "estree-walker": "^3.0.3",
        "magic-string": "^1.4.3"
      },
      "funding": {
        "url": "https://opencollective.com/vitest"
      },
      "peerDependencies": {
        "msw": "^2.4.9 || ^3.0.0",
        "vite": "^6.0.0 || ^7.0.0 || ^8.0.0"
      },
      "peerDependenciesMeta": {
        "msw": {
          "optional": true
        },
        "vite": {
          "optional": true
        }
      }
    },
    "node_modules/@vitest/spy": {
      "version": "5.1.0",
      "resolved": "https://registry.npmjs.org/@vitest/spy/-/spy-5.1.0.tgz",
      "integrity": "sha512-2DPO5OMHWKrBngC+fCmTQqemNF0gidRhp3lxbBmRhW+M1XJrfgPpqNqWVevXtn2f2ufD5ZaR1B6B641aAlcX5A==",
      "dev": true,
      "license": "MIT",
      "funding": {
        "url": "https://opencollective.com/vitest"
      }
    },
    "node_modules/assertion-error": {
      "version": "2.0.1",
      "resolved": "https://registry.npmjs.org/assertion-error/-/assertion-error-2.0.1.tgz",
      "integrity": "sha512-Izi8RQcffqCeNVgFigKli1ssklIbpHnCYc6AknXGYoB6grJqyeby7jv12JUQgmTAnIDnbck1uxksT4dzN3PWBA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=12"
      }
    },
    "node_modules/chai": {
      "version": "6.3.0",
      "resolved": "https://registry.npmjs.org/chai/-/chai-6.3.0.tgz",
      "integrity": "sha512-XWAtwJ6OHO+tj0EKCs0Y2UamnyOxseZWltU4x2U2wh8g4AigdjwvtUjvLP2tqkA/avxHEtzxNaqGq/YGNwckKg==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=18"
      }
    },
    "node_modules/detect-libc": {
      "version": "2.1.2",
      "resolved": "https://registry.npmjs.org/detect-libc/-/detect-libc-2.1.2.tgz",
      "integrity": "sha512-Btj2BOOO83o3WyH59e8MgXsxEQVcarkUOpEYrubB0urwnN10yQ364rsiByU11nZlqWYZm05i/of7io4mzihBtQ==",
      "dev": true,
      "license": "Apache-2.0",
      "peer": true,
      "engines": {
        "node": ">=8"
      }
    },
    "node_modules/es-module-lexer": {
      "version": "2.3.2",
      "resolved": "https://registry.npmjs.org/es-module-lexer/-/es-module-lexer-2.3.2.tgz",
      "integrity": "sha512-poHGpORABojJJucnV9KbOavETW8lBVnphkW77ER5/BQ5Fz7oXSoCNek7IH3vR5nRjdsEz926ibFYX8KtLQmdyw==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/estree-walker": {
      "version": "3.0.3",
      "resolved": "https://registry.npmjs.org/estree-walker/-/estree-walker-3.0.3.tgz",
      "integrity": "sha512-7RUKfXgSMMkzt6ZuXmqapOurLGPPfgj6l9uRZ7lRGolvk0y2yocc35LdcxKC5PQZdn2DMqioAQ2NoWcrTKmm6g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@types/estree": "^1.0.0"
      }
    },
    "node_modules/expect-type": {
      "version": "1.4.0",
      "resolved": "https://registry.npmjs.org/expect-type/-/expect-type-1.4.0.tgz",
      "integrity": "sha512-KfYbmpRm0VbLjEvVa9yGwCi9GI34xvi7A/HXYWQO65CSD2u3MczUJSuwXKFIxlGsgBQizV9q5J9NHj4VG0n+pA==",
      "dev": true,
      "license": "Apache-2.0",
      "engines": {
        "node": ">=12.0.0"
      }
    },
    "node_modules/fdir": {
      "version": "6.5.0",
      "resolved": "https://registry.npmjs.org/fdir/-/fdir-6.5.0.tgz",
      "integrity": "sha512-tIbYtZbucOs0BRGqPJkshJUYdL+SDH7dVM8gjy+ERp3WAUjLEFJE+02kanyHtwjWOnwrKYBiwAmM0p4kLJAnXg==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=12.0.0"
      },
      "peerDependencies": {
        "picomatch": "^3 || ^4"
      },
      "peerDependenciesMeta": {
        "picomatch": {
          "optional": true
        }
      }
    },
    "node_modules/fsevents": {
      "version": "2.3.3",
      "resolved": "https://registry.npmjs.org/fsevents/-/fsevents-2.3.3.tgz",
      "integrity": "sha512-5xoDfX+fL7faATnagmWPpbFtwh/R77WmMMqqHGS65C3vvB0YHrgF+B1YmZ3441tMj5n63k0212XNoJwzlhffQw==",
      "dev": true,
      "hasInstallScript": true,
      "license": "MIT",
      "optional": true,
      "os": [
        "darwin"
      ],
      "peer": true,
      "engines": {
        "node": "^8.16.0 || ^10.6.0 || >=11.0.0"
      }
    },
    "node_modules/lightningcss": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss/-/lightningcss-1.33.0.tgz",
      "integrity": "sha512-WkUDrojuJs0xkgGf2udWxa3yGBRxPtxUkB79i6aCZLRgc7PM8fZe9TosfPDcvEpQZbuFASnHYmRLBLUbmLOIIA==",
      "dev": true,
      "license": "MPL-2.0",
      "peer": true,
      "dependencies": {
        "detect-libc": "^2.0.3"
      },
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      },
      "optionalDependencies": {
        "lightningcss-android-arm64": "1.33.0",
        "lightningcss-darwin-arm64": "1.33.0",
        "lightningcss-darwin-x64": "1.33.0",
        "lightningcss-freebsd-x64": "1.33.0",
        "lightningcss-linux-arm-gnueabihf": "1.33.0",
        "lightningcss-linux-arm64-gnu": "1.33.0",
        "lightningcss-linux-arm64-musl": "1.33.0",
        "lightningcss-linux-x64-gnu": "1.33.0",
        "lightningcss-linux-x64-musl": "1.33.0",
        "lightningcss-win32-arm64-msvc": "1.33.0",
        "lightningcss-win32-x64-msvc": "1.33.0"
      }
    },
    "node_modules/lightningcss-android-arm64": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-android-arm64/-/lightningcss-android-arm64-1.33.0.tgz",
      "integrity": "sha512-gEpRTalKdosp4Bb8qWtc2iOgE5SeIHlpS1up9bFq2wAyYhl1UdTObYiHe98zEM9SQvSoqQZ1IQD0JNpg3Ml5pg==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "android"
      ],
      "peer": true,
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-darwin-arm64": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-darwin-arm64/-/lightningcss-darwin-arm64-1.33.0.tgz",
      "integrity": "sha512-Sciaz8eenNTKn9b3t7+xr0ipTp9YxKQY4npwQ3mrRuL0BAVHBLyZxofhaKBAVtzmtRZ/zTyo0/to4B1uWG/Djg==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "darwin"
      ],
      "peer": true,
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-darwin-x64": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-darwin-x64/-/lightningcss-darwin-x64-1.33.0.tgz",
      "integrity": "sha512-Z5UPAxzrjlWNNyGy6i65cJzzvgJ5D3T6wMvs+gWpY9d7qRhANrxqAp6LhxIgZhWEw18RfJTGcRxjuLIBr+m8XQ==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "darwin"
      ],
      "peer": true,
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-freebsd-x64": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-freebsd-x64/-/lightningcss-freebsd-x64-1.33.0.tgz",
      "integrity": "sha512-QQM/Ti/hQajJwCY+RiWuCZ9sdtI/XQk7nDK5vC8kkdwixezOlDgvDx7+RT+QjK6FcFT4MpsuoBnHIo/O3StRRg==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "freebsd"
      ],
      "peer": true,
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-linux-arm-gnueabihf": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-linux-arm-gnueabihf/-/lightningcss-linux-arm-gnueabihf-1.33.0.tgz",
      "integrity": "sha512-N7FVBe6iS24MlM6R/4RBTxGhQheZGs7tiQ9U32UtF75NzP5Q7xWPRqLBCKxlRQRk3rY1jCIPLzx7WzOhuUIRLQ==",
      "cpu": [
        "arm"
      ],
      "dev": true,
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "linux"
      ],
      "peer": true,
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-linux-arm64-gnu": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-linux-arm64-gnu/-/lightningcss-linux-arm64-gnu-1.33.0.tgz",
      "integrity": "sha512-j2v/itmy4HlNxlc6voKXYgBqNi0Ng2LShg4z7GufpEgs05P+2suBVyi9I6YHq5uoVFx9ETin3eCEhLVyXGQnKg==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "libc": [
        "glibc"
      ],
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "linux"
      ],
      "peer": true,
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-linux-arm64-musl": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-linux-arm64-musl/-/lightningcss-linux-arm64-musl-1.33.0.tgz",
      "integrity": "sha512-yiO5ROMuYQgXbC60yjZU5CYSFZGKXL0HFATXt9mHJn1+zW55oCtMI9NfcVhYLMFDL7gV7oBPon/EmMMGg2OvtQ==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "libc": [
        "musl"
      ],
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "linux"
      ],
      "peer": true,
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-linux-x64-gnu": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-linux-x64-gnu/-/lightningcss-linux-x64-gnu-1.33.0.tgz",
      "integrity": "sha512-ar+Ju7LmcN0Jo4FpL4hpFybwNG9/3A/Br5KW2n2jyODg3MEZXaDYADdemoNS+BDNfMgKvylJLj4S5tyRActuAg==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "libc": [
        "glibc"
      ],
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "linux"
      ],
      "peer": true,
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-linux-x64-musl": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-linux-x64-musl/-/lightningcss-linux-x64-musl-1.33.0.tgz",
      "integrity": "sha512-RYiYbkokw0trfKqqzfF55lginwEPrD3OJDfTuJzFs1MK6iFnDenaz1fqLLtX4ITG3OktJQXOeTaw1awrBAlZPw==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "libc": [
        "musl"
      ],
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "linux"
      ],
      "peer": true,
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-win32-arm64-msvc": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-win32-arm64-msvc/-/lightningcss-win32-arm64-msvc-1.33.0.tgz",
      "integrity": "sha512-1K+MPfLSFVpphzpdbfkhlWk6wBrTObBzS2T6db10PNOZgR9GoVsAWzwNyuhUYYbTp23j+4RrncfujZ4uAzXvwA==",
      "cpu": [
        "arm64"
      ],
      "dev": true,
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "win32"
      ],
      "peer": true,
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/lightningcss-win32-x64-msvc": {
      "version": "1.33.0",
      "resolved": "https://registry.npmjs.org/lightningcss-win32-x64-msvc/-/lightningcss-win32-x64-msvc-1.33.0.tgz",
      "integrity": "sha512-OlEICDx/Xl0FqSp4bry8zFnCvGpig3Gl4gCquvYwHuqJKEC1+n9NgDniFvqHGmMv1ZkqDJrDqKKSykTDX+ehuA==",
      "cpu": [
        "x64"
      ],
      "dev": true,
      "license": "MPL-2.0",
      "optional": true,
      "os": [
        "win32"
      ],
      "peer": true,
      "engines": {
        "node": ">= 12.0.0"
      },
      "funding": {
        "type": "opencollective",
        "url": "https://opencollective.com/parcel"
      }
    },
    "node_modules/magic-string": {
      "version": "1.4.5",
      "resolved": "https://registry.npmjs.org/magic-string/-/magic-string-1.4.5.tgz",
      "integrity": "sha512-oLLC2+YvQUfAa+vxoufE/yc1icb87M9iXIRqAoR/2EhE/8cb3SF/+Gi0c2By1B+5Vz2e2vQtUvHiu1+63Znh+w==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@jridgewell/sourcemap-codec": "^1.6.0"
      }
    },
    "node_modules/nanoid": {
      "version": "3.3.20",
      "resolved": "https://registry.npmjs.org/nanoid/-/nanoid-3.3.20.tgz",
      "integrity": "sha512-uKdg2G3GNCKQn9byYOpxbGqrT2fGO5KRt5J/8b3pok8rT6qxGWF6hxMyJiEYtAf+FVyYuD9hRaDqX5uPFYJ4ZQ==",
      "dev": true,
      "funding": [
        {
          "type": "github",
          "url": "https://github.com/sponsors/ai"
        }
      ],
      "license": "MIT",
      "peer": true,
      "bin": {
        "nanoid": "bin/nanoid.cjs"
      },
      "engines": {
        "node": "^10 || ^12 || ^13.7 || ^14 || >=15.0.1"
      }
    },
    "node_modules/obug": {
      "version": "3.0.0",
      "resolved": "https://registry.npmjs.org/obug/-/obug-3.0.0.tgz",
      "integrity": "sha512-5vvB5+W7ePv+p3uqxi+RcW1XAzLW0/hxt3/4X4Lc4qHudzOhmBiBwOY6DRob4WnanAEGvNcLjF+KNOufrUoEQw==",
      "dev": true,
      "funding": [
        "https://github.com/sponsors/sxzz",
        "https://opencollective.com/debug"
      ],
      "license": "MIT",
      "engines": {
        "node": ">=12.20.0"
      }
    },
    "node_modules/picocolors": {
      "version": "1.1.1",
      "resolved": "https://registry.npmjs.org/picocolors/-/picocolors-1.1.1.tgz",
      "integrity": "sha512-xceH2snhtb5M9liqDsmEw56le376mTZkEX/jEb/RxNFyegNul7eNslCXP9FDj/Lcu0X8KEyMceP2ntpaHrDEVA==",
      "dev": true,
      "license": "ISC",
      "peer": true
    },
    "node_modules/picomatch": {
      "version": "4.0.7",
      "resolved": "https://registry.npmjs.org/picomatch/-/picomatch-4.0.7.tgz",
      "integrity": "sha512-qcJu88Q2IWqJsDD529JKMdwGm/dvInW4HvQnRwiH9JtihJvzGOscDtHE3x1pBKeUOTysQ8kVmLnJ2kJu7yhcGA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=12"
      },
      "funding": {
        "url": "https://github.com/sponsors/jonschlinkert"
      }
    },
    "node_modules/postcss": {
      "version": "8.5.32",
      "resolved": "https://registry.npmjs.org/postcss/-/postcss-8.5.32.tgz",
      "integrity": "sha512-LJlKCCAUFKOuZxipUdYw1NzIITEsPcgyOG9LkvRJvuKj/bRzbuRY0ARXvL0pWGpsZvn8jku+LMep2eU0seHp8g==",
      "dev": true,
      "funding": [
        {
          "type": "opencollective",
          "url": "https://opencollective.com/postcss/"
        },
        {
          "type": "tidelift",
          "url": "https://tidelift.com/funding/github/npm/postcss"
        },
        {
          "type": "github",
          "url": "https://github.com/sponsors/ai"
        }
      ],
      "license": "MIT",
      "peer": true,
      "dependencies": {
        "nanoid": "^3.3.20",
        "picocolors": "^1.1.1",
        "source-map-js": "^1.2.2"
      },
      "engines": {
        "node": "^10 || ^12 || >=14"
      }
    },
    "node_modules/rolldown": {
      "version": "1.2.18",
      "resolved": "https://registry.npmjs.org/rolldown/-/rolldown-1.2.18.tgz",
      "integrity": "sha512-C1uuT3UR60SShuCaPQFAAZyefJCWZlAKB02BV3BuPE2Rs4fevRQltEKoFO2tV5W9/eJhU5RieV6vJj3euulfNQ==",
      "dev": true,
      "license": "MIT",
      "peer": true,
      "dependencies": {
        "@oxc-project/types": "=0.156.0",
        "@rolldown/pluginutils": "^1.0.0"
      },
      "bin": {
        "rolldown": "bin/cli.mjs"
      },
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      },
      "optionalDependencies": {
        "@rolldown/binding-android-arm-eabi": "1.2.18",
        "@rolldown/binding-android-arm64": "1.2.18",
        "@rolldown/binding-darwin-arm64": "1.2.18",
        "@rolldown/binding-darwin-x64": "1.2.18",
        "@rolldown/binding-freebsd-x64": "1.2.18",
        "@rolldown/binding-linux-arm-gnueabihf": "1.2.18",
        "@rolldown/binding-linux-arm64-gnu": "1.2.18",
        "@rolldown/binding-linux-arm64-musl": "1.2.18",
        "@rolldown/binding-linux-ppc64-gnu": "1.2.18",
        "@rolldown/binding-linux-s390x-gnu": "1.2.18",
        "@rolldown/binding-linux-x64-gnu": "1.2.18",
        "@rolldown/binding-linux-x64-musl": "1.2.18",
        "@rolldown/binding-openharmony-arm64": "1.2.18",
        "@rolldown/binding-win32-arm64-msvc": "1.2.18",
        "@rolldown/binding-win32-x64-msvc": "1.2.18"
      }
    },
    "node_modules/source-map-js": {
      "version": "1.2.2",
      "resolved": "https://registry.npmjs.org/source-map-js/-/source-map-js-1.2.2.tgz",
      "integrity": "sha512-KGj/8Y43x35aZVDtt+J4mK1hoLGHULMYfSkODJNQjNDC3oW1PqPoxMwo0pLUsWM/UEGzON/NxeHywEfNXNP3Vw==",
      "dev": true,
      "license": "BSD-3-Clause",
      "peer": true,
      "engines": {
        "node": ">=0.10.0"
      }
    },
    "node_modules/std-env": {
      "version": "4.3.0",
      "resolved": "https://registry.npmjs.org/std-env/-/std-env-4.3.0.tgz",
      "integrity": "sha512-OtU/EgQ1kIm5KwqQpBC6ZEMXrZRui11w8zgfTWp8cdO9B8OaPsbA8bTHO2P+HNo1VlUTGMVBwPhydu6poeXiag==",
      "dev": true,
      "license": "MIT"
    },
    "node_modules/tinybench": {
      "version": "6.2.3",
      "resolved": "https://registry.npmjs.org/tinybench/-/tinybench-6.2.3.tgz",
      "integrity": "sha512-Al01C2JIBnO2CXCAPbpAl6sUiOZHeThGtHYNTa51JRw9PyWOCdr+9Ong05R4qg/Sk3+H645E8ov1h2c58ityNw==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=20.0.0"
      }
    },
    "node_modules/tinyexec": {
      "version": "1.3.1",
      "resolved": "https://registry.npmjs.org/tinyexec/-/tinyexec-1.3.1.tgz",
      "integrity": "sha512-GCvB3aoys96IuDFBMcTB46JOR6mdMtAToqwiW8JlWhsoh1mhHi/xn9ss/Dg7N555GiJyEt2qzoG/NHCwM6h1EA==",
      "dev": true,
      "license": "MIT",
      "engines": {
        "node": ">=18"
      }
    },
    "node_modules/tinyglobby": {
      "version": "0.2.17",
      "resolved": "https://registry.npmjs.org/tinyglobby/-/tinyglobby-0.2.17.tgz",
      "integrity": "sha512-wXR/dYpcqKmfWpEdZjiKJOwCNFndD0DMnrW/cYjVGttEkBfVgcLFHoNrlj47mjOVic9yyNu65alsgF4NQyTa2g==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "fdir": "^6.5.0",
        "picomatch": "^4.0.4"
      },
      "engines": {
        "node": ">=12.0.0"
      },
      "funding": {
        "url": "https://github.com/sponsors/SuperchupuDev"
      }
    },
    "node_modules/vite": {
      "version": "8.3.7",
      "resolved": "https://registry.npmjs.org/vite/-/vite-8.3.7.tgz",
      "integrity": "sha512-oxh0dMxrayBr33ScJvvBJ2HBQ2jc1TBrXKR2NyL/MJ9WPuX19mN2DXWUmywKdyw5RFVQBo8hmtb2FMC0LHrnng==",
      "dev": true,
      "license": "MIT",
      "peer": true,
      "dependencies": {
        "lightningcss": "^1.33.0",
        "picomatch": "^4.0.7",
        "postcss": "^8.5.32",
        "rolldown": "~1.2.18",
        "tinyglobby": "^0.2.17"
      },
      "bin": {
        "vite": "bin/vite.js"
      },
      "engines": {
        "node": "^20.19.0 || >=22.12.0"
      },
      "funding": {
        "url": "https://github.com/vitejs/vite?sponsor=1"
      },
      "optionalDependencies": {
        "fsevents": "~2.3.3"
      },
      "peerDependencies": {
        "@types/node": "^20.19.0 || >=22.12.0",
        "@vitejs/devtools": "^0.7.1 || ^0.8.0",
        "esbuild": "^0.27.0 || ^0.28.0",
        "jiti": ">=1.21.0",
        "less": "^4.0.0",
        "sass": "^1.70.0",
        "sass-embedded": "^1.70.0",
        "stylus": ">=0.54.8",
        "sugarss": "^5.0.0",
        "terser": "^5.16.0",
        "tsx": "^4.8.1",
        "yaml": "^2.4.2"
      },
      "peerDependenciesMeta": {
        "@types/node": {
          "optional": true
        },
        "@vitejs/devtools": {
          "optional": true
        },
        "esbuild": {
          "optional": true
        },
        "jiti": {
          "optional": true
        },
        "less": {
          "optional": true
        },
        "sass": {
          "optional": true
        },
        "sass-embedded": {
          "optional": true
        },
        "stylus": {
          "optional": true
        },
        "sugarss": {
          "optional": true
        },
        "terser": {
          "optional": true
        },
        "tsx": {
          "optional": true
        },
        "yaml": {
          "optional": true
        }
      }
    },
    "node_modules/vitest": {
      "version": "5.1.0",
      "resolved": "https://registry.npmjs.org/vitest/-/vitest-5.1.0.tgz",
      "integrity": "sha512-MzmNFnrwa8v8lF1bLxw3UJ4EREwVOVb75VqJZmUDRjJ6EluK/x9th7qTbaeDk41WxE1GxWqmTXcdsfobfH5sOA==",
      "dev": true,
      "license": "MIT",
      "dependencies": {
        "@types/chai": "^5.2.2",
        "@vitest/mocker": "5.1.0",
        "chai": "^6.3.0",
        "es-module-lexer": "^2.3.2",
        "expect-type": "^1.4.0",
        "magic-string": "^1.4.3",
        "obug": "^3.0.0",
        "picomatch": "^4.0.7",
        "std-env": "^4.3.0",
        "tinybench": "^6.2.2",
        "tinyexec": "^1.3.1",
        "tinyglobby": "^0.2.17",
        "why-is-node-running": "3.2.1"
      },
      "bin": {
        "vitest": "vitest.mjs"
      },
      "engines": {
        "node": "^22.12.0 || ^24.0.0 || >=26.0.0"
      },
      "funding": {
        "url": "https://opencollective.com/vitest"
      },
      "peerDependencies": {
        "@edge-runtime/vm": "*",
        "@opentelemetry/api": "^1.9.0",
        "@types/node": "^22.0.0 || >=24.0.0",
        "@vitest/browser-playwright": "5.1.0",
        "@vitest/browser-preview": "5.1.0",
        "@vitest/browser-webdriverio": "^5.0.0-beta.5 || >=5.0.0",
        "@vitest/coverage-istanbul": "5.1.0",
        "@vitest/coverage-v8": "5.1.0",
        "@vitest/ui": "5.1.0",
        "happy-dom": "*",
        "jsdom": "*",
        "vite": "^6.4.0 || ^7.0.0 || ^8.0.0"
      },
      "peerDependenciesMeta": {
        "@edge-runtime/vm": {
          "optional": true
        },
        "@opentelemetry/api": {
          "optional": true
        },
        "@types/node": {
          "optional": true
        },
        "@vitest/browser-playwright": {
          "optional": true
        },
        "@vitest/browser-preview": {
          "optional": true
        },
        "@vitest/browser-webdriverio": {
          "optional": true
        },
        "@vitest/coverage-istanbul": {
          "optional": true
        },
        "@vitest/coverage-v8": {
          "optional": true
        },
        "@vitest/ui": {
          "optional": true
        },
        "happy-dom": {
          "optional": true
        },
        "jsdom": {
          "optional": true
        },
        "vite": {
          "optional": false
        }
      }
    },
    "node_modules/why-is-node-running": {
      "version": "3.2.1",
      "resolved": "https://registry.npmjs.org/why-is-node-running/-/why-is-node-running-3.2.1.tgz",
      "integrity": "sha512-Tb2FUhB4vUsGQlfSquQLYkApkuPAFQXGFzxWKHHumVz2dK+X1RUm/HnID4+TfIGYJ1kTcwOaCk/buYCEJr6YjQ==",
      "dev": true,
      "license": "MIT",
      "bin": {
        "why-is-node-running": "cli.js"
      },
      "engines": {
        "node": ">=20.11"
      }
    }
  }
}
===== END FILE: corpus/prototype/package-lock.json =====

===== FILE: corpus/prototype/vitest.config.ts | bytes: 210 | nl: yes | sha256: 9bde93c5f8b1854b8233528d685e69f1de32ad4c55fc82698f2f6cd32c9e5db5 =====
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    pool: 'forks',
    poolOptions: {
      forks: { execArgv: ['--expose-gc'] },
    },
    testTimeout: 300000,
  },
});
===== END FILE: corpus/prototype/vitest.config.ts =====

===== FILE: corpus/prototype/src/detectors/yin-core.ts | bytes: 2092 | nl: yes | sha256: 30392c6f3130dd961f6c8e3eaf55997d870726e2607432168f3ebc45db2a6d91 =====
/**
 * Shared YIN difference/CMND computation used by all detector variants.
 * Plain, allocation-light implementation (reusable in AudioWorklet bundling).
 */

export interface YinFrame {
  /** cumulative mean normalized difference d'(tau), index = tau */
  cmnd: Float32Array;
  tauMin: number;
  tauMax: number;
}

export function computeCmnd(frame: Float32Array, tauMax: number, tauMin = 1): YinFrame {
  const N = frame.length;
  const T = Math.min(tauMax, N - 1);
  const d = new Float32Array(T + 1);
  // difference function d(tau) = sum_{i=0}^{N-tau-1} (x[i]-x[i+tau])^2 over W = N - tauMax
  const W = N - T;
  for (let tau = tauMin; tau <= T; tau++) {
    let sum = 0;
    for (let i = 0; i < W; i++) {
      const diff = frame[i] - frame[i + tau];
      sum += diff * diff;
    }
    d[tau] = sum;
  }
  // CMND: d'(tau) = d(tau)*tau / sum_{j=1..tau} d(j)
  const cmnd = new Float32Array(T + 1);
  let run = 0;
  cmnd[0] = 1;
  for (let tau = 1; tau <= T; tau++) {
    run += d[tau] || 0;
    cmnd[tau] = run > 0 ? (d[tau] * tau) / run : 1;
  }
  return { cmnd, tauMin, tauMax: T };
}

/** parabolic refinement around integer tau using cmnd values */
export function parabolicTau(cmnd: Float32Array, tau: number): number {
  if (tau <= 1 || tau >= cmnd.length - 1) return tau;
  const s0 = cmnd[tau - 1], s1 = cmnd[tau], s2 = cmnd[tau + 1];
  const denom = 2 * (2 * s1 - s2 - s0);
  if (denom === 0) return tau;
  const delta = (s2 - s0) / denom;
  return tau + Math.max(-1, Math.min(1, delta));
}

/** all local minima of CMND below maxDepth, sorted by tau ascending */
export function allDips(cmnd: Float32Array, tauMin: number, tauMax: number, maxDepth = 1.0): number[] {
  const dips: number[] = [];
  for (let tau = Math.max(2, tauMin + 1); tau < tauMax; tau++) {
    if (cmnd[tau] < cmnd[tau - 1] && cmnd[tau] <= cmnd[tau + 1] && cmnd[tau] < maxDepth) {
      dips.push(tau);
    }
  }
  return dips;
}

export function rms(frame: Float32Array): number {
  let s = 0;
  for (let i = 0; i < frame.length; i++) s += frame[i] * frame[i];
  return Math.sqrt(s / frame.length);
}
===== END FILE: corpus/prototype/src/detectors/yin-core.ts =====

===== FILE: corpus/prototype/src/detectors/pitch-core-v2.ts | bytes: 11396 | nl: yes | sha256: 3a2c5dc021c7da65e572daf466284137984fb674f7282f07190dc5dda437ef21 =====
/**
 * PitchCoreV2 — unified pitch engine core (prototype for beLive pitch zone).
 *
 * Architecture (single source of truth for octave/fifth policy — THE stabilizer):
 *
 *   [detector backend]  ->  [VAD gate]  ->  [HMM stabilizer (pYIN-lite)]  ->  [musical layer]
 *   full CMND dips         adaptive floor    Beta(2,18) thresholds +         midi note + cents
 *   (all candidates,       + absolute        2-layer fixed-lag Viterbi
 *    no single-point        0.003 gate       (voiced bins | unvoiced mirror)
 *    pick)
 *
 * pYIN parameters follow librosa `pitch.py` (verified 2026-11-10):
 *   - threshold weights from Beta(2,18) CDF: I_x(2,18) = 1 - (1-x)^19 - 19x(1-x)^18
 *     (librosa uses 100 uniform thresholds + beta CDF bin masses; we use K=16 by
 *      default — documented deviation for CPU, same distribution shape)
 *   - switch_prob = 0.01 (voiced<->unvoiced), stay 0.99
 *   - pitch states at `binCents` (librosa 10 cents; J8 preset 20 cents)
 *   - max_transition_rate = 35.92 octaves/s -> semitones/frame, capped at 12
 *   - no_trough_prob = 0.01 (no dip below any threshold -> mass to unvoiced)
 *
 * Deviations from librosa (documented, deliberate):
 *   - fixed-lag Viterbi (L frames) instead of full-song Viterbi: bounded latency
 *   - K thresholds 16 (not 100), observation mass goes to FIRST dip below each
 *     threshold (canonical pYIN paper formulation)
 *   - VAD gate with adaptive noise floor (librosa has none)
 *   - octave/fifth policy lives ONLY here — detector/quantizer never override
 */

import { computeCmnd, parabolicTau, rms } from './yin-core';

export interface PitchFrameV2 {
  /** 0 when unvoiced */
  f0: number;
  /** smoothed voiced probability from the HMM (0..1) */
  conf: number;
  voiced: boolean;
  midi: number;
  /** cents deviation from nearest equal-tempered note (-50..+50) */
  cents: number;
  /** raw RMS of the frame (diagnostics) */
  rms: number;
}

export interface CoreOptions {
  fmin?: number;        // default 65.4 (C2)
  fmax?: number;        // default 1046.5 (C6)
  binCents?: number;    // pitch-state resolution; librosa 10, J8 preset 20
  nThresholds?: number; // Beta CDF grid K; librosa 100, default 16
  switchProb?: number;  // 0.01 (librosa)
  noTroughProb?: number;// 0.01 (librosa)
  lag?: number;         // fixed-lag Viterbi commit delay in frames
  absGate?: number;     // absolute RMS gate (competitors 0.003-0.005)
  floorFactor?: number; // adaptive noise floor multiplier
  maxSemitonesCap?: number; // cap of semitones per frame (12)
}

/** Beta(2,18) CDF in closed form (a=2,b=18 integers) */
function beta2_18_cdf(x: number): number {
  const t = Math.min(1, Math.max(0, x));
  return 1 - Math.pow(1 - t, 19) - 19 * t * Math.pow(1 - t, 18);
}

export class PitchEngineV2 {
  private opts: Required<CoreOptions>;
  private nBins: number;
  private thresholds: number[];
  private thrWeights: number[];
  private maxJumpBins: number;
  /** triangle local transition over voiced bins (normalized rows) */
  private localT: Float32Array; // [nBins x nBins] as flat (band-limited build on the fly)
  private alpha: Float32Array;       // forward/Viterbi delta (2*nBins)
  private scratchDelta: Float32Array; // reused per-frame scratch (no per-frame alloc)
  private scratchBp: Int32Array;
  private obsScratch: Float64Array;
  private backptr: Int32Array[] = [];// backpointers ring (lag+1 frames)
  private noiseFloor = 0.003;
  private initialized = false;

  constructor(o: CoreOptions = {}) {
    this.opts = {
      fmin: o.fmin ?? 65.4,
      fmax: o.fmax ?? 1046.5,
      binCents: o.binCents ?? 10,
      nThresholds: o.nThresholds ?? 16,
      switchProb: o.switchProb ?? 0.01,
      noTroughProb: o.noTroughProb ?? 0.01,
      lag: o.lag ?? 3,
      absGate: o.absGate ?? 0.003,
      floorFactor: o.floorFactor ?? 2.5,
      maxSemitonesCap: o.maxSemitonesCap ?? 12,
    };
    const { fmin, fmax, binCents, nThresholds } = this.opts;
    this.nBins = Math.max(8, Math.round((1200 * Math.log2(fmax / fmin)) / binCents));
    // thresholds uniform on [0,1], weights = Beta(2,18) CDF bin masses (librosa style)
    this.thresholds = [];
    this.thrWeights = [];
    for (let k = 0; k < nThresholds; k++) {
      const t0 = k / nThresholds, t1 = (k + 1) / nThresholds;
      this.thresholds.push(t1 === 1 ? 0.999 : t1);
      this.thrWeights.push(beta2_18_cdf(t1) - beta2_18_cdf(t0));
    }
    // local transition width: librosa max_transition_rate=35.92 oct/s
    this.maxJumpBins = 0; // set per call from hop
    this.localT = new Float32Array(0);
    this.alpha = new Float32Array(2 * this.nBins);
    this.scratchDelta = new Float32Array(2 * this.nBins);
    this.scratchBp = new Int32Array(2 * this.nBins);
    this.obsScratch = new Float64Array(this.nBins);
  }

  private binToHz(b: number): number {
    return this.opts.fmin * Math.pow(2, (b * this.opts.binCents) / 1200);
  }
  private hzToBin(f: number): number {
    return Math.round((1200 * Math.log2(f / this.opts.fmin)) / this.opts.binCents);
  }

  /**
   * Process one frame (trailing-edge convention: frame covers [t, t+F)).
   * sr + hop determine HMM max jump. Returns the COMMITTED frame (lag L behind).
   */
  processFrame(frame: Float32Array, sr: number, hop = frame.length): PitchFrameV2 {
    const r = rms(frame);
    // adaptive noise floor: fast attack down, slow release up
    this.noiseFloor = Math.min(r, this.noiseFloor * 1.002 + 1e-6);
    const gate = Math.max(this.opts.absGate, this.noiseFloor * this.opts.floorFactor);
    const passesVad = r >= gate;

    // ---- observation over pitch bins
    const obs = this.obsScratch;
    obs.fill(0);
    let voicedMass = 0;
    let noTroughMass = 0;
    if (passesVad) {
      const tauMax = Math.min(Math.floor(sr / this.opts.fmin), frame.length - 1);
      const { cmnd } = computeCmnd(frame, tauMax, 1);
      const tauMin = Math.max(2, Math.floor(sr / this.opts.fmax) - 2);
      // all local minima (dips) with parabolic refinement
      const dips: { tau: number; depth: number }[] = [];
      for (let tau = tauMin; tau < tauMax; tau++) {
        if (cmnd[tau] < cmnd[tau - 1] && cmnd[tau] <= cmnd[tau + 1] && cmnd[tau] < 1) {
          dips.push({ tau: parabolicTau(cmnd, tau), depth: cmnd[tau] });
        }
      }
      // pYIN observation: for each threshold, first dip below it gets Beta weight
      for (let k = 0; k < this.thresholds.length; k++) {
        const th = this.thresholds[k];
        const first = dips.find(d => d.depth < th);
        if (first) {
          const f = sr / first.tau;
          if (f >= this.opts.fmin && f <= this.opts.fmax) {
            const b = this.hzToBin(f);
            obs[b] += this.thrWeights[k];
            voicedMass += this.thrWeights[k];
          }
        } else {
          noTroughMass += this.thrWeights[k];
        }
      }
    }
    // unvoiced observation mass
    const unvoicedMass = Math.max(0, Math.min(1,
      1 - voicedMass + noTroughMass * this.opts.noTroughProb));
    if (!passesVad) { obs.fill(0); voicedMass = 0; }
    const voicedProbSmoothInput = Math.min(1, voicedMass);

    // ---- HMM step (2*nBins states: v bins, then u mirror)
    const nB = this.nBins;
    const nStates = 2 * nB;
    const maxSemis = Math.min(
      this.opts.maxSemitonesCap,
      Math.max(2, Math.round(35.92 * 12 * (hop / sr))), // librosa max_transition_rate
    );
    // semitones -> bins: 100 cents per semitone
    this.maxJumpBins = Math.max(1, Math.round((maxSemis * 100) / this.opts.binCents));
    // (re)build band if needed
    if (this.localT.length !== nStates) {
      this.localT = new Float32Array(nStates);
      this.alpha = new Float32Array(nStates);
    }

    const alpha = this.alpha;
    const obsV = obs, obsU = unvoicedMass / nB;
    if (!this.initialized) {
      const init = 1 / nStates;
      for (let s = 0; s < nStates; s++) alpha[s] = init;
      this.initialized = true;
    }

    // Viterbi delta update with backpointers
    const W = this.maxJumpBins;
    const sw = this.opts.switchProb;
    const stay = 1 - sw;
    const newDelta = this.scratchDelta;
    // bp is stored in the traceback ring -> must be a fresh snapshot each frame
    // (3.8 KB/frame @ 10-cent bins; see ARCHITECTURE for the ring-buffer optimization)
    const bp = new Int32Array(nStates);
    bp.fill(-1);

    // precompute best predecessor per voiced bin: argmax over voiced sources (local)
    // transition: v_b' <- {v_b (|b-b'|<=W, triangle), u_b' (switch)} ; u_b' <- {v_b' (switch), u_b' (stay)}
    for (let b2 = 0; b2 < nB; b2++) {
      // best voiced predecessor with triangle weight
      let bestV = -1, bestVP = -1;
      const lo = Math.max(0, b2 - W), hi = Math.min(nB - 1, b2 + W);
      for (let b1 = lo; b1 <= hi; b1++) {
        // triangle weight: peak at b1==b2
        const dist = Math.abs(b1 - b2);
        const w = 1 - dist / (W + 1);
        const p = alpha[b1] * w * stay;
        if (p > bestVP) { bestVP = p; bestV = b1; }
      }
      // from unvoiced mirror of same bin (switch)
      const pU = alpha[nB + b2] * sw;
      const obsP = obsV[b2] > 0 ? obsV[b2] : 1e-12;
      if (bestVP >= pU) {
        newDelta[b2] = bestVP * obsP;
        bp[b2] = bestV;
      } else {
        newDelta[b2] = pU * obsP;
        bp[b2] = nB + b2;
      }
      // unvoiced state u_b2
      const fromV = alpha[b2] * sw;              // voiced -> unvoiced mirror switch
      const fromU = alpha[nB + b2] * stay;       // unvoiced stays
      const obsUw = obsU > 0 ? obsU : 1e-12;
      if (fromV >= fromU) { newDelta[nB + b2] = fromV * obsUw; bp[nB + b2] = b2; }
      else { newDelta[nB + b2] = fromU * obsUw; bp[nB + b2] = nB + b2; }
    }
    // normalize (scaling) to avoid underflow
    let ssum = 0;
    for (let s = 0; s < nStates; s++) ssum += newDelta[s];
    if (ssum <= 0) ssum = 1;
    for (let s = 0; s < nStates; s++) alpha[s] = newDelta[s] / ssum;

    // ring of backpointers for fixed-lag commit
    this.backptr.push(bp);
    if (this.backptr.length > this.opts.lag + 1) this.backptr.shift();

    // voiced probability (mass on voiced half) — reported from CURRENT estimate
    let vmass = 0;
    for (let b = 0; b < nB; b++) vmass += alpha[b];
    const conf = Math.min(1, vmass);

    // current (lag-0) estimate — used by callers during warmup
    let cur = 0, curP = -1;
    for (let s = 0; s < nStates; s++) if (alpha[s] > curP) { curP = alpha[s]; cur = s; }
    const currentVoiced = cur < nB;
    const currentF0 = currentVoiced ? this.binToHz(cur) : 0;

    // fixed-lag commit: traceback from current argmax through stored backpointers
    let committed = cur;
    for (let i = this.backptr.length - 1; i > 0; i--) {
      committed = this.backptr[i][committed] >= 0 ? this.backptr[i][committed] : committed;
      // bp[i][committed] maps frame i -> i-1
    }
    // committed now points at the OLDEST stored frame (t - lag)

    if (committed < nB) {
      const f0 = this.binToHz(committed);
      const midi = 69 + 12 * Math.log2(f0 / 440);
      return {
        f0, conf, voiced: true,
        midi, cents: (midi - Math.round(midi)) * 100, rms: r,
        currentF0, currentVoiced,
      };
    }
    return { f0: 0, conf, voiced: false, midi: 0, cents: 0, rms: r, currentF0, currentVoiced };
  }

  reset() {
    this.initialized = false;
    this.backptr = [];
    this.noiseFloor = this.opts.absGate;
  }
}
===== END FILE: corpus/prototype/src/detectors/pitch-core-v2.ts =====

===== FILE: corpus/prototype/src/detectors/twinA-mainthread.ts | bytes: 4622 | nl: yes | sha256: 87933ba07ef3062eacaa9ab6f96b5fcc147c012b91509e1fb73fee433246e0c1 =====
/**
 * twinA — as-described clone of `src/audio/pitch/yin-detect.ts` (main-thread, tap branch).
 *
 * CLONE STATUS: written from the 702 recon brief (§2.1), NOT from repo source —
 * the beLive repo is unreachable from this sandbox. Numbers measured on this
 * clone are indicative of the DESCRIBED behavior, not of the actual file.
 *
 * Behaviors reproduced (per brief §2.1 / §2.4):
 *  - YIN CMND, threshold 0.15, tauMin 11, parabolic interpolation
 *  - _gate = 0.01 (RMS gate — eats quiet vocal)
 *  - _autoCal: first 50 frames, conf > 0.7, median < 200 Hz -> range [75, 600] forever
 *  - _rangeClamp: force octaves into [lo, hi]  -> third harmonic 3*F0 > hi -> /2 -> FIFTH on screen
 *  - _octLock: fifth branch f /= 1.5 when conf < 0.80 (suppresses real fifth jumps; _prevFreq contaminated)
 *  - minTau fallback when no dip below threshold -> phantom notes on noise
 *  - _median 5-frame median + 500 ms hold of last voiced value ("тягучесть", notes stick)
 *  - subharmonicRatio computed (RASP-SNAPSHOT raw field, kept, not used for decisions)
 */

import { computeCmnd, parabolicTau, rms } from './yin-core';

export interface TwinAFrame {
  f0: number;        // 0 = no pitch
  conf: number;      // 1 - cmnd value at chosen tau
  subharmonicRatio: number; // RASP-SNAPSHOT raw field
}

export class TwinAYin {
  private prevFreq = 0;
  private medianBuf: number[] = [];
  private holdCounter = 0;
  private autoCalFrames: number[] = [];
  private autoCalDone = false;
  private lo = 75;         // default wide range before autocal
  private hi = 1600;

  // tunables as described in the brief
  readonly threshold = 0.15;
  readonly gate = 0.01;
  readonly tauMin = 11;
  readonly holdFramesMs = 500;

  detect(frame: Float32Array, sr: number): TwinAFrame {
    const hop = frame.length; // engine ticks at frame size (46 ms at 2048/44.1k)
    const r = rms(frame);
    const autoCalNote = { f0: 0, conf: 0, subharmonicRatio: 1 };

    // --- gate: quiet frames are "unvoiced" but HOLD last value up to 500 ms
    if (r < this.gate) {
      if (this.prevFreq > 0 && this.holdCounter < (this.holdFramesMs / 1000) * sr / hop) {
        this.holdCounter++;
        return { f0: this.prevFreq, conf: 0.3, subharmonicRatio: 1 }; // sticking disease
      }
      return autoCalNote;
    }

    const tauMax = Math.min(Math.floor(sr / this.lo), frame.length - 1);
    const { cmnd } = computeCmnd(frame, tauMax, 1);

    // --- classic YIN: first tau where cmnd < threshold, then descend to local min
    let te = -1;
    for (let tau = this.tauMin; tau < tauMax; tau++) {
      if (cmnd[tau] < this.threshold) {
        while (tau + 1 < tauMax && cmnd[tau + 1] < cmnd[tau]) tau++;
        te = tau;
        break;
      }
    }

    let tau: number;
    let conf: number;
    if (te === -1) {
      // --- minTau fallback: global CMND minimum -> PHANTOM NOTES on noise
      let best = this.tauMin;
      for (let tau2 = this.tauMin; tau2 < tauMax; tau2++) if (cmnd[tau2] < cmnd[best]) best = tau2;
      tau = best;
      conf = 1 - cmnd[best];
    } else {
      tau = parabolicTau(cmnd, te);
      conf = 1 - cmnd[te];
    }

    let f = sr / tau;

    // --- subharmonicRatio (RASP-SNAPSHOT raw, informational only)
    const subharmonicRatio = this.prevFreq > 0 ? f / this.prevFreq : 1;

    // --- _octLock: fifth suppression when conf < 0.80
    if (conf < 0.80 && this.prevFreq > 0) {
      const ratio = f / this.prevFreq;
      if (Math.abs(ratio - 1.5) < 0.08 || Math.abs(ratio - 2 / 3) < 0.08) {
        f = this.prevFreq; // suppress the jump; prev is already "corrected" -> error propagates
      }
    }

    // --- _rangeClamp: force octaves into [lo, hi]
    while (f > this.hi) f /= 2;
    while (f < this.lo) f *= 2;

    // --- _autoCal: freeze voice range from first 50 confident frames
    if (!this.autoCalDone) {
      if (conf > 0.7) this.autoCalFrames.push(f);
      if (this.autoCalFrames.length >= 50 || (this.autoCalFrames.length > 0 && r < this.gate)) {
        const sorted = [...this.autoCalFrames].sort((a, b) => a - b);
        const med = sorted[Math.floor(sorted.length / 2)];
        if (med < 200) { this.lo = 75; this.hi = 600; } // "излом S7"
        this.autoCalDone = true;
      }
    }

    // --- _median 5-frame + hold bookkeeping
    this.medianBuf.push(f);
    if (this.medianBuf.length > 5) this.medianBuf.shift();
    const sortedM = [...this.medianBuf].sort((a, b) => a - b);
    const out = sortedM[Math.floor(sortedM.length / 2)];

    this.prevFreq = out;
    this.holdCounter = 0;
    return { f0: out, conf, subharmonicRatio };
  }
}
===== END FILE: corpus/prototype/src/detectors/twinA-mainthread.ts =====

===== FILE: corpus/prototype/src/detectors/twinB-worklet.ts | bytes: 2236 | nl: yes | sha256: 6104964becca7e2ed034ef8ed8df373c330e0b76dd80330ccfdef4011f7a7628 =====
/**
 * twinB — as-described clone of `src/audio/pitch/yin-processor.js` (AudioWorklet twin).
 *
 * CLONE STATUS: written from the 702 recon brief (§2.1), NOT from repo source.
 *
 * Differences vs twinA (per brief):
 *  - honest no_pitch when te === -1 (no minTau fallback -> no phantom notes on noise)
 *  - no subharmonicRatio
 *  - has config-protocol (senders absent in repo — we just expose setConfig)
 *  - same octLock fifth branch (:176-181) and range clamp
 *  - no 5-frame median / 500 ms hold (those live in the main-thread side)
 */

import { computeCmnd, parabolicTau, rms } from './yin-core';

export interface TwinBFrame {
  f0: number;   // 0 = no_pitch (honest)
  conf: number;
}

export interface TwinBConfig {
  threshold?: number;
  gate?: number;
  fmin?: number;
  fmax?: number;
}

export class TwinBYin {
  private prevFreq = 0;
  private config: Required<TwinBConfig> = { threshold: 0.15, gate: 0.01, fmin: 75, fmax: 1600 };

  /** config-protocol present in the file but "senders absent" — exposed for completeness */
  setConfig(c: TwinBConfig) { this.config = { ...this.config, ...c }; }

  detect(frame: Float32Array, sr: number): TwinBFrame {
    const r = rms(frame);
    if (r < this.config.gate) return { f0: 0, conf: 0 };

    const tauMax = Math.min(Math.floor(sr / this.config.fmin), frame.length - 1);
    const { cmnd } = computeCmnd(frame, tauMax, 1);
    const tauMin = 11;

    let te = -1;
    for (let tau = tauMin; tau < tauMax; tau++) {
      if (cmnd[tau] < this.config.threshold) {
        while (tau + 1 < tauMax && cmnd[tau + 1] < cmnd[tau]) tau++;
        te = tau;
        break;
      }
    }
    if (te === -1) return { f0: 0, conf: 0 }; // honest no_pitch

    const tau = parabolicTau(cmnd, te);
    const conf = 1 - cmnd[te];
    let f = sr / tau;

    // octLock fifth branch (yin-processor.js:176-181 per brief)
    if (conf < 0.80 && this.prevFreq > 0) {
      const ratio = f / this.prevFreq;
      if (Math.abs(ratio - 1.5) < 0.08 || Math.abs(ratio - 2 / 3) < 0.08) {
        f = this.prevFreq;
      }
    }
    // range clamp
    while (f > this.config.fmax) f /= 2;
    while (f < this.config.fmin) f *= 2;

    this.prevFreq = f;
    return { f0: f, conf };
  }
}
===== END FILE: corpus/prototype/src/detectors/twinB-worklet.ts =====

===== FILE: corpus/prototype/src/ref/reference.ts | bytes: 6312 | nl: yes | sha256: 77bb046c8371a37b976b8fad412b11cfb7aa6901866be2a55901faa93b0a3e7f =====
/**
 * Reference track builder — offline pYIN-lite trajectory over a vocal stem.
 *
 * Pipeline: PitchEngineV2 offline pass (hop 512) -> gap-fill (<=150 ms vowel
 * breaks) -> confidence gates -> ReferenceTrack JSON (IDB-ready shape).
 * Gates per the 702 brief: coverage >= 70%, meanConf >= 0.8, else rejected.
 */

import { PitchEngineV2 } from '../detectors/pitch-core-v2';

export interface ReferenceFrame {
  t: number;        // frame center, seconds
  f0: number;       // 0 = unvoiced
  conf: number;     // 0..1
  voiced: boolean;
}

export interface ReferenceTrack {
  version: 1;
  hash: string;         // FNV-1a over decimated samples (invalidation key)
  sr: number;
  frame: number;
  hop: number;
  durationSec: number;
  coverage: number;     // voiced share of frames
  meanConf: number;     // mean conf over voiced frames
  gate: {
    minCoverage: number;
    minMeanConf: number;
    accepted: boolean;
    rejectReason?: string;
  };
  frames: ReferenceFrame[];
}

export interface BuildRefOptions {
  hop?: number;
  frame?: number;
  binCents?: number;
  gapFillFrames?: number;   // default 13 (~150 ms at hop 512)
  minCoverage?: number;     // default 0.70
  minMeanConf?: number;     // default 0.80
  minDurationSec?: number;  // default 8 — reject isolated blips after trimming
}

/** FNV-1a over every 16th sample (cheap content fingerprint) */
export function hashSamples(samples: Float32Array): string {
  let h = 0x811c9dc5;
  const step = Math.max(1, Math.floor(samples.length / 4096));
  for (let i = 0; i < samples.length; i += step) {
    // quantize to 16-bit to be robust to float noise
    const v = Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767) & 0xffff;
    h ^= v; h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export function buildReference(
  samples: Float32Array, sr: number, o: BuildRefOptions = {},
): ReferenceTrack {
  const hop = o.hop ?? 512;
  const frame = o.frame ?? 2048;
  const gapFill = o.gapFillFrames ?? 13;
  const minCov = o.minCoverage ?? 0.70;
  const minConf = o.minMeanConf ?? 0.80;
  const minDur = o.minDurationSec ?? 8;

  const eng = new PitchEngineV2({ binCents: o.binCents ?? 10, lag: 3 });
  const nFrames = 1 + Math.floor((samples.length - frame) / hop);
  const lag = 3;
  const raw: ReferenceFrame[] = new Array(nFrames);
  const buf = new Float32Array(frame);
  for (let k = 0; k < nFrames; k++) {
    buf.set(samples.subarray(k * hop, k * hop + frame));
    const r = eng.processFrame(buf, sr, hop);
    const t = (k * hop + frame / 2) / sr;
    // lag-aware assembly: r.f0 is the COMMITTED value for frame k-lag
    if (k < lag || k >= nFrames - lag) {
      raw[k] = { t, f0: r.currentF0, conf: r.conf, voiced: r.currentVoiced };
    }
    if (k >= lag) {
      raw[k - lag] = { t: ((k - lag) * hop + frame / 2) / sr, f0: r.f0, conf: r.conf, voiced: r.voiced };
    }
  }

  // gap fill: unvoiced runs <= gapFill frames BETWEEN voiced frames inherit interpolation
  const frames = raw.map(f => ({ ...f }));
  let k = 0;
  while (k < frames.length) {
    if (!frames[k].voiced) {
      let j = k;
      while (j < frames.length && !frames[j].voiced) j++;
      const gap = j - k;
      if (gap > 0 && gap <= gapFill && k > 0 && j < frames.length && frames[k - 1].f0 > 0 && frames[j].f0 > 0) {
        for (let m = k; m < j; m++) {
          const w = (m - k + 1) / (gap + 1);
          frames[m].f0 = frames[k - 1].f0 * Math.pow(frames[j].f0 / frames[k - 1].f0, w);
          frames[m].voiced = true;
          frames[m].conf = Math.min(frames[k - 1].conf, frames[j].f0 > 0 ? frames[j].conf : 0) * 0.8;
        }
      }
      k = j;
    } else k++;
  }

  // trim leading/trailing unvoiced frames: they carry no reference information,
  // and coverage is measured against the trimmed (sung) span — not against
  // intro/outro silence. Intra-song rests still count as gaps.
  let firstVoiced = 0;
  while (firstVoiced < frames.length && !frames[firstVoiced].voiced) firstVoiced++;
  let lastVoiced = frames.length - 1;
  while (lastVoiced > firstVoiced && !frames[lastVoiced].voiced) lastVoiced--;
  const trimmed = firstVoiced <= lastVoiced ? frames.slice(firstVoiced, lastVoiced + 1) : frames;

  const voicedN = trimmed.filter(f => f.voiced).length;
  const coverage = trimmed.length ? voicedN / trimmed.length : 0;
  const meanConf = voicedN ? trimmed.filter(f => f.voiced).reduce((a, f) => a + f.conf, 0) / voicedN : 0;
  const trimmedDur = trimmed.length ? trimmed[trimmed.length - 1].t - trimmed[0].t : 0;
  const accepted = trimmedDur >= minDur && coverage >= minCov && meanConf >= minConf;
  const rejectReason = accepted ? undefined
    : trimmedDur < minDur ? `trimmed duration ${trimmedDur.toFixed(1)}s < ${minDur}s (isolated blip?)`
    : coverage < minCov ? `coverage ${(coverage * 100).toFixed(0)}% < ${minCov * 100}%`
    : `meanConf ${meanConf.toFixed(2)} < ${minConf}`;

  return {
    version: 1,
    hash: hashSamples(samples),
    sr, frame, hop,
    durationSec: trimmedDur,
    coverage, meanConf,
    gate: { minCoverage: minCov, minMeanConf: minConf, accepted, rejectReason },
    frames: trimmed,
  };
}

export function serializeReference(ref: ReferenceTrack): string {
  return JSON.stringify(ref);
}
export function deserializeReference(json: string): ReferenceTrack {
  const r = JSON.parse(json);
  if (r.version !== 1) throw new Error(`unsupported reference version ${r.version}`);
  return r;
}

/** compare reference vs known ground truth (synthetic stems) */
export function compareReferenceVsGt(
  ref: ReferenceTrack, gt: (t: number) => number, voicedGt: (t: number) => boolean,
): { medianAbsCents: number; octErr: number; grossErr: number; frames: number } {
  const errs: number[] = [];
  let oct = 0, gross = 0, n = 0;
  for (const f of ref.frames) {
    if (!voicedGt(f.t)) continue;
    n++;
    if (!f.voiced || f.f0 <= 0) { gross++; continue; }
    const c = 1200 * Math.log2(f.f0 / gt(f.t));
    errs.push(Math.abs(c));
    const a = Math.abs(c);
    if (a >= 1150 && a <= 1250) oct++;
    else if (a > 50) gross++;
  }
  errs.sort((x, y) => x - y);
  return {
    medianAbsCents: errs.length ? errs[Math.floor(errs.length / 2)] : NaN,
    octErr: n ? oct / n : NaN,
    grossErr: n ? gross / n : NaN,
    frames: n,
  };
}
===== END FILE: corpus/prototype/src/ref/reference.ts =====

===== FILE: corpus/prototype/src/ref/snap.ts | bytes: 2801 | nl: yes | sha256: 53efb8d5098c951b0c7619be8f6a24d95f482d1cc13e297dac0d75fa526d7e85 =====
/**
 * Key/scale snapping — musical layer for autotune target selection.
 * Chromatic (nearest semitone) vs diatonic (nearest scale tone of the track key).
 */

export const MAJOR = [0, 2, 4, 5, 7, 9, 11];
export const NATURAL_MINOR = [0, 2, 3, 5, 7, 8, 10];

export interface KeyInfo {
  rootPc: number;   // 0..11 (C=0)
  mode: 'major' | 'minor';
  name: string;
}

export const KEYS: Record<string, KeyInfo> = {
  'A minor': { rootPc: 9, mode: 'minor', name: 'A minor' },
  'C major': { rootPc: 0, mode: 'major', name: 'C major' },
};

export function hzToMidi(f: number): number { return 69 + 12 * Math.log2(f / 440); }
export function midiToHz(m: number): number { return 440 * Math.pow(2, (m - 69) / 12); }

/** chromatic: nearest equal-tempered semitone */
export function chromaticSnap(midi: number): number {
  return Math.round(midi);
}

/**
 * diatonic: nearest scale tone (octave-agnostic pitch-class membership).
 * Tie-break: prefer the note in the direction of approach (voice leading):
 * if input is below the previous target, prefer the lower candidate.
 */
export function diatonicSnap(midi: number, key: KeyInfo, prevTargetMidi?: number): number {
  const scale = key.mode === 'major' ? MAJOR : NATURAL_MINOR;
  const rounded = Math.round(midi);
  const pc = ((rounded % 12) + 12) % 12;
  // scale degrees are RELATIVE to the key root: convert absolute pc -> degree
  const rel = ((pc - key.rootPc) % 12 + 12) % 12;
  if (scale.includes(rel)) return rounded;
  // not in scale: find nearest scale pcs above and below (in relative degrees)
  let up = 1, down = 1;
  while (!scale.includes((rel + up) % 12) && up <= 6) up++;
  while (!scale.includes((rel - down + 12) % 12) && down <= 6) down++;
  const upMidi = rounded + up;
  const downMidi = rounded - down;
  const dUp = Math.abs(midi - upMidi);
  const dDown = Math.abs(midi - downMidi);
  if (dUp < dDown) return upMidi;
  if (dDown < dUp) return downMidi;
  // tie: voice-leading — continue in the direction of the last move
  if (prevTargetMidi !== undefined) {
    return prevTargetMidi <= midi ? upMidi : downMidi;
  }
  return downMidi; // default: pull down (singers usually sing sharp of target)
}

export interface SnapResult {
  inputHz: number;
  inputMidi: number;
  chromaticMidi: number;
  diatonicMidi: number;
  chromaticShiftCents: number;
  diatonicShiftCents: number;
  differs: boolean;
}

export function snapBoth(f0: number, key: KeyInfo, prevTargetMidi?: number): SnapResult {
  const midi = hzToMidi(f0);
  const cm = chromaticSnap(midi);
  const dm = diatonicSnap(midi, key, prevTargetMidi);
  return {
    inputHz: f0, inputMidi: midi,
    chromaticMidi: cm, diatonicMidi: dm,
    chromaticShiftCents: (midi - cm) * -100,
    diatonicShiftCents: (midi - dm) * -100,
    differs: cm !== dm,
  };
}
===== END FILE: corpus/prototype/src/ref/snap.ts =====

===== FILE: corpus/prototype/src/bench/signals.ts | bytes: 9973 | nl: yes | sha256: 90d830f949fca82f7e88ef6efd84b3687b4085082ab1fc046ce46d0187dc6229 =====
/**
 * Synthetic bench signals with ground truth known BY CONSTRUCTION.
 * Convention: frame k covers samples [k*H, k*H + F); ground truth is evaluated
 * at frame CENTER time t_k = (k*H + F/2) / sr. All detectors must emit one
 * result per frame index k (trailing-edge hop).
 */

export interface BenchSignal {
  name: string;
  desc: string;
  sr: number;
  samples: Float32Array;
  /** ground truth f0 at frame center, 0 = unvoiced */
  gt: (t: number) => number;
  /** true when the signal at time t is voiced (has a definite pitch) */
  voiced: (t: number) => boolean;
  /** optional: list of transition times (s) for latency measurement */
  transitions?: number[];
  /** category tag for metric grouping */
  group: 'tone' | 'voice' | 'noise' | 'quiet' | 'leap' | 'modulation' | 'consonant' | 'lowmale';
}

const TAU = 2 * Math.PI;

/** band-limited saw (additive) to avoid aliasing */
function saw(t: number, f0: number, nHarm = 16, amp = 0.4): number {
  let s = 0;
  for (let k = 1; k <= nHarm; k++) s += Math.sin(TAU * f0 * k * t) / k;
  return amp * (2 / Math.PI) * s;
}

/** phase-integrated oscillator with instantaneous frequency f(t) */
function osc(samples: Float32Array, sr: number, fOf: (t: number) => number, amp: (t: number) => number) {
  let phase = 0;
  const dt = 1 / sr;
  for (let i = 0; i < samples.length; i++) {
    const t = i * dt;
    phase += TAU * fOf(t) * dt;
    samples[i] += amp(t) * Math.sin(phase);
  }
}

function alloc(sr: number, dur: number): Float32Array {
  return new Float32Array(Math.floor(sr * dur));
}

/** deterministic RNG so runs are reproducible */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildSignals(sr = 44100): BenchSignal[] {
  const S: BenchSignal[] = [];

  // 1. pure sine 440
  {
    const x = alloc(sr, 2);
    osc(x, sr, () => 440, () => 0.5);
    S.push({ name: 'sine-440', desc: 'pure sine 440 Hz', sr, samples: x, gt: () => 440, voiced: () => true, group: 'tone' });
  }
  // 2. band-limited saw 110 (16 harmonics) — octave-error torture
  {
    const x = alloc(sr, 2);
    for (let i = 0; i < x.length; i++) x[i] = saw(i / sr, 110, 16, 0.35);
    S.push({ name: 'saw-110', desc: 'band-limited saw 110 Hz', sr, samples: x, gt: () => 110, voiced: () => true, group: 'tone' });
  }
  // 3. harmonic complex 220+440+660
  {
    const x = alloc(sr, 2);
    for (let i = 0; i < x.length; i++) {
      const t = i / sr;
      x[i] = 0.4 * Math.sin(TAU * 220 * t) + 0.2 * Math.sin(TAU * 440 * t) + 0.12 * Math.sin(TAU * 660 * t);
    }
    S.push({ name: 'complex-220', desc: 'harmonic complex 220/440/660 (1/.5/.3)', sr, samples: x, gt: () => 220, voiced: () => true, group: 'tone' });
  }
  // 4. missing fundamental 440+660 -> period = 1/220
  {
    const x = alloc(sr, 2);
    for (let i = 0; i < x.length; i++) {
      const t = i / sr;
      x[i] = 0.3 * Math.sin(TAU * 440 * t) + 0.2 * Math.sin(TAU * 660 * t);
    }
    S.push({ name: 'missing-fund-220', desc: '440+660 only, true period 220 Hz', sr, samples: x, gt: () => 220, voiced: () => true, group: 'tone' });
  }
  // 5. white noise — phantom notes must be ZERO
  {
    const rnd = mulberry32(42);
    const x = alloc(sr, 2);
    for (let i = 0; i < x.length; i++) x[i] = (rnd() * 2 - 1) * 0.3;
    S.push({ name: 'noise-white', desc: 'white noise (unvoiced GT)', sr, samples: x, gt: () => 0, voiced: () => false, group: 'noise' });
  }
  // 6. breath-like pink-ish noise -35 dB — VAD false positive check
  {
    const rnd = mulberry32(77);
    const x = alloc(sr, 2);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < x.length; i++) {
      const w = rnd() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.0990460;
      b1 = 0.96300 * b1 + w * 0.2965164;
      b2 = 0.57000 * b2 + w * 1.0526913;
      x[i] = (b0 + b1 + b2 + w * 0.1848) * 0.02; // ~ -35 dBFS-ish
    }
    S.push({ name: 'breath-pink-35dB', desc: 'pink-ish noise at ~-35 dBFS', sr, samples: x, gt: () => 0, voiced: () => false, group: 'noise' });
  }
  // 7. fricative consonants: voiced 220 Hz vowel-ish bursts + HF noise bursts (с/ш/ф)
  {
    const x = alloc(sr, 3);
    const seg = 0.25; // 250 ms segments
    const rnd = mulberry32(9);
    for (let i = 0; i < x.length; i++) {
      const t = i / sr;
      const k = Math.floor(t / seg);
      const pos = (t % seg) / seg;
      const voicedSeg = k % 2 === 0;
      if (voicedSeg) {
        let s = 0;
        for (let h = 1; h <= 5; h++) s += (0.3 / h) * Math.sin(TAU * 220 * h * t);
        x[i] = 0.25 * s * (pos < 0.1 ? pos / 0.1 : pos > 0.92 ? (1 - pos) / 0.08 : 1);
      } else {
        // bandpassed-ish HF noise (fricative)
        const w = rnd() * 2 - 1;
        x[i] = 0.12 * (0.6 * w + 0.4 * Math.sin(TAU * 6000 * t) * w);
      }
    }
    S.push({
      name: 'consonants-220', desc: 'alternating voiced 220 / fricative noise bursts', sr, samples: x,
      gt: (t) => (Math.floor(t / seg) % 2 === 0 ? 220 : 0),
      voiced: (t) => Math.floor(t / seg) % 2 === 0,
      group: 'consonant',
    });
  }
  // 8. vibrato 330 Hz +-50 cents @ 6 Hz — median damage / HMM tracking
  {
    const x = alloc(sr, 2);
    osc(x, sr, (t) => 330 * Math.pow(2, 0.5 * Math.sin(TAU * 6 * t) / 12), () => 0.4);
    S.push({
      name: 'vibrato-330', desc: '330 Hz, +-50 cents @ 6 Hz', sr, samples: x,
      gt: (t) => 330 * Math.pow(2, 0.5 * Math.sin(TAU * 6 * t) / 12),
      voiced: () => true, group: 'modulation',
    });
  }
  // 9. glissando 220 -> 440 over 2 s (proper phase integration)
  {
    const x = alloc(sr, 2);
    osc(x, sr, (t) => 220 * Math.pow(2, t / 2), () => 0.4);
    S.push({
      name: 'gliss-220-440', desc: 'glissando 220->440 Hz, 2 s', sr, samples: x,
      gt: (t) => 220 * Math.pow(2, t / 2),
      voiced: () => true, group: 'modulation',
    });
  }
  // 10. leaps: octave, fifth, second (250 ms per note, 8 notes)
  {
    const x = alloc(sr, 2);
    const notes = [220, 440, 220, 330, 220, 247.5 /* B3 */, 220, 440]; // octave, fifth, second jumps
    const noteDur = 0.25;
    const transitions: number[] = [];
    osc(x, sr, (t) => notes[Math.min(Math.floor(t / noteDur), notes.length - 1)], () => 0.4);
    for (let k = 1; k < notes.length; k++) transitions.push(k * noteDur);
    S.push({
      name: 'leaps-220', desc: 'leaps: oct / fifth / second (220 base)', sr, samples: x,
      gt: (t) => notes[Math.min(Math.floor(t / noteDur), notes.length - 1)],
      voiced: () => true, transitions, group: 'leap',
    });
  }
  // 11. quiet vocal -30 dBn (220 + harmonics, peak ~0.037)
  {
    const x = alloc(sr, 2);
    for (let i = 0; i < x.length; i++) {
      const t = i / sr;
      x[i] = 0.02 * Math.sin(TAU * 220 * t) + 0.01 * Math.sin(TAU * 440 * t) + 0.007 * Math.sin(TAU * 660 * t);
    }
    S.push({ name: 'quiet-vocal-30dB', desc: 'vocal-like 220 Hz at ~-30 dBn', sr, samples: x, gt: () => 220, voiced: () => true, group: 'quiet' });
  }
  // 12. low male voice 110 Hz with harmonics (fmin boundary check)
  {
    const x = alloc(sr, 2);
    for (let i = 0; i < x.length; i++) {
      const t = i / sr;
      let s = 0;
      for (let k = 1; k <= 8; k++) s += (0.5 / k) * Math.sin(TAU * 110 * k * t);
      x[i] = 0.3 * s;
    }
    S.push({ name: 'lowmale-110', desc: 'male-like 110 Hz, 8 harmonics', sr, samples: x, gt: () => 110, voiced: () => true, group: 'lowmale' });
  }
  // 13. weak fundamental, H2 dominant — classic YIN octave-up trap
  {
    const x = alloc(sr, 2);
    const amps = [0.06, 0.5, 0.3, 0.2, 0.1];
    for (let i = 0; i < x.length; i++) {
      const t = i / sr;
      let s = 0;
      for (let k = 1; k <= amps.length; k++) s += amps[k - 1] * Math.sin(TAU * 330 * k * t);
      x[i] = s * 0.5;
    }
    S.push({ name: 'weak-fund-330', desc: '330 Hz, F0 weak (0.06) vs H2 (0.5)', sr, samples: x, gt: () => 330, voiced: () => true, group: 'tone' });
  }
  // 14. formant vocal 220 Hz with jitter+shimmer — ecological realism
  //
  // Z3 ERRATA: the original comment claimed "jitter stays within ±0.3% = ±5 cents",
  // but `jitter += jv` runs EVERY sample while jv refreshes once per 512 samples —
  // the random-walk accumulates, and the measured deviation is ±66c (RMS 24c)
  // (Hub + Center_12 independent measurements, 2026-11-13). The GT therefore
  // now tracks the INSTANTANEOUS f0 (recorded per sample), so detectors are no
  // longer scored against a wrong flat-220 reference that silently ate ~24c RMS
  // of the ±50c fine budget. The walk itself stays — ±66c wander is realistic
  // (natural vocal jitter is of this order); a tighter ±5c axis is bench-v2.
  {
    const x = alloc(sr, 2);
    const f0Arr = new Float32Array(x.length);
    const rnd = mulberry32(1234);
    const F1 = 700, F2 = 1220;
    const nH = 12;
    const amps: number[] = [];
    for (let k = 1; k <= nH; k++) {
      const f = 220 * k;
      const g = 1 / (1 + Math.pow((f - F1) / 150, 2)) + 0.6 / (1 + Math.pow((f - F2) / 200, 2));
      amps.push((g + 0.05) / k);
    }
    let phase = 0, jitter = 0, jv = 0;
    const dt = 1 / sr;
    for (let i = 0; i < x.length; i++) {
      // slow random-walk jitter: measured ±66c RMS 24c (see errata above)
      if (i % 512 === 0) jv = (rnd() * 2 - 1) * 0.00004;
      jitter += jv; jitter *= 0.9995;
      const f0 = 220 * (1 + jitter);
      f0Arr[i] = f0;
      phase += TAU * f0 * dt;
      const shimmer = 1 + 0.1 * Math.sin(TAU * 3 * i * dt);
      let s = 0;
      for (let k = 1; k <= nH; k++) s += amps[k - 1] * Math.sin(k * phase);
      x[i] = 0.35 * shimmer * s;
    }
    S.push({
      name: 'vocal-formant-220', desc: '220 Hz, F1/F2 formants, jitter ±66c RMS 24c (GT tracks f0)', sr, samples: x,
      gt: (t) => f0Arr[Math.min(x.length - 1, Math.floor(t * sr))], voiced: () => true, group: 'voice',
    });
  }
  return S;
}
===== END FILE: corpus/prototype/src/bench/signals.ts =====

===== FILE: corpus/prototype/src/bench/runner.ts | bytes: 8085 | nl: yes | sha256: 7aea113ff17b540caa1151b94903330e3f5997bebf9fc7d8290751eadab6f453 =====
/**
 * Bench runner: feeds synthetic signals through every detector at a given
 * hop, aligns outputs with ground truth, computes metrics + CPU/memory cost.
 */

import { BenchSignal } from './signals';
import { DetFrame, SignalMetrics, signalMetrics, transitionLatencyFrames, median } from './metrics';
import { TwinAYin } from '../detectors/twinA-mainthread';
import { TwinBYin } from '../detectors/twinB-worklet';
import { PitchEngineV2 } from '../detectors/pitch-core-v2';
import { computeCmnd, parabolicTau, rms } from '../detectors/yin-core';

export type DetectorId =
  | 'twinA-main' | 'twinB-worklet'
  | 'core-v2' | 'core-v2-j8' | 'core-v2-dec4'
  | 'lib-yin' | 'lib-yin-150' | 'lib-pyin' | 'lib-pyin-150';

export interface DetectorRun {
  id: DetectorId;
  perSignal: Record<string, SignalMetrics>;
  /** aggregate over all voiced-GT frames of non-noise signals */
  agg: SignalMetrics;
  /** voiced recall on the quiet -30 dBn signal */
  quietRecall: number;
  /** phantom rate on noise+breath signals (share of GT-unvoiced frames marked voiced) */
  phantomRate: number;
  /** median transition latency in frames (leaps signal) */
  latFrames: number;
  latMs: number;
  /** mean CPU ms per frame (desktop, this sandbox) */
  cpuMsPerFrame: number;
  /** estimated CPU % of one core at the run hop */
  cpuPct: number;
  msPerFrameStd?: number;
}

let sonare: any;
try { sonare = require('@libraz/libsonare'); } catch { sonare = require('/home/z/my-project/pitchlab/node_modules/@libraz/libsonare'); }

function framesOf(sig: BenchSignal, F: number, H: number): { gtF: number[]; gtV: boolean[] } {
  const nFrames = 1 + Math.floor((sig.samples.length - F) / H);
  const gtF: number[] = [], gtV: boolean[] = [];
  for (let k = 0; k < nFrames; k++) {
    const t = (k * H + F / 2) / sig.sr;
    gtF.push(sig.gt(t));
    gtV.push(sig.voiced(t));
  }
  return { gtF, gtV };
}

/** run a streaming detector (twins, v2). lag-aware output assembly:
 *  out[k] = committed value for frame k (produced at call k+lag);
 *  warmup (k < lag) and tail (last lag frames) use the lag-0 current estimate. */
function runStreaming(
  sig: BenchSignal, F: number, H: number,
  makeDet: () => { detect: (f: Float32Array, sr: number, hop: number) => DetFrame & { currentF0?: number; currentVoiced?: boolean } },
  lag = 0,
  pre?: (f: Float32Array) => Float32Array, srDiv = 1, hopDiv = 1,
): { det: DetFrame[]; cpuMs: number } {
  const det = makeDet();
  const nFrames = 1 + Math.floor((sig.samples.length - F) / H);
  const out: DetFrame[] = new Array(nFrames);
  const frame = new Float32Array(F);
  let total = 0;
  for (let k = 0; k < nFrames; k++) {
    frame.set(sig.samples.subarray(k * H, k * H + F));
    const input = pre ? pre(frame) : frame;
    const s = performance.now();
    const r = det.detect(input, sig.sr / srDiv, H / hopDiv);
    const e = performance.now();
    total += e - s;
    if (k < lag || k >= nFrames - lag) {
      out[k] = { f0: (r.currentF0 ?? r.f0) as number, voiced: (r.currentVoiced ?? r.voiced) as boolean };
    }
    if (k >= lag) {
      out[k - lag] = { f0: r.f0, voiced: r.voiced };
    }
  }
  return { det: out, cpuMs: total / nFrames };
}

/** run libsonare batch detector on whole signal */
function runLib(
  sig: BenchSignal, F: number, H: number, fmin: number, fmax: number,
  fn: (s: Float32Array, sr: number, a: number, b: number, c: number, d: number) => { f0: Float32Array; voicedFlag: boolean[] },
): { det: DetFrame[]; cpuMs: number } {
  const t0 = performance.now();
  const r = fn(sig.samples, sig.sr, F, H, fmin, fmax);
  const cpu = (performance.now() - t0) / r.f0.length;
  const det: DetFrame[] = [];
  for (let k = 0; k < r.f0.length; k++) {
    det.push({ f0: r.f0[k], voiced: !!r.voicedFlag[k] && r.f0[k] > 0 });
  }
  return { det, cpuMs: cpu };
}

export async function runDetector(id: DetectorId, signals: BenchSignal[], F: number, H: number): Promise<DetectorRun> {
  const perSignal: Record<string, SignalMetrics> = {};
  let cpuSum = 0, cpuN = 0;
  let latFramesArr: number[] = [];

  const mk = (): { detect: (f: Float32Array, sr: number, hop: number) => DetFrame & { currentF0?: number; currentVoiced?: boolean } } => {
    switch (id) {
      case 'twinA-main': {
        const d = new TwinAYin();
        return { detect: (f, sr) => { const r = d.detect(f, sr); return { f0: r.f0, voiced: r.f0 > 0 }; } };
      }
      case 'twinB-worklet': {
        const d = new TwinBYin();
        return { detect: (f, sr) => { const r = d.detect(f, sr); return { f0: r.f0, voiced: r.f0 > 0 }; } };
      }
      case 'core-v2': {
        const d = new PitchEngineV2({ binCents: 10 });
        return { detect: (f, sr, hop) => d.processFrame(f, sr, hop) };
      }
      case 'core-v2-j8': {
        const d = new PitchEngineV2({ binCents: 20, nThresholds: 8, lag: 2 });
        return { detect: (f, sr, hop) => d.processFrame(f, sr, hop) };
      }
      case 'core-v2-dec4': {
        const d = new PitchEngineV2({ binCents: 20, nThresholds: 8, lag: 2 });
        // decimate-by-4 box prefilter (44.1k -> 11.025k): F 2048->512, hop 512->128
        const dec = (f: Float32Array) => {
          const o = new Float32Array(f.length / 4);
          for (let i = 0; i < o.length; i++) o[i] = (f[4 * i] + f[4 * i + 1] + f[4 * i + 2] + f[4 * i + 3]) * 0.25;
          return o;
        };
        return { detect: (f, sr, hop) => d.processFrame(f, sr, hop) };
      }
      default: throw new Error('use lib path');
    }
  };

  for (const sig of signals) {
    const { gtF, gtV } = framesOf(sig, F, H);
    let det: DetFrame[], cpuMs: number;
    if (id.startsWith('lib-')) {
      const fmin = id.endsWith('150') ? 150 : 65;
      const fn = id.includes('yin') && !id.includes('pyin')
        ? sonare.pitchYin.bind(sonare)
        : sonare.pitchPyin.bind(sonare);
      const r = runLib(sig, F, H, fmin, 1600, fn);
      det = r.det; cpuMs = r.cpuMs;
    } else {
      const lagMap: Record<string, number> = { 'core-v2': 3, 'core-v2-j8': 2, 'core-v2-dec4': 2 };
      const dec4 = id === 'core-v2-dec4';
      const r = runStreaming(
        sig, F, H, mk, lagMap[id] ?? 0,
        dec4 ? (f) => {
          const o = new Float32Array(f.length / 4);
          for (let i = 0; i < o.length; i++) o[i] = (f[4 * i] + f[4 * i + 1] + f[4 * i + 2] + f[4 * i + 3]) * 0.25;
          return o;
        } : undefined,
        dec4 ? 4 : 1, dec4 ? 4 : 1,
      );
      det = r.det; cpuMs = r.cpuMs;
    }
    cpuSum += cpuMs; cpuN++;
    const n = Math.min(det.length, gtF.length);
    perSignal[sig.name] = signalMetrics(det.slice(0, n), gtF.slice(0, n), gtV.slice(0, n));
    if (sig.transitions) {
      const frameDur = H / sig.sr;
      latFramesArr = latFramesArr.concat(
        transitionLatencyFrames(det.slice(0, n), gtF.slice(0, n), gtV.slice(0, n), sig.transitions, frameDur));
    }
  }

  // aggregates
  const agg: SignalMetrics = { frames: 0, voicedGT: 0, fine: 0, octave: 0, fifth: 0, grossOther: 0, miss: 0, phantom: 0, medianAbsCents: NaN };
  let noiseFrames = 0, noisePhantom = 0;
  let quietVoicedGT = 0, quietOk = 0;
  for (const sig of signals) {
    const m = perSignal[sig.name];
    if (sig.group === 'noise') {
      noiseFrames += m.frames; noisePhantom += m.phantom;
    } else {
      agg.frames += m.frames; agg.voicedGT += m.voicedGT;
      agg.fine += m.fine; agg.octave += m.octave; agg.fifth += m.fifth;
      agg.grossOther += m.grossOther; agg.miss += m.miss;
    }
    if (sig.group === 'quiet') {
      quietVoicedGT = m.voicedGT; quietOk = m.fine;
    }
  }
  const hopMs = (H / signals[0].sr) * 1000;
  const cpuMs = cpuSum / Math.max(1, cpuN);
  return {
    id,
    perSignal,
    agg,
    quietRecall: quietVoicedGT ? quietOk / quietVoicedGT : NaN,
    phantomRate: noiseFrames ? noisePhantom / noiseFrames : NaN,
    latFrames: median(latFramesArr),
    latMs: median(latFramesArr) * hopMs,
    cpuMsPerFrame: cpuMs,
    cpuPct: (cpuMs / hopMs) * 100,
  };
}

export function fmtPct(x: number): string {
  return Number.isFinite(x) ? (100 * x).toFixed(x < 0.1 ? 2 : 1) + '%' : '—';
}
===== END FILE: corpus/prototype/src/bench/runner.ts =====

===== FILE: corpus/prototype/src/bench/metrics.ts | bytes: 2793 | nl: yes | sha256: b29d6571e62c906006507907544b15863e5747d2800fe5adda1a1a4c39373e2b =====
/**
 * Bench metrics vs ground truth known by construction.
 */

export interface DetFrame {
  f0: number;   // 0 = unvoiced
  voiced: boolean;
}

export interface SignalMetrics {
  frames: number;
  voicedGT: number;
  fine: number;        // |cents| <= 50
  octave: number;      // |cents| in [1150,1250]
  fifth: number;       // |cents| in [650,850]
  grossOther: number;  // |cents| > 50, not octave/fifth
  miss: number;        // GT voiced, detector unvoiced
  phantom: number;     // GT unvoiced, detector voiced
  medianAbsCents: number;
}

export function centsErr(fDet: number, fGt: number): number {
  return 1200 * Math.log2(fDet / fGt);
}

export function classify(cents: number): 'fine' | 'octave' | 'fifth' | 'grossOther' {
  const a = Math.abs(cents);
  if (a <= 50) return 'fine';
  if (a >= 1150 && a <= 1250) return 'octave';
  if (a >= 650 && a <= 850) return 'fifth';
  return 'grossOther';
}

export function signalMetrics(det: DetFrame[], gtF: number[], gtV: boolean[]): SignalMetrics {
  let fine = 0, octave = 0, fifth = 0, grossOther = 0, miss = 0, phantom = 0, voicedGT = 0;
  const absCents: number[] = [];
  for (let k = 0; k < gtF.length; k++) {
    if (gtV[k]) {
      voicedGT++;
      if (!det[k].voiced || det[k].f0 <= 0) { miss++; continue; }
      const c = centsErr(det[k].f0, gtF[k]);
      absCents.push(Math.abs(c));
      const cls = classify(c);
      if (cls === 'fine') fine++;
      else if (cls === 'octave') octave++;
      else if (cls === 'fifth') fifth++;
      else grossOther++;
    } else {
      if (det[k].voiced && det[k].f0 > 0) phantom++;
    }
  }
  absCents.sort((a, b) => a - b);
  const med = absCents.length ? absCents[Math.floor(absCents.length / 2)] : NaN;
  return { frames: gtF.length, voicedGT, fine, octave, fifth, grossOther, miss, phantom, medianAbsCents: med };
}

/** transition latency in frames: frames after jump until |cents|<=50 for 2 consecutive frames */
export function transitionLatencyFrames(
  det: DetFrame[], gtF: number[], gtV: boolean[], transitions: number[], frameDurSec: number,
): number[] {
  const lat: number[] = [];
  for (const t of transitions) {
    const k0 = Math.ceil(t / frameDurSec);
    let settled = -1;
    for (let k = k0; k < gtF.length - 1; k++) {
      const ok = det[k].voiced && det[k].f0 > 0 && det[k + 1].voiced && det[k + 1].f0 > 0
        && Math.abs(centsErr(det[k].f0, gtF[k])) <= 50
        && Math.abs(centsErr(det[k + 1].f0, gtF[k + 1])) <= 50;
      if (ok) { settled = k - k0; break; }
      if (k - k0 > 30) break; // give up after 30 frames
    }
    if (settled >= 0) lat.push(settled);
  }
  return lat;
}

export function median(a: number[]): number {
  if (!a.length) return NaN;
  const s = [...a].sort((x, y) => x - y);
  return s[Math.floor(s.length / 2)];
}
===== END FILE: corpus/prototype/src/bench/metrics.ts =====

===== FILE: corpus/prototype/src/display/snap.ts | bytes: 3830 | nl: yes | sha256: e0ecd1a2aadcf5df09b41b2fd34b5aecafcfa0c9c5f544024f5d9f51e777b61d =====
/**
 * NoteSnapDisplay — опция стабилизатора: «лач» индикатора к ближайшей ноте (T1, HUB-022).
 *
 * Паттерн vocalfor (pitch-smoothing.js): при стабильном звуке (|raw - display| <
 * gate) притягивать показание к центру ноты: target = raw*(1-s) + nearest*s.
 * Их же предупреждение (и наше E1-замером подтверждено): индикатор «липкий»,
 * но смещает показания от реально спетой высоты — по умолчанию ВЫКЛЮЧЕНО.
 *
 * Числа Z4-E1 (scripts/z4/z4_e1_snap.ts, hop 2048 = J8-каденция 46 мс):
 *   - s=1.0: 98% кадров в ±5¢ от ноты; стрелка jit 22→11¢ RMS; цена = bias
 *     ровно s×detune (певец +30¢ стабильно мимо → видит «в ноте» при e=30¢);
 *   - вибрато ±50¢@6Гц: глубина сохраняется 90% при любом s на 46 мс
 *     (гейт 0.4 st размыкается на swing'ах);
 *   - ВНИМАНИЕ каденции: на hop 512 (11.6 мс) s=0.5 уплощает вибрато до 45%.
 *
 * Правила использования (продуктовые, из измерений):
 *   1. ТОЛЬКО display-слой. Оценка точности (% попадания, центы в отчёт,
 *      автотюн-таргет) — всегда по raw-миди, не по snapped.
 *   2. Диапазон s: 0..0.5 («мягкий лач»); s=1 — «полный лач» только для
 *      новичкового режима по явному выбору пользователя.
 *   3. Не включать на каденции быстрее ~20 мс без ревизии гейта.
 */

export interface NoteSnapOptions {
  /** 0..1, 0 = выкл (по умолчанию). Сила притяжения к центру ноты. */
  snapStrength?: number;
  /** полутона; гейт «стабильного звука» (vocalfor: 0.4). */
  snapGateSemitones?: number;
}

export interface SnappedFrame {
  /** display-миди (после лача) */
  midi: number;
  /** центы от ближайшей ноты, -50..+50 */
  cents: number;
  /** true, если лач сработал в этом кадре (диагностика/UI) */
  snapped: boolean;
}

export class NoteSnapDisplay {
  private opts: Required<NoteSnapOptions>;
  private display = 0;

  constructor(o: NoteSnapOptions = {}) {
    this.opts = {
      snapStrength: o.snapStrength ?? 0,
      snapGateSemitones: o.snapGateSemitones ?? 0.4,
    };
  }

  reset(): void {
    this.display = 0;
  }

  /** push сырого (стабилизированного V2) миди; 0/отрицательный = unvoiced-пауза */
  push(rawMidi: number): SnappedFrame {
    if (!(rawMidi > 0)) {
      this.display = 0;
      return { midi: 0, cents: 0, snapped: false };
    }
    // первый кадр после паузы/сброса (display=0): без лача — как vocalfor
    // (нота новая, «стабильности» ещё нет)
    if (this.display === 0) {
      this.display = rawMidi;
      return { midi: rawMidi, cents: (rawMidi - Math.round(rawMidi)) * 100, snapped: false };
    }
    const s = this.opts.snapStrength;
    let target = rawMidi;
    let snapped = false;
    if (s > 0) {
      const jump = Math.abs(rawMidi - this.display);
      if (jump < this.opts.snapGateSemitones) {
        target = rawMidi * (1 - s) + Math.round(rawMidi) * s;
        snapped = true;
      }
    }
    this.display = target;
    return { midi: target, cents: (target - Math.round(target)) * 100, snapped };
  }
}
===== END FILE: corpus/prototype/src/display/snap.ts =====

===== FILE: corpus/prototype/test/bench.test.ts | bytes: 4449 | nl: yes | sha256: 22740b9d8adb34b99b24b1f0569a6ecb2d18b6981eadeade33dcc3d04dc7dfed =====
/**
 * PITCH BENCH — full matrix run. Execute with:
 *   npx vitest run test/bench.test.ts
 * Writes results to pitchlab/results/bench.json and prints tables.
 */
import { describe, it, expect, beforeAll } from 'vitest';
import { buildSignals } from '../src/bench/signals';
import { runDetector, DetectorId, DetectorRun } from '../src/bench/runner';
import * as fs from 'fs';
import * as path from 'path';

let sonare: any;
try { sonare = require('@libraz/libsonare'); } catch { sonare = require('/home/z/my-project/pitchlab/node_modules/@libraz/libsonare'); }

const IDS: DetectorId[] = [
  'core-v2-dec4',
  'twinA-main', 'twinB-worklet',
  'core-v2', 'core-v2-j8',
  'lib-yin', 'lib-yin-150', 'lib-pyin', 'lib-pyin-150',
];

const LABELS: Record<DetectorId, string> = {
  'twinA-main': 'twinA main-thread YIN (as-descr)',
  'twinB-worklet': 'twinB worklet YIN (as-descr)',
  'core-v2': 'PitchCoreV2 (10c bins, K=16)',
  'core-v2-j8': 'PitchCoreV2 J8-preset (20c, K=8)',
  'core-v2-dec4': 'PitchCoreV2 dec4 (11.025k, 20c, K=8)',
  'lib-yin': 'libsonare pitchYin fmin=65',
  'lib-yin-150': 'libsonare pitchYin fmin=150',
  'lib-pyin': 'libsonare pitchPyin fmin=65',
  'lib-pyin-150': 'libsonare pitchPyin fmin=150',
};

function tableRow(r: DetectorRun, hopMs: number): string {
  const a = r.agg;
  const vo = a.voicedGT || 1;
  const gross = (a.octave + a.fifth + a.grossOther) / vo;
  return [
    LABELS[r.id].padEnd(34),
    (100 * a.octave / vo).toFixed(2).padStart(6) + '%',
    (100 * a.fifth / vo).toFixed(2).padStart(6) + '%',
    (100 * gross).toFixed(2).padStart(6) + '%',
    (100 * a.miss / vo).toFixed(2).padStart(6) + '%',
    Number.isFinite(r.phantomRate) ? (100 * r.phantomRate).toFixed(2).padStart(6) + '%' : '   —  ',
    Number.isFinite(r.quietRecall) ? (100 * r.quietRecall).toFixed(1).padStart(6) + '%' : '   —  ',
    Number.isFinite(r.latFrames) ? r.latFrames.toFixed(1).padStart(5) : '  —  ',
    Number.isFinite(r.latMs) ? r.latMs.toFixed(0).padStart(5) : '  —  ',
    r.cpuMsPerFrame.toFixed(2).padStart(6),
    r.cpuPct.toFixed(1).padStart(6) + '%',
  ].join(' | ');
}

const HEADER = [
  'detector'.padEnd(34), 'octErr', '5thErr', 'gross', 'miss', 'phantom', 'recall@-30dB', 'latFr', 'latMs', 'cpuMs/f', 'cpu%'
].join(' | ');

describe('PITCH BENCH — synthetic stand with ground truth', () => {
  beforeAll(async () => { await sonare.init(); }, 30000);

  it('runs full matrix at hop=2048 (as-shipped twins cadence) and hop=512 (recommended)', { timeout: 600000 }, async () => {
    const signals = buildSignals(44100);
    const out: any = { generatedAt: new Date().toISOString(), sr: 44100, configs: {} };

    for (const [tag, F, H] of [['hop2048-as-shipped', 2048, 2048], ['hop512-recommended', 2048, 512]] as const) {
      console.log(`\n=== ${tag} (F=${F}, H=${H}, frame ${(F / 44100 * 1000).toFixed(1)} ms, hop ${(H / 44100 * 1000).toFixed(1)} ms) ===`);
      console.log(HEADER);
      const runs: DetectorRun[] = [];
      for (const id of IDS) {
        const r = await runDetector(id, signals, F, H);
        runs.push(r);
        console.log(tableRow(r, H / 44100 * 1000));
      }
      out.configs[tag] = runs.map(r => ({
        id: r.id, agg: r.agg, perSignal: r.perSignal,
        quietRecall: r.quietRecall, phantomRate: r.phantomRate,
        latFrames: r.latFrames, latMs: r.latMs,
        cpuMsPerFrame: r.cpuMsPerFrame, cpuPct: r.cpuPct,
      }));
    }

    // per-signal detail for the recommended config (markdown-able)
    console.log('\n=== per-signal detail (hop512-recommended) ===');
    for (const r of out.configs['hop512-recommended']) {
      console.log(`\n-- ${LABELS[r.id as DetectorId]} --`);
      for (const [name, m] of Object.entries(r.perSignal)) {
        const vo = (m as any).voicedGT || 1;
        console.log(`  ${name.padEnd(22)} voiced=${String((m as any).voicedGT).padStart(3)} fine=${String((m as any).fine).padStart(3)} oct=${String((m as any).octave).padStart(3)} 5th=${String((m as any).fifth).padStart(3)} grossOther=${String((m as any).grossOther).padStart(3)} miss=${String((m as any).miss).padStart(3)} phantom=${String((m as any).phantom).padStart(3)}`);
      }
    }

    fs.mkdirSync(path.join(__dirname, '..', 'results'), { recursive: true });
    fs.writeFileSync(path.join(__dirname, '..', 'results', 'bench.json'), JSON.stringify(out, null, 1));
    expect(out.configs['hop512-recommended'].length).toBe(IDS.length);
  }, 600000);
});
===== END FILE: corpus/prototype/test/bench.test.ts =====

===== FILE: corpus/prototype/test/cpu.test.ts | bytes: 5275 | nl: yes | sha256: 21176af8ec59f163a923e75c2101dff9c959df7dd82fa329538bf801830b8017 =====
/**
 * CPU / memory cost model — desktop measurements + J8 (Snapdragon 450) procedure.
 * Writes results/cpu.json.
 */
import { describe, it, expect } from 'vitest';
import * as fs from 'fs';
import * as path from 'path';
import { PitchEngineV2 } from '../src/detectors/pitch-core-v2';
import { TwinAYin } from '../src/detectors/twinA-mainthread';
import { TwinBYin } from '../src/detectors/twinB-worklet';
import { buildSignals } from '../src/bench/signals';

let sonare: any;
try { sonare = require('@libraz/libsonare'); } catch { sonare = require('/home/z/my-project/pitchlab/node_modules/@libraz/libsonare'); }
const sr = 44100;

function cpuOf(detect: (f: Float32Array) => void, frame: Float32Array, iters = 300): number {
  for (let i = 0; i < 50; i++) detect(frame); // warmup/JIT
  const t: number[] = [];
  for (let i = 0; i < iters; i++) {
    const s = performance.now();
    detect(frame);
    t.push(performance.now() - s);
  }
  t.sort((a, b) => a - b);
  return t[Math.floor(t.length / 2)]; // median
}

describe('CPU/memory cost model', () => {
  it('measures per-frame cost of all engine configs + writes cpu.json', async () => {
    await sonare.init();
    const sigs = buildSignals(sr);
    const frame = sigs[0].samples.subarray(0, 2048) as Float32Array;
    const frameC = new Float32Array(frame); // copy (subarray readonly-ish)

    const mkV2 = (o: ConstructorParameters<typeof PitchEngineV2>[0], hop: number) => {
      const e = new PitchEngineV2(o);
      return () => e.processFrame(frameC, sr, hop);
    };
    const dec4 = (f: Float32Array) => {
      const o = new Float32Array(f.length / 4);
      for (let i = 0; i < o.length; i++) o[i] = (f[4 * i] + f[4 * i + 1] + f[4 * i + 2] + f[4 * i + 3]) * 0.25;
      return o;
    };
    const eDec = new PitchEngineV2({ binCents: 20, nThresholds: 8, lag: 2 });
    const frameDec = dec4(frameC);

    const twinA = new TwinAYin(); const twinB = new TwinBYin();

    const libRoll = () => { sonare.pitchPyin(frameC.subarray(0, 2048), sr, 2048, 512, 150, 1600); };
    const libYinRoll = () => { sonare.pitchYin(frameC.subarray(0, 2048), sr, 2048, 512, 65, 1600); };

    const results = {
      cpuModel: 'unknown',
      measuredAt: new Date().toISOString(),
      perFrameMs: {
        'twinA (2048@44.1k)': cpuOf(() => twinA.detect(frameC, sr), frameC),
        'twinB (2048@44.1k)': cpuOf(() => twinB.detect(frameC, sr), frameC),
        'core-v2 10c/K16 (2048@44.1k, hop512)': cpuOf(mkV2({ binCents: 10 }, 512), frameC),
        'core-v2 20c/K8 (2048@44.1k, hop512)': cpuOf(mkV2({ binCents: 20, nThresholds: 8, lag: 2 }, 512), frameC),
        'core-v2 dec4 (512@11.025k, hop128)': cpuOf(() => eDec.processFrame(frameDec, sr / 4, 128), frameDec),
        'decimation filter itself (2048->512)': cpuOf(() => { dec4(frameC); }, frameC),
        'libsonare pitchPyin rolling 2048-window': cpuOf(libRoll, frameC),
        'libsonare pitchYin rolling 2048-window': cpuOf(libYinRoll, frameC),
      },
      hopMs: { hop512: 11.61, hop128at11k: 11.61, hop2048: 46.44 },
    };

    // memory: analytic per-frame allocation (exact) + heap delta without forced GC
    // (upper bound: includes uncollected garbage). --expose-gc does not reach
    // vitest workers in this setup, so we report both honest proxies.
    const mem: Record<string, number | string> = {};
    {
      // dec4 config: tauMax=168 -> d+cmnd (2 x 169 x 4B) + bp Int32Array(2*nBins)
      const nBinsDec4 = Math.round((1200 * Math.log2(1046.5 / 65.4)) / 20);
      const bytesDec4 = 2 * 169 * 4 + 2 * nBinsDec4 * 4;
      mem['core-v2-dec4 analytic alloc (KB/frame)'] = +(bytesDec4 / 1024).toFixed(2);
      // full-rate 10c config: tauMax=673
      const nBins10c = Math.round((1200 * Math.log2(1046.5 / 65.4)) / 10);
      const bytes10c = 2 * 674 * 4 + 2 * nBins10c * 4;
      mem['core-v2 10c analytic alloc (KB/frame)'] = +(bytes10c / 1024).toFixed(2);
      // empirical upper bound without gc
      const e2 = new PitchEngineV2({ binCents: 20, nThresholds: 8, lag: 2 });
      const before = process.memoryUsage().heapUsed;
      for (let i = 0; i < 50000; i++) e2.processFrame(frameDec, sr / 4, 128);
      mem['core-v2-dec4 heap delta no-gc (KB/frame, upper bound)'] =
        +((process.memoryUsage().heapUsed - before) / 50000 / 1024).toFixed(2);
    }

    try {
      const cpuinfo = fs.readFileSync('/proc/cpuinfo', 'utf8');
      const m = cpuinfo.match(/model name\s*:\s*(.+)/);
      results.cpuModel = m ? m[1].trim() : 'unknown';
    } catch { /* not linux */ }

    // theoretical J8 estimate (NOT a measurement): Cortex-A53 scalar JS ~5-10x slower
    const j8 = {};
    for (const [k, v] of Object.entries(results.perFrameMs)) {
      j8[k] = { min: v * 5, max: v * 10 };
    }
    const out = { ...results, memory: mem, j8EstimateScalarFactor: '5-10x (estimate, NOT measured)', j8EstimateMs: j8 };
    fs.mkdirSync(path.join(__dirname, '..', 'results'), { recursive: true });
    fs.writeFileSync(path.join(__dirname, '..', 'results', 'cpu.json'), JSON.stringify(out, null, 1));
    console.log(JSON.stringify(out, null, 1));

    expect(Object.keys(results.perFrameMs).length).toBeGreaterThan(5);
    expect(results.perFrameMs['core-v2 dec4 (512@11.025k, hop128)']).toBeLessThan(1.0);
  }, 120000);
});
===== END FILE: corpus/prototype/test/cpu.test.ts =====

===== FILE: corpus/prototype/test/detectors.test.ts | bytes: 4301 | nl: yes | sha256: 690e8a6111192e39a93e86a03beb911cca02aebb7351d3d8481c19be2c9d7c74 =====
import { describe, it, expect } from 'vitest';
import { PitchEngineV2 } from '../src/detectors/pitch-core-v2';
import { buildSignals } from '../src/bench/signals';

const sr = 44100;
const F = 2048, H = 512;

function runEngine(sig: ReturnType<typeof buildSignals>[0], opts?: ConstructorParameters<typeof PitchEngineV2>[0]) {
  const eng = new PitchEngineV2(opts);
  const nFrames = 1 + Math.floor((sig.samples.length - F) / H);
  const out: { f0: number; voiced: boolean; cents: number }[] = new Array(nFrames);
  const buf = new Float32Array(F);
  const lag = opts?.lag ?? 3;
  for (let k = 0; k < nFrames; k++) {
    buf.set(sig.samples.subarray(k * H, k * H + F));
    const r = eng.processFrame(buf, sr, H);
    // lag-aware: r.f0 is the committed value for frame k-lag
    if (k < lag || k >= nFrames - lag) {
      out[k] = { f0: r.currentF0, voiced: r.currentVoiced, cents: r.cents };
    }
    if (k >= lag) {
      out[k - lag] = { f0: r.f0, voiced: r.voiced, cents: r.cents };
    }
  }
  return out;
}

describe('PitchCoreV2 — unit (detector + stabilizer + single octave policy)', () => {
  const sigs = buildSignals(sr);

  it('pure 440 Hz sine -> f0 within 10 cents on >=95% of frames', () => {
    const out = runEngine(sigs.find(s => s.name === 'sine-440')!);
    const voiced = out.filter(o => o.voiced);
    expect(voiced.length / out.length).toBeGreaterThan(0.95);
    const ok = voiced.filter(o => Math.abs(1200 * Math.log2(o.f0 / 440)) <= 10);
    expect(ok.length / voiced.length).toBeGreaterThan(0.95);
  });

  it('weak fundamental trap (H2 dominant) -> NO octave error', () => {
    const out = runEngine(sigs.find(s => s.name === 'weak-fund-330')!);
    const octErr = out.filter(o => o.voiced && Math.abs(1200 * Math.log2(o.f0 / 330) + 1200) < 60).length;
    expect(octErr).toBe(0);
  });

  it('white noise -> ZERO voiced frames (no phantom notes)', () => {
    const out = runEngine(sigs.find(s => s.name === 'noise-white')!);
    expect(out.filter(o => o.voiced).length).toBe(0);
  });

  it('quiet vocal -30 dBn -> voiced (VAD gate 0.003, not 0.01)', () => {
    const out = runEngine(sigs.find(s => s.name === 'quiet-vocal-30dB')!);
    expect(out.filter(o => o.voiced).length / out.length).toBeGreaterThan(0.9);
  });

  it('real fifth jump 220->330 is NOT suppressed (octLock disease fixed)', () => {
    const out = runEngine(sigs.find(s => s.name === 'leaps-220')!);
    // GT note at t in [0.75, 1.0) is 330 Hz (fifth above 220)
    // frames k: t=(k*512+1024)/44100 -> 330-zone frames ~ k in [56, 84]
    const zone = out.filter((_, i) => {
      const t = (i * H + F / 2) / sr;
      return t >= 0.80 && t < 0.95; // solidly inside the fifth note
    });
    expect(zone.length).toBeGreaterThan(10);
    const correct = zone.filter(o => o.voiced && Math.abs(1200 * Math.log2(o.f0 / 330)) <= 50);
    expect(correct.length / zone.length).toBeGreaterThan(0.8);
  });

  it('vibrato tracked within 50 cents on >=95% frames (no median flattening)', () => {
    const sig = sigs.find(s => s.name === 'vibrato-330')!;
    const out = runEngine(sig);
    const bad = out.filter((o, k) => {
      const t = (k * H + F / 2) / sr;
      const gt = sig.gt(t);
      return o.voiced && Math.abs(1200 * Math.log2(o.f0 / gt)) > 50;
    }).length;
    expect(1 - bad / out.length).toBeGreaterThan(0.95);
  });

  it('cents field is calibrated: 443.3 Hz (A4+13c) -> cents in (8, 18)', () => {
    const n = Math.floor(sr * 1.0);
    const x = new Float32Array(n);
    for (let i = 0; i < n; i++) x[i] = 0.4 * Math.sin(2 * Math.PI * 443.3 * i / sr);
    const out = runEngine({ ...sigs[0], samples: x } as any);
    const voiced = out.filter(o => o.voiced);
    const midCents = voiced.map(o => o.cents).sort((a, b) => a - b)[Math.floor(voiced.length / 2)];
    expect(midCents).toBeGreaterThan(8);
    expect(midCents).toBeLessThan(18);
  });

  it('engine survives reset under a live subscriber (publisher-reset contract)', () => {
    const eng = new PitchEngineV2();
    const buf = new Float32Array(F);
    buf.set(sigs[0].samples.subarray(0, F));
    eng.processFrame(buf, sr, H);
    eng.reset(); // e.g. source re-assembled
    const r = eng.processFrame(buf, sr, H);
    expect(Number.isFinite(r.f0)).toBe(true);
    expect(r.currentF0).toBeGreaterThan(0);
  });
});
===== END FILE: corpus/prototype/test/detectors.test.ts =====

===== FILE: corpus/prototype/test/reference.test.ts | bytes: 3486 | nl: yes | sha256: 9ef3f7e2f33c7e13ba015f2257f623e735600ef9ebe3af8acac79c62a55ea95b =====
import { describe, it, expect } from 'vitest';
import { buildReference, serializeReference, deserializeReference, compareReferenceVsGt, hashSamples } from '../src/ref/reference';

const sr = 44100;
const TAU = 2 * Math.PI;

/** 12 s synthetic "vocal stem": notes with rests, vibrato (phase-integrated), quiet passage, noise bleed */
function buildStem() {
  const dur = 12;
  const x = new Float32Array(sr * dur);
  // note plan: [start, end, f0, amp]
  const plan: [number, number, number, number][] = [
    [1.0, 3.0, 220, 0.4],     // verse A3 (vibrato added)
    [3.4, 4.1, 246.94, 0.4],  // B3
    [4.2, 4.9, 293.66, 0.4],  // D4
    [5.0, 5.7, 329.63, 0.4],  // E4
    [6.0, 8.0, 220, 0.03],    // quiet chorus -30dBn
    [9.5, 11.0, 440, 0.35],   // final A4
  ];
  // phase-integrated synthesis: instantaneous f0(t) = f0_note * vibrato(t)
  const f0At = (t: number) => {
    for (const [t0, t1, f0] of plan) if (t >= t0 && t < t1) {
      return (t >= 1 && t < 3) ? f0 * Math.pow(2, 0.4 * Math.sin(TAU * 5.5 * t) / 12) : f0;
    }
    return 0;
  };
  const dt = 1 / sr;
  const phases = new Float64Array(7); // k=1..6 harmonics share fundamental phase multiples
  let phase = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i * dt;
    const f0 = f0At(t);
    if (f0 > 0) {
      phase += TAU * f0 * dt;
      let cur = 0;
      for (const [t0, t1, , amp] of plan) {
        if (t >= t0 && t < t1) {
          for (let k = 1; k <= 6; k++) cur += (1 / (k * 1.5)) * Math.sin(k * phase);
          x[i] = amp * cur * 0.5;
          break;
        }
      }
    } else {
      phase = 0;
    }
  }
  // noise bleed 8.0-9.5 s (instrumental leak into the stem)
  for (let i = Math.floor(8.0 * sr); i < Math.floor(9.5 * sr); i++) {
    x[i] = (Math.random() * 2 - 1) * 0.05;
  }
  const gt = f0At;
  const voicedGt = (t: number) => gt(t) > 0;
  return { x, gt, voicedGt, dur };
}

/** mostly-silence stem -> must be REJECTED by gates */
function buildBadStem() {
  const x = new Float32Array(sr * 6);
  for (let i = Math.floor(2.0 * sr); i < Math.floor(2.5 * sr); i++) {
    x[i] = 0.3 * Math.sin(TAU * 220 * i / sr);
  }
  return x;
}

describe('Reference track prototype', () => {
  it('builds accepted reference from song-like stem; save/load roundtrip; compare vs GT', () => {
    const { x, gt, voicedGt } = buildStem();
    const ref = buildReference(x, sr);
    expect(ref.gate.accepted).toBe(true);
    expect(ref.coverage).toBeGreaterThan(0.70);
    expect(ref.meanConf).toBeGreaterThan(0.80);
    expect(ref.frames.length).toBeGreaterThan(800);

    const json = serializeReference(ref);
    const loaded = deserializeReference(json);
    expect(loaded.hash).toBe(ref.hash);
    expect(loaded.frames.length).toBe(ref.frames.length);

    const cmp = compareReferenceVsGt(ref, gt, voicedGt);
    expect(cmp.medianAbsCents).toBeLessThan(20);
    expect(cmp.octErr).toBeLessThan(0.01);
    expect(cmp.grossErr).toBeLessThan(0.05);
  }, 120000);

  it('rejects a mostly-silent stem (coverage gate)', () => {
    const ref = buildReference(buildBadStem(), sr);
    expect(ref.gate.accepted).toBe(false);
    expect(ref.gate.rejectReason).toBeTruthy();
  }, 60000);

  it('hash invalidates when stem content changes', () => {
    const { x } = buildStem();
    const h1 = hashSamples(x);
    const y = new Float32Array(x);
    for (let i = 0; i < y.length; i += 1000) y[i] += 0.5; // meaningful change
    const h2 = hashSamples(y);
    expect(h1).not.toBe(h2);
  });
});
===== END FILE: corpus/prototype/test/reference.test.ts =====

===== FILE: corpus/prototype/test/snap.test.ts | bytes: 2626 | nl: yes | sha256: ac23242e660666fd7b4a6cdc40e01b9e57d1de4fd6d4cf7ce0316dd3052c644a =====
import { describe, it, expect } from 'vitest';
import { snapBoth, KEYS, diatonicSnap, chromaticSnap, hzToMidi, midiToHz } from '../src/ref/snap';

describe('Scale snap: chromatic vs diatonic (A minor)', () => {
  const am = KEYS['A minor'];

  it('in-scale note: both snaps identical, shift ~ 0 for exact note', () => {
    const r = snapBoth(220, am); // A3 exactly
    expect(r.chromaticMidi).toBe(57);
    expect(r.diatonicMidi).toBe(57);
    expect(Math.abs(r.diatonicShiftCents)).toBeLessThan(1);
  });

  it('F#4 (out of Am): chromatic keeps F#, diatonic goes to F or G — DIFFERENT result', () => {
    const r = snapBoth(369.99, am); // F#4
    expect(r.diatonicMidi).not.toBe(r.chromaticMidi);
    expect([65, 67]).toContain(r.diatonicMidi); // F4 or G4
    expect(Math.abs(r.diatonicShiftCents)).toBeLessThanOrEqual(100);
  });

  it('C#4 (out of Am): chromatic C#, diatonic C4 or D4', () => {
    const r = snapBoth(277.18, am); // C#4
    expect([60, 62]).toContain(r.diatonicMidi);
  });

  it('singer 40 cents flat of E4: chromatic pulls -40c to E4; diatonic same (E in scale)', () => {
    const r = snapBoth(322.0, am); // E4-40c (E4=329.63)
    expect(r.diatonicMidi).toBe(64);
    expect(r.diatonicShiftCents).toBeGreaterThan(0); // pull UP to E4
    expect(Math.abs(r.diatonicShiftCents)).toBeGreaterThan(30);
  });

  it('tie-break respects voice leading direction', () => {
    // G#4 (midi exactly 68) is not in Am; up->A4(69) dist 1, down->G4(67) dist 1 -> tie
    // approaching from below (prev target G4=67 <= 68) -> prefer up (A4)
    const up = diatonicSnap(68.0, am, 67);
    const down = diatonicSnap(68.0, am, 69);
    expect(up).toBe(69);
    expect(down).toBe(67);
  });

  it('chromatic sweep vs diatonic sweep differ exactly on out-of-scale notes', () => {
    const rows: { input: string; chromatic: string; diatonic: string; diff: string }[] = [];
    for (let m = 57; m <= 69; m++) { // A3..A4 chromatic inputs, exactly on semitones
      const r = snapBoth(midiToHz(m), am);
      rows.push({
        input: midiName(m),
        chromatic: midiName(r.chromaticMidi),
        diatonic: midiName(r.diatonicMidi),
        diff: r.differs ? 'DIFF' : '',
      });
    }
    console.table(rows);
    const diffCount = rows.filter(r => r.diff).length;
    expect(diffCount).toBe(5); // F#, C#, G#, D#, A#? -> A# not in Am: A#=pc10 -> out; total out-of-scale pcs in A3..A4: C#,D#,F#,G#,A# = 5
  });
});

function midiName(m: number): string {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  return names[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
}
===== END FILE: corpus/prototype/test/snap.test.ts =====

===== FILE: corpus/prototype/test/snap-display.test.ts | bytes: 1982 | nl: yes | sha256: d6ddbed38837e1d669dc6097a5d798ca1b869cfe80e768ff135fa1fb66fcff55 =====
import { describe, it, expect } from 'vitest';
import { NoteSnapDisplay } from '../src/display/snap';

describe('NoteSnapDisplay (T1, HUB-022 — опция «лача» индикатора)', () => {
  it('s=0 (по умолчанию) — идентичность: канон не меняется', () => {
    const d = new NoteSnapDisplay();
    const out = d.push(60.3);
    expect(out.midi).toBeCloseTo(60.3, 10);
    expect(out.snapped).toBe(false);
    expect(out.cents).toBeCloseTo(30, 1);
  });

  it('s=0.5: стабильная нота +30¢ → дисплей +15¢ (bias ровно s×detune)', () => {
    const d = new NoteSnapDisplay({ snapStrength: 0.5 });
    d.push(60.3);
    const out = d.push(60.3); // второй кадр — jump=0 < гейта
    expect(out.midi).toBeCloseTo(60.15, 6);
    expect(out.snapped).toBe(true);
    expect(out.cents).toBeCloseTo(15, 1);
  });

  it('гейт: скачок ≥0.4 st размыкает лач (вибрато/переход проходят как есть)', () => {
    const d = new NoteSnapDisplay({ snapStrength: 1.0 });
    d.push(60.0);
    const out = d.push(60.45); // jump 0.45 ≥ 0.4 → без лача
    expect(out.midi).toBeCloseTo(60.45, 6);
    expect(out.snapped).toBe(false);
  });

  it('s=1.0: стабильная нота → полный лач к центру (98% locked в E1)', () => {
    const d = new NoteSnapDisplay({ snapStrength: 1.0 });
    d.push(60.3);
    const out = d.push(60.31);
    expect(out.midi).toBeCloseTo(60, 6);
    expect(out.cents).toBeCloseTo(0, 6);
  });

  it('unvoiced-пауза сбрасывает состояние display', () => {
    const d = new NoteSnapDisplay({ snapStrength: 0.5 });
    d.push(60.3);
    expect(d.push(0).midi).toBe(0);
    const out = d.push(72.2); // после паузы: display=0 → jump-гейт от raw
    expect(out.midi).toBeCloseTo(72.2, 6); // display был 0 → лача нет (||rawMidi)
  });
});
===== END FILE: corpus/prototype/test/snap-display.test.ts =====

===== FILE: corpus/prototype/results/bench.json | bytes: 65751 | nl: no | sha256: f14a9db93daaaf6f69f7d1a23bc123c5df4fbb2548c230e38cd8b2e04d49e1ce =====
{
 "generatedAt": "2026-11-10T08:57:04.925Z",
 "sr": 44100,
 "configs": {
  "hop2048-as-shipped": [
   {
    "id": "core-v2-dec4",
    "agg": {
     "frames": 537,
     "voicedGT": 504,
     "fine": 500,
     "octave": 1,
     "fifth": 0,
     "grossOther": 2,
     "miss": 1,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "saw-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "complex-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "missing-fund-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "noise-white": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 64,
      "voicedGT": 31,
      "fine": 30,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 2,
      "medianAbsCents": 0.1691794967273145
     },
     "vibrato-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 7.742324960948401
     },
     "gliss-220-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 5.028099414837355
     },
     "leaps-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 40,
      "octave": 1,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "quiet-vocal-30dB": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "lowmale-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "weak-fund-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.124180362114568
     },
     "vocal-formant-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 20.16917949672718
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 0.1829587374636629,
    "cpuPct": 0.39396876572986006
   },
   {
    "id": "twinA-main",
    "agg": {
     "frames": 537,
     "voicedGT": 504,
     "fine": 444,
     "octave": 8,
     "fifth": 4,
     "grossOther": 48,
     "miss": 0,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.07485517760610744
     },
     "saw-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.004518913932107902
     },
     "complex-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008482459007912618
     },
     "missing-fund-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008567474894829143
     },
     "noise-white": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 43,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 43,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 64,
      "voicedGT": 31,
      "fine": 27,
      "octave": 1,
      "fifth": 0,
      "grossOther": 3,
      "miss": 0,
      "phantom": 33,
      "medianAbsCents": 0.009093878071189285
     },
     "vibrato-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 42,
      "octave": 0,
      "fifth": 0,
      "grossOther": 1,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 22.72959333614645
     },
     "gliss-220-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 4,
      "octave": 0,
      "fifth": 0,
      "grossOther": 39,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 58.64819703647158
     },
     "leaps-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 27,
      "octave": 7,
      "fifth": 4,
      "grossOther": 5,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.07227062493229215
     },
     "quiet-vocal-30dB": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008496710738823928
     },
     "lowmale-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.005044940109969183
     },
     "weak-fund-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.02464699981594278
     },
     "vocal-formant-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 11.887855028719077
     }
    },
    "quietRecall": 1,
    "phantomRate": 1,
    "latFrames": 2,
    "latMs": 92.87981859410431,
    "cpuMsPerFrame": 1.021473617680649,
    "cpuPct": 2.1995598896346005
   },
   {
    "id": "twinB-worklet",
    "agg": {
     "frames": 537,
     "voicedGT": 504,
     "fine": 499,
     "octave": 1,
     "fifth": 0,
     "grossOther": 1,
     "miss": 3,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.07421995324104426
     },
     "saw-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.004523456417981083
     },
     "complex-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008491953888691244
     },
     "missing-fund-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008628372296977988
     },
     "noise-white": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 64,
      "voicedGT": 31,
      "fine": 30,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 0.009069242957360628
     },
     "vibrato-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 6.602104251618072
     },
     "gliss-220-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.985055721313255
     },
     "leaps-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 39,
      "octave": 1,
      "fifth": 0,
      "grossOther": 1,
      "miss": 2,
      "phantom": 0,
      "medianAbsCents": 0.023074756790945023
     },
     "quiet-vocal-30dB": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008505221069292968
     },
     "lowmale-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.005053357274870523
     },
     "weak-fund-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.024661975242808536
     },
     "vocal-formant-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 16.489028430635226
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 1.0042811377958902,
    "cpuPct": 2.1625389734765017
   },
   {
    "id": "core-v2",
    "agg": {
     "frames": 537,
     "voicedGT": 504,
     "fine": 500,
     "octave": 1,
     "fifth": 0,
     "grossOther": 2,
     "miss": 1,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "saw-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "complex-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "missing-fund-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "noise-white": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 64,
      "voicedGT": 31,
      "fine": 30,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "vibrato-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 7.578042361866649
     },
     "gliss-220-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 3.6113563674753952
     },
     "leaps-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 40,
      "octave": 1,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "quiet-vocal-30dB": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "lowmale-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "weak-fund-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.124180362114568
     },
     "vocal-formant-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 19.830820503272896
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 1.2506302382423164,
    "cpuPct": 2.6930074954338945
   },
   {
    "id": "core-v2-j8",
    "agg": {
     "frames": 537,
     "voicedGT": 504,
     "fine": 500,
     "octave": 1,
     "fifth": 0,
     "grossOther": 2,
     "miss": 1,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "saw-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "complex-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "missing-fund-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "noise-white": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 64,
      "voicedGT": 31,
      "fine": 30,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "vibrato-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 7.742324960948401
     },
     "gliss-220-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 5.028099414837355
     },
     "leaps-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 40,
      "octave": 1,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "quiet-vocal-30dB": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "lowmale-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "weak-fund-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.124180362114568
     },
     "vocal-formant-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 20.16917949672718
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 1.1292229665957227,
    "cpuPct": 2.431578751312079
   },
   {
    "id": "lib-yin",
    "agg": {
     "frames": 537,
     "voicedGT": 504,
     "fine": 500,
     "octave": 1,
     "fifth": 0,
     "grossOther": 2,
     "miss": 1,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.07444499849043673
     },
     "saw-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.004442775214758107
     },
     "complex-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008405240787122415
     },
     "missing-fund-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008765464480485957
     },
     "noise-white": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 64,
      "voicedGT": 31,
      "fine": 30,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 1,
      "medianAbsCents": 0.00912568809889656
     },
     "vibrato-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 13.692336864651553
     },
     "gliss-220-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 5.990642951148712
     },
     "leaps-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 40,
      "octave": 1,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.021346563484155093
     },
     "quiet-vocal-30dB": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008405240787122415
     },
     "lowmale-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.005043149369146222
     },
     "weak-fund-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.02481535518941342
     },
     "vocal-formant-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 18.625266296531585
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 0.7300579121677719,
    "cpuPct": 1.5720485315722041
   },
   {
    "id": "lib-yin-150",
    "agg": {
     "frames": 537,
     "voicedGT": 504,
     "fine": 414,
     "octave": 1,
     "fifth": 0,
     "grossOther": 2,
     "miss": 87,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.07444499849043673
     },
     "saw-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 43,
      "phantom": 0,
      "medianAbsCents": null
     },
     "complex-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008405240787122415
     },
     "missing-fund-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008765464480485957
     },
     "noise-white": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 64,
      "voicedGT": 31,
      "fine": 30,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 1,
      "medianAbsCents": 0.00912568809889656
     },
     "vibrato-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 13.692336864651553
     },
     "gliss-220-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 5.990642951148712
     },
     "leaps-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 40,
      "octave": 1,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.021346563484155093
     },
     "quiet-vocal-30dB": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008405240787122415
     },
     "lowmale-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 43,
      "phantom": 0,
      "medianAbsCents": null
     },
     "weak-fund-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.02481535518941342
     },
     "vocal-formant-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 18.625266296531585
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 0.4471770220878312,
    "cpuPct": 0.9629153649449881
   },
   {
    "id": "lib-pyin",
    "agg": {
     "frames": 537,
     "voicedGT": 504,
     "fine": 245,
     "octave": 154,
     "fifth": 0,
     "grossOther": 104,
     "miss": 1,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 43,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2399.9948367758248
     },
     "saw-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.004442775214758107
     },
     "complex-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 0,
      "octave": 43,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 1199.9948367758248
     },
     "missing-fund-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 0,
      "octave": 43,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 1199.9948367758248
     },
     "noise-white": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 64,
      "voicedGT": 31,
      "fine": 30,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 0.00912568809889656
     },
     "vibrato-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 13.692336864651553
     },
     "gliss-220-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 5.990642951148712
     },
     "leaps-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 0,
      "octave": 25,
      "fifth": 0,
      "grossOther": 18,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 1199.9967979986977
     },
     "quiet-vocal-30dB": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 0,
      "octave": 43,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 1199.9949568506308
     },
     "lowmale-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.005043149369146222
     },
     "weak-fund-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 43,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 1901.9503179404858
     },
     "vocal-formant-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 18.625266296531585
     }
    },
    "quietRecall": 0,
    "phantomRate": 0,
    "latFrames": null,
    "latMs": null,
    "cpuMsPerFrame": 0.7276063290334295,
    "cpuPct": 1.5667694878112421
   },
   {
    "id": "lib-pyin-150",
    "agg": {
     "frames": 537,
     "voicedGT": 504,
     "fine": 356,
     "octave": 58,
     "fifth": 0,
     "grossOther": 1,
     "miss": 89,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.07444499849043673
     },
     "saw-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 43,
      "phantom": 0,
      "medianAbsCents": null
     },
     "complex-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008405240787122415
     },
     "missing-fund-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008765464480485957
     },
     "noise-white": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 64,
      "voicedGT": 31,
      "fine": 30,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 0.00912568809889656
     },
     "vibrato-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 13.692336864651553
     },
     "gliss-220-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 5.990642951148712
     },
     "leaps-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 25,
      "octave": 15,
      "fifth": 0,
      "grossOther": 1,
      "miss": 2,
      "phantom": 0,
      "medianAbsCents": 0.021026366976100566
     },
     "quiet-vocal-30dB": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008405240787122415
     },
     "lowmale-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 43,
      "phantom": 0,
      "medianAbsCents": null
     },
     "weak-fund-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 0,
      "octave": 43,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 1199.9881526247634
     },
     "vocal-formant-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 18.625266296531585
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 0.45020587780315546,
    "cpuPct": 0.9694374614804275
   }
  ],
  "hop512-recommended": [
   {
    "id": "core-v2-dec4",
    "agg": {
     "frames": 2114,
     "voicedGT": 1984,
     "fine": 1967,
     "octave": 4,
     "fifth": 0,
     "grossOther": 9,
     "miss": 4,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "saw-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "complex-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "missing-fund-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "noise-white": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 255,
      "voicedGT": 125,
      "fine": 122,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 3,
      "phantom": 6,
      "medianAbsCents": 0.1691794967273145
     },
     "vibrato-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 7.804471640443499
     },
     "gliss-220-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 4.876662489924187
     },
     "leaps-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 157,
      "octave": 4,
      "fifth": 0,
      "grossOther": 7,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "quiet-vocal-30dB": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "lowmale-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "weak-fund-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.124180362114568
     },
     "vocal-formant-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 19.830820503272896
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 0.09854911262492973,
    "cpuPct": 0.8488312239764454
   },
   {
    "id": "twinA-main",
    "agg": {
     "frames": 2114,
     "voicedGT": 1984,
     "fine": 1952,
     "octave": 15,
     "fifth": 5,
     "grossOther": 12,
     "miss": 0,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.07431435222867126
     },
     "saw-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.004518913932107902
     },
     "complex-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008493412609332738
     },
     "missing-fund-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008628630480463202
     },
     "noise-white": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 169,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 169,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 255,
      "voicedGT": 125,
      "fine": 113,
      "octave": 6,
      "fifth": 0,
      "grossOther": 6,
      "miss": 0,
      "phantom": 130,
      "medianAbsCents": 0.008984720795261107
     },
     "vibrato-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 32.615104984310044
     },
     "gliss-220-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 16.871564412793497
     },
     "leaps-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 149,
      "octave": 9,
      "fifth": 5,
      "grossOther": 6,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.02609479725872471
     },
     "quiet-vocal-30dB": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008517806600634115
     },
     "lowmale-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.005050261767512193
     },
     "weak-fund-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.02468847340222662
     },
     "vocal-formant-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 13.888178660020387
     }
    },
    "quietRecall": 1,
    "phantomRate": 1,
    "latFrames": 1,
    "latMs": 11.609977324263038,
    "cpuMsPerFrame": 0.996801612903386,
    "cpuPct": 8.585732642390493
   },
   {
    "id": "twinB-worklet",
    "agg": {
     "frames": 2114,
     "voicedGT": 1984,
     "fine": 1962,
     "octave": 5,
     "fifth": 0,
     "grossOther": 4,
     "miss": 13,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.07424318174176646
     },
     "saw-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.004520138887811531
     },
     "complex-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008492678297628224
     },
     "missing-fund-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008628630480463202
     },
     "noise-white": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 255,
      "voicedGT": 125,
      "fine": 117,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 8,
      "phantom": 0,
      "medianAbsCents": 0.009002233214877652
     },
     "vibrato-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 6.908419883210558
     },
     "gliss-220-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.9414125440502215
     },
     "leaps-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 157,
      "octave": 5,
      "fifth": 0,
      "grossOther": 2,
      "miss": 5,
      "phantom": 0,
      "medianAbsCents": 0.02548158588332169
     },
     "quiet-vocal-30dB": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.00851747547393211
     },
     "lowmale-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.0050529771721267965
     },
     "weak-fund-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.02468345236340903
     },
     "vocal-formant-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 16.148116085193426
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 0.9900345163658686,
    "cpuPct": 8.527445736666953
   },
   {
    "id": "core-v2",
    "agg": {
     "frames": 2114,
     "voicedGT": 1984,
     "fine": 1966,
     "octave": 2,
     "fifth": 0,
     "grossOther": 12,
     "miss": 4,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "saw-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "complex-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "missing-fund-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "noise-white": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 255,
      "voicedGT": 125,
      "fine": 121,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 4,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "vibrato-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 7.705786569447184
     },
     "gliss-220-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 3.6113563674753952
     },
     "leaps-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 157,
      "octave": 2,
      "fifth": 0,
      "grossOther": 10,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "quiet-vocal-30dB": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "lowmale-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "weak-fund-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.124180362114568
     },
     "vocal-formant-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 19.830820503272896
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 1.1658528420831102,
    "cpuPct": 10.041818424973664
   },
   {
    "id": "core-v2-j8",
    "agg": {
     "frames": 2114,
     "voicedGT": 1984,
     "fine": 1965,
     "octave": 4,
     "fifth": 0,
     "grossOther": 9,
     "miss": 6,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "saw-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "complex-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "missing-fund-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "noise-white": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 255,
      "voicedGT": 125,
      "fine": 120,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 5,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "vibrato-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 7.804471640443499
     },
     "gliss-220-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 4.876662489924187
     },
     "leaps-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 157,
      "octave": 4,
      "fifth": 0,
      "grossOther": 7,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "quiet-vocal-30dB": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "lowmale-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "weak-fund-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.124180362114568
     },
     "vocal-formant-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 19.830820503272896
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 1.0958591550975258,
    "cpuPct": 9.438943113242361
   },
   {
    "id": "lib-yin",
    "agg": {
     "frames": 2114,
     "voicedGT": 1984,
     "fine": 1968,
     "octave": 5,
     "fifth": 0,
     "grossOther": 6,
     "miss": 5,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.07432492848961096
     },
     "saw-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.004442775214758107
     },
     "complex-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008405240787122415
     },
     "missing-fund-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008525315359905035
     },
     "noise-white": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 255,
      "voicedGT": 125,
      "fine": 120,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 5,
      "phantom": 5,
      "medianAbsCents": 0.00912568809889656
     },
     "vibrato-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 13.108644419323218
     },
     "gliss-220-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 5.952680390996862
     },
     "leaps-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 160,
      "octave": 5,
      "fifth": 0,
      "grossOther": 4,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.022200420548544337
     },
     "quiet-vocal-30dB": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008405240787122415
     },
     "lowmale-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.005043149369146222
     },
     "weak-fund-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.02465525726376198
     },
     "vocal-formant-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 16.6585480263052
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 0.46040998273250144,
    "cpuPct": 3.9656406715826784
   },
   {
    "id": "lib-yin-150",
    "agg": {
     "frames": 2114,
     "voicedGT": 1984,
     "fine": 1630,
     "octave": 4,
     "fifth": 0,
     "grossOther": 5,
     "miss": 345,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.07432492848961096
     },
     "saw-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 169,
      "phantom": 0,
      "medianAbsCents": null
     },
     "complex-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008405240787122415
     },
     "missing-fund-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008525315359905035
     },
     "noise-white": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 255,
      "voicedGT": 125,
      "fine": 120,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 5,
      "phantom": 5,
      "medianAbsCents": 0.00912568809889656
     },
     "vibrato-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 13.108644419323218
     },
     "gliss-220-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 5.952680390996862
     },
     "leaps-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 160,
      "octave": 4,
      "fifth": 0,
      "grossOther": 3,
      "miss": 2,
      "phantom": 0,
      "medianAbsCents": 0.021880224198797406
     },
     "quiet-vocal-30dB": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008405240787122415
     },
     "lowmale-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 169,
      "phantom": 0,
      "medianAbsCents": null
     },
     "weak-fund-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.02465525726376198
     },
     "vocal-formant-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 16.6585480263052
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 0.24004511789070823,
    "cpuPct": 2.067576113082077
   },
   {
    "id": "lib-pyin",
    "agg": {
     "frames": 2114,
     "voicedGT": 1984,
     "fine": 1085,
     "octave": 549,
     "fifth": 0,
     "grossOther": 342,
     "miss": 8,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 169,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2399.9948367758248
     },
     "saw-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.004442775214758107
     },
     "complex-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 0,
      "octave": 169,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 1199.9948367758248
     },
     "missing-fund-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 0,
      "octave": 169,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 1199.9949568506308
     },
     "noise-white": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 255,
      "voicedGT": 125,
      "fine": 120,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 5,
      "phantom": 0,
      "medianAbsCents": 0.00912568809889656
     },
     "vibrato-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 13.108644419323218
     },
     "gliss-220-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 5.952680390996862
     },
     "leaps-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 122,
      "octave": 42,
      "fifth": 0,
      "grossOther": 2,
      "miss": 3,
      "phantom": 0,
      "medianAbsCents": 0.021880224198797406
     },
     "quiet-vocal-30dB": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 0,
      "octave": 169,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 1199.9949568506308
     },
     "lowmale-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.005043149369146222
     },
     "weak-fund-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 169,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 1901.9505580901725
     },
     "vocal-formant-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 16.6585480263052
     }
    },
    "quietRecall": 0,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 0.4611789095188362,
    "cpuPct": 3.972263654254039
   },
   {
    "id": "lib-pyin-150",
    "agg": {
     "frames": 2114,
     "voicedGT": 1984,
     "fine": 1423,
     "octave": 211,
     "fifth": 0,
     "grossOther": 4,
     "miss": 346,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.07432492848961096
     },
     "saw-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 169,
      "phantom": 0,
      "medianAbsCents": null
     },
     "complex-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008405240787122415
     },
     "missing-fund-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008525315359905035
     },
     "noise-white": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 255,
      "voicedGT": 125,
      "fine": 120,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 5,
      "phantom": 0,
      "medianAbsCents": 0.00912568809889656
     },
     "vibrato-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 13.108644419323218
     },
     "gliss-220-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 5.952680390996862
     },
     "leaps-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 122,
      "octave": 42,
      "fifth": 0,
      "grossOther": 2,
      "miss": 3,
      "phantom": 0,
      "medianAbsCents": 0.021880224198797406
     },
     "quiet-vocal-30dB": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008405240787122415
     },
     "lowmale-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 169,
      "phantom": 0,
      "medianAbsCents": null
     },
     "weak-fund-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 0,
      "octave": 169,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 1199.9881526247634
     },
     "vocal-formant-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 16.6585480263052
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 0.24127043916596141,
    "cpuPct": 2.078130149847441
   }
  ]
 }
}
===== END FILE: corpus/prototype/results/bench.json =====

===== FILE: corpus/prototype/results/bench-after-gtfix.json | bytes: 1617 | nl: no | sha256: e9afb0d03f23f1fda9ba6db3a25d6b42c00ed6f060db245a4206905d396cd0c0 =====
{
 "generatedAt": "2026-11-13T13:24:24.876Z",
 "note": "after GT fix (vocal-formant gt tracks instantaneous f0)",
 "rows": [
  {
   "id": "twinA-main",
   "vf_fine_after": "168/169",
   "vf_median_after": 14.58,
   "vf_fine_before": "169/169",
   "vf_median_before": 13.89,
   "agg_fine_pct": 98.3,
   "agg_oct_pct": 0.8,
   "agg_gross_pct": 0.7,
   "agg_miss_pct": 0
  },
  {
   "id": "twinB-worklet",
   "vf_fine_after": "169/169",
   "vf_median_after": 8.53,
   "vf_fine_before": "167/169",
   "vf_median_before": 16.15,
   "agg_fine_pct": 99,
   "agg_oct_pct": 0.3,
   "agg_gross_pct": 0.1,
   "agg_miss_pct": 0.7
  },
  {
   "id": "core-v2",
   "vf_fine_after": "169/169",
   "vf_median_after": 9.15,
   "vf_fine_before": "167/169",
   "vf_median_before": 19.83,
   "agg_fine_pct": 99.2,
   "agg_oct_pct": 0.1,
   "agg_gross_pct": 0.5,
   "agg_miss_pct": 0.2
  },
  {
   "id": "core-v2-j8",
   "vf_fine_after": "169/169",
   "vf_median_after": 10.09,
   "vf_fine_before": "167/169",
   "vf_median_before": 19.83,
   "agg_fine_pct": 99.1,
   "agg_oct_pct": 0.2,
   "agg_gross_pct": 0.4,
   "agg_miss_pct": 0.3
  },
  {
   "id": "lib-yin",
   "vf_fine_after": "169/169",
   "vf_median_after": 9.89,
   "vf_fine_before": "167/169",
   "vf_median_before": 16.66,
   "agg_fine_pct": 99.3,
   "agg_oct_pct": 0.3,
   "agg_gross_pct": 0.2,
   "agg_miss_pct": 0.3
  },
  {
   "id": "lib-pyin",
   "vf_fine_after": "169/169",
   "vf_median_after": 9.89,
   "vf_fine_before": "167/169",
   "vf_median_before": 16.66,
   "agg_fine_pct": 54.8,
   "agg_oct_pct": 27.7,
   "agg_gross_pct": 17.1,
   "agg_miss_pct": 0.4
  }
 ]
}
===== END FILE: corpus/prototype/results/bench-after-gtfix.json =====

===== FILE: corpus/prototype/results/bench-libsonare-1.10.0.json | bytes: 65869 | nl: no | sha256: f7507e3685aa89b6fc80ced4d90b4c67b010ba5831f0cf9c14013fcd3b18c56b =====
{
 "generatedAt": "2026-11-10T06:51:58.992Z",
 "sr": 44100,
 "configs": {
  "hop2048-as-shipped": [
   {
    "id": "core-v2-dec4",
    "agg": {
     "frames": 537,
     "voicedGT": 504,
     "fine": 500,
     "octave": 1,
     "fifth": 0,
     "grossOther": 2,
     "miss": 1,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "saw-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "complex-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "missing-fund-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "noise-white": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 64,
      "voicedGT": 31,
      "fine": 30,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 2,
      "medianAbsCents": 0.1691794967273145
     },
     "vibrato-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 7.742324960948401
     },
     "gliss-220-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 5.028099414837355
     },
     "leaps-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 40,
      "octave": 1,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "quiet-vocal-30dB": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "lowmale-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "weak-fund-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.124180362114568
     },
     "vocal-formant-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 20.16917949672718
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 0.23248452520245005,
    "cpuPct": 0.5006136504603539
   },
   {
    "id": "twinA-main",
    "agg": {
     "frames": 537,
     "voicedGT": 504,
     "fine": 444,
     "octave": 8,
     "fifth": 4,
     "grossOther": 48,
     "miss": 0,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.07485517760610744
     },
     "saw-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.004518913932107902
     },
     "complex-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008482459007912618
     },
     "missing-fund-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008567474894829143
     },
     "noise-white": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 43,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 43,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 64,
      "voicedGT": 31,
      "fine": 27,
      "octave": 1,
      "fifth": 0,
      "grossOther": 3,
      "miss": 0,
      "phantom": 33,
      "medianAbsCents": 0.009093878071189285
     },
     "vibrato-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 42,
      "octave": 0,
      "fifth": 0,
      "grossOther": 1,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 22.72959333614645
     },
     "gliss-220-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 4,
      "octave": 0,
      "fifth": 0,
      "grossOther": 39,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 58.64819703647158
     },
     "leaps-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 27,
      "octave": 7,
      "fifth": 4,
      "grossOther": 5,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.07227062493229215
     },
     "quiet-vocal-30dB": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008496710738823928
     },
     "lowmale-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.005044940109969183
     },
     "weak-fund-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.02464699981594278
     },
     "vocal-formant-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 11.887855028719077
     }
    },
    "quietRecall": 1,
    "phantomRate": 1,
    "latFrames": 2,
    "latMs": 92.87981859410431,
    "cpuMsPerFrame": 1.036564078566238,
    "cpuPct": 2.232054485584526
   },
   {
    "id": "twinB-worklet",
    "agg": {
     "frames": 537,
     "voicedGT": 504,
     "fine": 499,
     "octave": 1,
     "fifth": 0,
     "grossOther": 1,
     "miss": 3,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.07421995324104426
     },
     "saw-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.004523456417981083
     },
     "complex-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008491953888691244
     },
     "missing-fund-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008628372296977988
     },
     "noise-white": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 64,
      "voicedGT": 31,
      "fine": 30,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 0.009069242957360628
     },
     "vibrato-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 6.602104251618072
     },
     "gliss-220-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.985055721313255
     },
     "leaps-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 39,
      "octave": 1,
      "fifth": 0,
      "grossOther": 1,
      "miss": 2,
      "phantom": 0,
      "medianAbsCents": 0.023074756790945023
     },
     "quiet-vocal-30dB": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008505221069292968
     },
     "lowmale-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.005053357274870523
     },
     "weak-fund-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.024661975242808536
     },
     "vocal-formant-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 16.489028430635226
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 1.0041524159831836,
    "cpuPct": 2.162261794182539
   },
   {
    "id": "core-v2",
    "agg": {
     "frames": 537,
     "voicedGT": 504,
     "fine": 500,
     "octave": 1,
     "fifth": 0,
     "grossOther": 2,
     "miss": 1,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "saw-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "complex-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "missing-fund-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "noise-white": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 64,
      "voicedGT": 31,
      "fine": 30,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "vibrato-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 7.578042361866649
     },
     "gliss-220-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 3.6113563674753952
     },
     "leaps-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 40,
      "octave": 1,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "quiet-vocal-30dB": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "lowmale-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "weak-fund-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.124180362114568
     },
     "vocal-formant-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 19.830820503272896
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 1.2524991796096387,
    "cpuPct": 2.697031924843021
   },
   {
    "id": "core-v2-j8",
    "agg": {
     "frames": 537,
     "voicedGT": 504,
     "fine": 500,
     "octave": 1,
     "fifth": 0,
     "grossOther": 2,
     "miss": 1,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "saw-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "complex-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "missing-fund-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "noise-white": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 64,
      "voicedGT": 31,
      "fine": 30,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "vibrato-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 7.742324960948401
     },
     "gliss-220-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 5.028099414837355
     },
     "leaps-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 40,
      "octave": 1,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "quiet-vocal-30dB": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "lowmale-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "weak-fund-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.124180362114568
     },
     "vocal-formant-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 20.16917949672718
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 1.1599351032755438,
    "cpuPct": 2.497711819065014
   },
   {
    "id": "lib-yin",
    "agg": {
     "frames": 537,
     "voicedGT": 504,
     "fine": 401,
     "octave": 0,
     "fifth": 0,
     "grossOther": 1,
     "miss": 102,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.3102648875908987
     },
     "saw-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 1,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 42,
      "phantom": 0,
      "medianAbsCents": 1.3234427306313796
     },
     "complex-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 42,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 1.646767808932537
     },
     "missing-fund-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 42,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 0.6911347213433436
     },
     "noise-white": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 64,
      "voicedGT": 31,
      "fine": 25,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 6,
      "phantom": 1,
      "medianAbsCents": 1.231293024375415
     },
     "vibrato-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 42,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 28.513814494896685
     },
     "gliss-220-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 42,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 10.966597281486468
     },
     "leaps-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 36,
      "octave": 0,
      "fifth": 0,
      "grossOther": 1,
      "miss": 6,
      "phantom": 0,
      "medianAbsCents": 3.837787954306685
     },
     "quiet-vocal-30dB": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 42,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 1.442102250049108
     },
     "lowmale-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 2,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 41,
      "phantom": 0,
      "medianAbsCents": 2.651149758164674
     },
     "weak-fund-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 42,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 0.3049640441662077
     },
     "vocal-formant-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 42,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 16.20967037427516
     }
    },
    "quietRecall": 0.9767441860465116,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 0.11799295099900171,
    "cpuPct": 0.25407661811796756
   },
   {
    "id": "lib-yin-150",
    "agg": {
     "frames": 537,
     "voicedGT": 504,
     "fine": 398,
     "octave": 0,
     "fifth": 0,
     "grossOther": 1,
     "miss": 105,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.3102648875908987
     },
     "saw-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 43,
      "phantom": 0,
      "medianAbsCents": null
     },
     "complex-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 42,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 1.646767808932537
     },
     "missing-fund-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 42,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 0.6911347213433436
     },
     "noise-white": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 64,
      "voicedGT": 31,
      "fine": 25,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 6,
      "phantom": 1,
      "medianAbsCents": 1.231293024375415
     },
     "vibrato-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 42,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 28.513814494896685
     },
     "gliss-220-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 42,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 10.966597281486468
     },
     "leaps-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 36,
      "octave": 0,
      "fifth": 0,
      "grossOther": 1,
      "miss": 6,
      "phantom": 0,
      "medianAbsCents": 3.837787954306685
     },
     "quiet-vocal-30dB": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 42,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 1.442102250049108
     },
     "lowmale-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 43,
      "phantom": 0,
      "medianAbsCents": null
     },
     "weak-fund-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 42,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 0.3049640441662077
     },
     "vocal-formant-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 42,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 16.20967037427516
     }
    },
    "quietRecall": 0.9767441860465116,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 0.09661942932067955,
    "cpuPct": 0.20805257973837732
   },
   {
    "id": "lib-pyin",
    "agg": {
     "frames": 537,
     "voicedGT": 504,
     "fine": 492,
     "octave": 6,
     "fifth": 0,
     "grossOther": 3,
     "miss": 3,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.7901547671672743
     },
     "saw-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.7902748971473341
     },
     "complex-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.7902748971473341
     },
     "missing-fund-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.7902748971473341
     },
     "noise-white": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 42,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 64,
      "voicedGT": 31,
      "fine": 29,
      "octave": 0,
      "fifth": 0,
      "grossOther": 1,
      "miss": 1,
      "phantom": 5,
      "medianAbsCents": 0.7902748971473341
     },
     "vibrato-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 27.121197184388887
     },
     "gliss-220-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 9.86512309455502
     },
     "leaps-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 33,
      "octave": 6,
      "fifth": 0,
      "grossOther": 2,
      "miss": 2,
      "phantom": 0,
      "medianAbsCents": 9.209719927743578
     },
     "quiet-vocal-30dB": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.7902748971473341
     },
     "lowmale-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.7902748971473341
     },
     "weak-fund-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.7451722759717163
     },
     "vocal-formant-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 19.20964140764387
     }
    },
    "quietRecall": 1,
    "phantomRate": 0.4883720930232558,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 0.8371499137362622,
    "cpuPct": 1.8026519138559163
   },
   {
    "id": "lib-pyin-150",
    "agg": {
     "frames": 537,
     "voicedGT": 504,
     "fine": 406,
     "octave": 6,
     "fifth": 0,
     "grossOther": 91,
     "miss": 1,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 6.95062790167833
     },
     "saw-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 43,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 536.9507723654654
     },
     "complex-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 3.049230692692012
     },
     "missing-fund-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 3.049230692692012
     },
     "noise-white": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 43,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 64,
      "voicedGT": 31,
      "fine": 29,
      "octave": 0,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 27,
      "medianAbsCents": 3.049230692692012
     },
     "vibrato-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 27.256401413390165
     },
     "gliss-220-440": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 10.57307119826804
     },
     "leaps-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 33,
      "octave": 6,
      "fifth": 0,
      "grossOther": 3,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 6.950747495717613
     },
     "quiet-vocal-30dB": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 3.049230692692012
     },
     "lowmale-110": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 43,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 536.9507723654654
     },
     "weak-fund-330": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 4.995756590046938
     },
     "vocal-formant-220": {
      "frames": 43,
      "voicedGT": 43,
      "fine": 43,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 13.049233515772102
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 0.46487323399100966,
    "cpuPct": 1.0010209774904066
   }
  ],
  "hop512-recommended": [
   {
    "id": "core-v2-dec4",
    "agg": {
     "frames": 2114,
     "voicedGT": 1984,
     "fine": 1967,
     "octave": 4,
     "fifth": 0,
     "grossOther": 9,
     "miss": 4,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "saw-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "complex-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "missing-fund-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "noise-white": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 255,
      "voicedGT": 125,
      "fine": 122,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 3,
      "phantom": 6,
      "medianAbsCents": 0.1691794967273145
     },
     "vibrato-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 7.804471640443499
     },
     "gliss-220-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 4.876662489924187
     },
     "leaps-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 157,
      "octave": 4,
      "fifth": 0,
      "grossOther": 7,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "quiet-vocal-30dB": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "lowmale-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "weak-fund-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.124180362114568
     },
     "vocal-formant-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 19.830820503272896
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 0.09934292855320156,
    "cpuPct": 0.8556685838273805
   },
   {
    "id": "twinA-main",
    "agg": {
     "frames": 2114,
     "voicedGT": 1984,
     "fine": 1952,
     "octave": 15,
     "fifth": 5,
     "grossOther": 12,
     "miss": 0,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.07431435222867126
     },
     "saw-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.004518913932107902
     },
     "complex-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008493412609332738
     },
     "missing-fund-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008628630480463202
     },
     "noise-white": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 169,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 169,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 255,
      "voicedGT": 125,
      "fine": 113,
      "octave": 6,
      "fifth": 0,
      "grossOther": 6,
      "miss": 0,
      "phantom": 130,
      "medianAbsCents": 0.008984720795261107
     },
     "vibrato-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 32.615104984310044
     },
     "gliss-220-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 16.871564412793497
     },
     "leaps-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 149,
      "octave": 9,
      "fifth": 5,
      "grossOther": 6,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.02609479725872471
     },
     "quiet-vocal-30dB": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008517806600634115
     },
     "lowmale-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.005050261767512193
     },
     "weak-fund-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.02468847340222662
     },
     "vocal-formant-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 13.888178660020387
     }
    },
    "quietRecall": 1,
    "phantomRate": 1,
    "latFrames": 1,
    "latMs": 11.609977324263038,
    "cpuMsPerFrame": 1.0002478216863178,
    "cpuPct": 8.615415807884103
   },
   {
    "id": "twinB-worklet",
    "agg": {
     "frames": 2114,
     "voicedGT": 1984,
     "fine": 1962,
     "octave": 5,
     "fifth": 0,
     "grossOther": 4,
     "miss": 13,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.07424318174176646
     },
     "saw-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.004520138887811531
     },
     "complex-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008492678297628224
     },
     "missing-fund-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.008628630480463202
     },
     "noise-white": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 255,
      "voicedGT": 125,
      "fine": 117,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 8,
      "phantom": 0,
      "medianAbsCents": 0.009002233214877652
     },
     "vibrato-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 6.908419883210558
     },
     "gliss-220-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.9414125440502215
     },
     "leaps-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 157,
      "octave": 5,
      "fifth": 0,
      "grossOther": 2,
      "miss": 5,
      "phantom": 0,
      "medianAbsCents": 0.02548158588332169
     },
     "quiet-vocal-30dB": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.00851747547393211
     },
     "lowmale-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.0050529771721267965
     },
     "weak-fund-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.02468345236340903
     },
     "vocal-formant-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 16.148116085193426
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 0.9867809430825508,
    "cpuPct": 8.499421794910253
   },
   {
    "id": "core-v2",
    "agg": {
     "frames": 2114,
     "voicedGT": 1984,
     "fine": 1966,
     "octave": 2,
     "fifth": 0,
     "grossOther": 12,
     "miss": 4,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "saw-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "complex-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "missing-fund-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "noise-white": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 255,
      "voicedGT": 125,
      "fine": 121,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 4,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "vibrato-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 7.705786569447184
     },
     "gliss-220-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 3.6113563674753952
     },
     "leaps-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 157,
      "octave": 2,
      "fifth": 0,
      "grossOther": 10,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "quiet-vocal-30dB": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "lowmale-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "weak-fund-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.124180362114568
     },
     "vocal-formant-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 19.830820503272896
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 1.160394796862416,
    "cpuPct": 9.994806746412605
   },
   {
    "id": "core-v2-j8",
    "agg": {
     "frames": 2114,
     "voicedGT": 1984,
     "fine": 1965,
     "octave": 4,
     "fifth": 0,
     "grossOther": 9,
     "miss": 6,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "saw-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "complex-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "missing-fund-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "noise-white": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 255,
      "voicedGT": 125,
      "fine": 120,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 5,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "vibrato-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 7.804471640443499
     },
     "gliss-220-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 4.876662489924187
     },
     "leaps-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 157,
      "octave": 4,
      "fifth": 0,
      "grossOther": 7,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "quiet-vocal-30dB": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "lowmale-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.1691794967273145
     },
     "weak-fund-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.124180362114568
     },
     "vocal-formant-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 2,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 19.830820503272896
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 0,
    "latMs": 0,
    "cpuMsPerFrame": 1.0915690565992224,
    "cpuPct": 9.401991288286272
   },
   {
    "id": "lib-yin",
    "agg": {
     "frames": 2114,
     "voicedGT": 1984,
     "fine": 1599,
     "octave": 0,
     "fifth": 0,
     "grossOther": 5,
     "miss": 380,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.3341278143153286
     },
     "saw-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 4,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 165,
      "phantom": 0,
      "medianAbsCents": 1.3234427306313796
     },
     "complex-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 2,
      "phantom": 0,
      "medianAbsCents": 1.6173771150821268
     },
     "missing-fund-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 2,
      "phantom": 0,
      "medianAbsCents": 0.6931751831125172
     },
     "noise-white": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 255,
      "voicedGT": 125,
      "fine": 104,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 21,
      "phantom": 4,
      "medianAbsCents": 1.244611839838719
     },
     "vibrato-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 168,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 28.279322507975692
     },
     "gliss-220-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 2,
      "phantom": 0,
      "medianAbsCents": 10.7497273849849
     },
     "leaps-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 143,
      "octave": 0,
      "fifth": 0,
      "grossOther": 3,
      "miss": 23,
      "phantom": 0,
      "medianAbsCents": 3.490505915344691
     },
     "quiet-vocal-30dB": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 2,
      "phantom": 0,
      "medianAbsCents": 1.433344039755256
     },
     "lowmale-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 10,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 159,
      "phantom": 0,
      "medianAbsCents": 2.5102716057657095
     },
     "weak-fund-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 168,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 0.30752519448511534
     },
     "vocal-formant-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 165,
      "octave": 0,
      "fifth": 0,
      "grossOther": 2,
      "miss": 2,
      "phantom": 0,
      "medianAbsCents": 15.811435911686134
     }
    },
    "quietRecall": 0.9881656804733728,
    "phantomRate": 0,
    "latFrames": 1,
    "latMs": 11.609977324263038,
    "cpuMsPerFrame": 0.08312487215167387,
    "cpuPct": 0.7159779027126597
   },
   {
    "id": "lib-yin-150",
    "agg": {
     "frames": 2114,
     "voicedGT": 1984,
     "fine": 1585,
     "octave": 0,
     "fifth": 0,
     "grossOther": 5,
     "miss": 394,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.3341278143153286
     },
     "saw-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 169,
      "phantom": 0,
      "medianAbsCents": null
     },
     "complex-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 2,
      "phantom": 0,
      "medianAbsCents": 1.6173771150821268
     },
     "missing-fund-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 2,
      "phantom": 0,
      "medianAbsCents": 0.6931751831125172
     },
     "noise-white": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 255,
      "voicedGT": 125,
      "fine": 104,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 21,
      "phantom": 4,
      "medianAbsCents": 1.244611839838719
     },
     "vibrato-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 168,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 28.279322507975692
     },
     "gliss-220-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 2,
      "phantom": 0,
      "medianAbsCents": 10.7497273849849
     },
     "leaps-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 143,
      "octave": 0,
      "fifth": 0,
      "grossOther": 3,
      "miss": 23,
      "phantom": 0,
      "medianAbsCents": 3.490505915344691
     },
     "quiet-vocal-30dB": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 167,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 2,
      "phantom": 0,
      "medianAbsCents": 1.433344039755256
     },
     "lowmale-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 169,
      "phantom": 0,
      "medianAbsCents": null
     },
     "weak-fund-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 168,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 1,
      "phantom": 0,
      "medianAbsCents": 0.30752519448511534
     },
     "vocal-formant-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 165,
      "octave": 0,
      "fifth": 0,
      "grossOther": 2,
      "miss": 2,
      "phantom": 0,
      "medianAbsCents": 15.811435911686134
     }
    },
    "quietRecall": 0.9881656804733728,
    "phantomRate": 0,
    "latFrames": 1,
    "latMs": 11.609977324263038,
    "cpuMsPerFrame": 0.08784517197408818,
    "cpuPct": 0.7566351726674392
   },
   {
    "id": "lib-pyin",
    "agg": {
     "frames": 2114,
     "voicedGT": 1984,
     "fine": 1939,
     "octave": 22,
     "fifth": 0,
     "grossOther": 8,
     "miss": 15,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.7901547671672743
     },
     "saw-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.7902748971473341
     },
     "complex-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.7902748971473341
     },
     "missing-fund-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.7902748971473341
     },
     "noise-white": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 23,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 255,
      "voicedGT": 125,
      "fine": 118,
      "octave": 0,
      "fifth": 0,
      "grossOther": 2,
      "miss": 5,
      "phantom": 18,
      "medianAbsCents": 0.7902748971473341
     },
     "vibrato-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 27.249096951839448
     },
     "gliss-220-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 10.205258072043907
     },
     "leaps-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 131,
      "octave": 22,
      "fifth": 0,
      "grossOther": 6,
      "miss": 10,
      "phantom": 0,
      "medianAbsCents": 7.254609271825878
     },
     "quiet-vocal-30dB": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.7902748971473341
     },
     "lowmale-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 0.7902748971473341
     },
     "weak-fund-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 2.7451722759717163
     },
     "vocal-formant-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 19.20964140764387
     }
    },
    "quietRecall": 1,
    "phantomRate": 0.06804733727810651,
    "latFrames": 1,
    "latMs": 11.609977324263038,
    "cpuMsPerFrame": 0.29105844689605165,
    "cpuPct": 2.5069682633038823
   },
   {
    "id": "lib-pyin-150",
    "agg": {
     "frames": 2114,
     "voicedGT": 1984,
     "fine": 1599,
     "octave": 22,
     "fifth": 0,
     "grossOther": 347,
     "miss": 16,
     "phantom": 0,
     "medianAbsCents": null
    },
    "perSignal": {
     "sine-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 6.95062790167833
     },
     "saw-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 169,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 536.9507723654654
     },
     "complex-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 3.049230692692012
     },
     "missing-fund-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 3.049230692692012
     },
     "noise-white": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "breath-pink-35dB": {
      "frames": 169,
      "voicedGT": 0,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": null
     },
     "consonants-220": {
      "frames": 255,
      "voicedGT": 125,
      "fine": 117,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 8,
      "phantom": 18,
      "medianAbsCents": 3.049230692692012
     },
     "vibrato-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 26.034547504173634
     },
     "gliss-220-440": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 10.328126570092053
     },
     "leaps-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 131,
      "octave": 22,
      "fifth": 0,
      "grossOther": 8,
      "miss": 8,
      "phantom": 0,
      "medianAbsCents": 6.950747495717613
     },
     "quiet-vocal-30dB": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 3.049230692692012
     },
     "lowmale-110": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 0,
      "octave": 0,
      "fifth": 0,
      "grossOther": 169,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 536.9507723654654
     },
     "weak-fund-330": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 169,
      "octave": 0,
      "fifth": 0,
      "grossOther": 0,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 4.995756590046938
     },
     "vocal-formant-220": {
      "frames": 169,
      "voicedGT": 169,
      "fine": 168,
      "octave": 0,
      "fifth": 0,
      "grossOther": 1,
      "miss": 0,
      "phantom": 0,
      "medianAbsCents": 13.049233515772102
     }
    },
    "quietRecall": 1,
    "phantomRate": 0,
    "latFrames": 1,
    "latMs": 11.609977324263038,
    "cpuMsPerFrame": 0.21221769415652628,
    "cpuPct": 1.8278906859966422
   }
  ]
 }
}
===== END FILE: corpus/prototype/results/bench-libsonare-1.10.0.json =====

===== FILE: corpus/prototype/results/cpu.json | bytes: 1734 | nl: no | sha256: ab2e89fc40c587cc71d66568723ca2c74b73f9a0bd588dd811eea28c63b393df =====
{
 "cpuModel": "Intel(R) Xeon(R) Processor",
 "measuredAt": "2026-11-10T08:57:01.089Z",
 "perFrameMs": {
  "twinA (2048@44.1k)": 1.016301999999996,
  "twinB (2048@44.1k)": 1.014154000000076,
  "core-v2 10c/K16 (2048@44.1k, hop512)": 1.1513220000001638,
  "core-v2 20c/K8 (2048@44.1k, hop512)": 1.0918829999998252,
  "core-v2 dec4 (512@11.025k, hop128)": 0.10946500000000015,
  "decimation filter itself (2048->512)": 0.003801999999950567,
  "libsonare pitchPyin rolling 2048-window": 0.4449560000000474,
  "libsonare pitchYin rolling 2048-window": 0.663477999999941
 },
 "hopMs": {
  "hop512": 11.61,
  "hop128at11k": 11.61,
  "hop2048": 46.44
 },
 "memory": {
  "core-v2-dec4 analytic alloc (KB/frame)": 3.2,
  "core-v2 10c analytic alloc (KB/frame)": 9.02,
  "core-v2-dec4 heap delta no-gc (KB/frame, upper bound)": -0.05
 },
 "j8EstimateScalarFactor": "5-10x (estimate, NOT measured)",
 "j8EstimateMs": {
  "twinA (2048@44.1k)": {
   "min": 5.08150999999998,
   "max": 10.16301999999996
  },
  "twinB (2048@44.1k)": {
   "min": 5.07077000000038,
   "max": 10.14154000000076
  },
  "core-v2 10c/K16 (2048@44.1k, hop512)": {
   "min": 5.756610000000819,
   "max": 11.513220000001638
  },
  "core-v2 20c/K8 (2048@44.1k, hop512)": {
   "min": 5.459414999999126,
   "max": 10.918829999998252
  },
  "core-v2 dec4 (512@11.025k, hop128)": {
   "min": 0.5473250000000007,
   "max": 1.0946500000000015
  },
  "decimation filter itself (2048->512)": {
   "min": 0.019009999999752836,
   "max": 0.03801999999950567
  },
  "libsonare pitchPyin rolling 2048-window": {
   "min": 2.224780000000237,
   "max": 4.449560000000474
  },
  "libsonare pitchYin rolling 2048-window": {
   "min": 3.3173899999997047,
   "max": 6.6347799999994095
  }
 }
}
===== END FILE: corpus/prototype/results/cpu.json =====

===== FILE: corpus/z3-repro/README.txt | bytes: 3012 | nl: yes | sha256: e755f6547e5c29229d1df20de2a8e570a658a0f68039ccf13e08e9a120610258 =====
Z3-REPRO · проверка питч-пакета Центр_12 после ревью Соннета + Hub-вердикта · 13.11.2026
Окружение: Node 24 (TS type-stripping в нём же), tsx 4.23, npm-registry доступен.
Прогоны: cd pitchlab (клон лаборатории, там tsx и @libraz/libsonare@1.1.0) && npx tsx ../scripts/z3/<script>.ts
         e7b — из lib110/ (там @libraz/libsonare@1.10.0).
Сигналы E4/E5 — НЕ сиды Соннета (независимость); E3 — намеренно тот же seed 1234 (сверка бит-в-бит с Hub).

Скрипты:
  z3_gen.ts          общий генератор (голос 26 нот 196-494, бас 7 видов, шум 70-1200)
  z3_e2_floor.ts     E2: адаптивный пол V2 — репро (14.8/59.1 с) + Fix-A + регрессии
  pitch-core-v2-fixA.ts  патч-кандидат: пол растёт только на тихих кадрах (D-11)
  z3_e3_jitter.ts    E3: джиттер vocal-formant-220 — вербатим-порт (±66.2/RMS 23.88) + фикс + детекторы до/после
  z3_e3b_check.ts    E3b: замер SHIPPED-сигнала (автокорр: ±56.7/RMS 23.68) — сверка с Hub
  z3_e4_bass.ts      E4: бас-матрица 7 видов × 4 отношения + REF-WIN(+-300c) + depth-гейт
  z3_e5_depth.ts     E5: SNR-свип, глубина ямки vs порог 0.15, twinA/twinB/V2
  z3_e7a_lib110.ts   E7a: libsonare 1.1.0 pitchYin/pitchPyin (14 сигналов, hop512)
  lib110/z3_e7b.ts   E7b: то же на 1.10.0 (пакет lib110/package.json)
  z3_e8_bench.ts     E8: бенч после GT-фикса (bench-after-gtfix.json)

E1 (tol.js-перегон сети) — скрипты Соннета из REPRO.zip (repro/repro/bp):
  mkdir -p data && node gen.js && cp notes_*.json data/ && node tol.js
  (генерит d15/d25/d35/n25 .f32 + GT; notes_*.json — готовые выдачи сети)

Выводы: out_e*.txt (все числа из CENTER12-Z3-PITCH-RESPONSE.md берутся отсюда).

Оговорки честности:
  - twinA/twinB — клоны «по описанию» (репо недоступен в песочнице) — индикативные; эталон прод-чисел — Соннет (bddc0ee).
  - V2-кор / signals / reference / metrics — побайтово сверены с гонявшимися у Соннета (diff).
  - Расхождение с со-архитектором: reference-window при басе ×1.2 у меня 0-95% (у него 97.7-100%); при r<=0.6 — полное согласие (100%).
  - Пойманные и исправленные баги этой сессии: делитель RNG при ретайпе (4294967296), «расстройка» амплитудой вместо частоты (f4det30), маппинг {f,v} в E4. Всё задокументировано в RESPONSE §8.
===== END FILE: corpus/z3-repro/README.txt =====

===== FILE: corpus/z3-repro/z3_gen.ts | bytes: 4608 | nl: yes | sha256: d0d7455b2499d8ac9e062c46cd939d027ba401389755c9ede291f809b8617aea =====
/**
 * Z3 shared generators — INDEPENDENT of Sonnet's REPRO (different seeds on purpose:
 * cross-check must not reuse his RNG stream). Voice model same family: 26 notes
 * 196->494 Hz geometric, saw 8 harmonics, RMS 0.11, 44.1 kHz.
 */
export const FS = 44100;

export function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function gaussOf(rnd: () => number) {
  return () => {
    let u = 0, v = 0;
    while (u === 0) u = rnd();
    v = rnd();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
}

export function rmsArr(x: Float32Array): number {
  let s = 0;
  for (let i = 0; i < x.length; i++) s += x[i] * x[i];
  return Math.sqrt(s / x.length);
}

/** phase-integrated oscillator, per-harmonic phases, target rms */
export function osc(f0: Array<number> | ((i: number) => number), harm: number, n: number, amp = 0.11, sr = FS): Float32Array {
  const out = new Float32Array(n);
  const ph = new Array(harm).fill(0);
  for (let i = 0; i < n; i++) {
    const f = typeof f0 === 'function' ? f0(i) : f0[i];
    let s = 0;
    for (let k = 1; k <= harm; k++) {
      ph[k - 1] += (2 * Math.PI * f * k) / sr;
      s += Math.sin(ph[k - 1]) / k;
    }
    out[i] = s;
  }
  const g = amp / rmsArr(out);
  for (let i = 0; i < n; i++) out[i] *= g;
  return out;
}

/** voice: 26 notes, geometric 196->494, each note 1/26 of duration */
export function makeVoice(dur = 16.5, seed = 2026): { x: Float32Array; gtF: Float32Array } {
  const n = Math.floor(dur * FS);
  const NOTES = 26;
  const noteF: number[] = [];
  for (let k = 0; k < NOTES; k++) noteF.push(196 * Math.pow(494 / 196, k / (NOTES - 1)));
  const gtF = new Float32Array(n);
  for (let i = 0; i < n; i++) gtF[i] = noteF[Math.min(NOTES - 1, Math.floor((i / n) * NOTES))];
  return { x: osc(Array.from(gtF), 8, n), gtF };
}

/** bass under the voice. kinds: f4saw/f4sine/f4det30/f2saw/f2sine/indepsaw/indepsine */
export function makeBass(kind: string, voiceGt: Float32Array, dur = 16.5, seed = 77): { x: Float32Array; gtF: Float32Array } {
  const n = Math.floor(dur * FS);
  const rnd = lcg(seed);
  let f: Float32Array;
  if (kind.startsWith('f4')) {
    f = new Float32Array(n);
    for (let i = 0; i < n; i++) f[i] = voiceGt[i] / 4;
  } else if (kind.startsWith('f2')) {
    f = new Float32Array(n);
    for (let i = 0; i < n; i++) f[i] = voiceGt[i] / 2;
  } else { // indep: 41..98 Hz log-uniform, segment 0.6 s
    f = new Float32Array(n);
    const seg = Math.floor(0.6 * FS);
    let cur = 41 * Math.pow(98 / 41, rnd());
    for (let i = 0; i < n; i++) {
      if (i % seg === 0) cur = 41 * Math.pow(98 / 41, rnd());
      f[i] = cur;
    }
  }
  let harm = 8, x: Float32Array;
  if (kind === 'f4det30') { // detune the bass FREQUENCY by +30 cents (not amplitude)
    const k = Math.pow(2, 30 / 1200);
    const fd = new Float32Array(n);
    for (let i = 0; i < n; i++) fd[i] = f[i] * k;
    x = osc(Array.from(fd), harm, n);
  } else if (kind.endsWith('sine')) {
    x = new Float32Array(n);
    const ph = new Float32Array(1);
    for (let i = 0; i < n; i++) {
      ph[0] += (2 * Math.PI * f[i]) / FS;
      x[i] = Math.sin(ph[0]);
    }
    const g = 0.11 / rmsArr(x);
    for (let i = 0; i < n; i++) x[i] *= g;
  } else {
    x = osc(Array.from(f), harm, n);
  }
  return { x, gtF: f };
}

/** band-limited noise 70..1200 Hz, rms normalized to 1 */
export function makeNoise(dur = 16.5, seed = 555): Float32Array {
  const n = Math.floor(dur * FS);
  const rnd = lcg(seed);
  const gauss = gaussOf(rnd);
  const w = new Float32Array(n);
  for (let i = 0; i < n; i++) w[i] = gauss();
  const y = biquad(biquad(w, 'hp', 70), 'lp', 1200);
  const g = 1 / rmsArr(y);
  for (let i = 0; i < n; i++) y[i] *= g;
  return y;
}

export function biquad(x: Float32Array, type: 'hp' | 'lp', fc: number, sr = FS): Float32Array {
  const Q = Math.SQRT1_2;
  const w0 = (2 * Math.PI * fc) / sr;
  const al = Math.sin(w0) / (2 * Q);
  const c = Math.cos(w0);
  let b0: number, b1: number, b2: number;
  if (type === 'lp') { b0 = (1 - c) / 2; b1 = 1 - c; b2 = (1 - c) / 2; }
  else { b0 = (1 + c) / 2; b1 = -(1 + c); b2 = (1 + c) / 2; }
  const a0 = 1 + al, a1 = -2 * c, a2 = 1 - al;
  const y = new Float32Array(x.length);
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const v = (b0 * x[i] + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2) / a0;
    y[i] = v;
    x2 = x1; x1 = x[i]; y2 = y1; y1 = v;
  }
  return y;
}

export const cents = (f: number, r: number) => 1200 * Math.log2(f / r);
===== END FILE: corpus/z3-repro/z3_gen.ts =====

===== FILE: corpus/z3-repro/z3_e2_floor.ts | bytes: 6354 | nl: yes | sha256: da592a5acbb99aab75f400d961a59b7a2eb7576c4fd3ba49e2176842eef0a8f8 =====
/**
 * E2 — adaptive noise-floor suffocation bug: pitch-core-v2.ts:124-126
 * floor = min(r, floor*1.002+1e-6) lets a STEADY tone pump the floor toward its own
 * rms -> gate = floor*2.5 eventually exceeds r -> "not voice".
 * Repro (Sonnet long.ts conditions: saw220, rms 0.11, F2048, binCents 10):
 *   hop512/40 s, hop2048/90 s. Expected suffocation ~14 s / ~56 s (Hub: 14.0/55.9).
 * Then Fix-A (floor rises only on sub-gate frames) on the same runs + regressions:
 * phantoms (white / pink), quiet recall, SNR sweep, voice+bass.
 */
import { PitchEngineV2 } from '../../pitchlab/src/detectors/pitch-core-v2';
import { PitchEngineV2 as PitchEngineV2FixA } from './pitch-core-v2-fixA';
import { makeVoice, makeNoise, makeBass, lcg, gaussOf, rmsArr, FS } from './z3_gen';

const SR = FS, F = 2048;
const stock = () => new PitchEngineV2({ binCents: 10 });
const fixA = () => new PitchEngineV2FixA({ binCents: 10 });

/** steady saw 220, rms 0.11 (verbatim Sonnet long.ts signal) */
function saw220(dur: number, amp = 0.11): Float32Array {
  const n = Math.floor(SR * dur);
  const x = new Float32Array(n);
  const ph = new Array(8).fill(0);
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let k = 1; k <= 8; k++) { ph[k - 1] += (2 * Math.PI * 220 * k) / SR; s += Math.sin(ph[k - 1]) / k; }
    x[i] = s;
  }
  const g = amp / rmsArr(x);
  for (let i = 0; i < n; i++) x[i] *= g;
  return x;
}

function runLong(H: number, dur: number, make: () => PitchEngineV2 | PitchEngineV2FixA, label: string) {
  const x = saw220(dur);
  const e = make();
  const nf = 1 + Math.floor((x.length - F) / H);
  const fr = new Float32Array(F);
  let ok = 0, firstUnv = -1;
  const per10: string[] = [];
  let blockOk = 0, blockN = 0;
  const framesPer10 = Math.round((10 * SR) / H);
  for (let k = 0; k < nf; k++) {
    fr.set(x.subarray(k * H, k * H + F));
    const r = e.processFrame(fr, SR, H);
    const good = r.voiced && Math.abs(1200 * Math.log2(r.f0 / 220)) <= 50;
    if (good) ok++;
    if (!good && firstUnv < 0 && k > 10) firstUnv = k;
    blockN++; if (good) blockOk++;
    if (blockN >= framesPer10 || k === nf - 1) { per10.push(`${blockOk}/${blockN}`); blockOk = 0; blockN = 0; }
  }
  console.log(`${label}: frames ${nf}, fine ${(100 * ok / nf).toFixed(1)}%, first-unvoiced ${firstUnv < 0 ? 'none' : (firstUnv * H / SR).toFixed(1) + ' s'} | ok per 10 s: ${per10.join(' ')}`);
}

function phantomPct(x: Float32Array, make: () => PitchEngineV2 | PitchEngineV2FixA, H = 512): number {
  const e = make();
  const nf = 1 + Math.floor((x.length - F) / H);
  const fr = new Float32Array(F);
  let v = 0;
  for (let k = 0; k < nf; k++) {
    fr.set(x.subarray(k * H, k * H + F));
    const r = e.processFrame(fr, SR, H);
    if (r.voiced) v++;
  }
  return (100 * v) / nf;
}

function fineMiss(x: Float32Array, gtF: Float32Array, make: () => PitchEngineV2 | PitchEngineV2FixA, H = 2048): { fine: number; miss: number } {
  const e = make();
  const nf = 1 + Math.floor((x.length - F) / H);
  const fr = new Float32Array(F);
  const raw: { f: number; v: boolean }[] = [];
  for (let k = 0; k < nf; k++) {
    fr.set(x.subarray(k * H, k * H + F));
    const r = e.processFrame(fr, SR, H);
    raw.push({ f: r.f0, v: r.voiced });
  }
  const lag = 3;
  let fine = 0, miss = 0, n = 0;
  for (let k = 0; k < nf; k++) {
    const r = raw[Math.min(nf - 1, k + lag)];
    const mid = k * H + F / 2;
    if (mid >= x.length) break;
    const gt = gtF[Math.floor(mid)];
    n++;
    if (!r.v || r.f <= 0) { miss++; continue; }
    if (Math.abs(1200 * Math.log2(r.f / gt)) <= 50) fine++;
  }
  return { fine: (100 * fine) / n, miss: (100 * miss) / n };
}

console.log('=== E2a: REPRO (saw220 rms .11, F2048, binCents10) — stock vs Fix-A ===');
runLong(512, 40, stock, 'STOCK hop512 40 s ');
runLong(2048, 90, stock, 'STOCK hop2048 90 s');
runLong(512, 40, fixA, 'FIX-A  hop512 40 s ');
runLong(2048, 90, fixA, 'FIX-A  hop2048 90 s');

console.log('\n=== E2b: regressions ===');
// white noise rms 0.11 (2 s)
{
  const rnd = lcg(42); const gauss = gaussOf(rnd);
  const n = Math.floor(SR * 2);
  const w = new Float32Array(n);
  for (let i = 0; i < n; i++) w[i] = 0.11 * gauss();
  console.log(`phantom white rms .11: STOCK ${phantomPct(w, stock).toFixed(1)}% | FIX-A ${phantomPct(w, fixA).toFixed(1)}%`);
}
// pink-ish ~-35 dBFS (the signals.ts recipe)
{
  const rnd = lcg(77);
  const n = Math.floor(SR * 2);
  let b0 = 0, b1 = 0, b2 = 0;
  const p = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const w = rnd() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.0990460;
    b1 = 0.96300 * b1 + w * 0.2965164;
    b2 = 0.57000 * b2 + w * 1.0526913;
    p[i] = (b0 + b1 + b2 + w * 0.1848) * 0.02;
  }
  console.log(`phantom pink -35dB:   STOCK ${phantomPct(p, stock).toFixed(1)}% | FIX-A ${phantomPct(p, fixA).toFixed(1)}%`);
}
// quiet vocal rms 0.0166 (220 + harm)
{
  const n = Math.floor(SR * 2);
  const q = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    q[i] = 0.02 * Math.sin(2 * Math.PI * 220 * t) + 0.01 * Math.sin(2 * Math.PI * 440 * t) + 0.007 * Math.sin(2 * Math.PI * 660 * t);
  }
  const gt = new Float32Array(n).fill(220);
  const s = fineMiss(q, gt, stock, 512), f = fineMiss(q, gt, fixA, 512);
  console.log(`quiet vocal -30dBn:   STOCK fine ${s.fine.toFixed(1)}% miss ${s.miss.toFixed(1)}% | FIX-A fine ${f.fine.toFixed(1)}% miss ${f.miss.toFixed(1)}%`);
}
// SNR sweep + bass, hop2048 as in Sonnet snr.ts
{
  const { x, gtF } = makeVoice();
  const noise = makeNoise();
  for (const snr of [10, 7, 5, 2, 0]) {
    const mix = new Float32Array(x);
    const a = 0.11 / Math.pow(10, snr / 20);
    for (let i = 0; i < mix.length; i++) mix[i] += a * noise[i];
    const s = fineMiss(mix, gtF, stock), f = fineMiss(mix, gtF, fixA);
    console.log(`SNR ${snr}:  STOCK fine ${s.fine.toFixed(1)}% miss ${s.miss.toFixed(1)}% | FIX-A fine ${f.fine.toFixed(1)}% miss ${f.miss.toFixed(1)}%`);
  }
  const bass = makeBass('f4saw', gtF);
  const mixB = new Float32Array(x);
  for (let i = 0; i < mixB.length; i++) mixB[i] += 0.4 * bass.x[i] + (0.11 / Math.pow(10, 10 / 20)) * noise[i];
  const s = fineMiss(mixB, gtF, stock), f = fineMiss(mixB, gtF, fixA);
  console.log(`SNR10+bas f/4 x0.4:  STOCK fine ${s.fine.toFixed(1)}% miss ${s.miss.toFixed(1)}% | FIX-A fine ${f.fine.toFixed(1)}% miss ${f.miss.toFixed(1)}%`);
}
===== END FILE: corpus/z3-repro/z3_e2_floor.ts =====

===== FILE: corpus/z3-repro/out_e2_floor.txt | bytes: 1213 | nl: yes | sha256: 79a8432cfc157fd10c6a4c7951fc70ea9d8ce6fb4e81bdc78284ccd6e5cf2681 =====
=== E2a: REPRO (saw220 rms .11, F2048, binCents10) — stock vs Fix-A ===
STOCK hop512 40 s : frames 3442, fine 37.0%, first-unvoiced 14.8 s | ok per 10 s: 861/861 414/861 0/861 0/859
STOCK hop2048 90 s: frames 1937, fine 65.8%, first-unvoiced 59.1 s | ok per 10 s: 215/215 215/215 215/215 215/215 215/215 200/215 0/215 0/215 0/215 0/2
FIX-A  hop512 40 s : frames 3442, fine 100.0%, first-unvoiced none | ok per 10 s: 861/861 861/861 861/861 859/859
FIX-A  hop2048 90 s: frames 1937, fine 100.0%, first-unvoiced none | ok per 10 s: 215/215 215/215 215/215 215/215 215/215 215/215 215/215 215/215 215/215 2/2

=== E2b: regressions ===
phantom white rms .11: STOCK 0.0% | FIX-A 0.0%
phantom pink -35dB:   STOCK 0.0% | FIX-A 0.0%
quiet vocal -30dBn:   STOCK fine 100.0% miss 0.0% | FIX-A fine 100.0% miss 0.0%
SNR 10:  STOCK fine 100.0% miss 0.0% | FIX-A fine 100.0% miss 0.0%
SNR 7:  STOCK fine 100.0% miss 0.0% | FIX-A fine 100.0% miss 0.0%
SNR 5:  STOCK fine 99.7% miss 0.0% | FIX-A fine 99.7% miss 0.0%
SNR 2:  STOCK fine 13.5% miss 86.5% | FIX-A fine 13.5% miss 86.5%
SNR 0:  STOCK fine 0.0% miss 100.0% | FIX-A fine 0.0% miss 100.0%
SNR10+bas f/4 x0.4:  STOCK fine 39.7% miss 0.0% | FIX-A fine 39.7% miss 0.0%
===== END FILE: corpus/z3-repro/out_e2_floor.txt =====

===== FILE: corpus/z3-repro/z3_e3_jitter.ts | bytes: 5070 | nl: yes | sha256: 2e95aeacfac9d86b433daa42e9efd2df4e69a12512c6ba386827cc0e5a0e4759 =====
/**
 * E3 — jitter bug in vocal-formant-220 (signals.ts:217-231): `jitter += jv` runs EVERY
 * sample while `jv` is refreshed once per 512 samples -> random-walk accumulation
 * (real deviation ~±66c vs the GT comment "±5c"). Verbatim port + one-line FIX,
 * then detectors before/after (twinA / twinB / V2) on both signal versions.
 * Buggy branch is byte-equivalent to pitchlab/src/bench/signals.ts (seed 1234).
 */
import { TwinAYin } from '../../pitchlab/src/detectors/twinA-mainthread';
import { TwinBYin } from '../../pitchlab/src/detectors/twinB-worklet';
import { PitchEngineV2 } from '../../pitchlab/src/detectors/pitch-core-v2';

const TAU = 2 * Math.PI;
const SR = 44100, F = 2048, H = 512;

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// scale of the per-block jitter step: 'as-is' 0.00004, 'cal5c' calibrated so the
// walk peak ~ +-5 cents (the intent of the original comment)
const JSCALE: Record<string, number> = { '0.00004': 0.00004, '0.0004': 0.0004 };


interface Gen { x: Float32Array; dev: Float32Array } // dev[i] = cents(f0_i / 220)

function genFormant(mode: 'buggy' | 'fixed' | 'fixed5c'): Gen {
  const scale = mode === 'fixed5c' ? 0.0004 : 0.00004;
  const n = Math.floor(SR * 2);
  const x = new Float32Array(n);
  const dev = new Float32Array(n);
  const rnd = mulberry32(1234);
  const F1 = 700, F2 = 1220, nH = 12;
  const amps: number[] = [];
  for (let k = 1; k <= nH; k++) {
    const f = 220 * k;
    const g = 1 / (1 + Math.pow((f - F1) / 150, 2)) + 0.6 / (1 + Math.pow((f - F2) / 200, 2));
    amps.push((g + 0.05) / k);
  }
  let phase = 0, jitter = 0, jv = 0;
  const dt = 1 / SR;
  for (let i = 0; i < n; i++) {
    if (i % 512 === 0) {
      jv = (rnd() * 2 - 1) * scale;
      if (mode !== 'buggy') jitter += jv; // FIX: apply the step ONCE per block
    }
    if (mode === 'buggy') { jitter += jv; jitter *= 0.9995; }
    else { jitter *= 0.9995; }
    const f0 = 220 * (1 + jitter);
    dev[i] = 1200 * Math.log2(f0 / 220);
    phase += TAU * f0 * dt;
    const shimmer = 1 + 0.1 * Math.sin(TAU * 3 * i * dt);
    let s = 0;
    for (let k = 1; k <= nH; k++) s += amps[k - 1] * Math.sin(k * phase);
    x[i] = 0.35 * shimmer * s;
  }
  return { x, dev };
}

function pctl(a: number[], p: number) { const s = [...a].sort((u, v) => u - v); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; }

function signalStats(g: Gen, label: string) {
  const d = Array.from(g.dev, v => Math.abs(v));
  const rms = Math.sqrt(d.reduce((a, v) => a + v * v, 0) / d.length);
  // frame-center convention as in the bench: sample k*H + F/2
  const frames: number[] = [];
  for (let k = 0; k * H + F <= g.x.length; k++) frames.push(Math.abs(g.dev[k * H + Math.floor(F / 2)]));
  const gt5 = frames.filter(v => v > 5).length / frames.length;
  const gt50 = frames.filter(v => v > 50).length / frames.length;
  console.log(`${label}: min ${Math.min(...d).toFixed(1)} / max ${Math.max(...d).toFixed(1)} / RMS ${rms.toFixed(2)} c; |c| mean ${pctl(d, 0.5).toFixed(2)}; frames |c|>5c: ${(100 * gt5).toFixed(1)}%, |c|>50c: ${(100 * gt50).toFixed(1)}%`);
}

interface DetM { fine: number; med: number; miss: number }
function runDet(x: Float32Array, kind: 'twinA' | 'twinB' | 'v2'): DetM {
  const nF = 1 + Math.floor((x.length - F) / H);
  const outs: { f: number; v: boolean }[] = [];
  if (kind === 'v2') {
    const e = new PitchEngineV2({ binCents: 10 });
    const raw: { f: number; v: boolean }[] = [];
    const fr = new Float32Array(F);
    for (let k = 0; k < nF; k++) {
      fr.set(x.subarray(k * H, k * H + F));
      const r = e.processFrame(fr, SR, H);
      raw.push({ f: r.f0, v: r.voiced });
    }
    const lag = 3;
    for (let k = 0; k < nF; k++) outs.push(raw[Math.min(nF - 1, k + lag)]);
  } else {
    const d: any = kind === 'twinA' ? new TwinAYin() : new TwinBYin();
    const fr = new Float32Array(F);
    for (let k = 0; k < nF; k++) {
      fr.set(x.subarray(k * H, k * H + F));
      const r = d.detect(fr, SR);
      outs.push({ f: r.f0, v: r.f0 > 0 });
    }
  }
  let fine = 0, miss = 0, n = 0;
  const abs: number[] = [];
  for (const o of outs) {
    n++;
    if (!o.v || o.f <= 0) { miss++; continue; }
    const c = Math.abs(1200 * Math.log2(o.f / 220));
    if (c <= 50) fine++;
    abs.push(c);
  }
  return { fine: 100 * fine / n, med: pctl(abs, 0.5), miss: 100 * miss / n };
}

console.log('=== E3: vocal-formant-220 jitter — signal deviation from GT=220 ===');
for (const mode of ['buggy', 'fixed', 'fixed5c'] as const) {
  const g = genFormant(mode);
  signalStats(g, `SIGNAL ${mode}`);
  console.log(`  detectors (F2048/H512, GT 220):`);
  for (const kind of ['twinA', 'twinB', 'v2'] as const) {
    const m = runDet(g.x, kind);
    console.log(`    ${kind.padEnd(7)} fine ${m.fine.toFixed(1)}% | miss ${m.miss.toFixed(1)}% | medianAbsCents ${m.med.toFixed(2)}`);
  }
}
===== END FILE: corpus/z3-repro/z3_e3_jitter.ts =====

===== FILE: corpus/z3-repro/z3_e3b_check.ts | bytes: 1859 | nl: yes | sha256: 9510d7e9cc43f71dad662fc0b609dd4ebd7f529b6594cfd553ded1015f4d3acd =====
import { buildSignals } from '../../pitchlab/src/bench/signals';
const sigs = buildSignals(44100);
const vf = sigs.find(s => s.name === 'vocal-formant-220')!;
// measure REAL instantaneous f0 of the shipped signal via zero-ish estimate:
// fundamental period estimate per 512-block using CMND is heavy; instead
// bandpass-ish: correlate the block with itself -> tau of min diff (small window)
function instF0(x: Float32Array, i0: number, sr: number): number {
  // autocorr over tau in [180..260] samples (f0 170..245) on 512-sample window
  const W = 512;
  let best = -1, bestD = Infinity, prev = Infinity;
  for (let tau = 170; tau <= 260; tau++) {
    let d = 0;
    for (let i = i0; i < i0 + W - tau; i++) d += (x[i] - x[i + tau]) ** 2;
    const c = d / (W - tau);
    if (c < bestD) { bestD = c; best = tau; }
  }
  return sr / best;
}
const sr = 44100;
const devs: number[] = [];
for (let b = 0; b + 1 < Math.floor(vf.samples.length / 512); b++) {
  const i0 = b * 512;
  const f = instF0(vf.samples, i0, sr);
  devs.push(1200 * Math.log2(f / 220));
}
const abs = devs.map(Math.abs).sort((a, b) => a - b);
const rms = Math.sqrt(devs.reduce((a, v) => a + v * v, 0) / devs.length);
console.log('SHIPPED vocal-formant-220 (real file today): blocks', devs.length,
  '| min', Math.min(...devs).toFixed(1), 'max', Math.max(...devs).toFixed(1),
  '| RMS', rms.toFixed(2), '| p50 |c|', abs[Math.floor(abs.length / 2)].toFixed(2),
  '| blocks |c|>5c:', (100 * abs.filter(v => v > 5).length / abs.length).toFixed(1) + '%',
  '| blocks |c|>50c:', (100 * abs.filter(v => v > 50).length / abs.length).toFixed(1) + '%');
// also check the RNG directly
const rnd = (globalThis as any).__rnd;
console.log('noise-white amplitude check: max |x| =', Math.max(...sigs.find(s=>s.name==='noise-white')!.samples.map(Math.abs)).toFixed(3), '(0.3 expected if RNG correct)');
===== END FILE: corpus/z3-repro/z3_e3b_check.ts =====

===== FILE: corpus/z3-repro/out_e3_jitter.txt | bytes: 989 | nl: yes | sha256: 658dacf0b111af01f81b97f93e5cbcd8031162ee71b30e47a9c93339fa8af4c3 =====
=== E3: vocal-formant-220 jitter — signal deviation from GT=220 ===
SIGNAL buggy: min 0.0 / max 66.2 / RMS 23.88 c; |c| mean 17.71; frames |c|>5c: 88.8%, |c|>50c: 4.1%
  detectors (F2048/H512, GT 220):
    twinA   fine 100.0% | miss 0.0% | medianAbsCents 13.89
    twinB   fine 98.8% | miss 0.0% | medianAbsCents 16.15
    v2      fine 97.0% | miss 0.0% | medianAbsCents 19.83
SIGNAL fixed: min 0.0 / max 0.1 / RMS 0.05 c; |c| mean 0.04; frames |c|>5c: 0.0%, |c|>50c: 0.0%
  detectors (F2048/H512, GT 220):
    twinA   fine 100.0% | miss 0.0% | medianAbsCents 0.03
    twinB   fine 100.0% | miss 0.0% | medianAbsCents 0.03
    v2      fine 100.0% | miss 0.0% | medianAbsCents 0.17
SIGNAL fixed5c: min 0.0 / max 1.5 / RMS 0.50 c; |c| mean 0.35; frames |c|>5c: 0.0%, |c|>50c: 0.0%
  detectors (F2048/H512, GT 220):
    twinA   fine 100.0% | miss 0.0% | medianAbsCents 0.28
    twinB   fine 100.0% | miss 0.0% | medianAbsCents 0.33
    v2      fine 100.0% | miss 0.0% | medianAbsCents 0.17
===== END FILE: corpus/z3-repro/out_e3_jitter.txt =====

===== FILE: corpus/z3-repro/z3_e4_bass.ts | bytes: 6697 | nl: yes | sha256: 1c9f68d5557ce9c5ea4fd9b42723e43af0a093f55603ddc965bd06a7f1b84fbf =====
/**
 * E4 — bass interference matrix + REFERENCE-WINDOW check (co-arch 3.1).
 * Voice: 26 notes 196->494 saw-8harm rms .11 (independent seeds — NOT Sonnet's).
 * Bass kinds: f4saw / f4sine / f4det30(+30c) / f2saw / f2sine / indepsaw / indepsine.
 * Conditions: bass-only-mix (no noise, co-arch style) + SNR10-mix (Sonnet style).
 * Ratios r: 0.2/0.4/0.6/1.2. Detectors: twinA (tap, raw), twinB (worklet, HP80/LP2000),
 * V2 (hop2048 lag3), REF-WIN (argmin CMND in +-300c window around GT = reference track
 * known). Also dip-depth stats: voice-only vs bass-only (feeds the "voice present" gate).
 */
import { TwinAYin } from '../../pitchlab/src/detectors/twinA-mainthread';
import { TwinBYin } from '../../pitchlab/src/detectors/twinB-worklet';
import { PitchEngineV2 } from '../../pitchlab/src/detectors/pitch-core-v2';
import { computeCmnd, parabolicTau, rms } from '../../pitchlab/src/detectors/yin-core';
import { makeVoice, makeBass, makeNoise, biquad, FS } from './z3_gen';

const SR = FS, F = 2048, H = 2048;
const { x: VOICE, gtF: GTF } = makeVoice();
const NF = 1 + Math.floor((VOICE.length - F) / H);

function framesMix(x: Float32Array): Float32Array[] {
  const out: Float32Array[] = [];
  for (let k = 0; k < NF; k++) out.push(x.subarray(k * H, k * H + F));
  return out;
}

const cents = (f: number, r: number) => 1200 * Math.log2(f / r);

function runTwinA(x: Float32Array): { f: number; v: boolean }[] {
  const d = new TwinAYin();
  return framesMix(x).map(fr => { const r = d.detect(fr, SR); return { f: r.f0, v: r.f0 > 0 }; });
}
function runTwinB(x: Float32Array): { f: number; v: boolean }[] {
  const d = new TwinBYin();
  const y = biquad(biquad(x, 'hp', 80), 'lp', 2000);
  return framesMix(y).map(fr => { const r = d.detect(fr, SR); return { f: r.f0, v: r.f0 > 0 }; });
}
function runV2(x: Float32Array): { f: number; v: boolean }[] {
  const e = new PitchEngineV2({ binCents: 10 });
  const raw = framesMix(x).map(fr => { const r = e.processFrame(fr, SR, H); return { f: r.f0, v: r.voiced }; });
  const lag = 3;
  return Array.from({ length: NF }, (_, k) => raw[Math.min(NF - 1, k + lag)]);
}

/** reference-window: argmin CMND inside +-300c of GT (reference track known) */
function refWin(x: Float32Array): { f: number; v: boolean; depth: number }[] {
  const k300 = Math.pow(2, 300 / 1200);
  return framesMix(x).map((fr, k) => {
    const gt = GTF[Math.floor(k * H + F / 2)];
    const tauLo = Math.max(2, Math.floor(SR / (gt * k300)));
    const tauHi = Math.min(F - 2, Math.ceil(SR / (gt / k300)));
    const T = Math.min(tauHi, F - 1);
    const { cmnd } = computeCmnd(fr, T, tauLo);
    let best = tauLo, bestV = Infinity;
    for (let tau = tauLo; tau <= T; tau++) if (cmnd[tau] < bestV) { bestV = cmnd[tau]; best = tau; }
    const tauP = parabolicTau(cmnd, best);
    return { f: SR / tauP, v: true, depth: bestV };
  });
}

function score(det: { f: number; v: boolean }[]): { fine: number; oct: number; gross: number; miss: number } {
  let fine = 0, oct = 0, gr = 0, miss = 0, n = 0;
  for (let k = 0; k < NF; k++) {
    const gt = GTF[Math.floor(k * H + F / 2)];
    n++;
    if (!det[k].v || det[k].f <= 0) { miss++; continue; }
    const c = cents(det[k].f, gt);
    const a = Math.abs(c);
    if (a <= 50) fine++;
    else {
      const m = ((c % 1200) + 1200) % 1200;
      if (Math.min(m, 1200 - m) <= 50) oct++;
      else gr++;
    }
  }
  return { fine: (100 * fine) / n, oct: (100 * oct) / n, gross: (100 * gr) / n, miss: (100 * miss) / n };
}

console.log('=== E4: bass matrix (rows = scenario, cells = fine/oct/miss %) ===');
console.log('scenario                       twinA        twinB        V2           REF-WIN(+-300c)');
const KINDS = ['f4saw', 'f4sine', 'f4det30', 'f2saw', 'f2sine', 'indepsaw', 'indepsine'];
const noise = makeNoise();
function scenario(label: string, mix: Float32Array) {
  const a = score(runTwinA(mix)), b = score(runTwinB(mix)), v = score(runV2(mix)), w = score(refWin(mix));
  const cell = (m: any) => `${m.fine.toFixed(0)}/${m.oct.toFixed(0)}/${m.miss.toFixed(0)}`;
  console.log(`${label.padEnd(30)} ${cell(a).padEnd(13)}${cell(b).padEnd(13)}${cell(v).padEnd(13)}${cell(w)}`);
}

// clean baseline
scenario('voice only (no bass)', VOICE);
for (const kind of KINDS) {
  const bass = makeBass(kind, GTF);
  for (const r of [0.4, 1.2]) {
    const mix = new Float32Array(VOICE);
    for (let i = 0; i < mix.length; i++) mix[i] += r * bass.x[i];
    scenario(`+ ${kind} x${r}`, mix);
  }
}
// sweep for f4saw and f2saw (cliff location, co-arch: between 0.2-0.6)
for (const kind of ['f4saw', 'f2saw']) {
  const bass = makeBass(kind, GTF);
  for (const r of [0.2, 0.6]) {
    const mix = new Float32Array(VOICE);
    for (let i = 0; i < mix.length; i++) mix[i] += r * bass.x[i];
    scenario(`+ ${kind} x${r}`, mix);
  }
}
// SNR10 variants (Sonnet-style: noise + bass)
{
  const a10 = 0.11 / Math.pow(10, 10 / 20);
  const b4 = makeBass('f4saw', GTF), bi = makeBass('indepsaw', GTF);
  for (const [label, bass] of [['f4saw', b4], ['indepsaw', bi]] as const) {
    const mix = new Float32Array(VOICE);
    for (let i = 0; i < mix.length; i++) mix[i] += 0.4 * bass.x[i] + a10 * noise[i];
    scenario(`SNR10 + ${label} x0.4`, mix);
  }
}

console.log('\n=== E4b: dip depth (min CMND) — voice vs bass-only (gate "voice present") ===');
function depthStats(x: Float32Array, label: string) {
  const d = refWin(x).map(f => f.depth).sort((a, b) => a - b);
  const p = (q: number) => d[Math.floor(q * d.length)].toFixed(3);
  console.log(`${label}: p10 ${p(0.1)} p50 ${p(0.5)} p90 ${p(0.9)} | frames depth<0.15: ${(100 * d.filter(v => v < 0.15).length / d.length).toFixed(1)}% | <0.30: ${(100 * d.filter(v => v < 0.3).length / d.length).toFixed(1)}% | <0.50: ${(100 * d.filter(v => v < 0.5).length / d.length).toFixed(1)}%`);
}
depthStats(VOICE, 'voice only            ');
for (const kind of KINDS) {
  const bass = makeBass(kind, GTF);
  for (const r of [0.4, 1.2]) {
    const mix = new Float32Array(VOICE);
    for (let i = 0; i < mix.length; i++) mix[i] += r * bass.x[i];
    depthStats(mix, `voice + ${kind} x${r}`);
  }
}
// bass WITHOUT voice — the false-"voice" case for the depth gate
console.log('--- bass alone (no voice), depth measured around ITS OWN subharmonic-free GT-ish f0 (196-494 window) ---');
for (const kind of ['f4saw', 'f2saw', 'indepsaw']) {
  const bass = makeBass(kind, GTF);
  const d = refWin(bass.x).map(f => f.depth).sort((a, b) => a - b);
  const p = (q: number) => d[Math.floor(q * d.length)].toFixed(3);
  console.log(`bass ${kind} alone (window at voice GT): p10 ${p(0.1)} p50 ${p(0.5)} p90 ${p(0.9)} | <0.5: ${(100 * d.filter(v => v < 0.5).length / d.length).toFixed(1)}%`);
}
===== END FILE: corpus/z3-repro/z3_e4_bass.ts =====

===== FILE: corpus/z3-repro/out_e4_bass.txt | bytes: 3807 | nl: yes | sha256: c13f0797f55af1839dc5f2ce97b415fdd5e29601587876648fa876def0a537e0 =====
=== E4: bass matrix (rows = scenario, cells = fine/oct/miss %) ===
scenario                       twinA        twinB        V2           REF-WIN(+-300c)
voice only (no bass)           86/0/0       100/0/0      100/0/0      100/0/0
+ f4saw x0.4                   76/0/0       100/0/0      98/2/0       100/0/0
+ f4saw x1.2                   14/50/0      0/54/46      0/69/31      90/0/0
+ f4sine x0.4                  34/0/0       100/0/0      96/4/0       100/0/0
+ f4sine x1.2                  11/50/0      0/54/46      0/69/31      0/0/0
+ f4det30 x0.4                 16/20/0      79/11/1      58/42/0      100/0/0
+ f4det30 x1.2                 3/58/0       0/54/46      0/69/31      10/0/0
+ f2saw x0.4                   0/86/0       35/65/0      0/100/0      100/0/0
+ f2saw x1.2                   0/86/0       0/100/0      0/100/0      95/0/0
+ f2sine x0.4                  0/86/0       0/100/0      0/100/0      100/0/0
+ f2sine x1.2                  0/86/0       0/100/0      0/100/0      0/0/0
+ indepsaw x0.4                59/13/0      98/1/0       94/0/0       100/0/0
+ indepsaw x1.2                24/25/0      0/3/91       0/10/55      32/0/0
+ indepsine x0.4               66/5/0       100/0/0      92/0/0       100/0/0
+ indepsine x1.2               34/18/0      30/11/38     8/15/30      66/0/0
+ f4saw x0.2                   86/0/0       100/0/0      100/0/0      100/0/0
+ f4saw x0.6                   14/46/0      19/63/18     31/69/0      100/0/0
+ f2saw x0.2                   86/0/0       100/0/0      100/0/0      100/0/0
+ f2saw x0.6                   0/86/0       0/100/0      0/100/0      100/0/0
SNR10 + f4saw x0.4             15/46/0      35/50/10     40/60/0      100/0/0
SNR10 + indepsaw x0.4          45/19/0      29/21/30     85/3/0       100/0/0

=== E4b: dip depth (min CMND) — voice vs bass-only (gate "voice present") ===
voice only            : p10 0.000 p50 0.006 p90 0.024 | frames depth<0.15: 95.2% | <0.30: 95.2% | <0.50: 99.2%
voice + f4saw x0.4: p10 1.647 p50 1.763 p90 1.912 | frames depth<0.15: 0.0% | <0.30: 0.0% | <0.50: 0.0%
voice + f4saw x1.2: p10 4.313 p50 4.515 p90 4.679 | frames depth<0.15: 0.0% | <0.30: 0.0% | <0.50: 0.0%
voice + f4sine x0.4: p10 1.671 p50 1.774 p90 1.881 | frames depth<0.15: 0.0% | <0.30: 0.0% | <0.50: 0.0%
voice + f4sine x1.2: p10 4.703 p50 4.796 p90 4.930 | frames depth<0.15: 0.0% | <0.30: 0.0% | <0.50: 0.0%
voice + f4det30 x0.4: p10 1.766 p50 1.896 p90 2.082 | frames depth<0.15: 0.0% | <0.30: 0.0% | <0.50: 0.0%
voice + f4det30 x1.2: p10 4.124 p50 4.302 p90 4.622 | frames depth<0.15: 0.0% | <0.30: 0.0% | <0.50: 0.0%
voice + f2saw x0.4: p10 1.776 p50 1.889 p90 1.993 | frames depth<0.15: 0.0% | <0.30: 0.0% | <0.50: 0.0%
voice + f2saw x1.2: p10 4.013 p50 4.197 p90 4.366 | frames depth<0.15: 0.0% | <0.30: 0.0% | <0.50: 0.0%
voice + f2sine x0.4: p10 2.532 p50 2.657 p90 2.798 | frames depth<0.15: 0.0% | <0.30: 0.0% | <0.50: 0.0%
voice + f2sine x1.2: p10 3.507 p50 3.599 p90 3.690 | frames depth<0.15: 0.0% | <0.30: 0.0% | <0.50: 0.0%
voice + indepsaw x0.4: p10 1.127 p50 1.733 p90 2.176 | frames depth<0.15: 0.0% | <0.30: 0.0% | <0.50: 0.0%
voice + indepsaw x1.2: p10 3.927 p50 4.373 p90 4.590 | frames depth<0.15: 0.0% | <0.30: 0.0% | <0.50: 0.0%
voice + indepsine x0.4: p10 0.486 p50 1.403 p90 2.247 | frames depth<0.15: 0.0% | <0.30: 0.0% | <0.50: 10.7%
voice + indepsine x1.2: p10 2.724 p50 4.527 p90 4.862 | frames depth<0.15: 0.0% | <0.30: 0.0% | <0.50: 0.0%
--- bass alone (no voice), depth measured around ITS OWN subharmonic-free GT-ish f0 (196-494 window) ---
bass f4saw alone (window at voice GT): p10 3.578 p50 3.662 p90 3.765 | <0.5: 0.0%
bass f2saw alone (window at voice GT): p10 3.107 p50 3.183 p90 3.261 | <0.5: 0.0%
bass indepsaw alone (window at voice GT): p10 3.577 p50 3.716 p90 3.800 | <0.5: 0.0%
===== END FILE: corpus/z3-repro/out_e4_bass.txt =====

===== FILE: corpus/z3-repro/z3_e5_depth.ts | bytes: 4725 | nl: yes | sha256: 13df848e68954be6a44290538b286e9868c705c53634cb3a453eeae2747247d4 =====
/**
 * E5 — CMND dip depth vs SNR: the 0.15-threshold cliff mechanism.
 * For each frame of the 26-note voice + band-noise mix, measure min CMND over the
 * prod tau range (75..1600 Hz). Report distribution + share of frames with depth<0.15
 * (what a threshold-YIN accepts), plus fine% of twinA/twinB/V2/REF-WIN per SNR.
 * My independent seeds; expect the stock cliff between SNR 7..2 and V2 to hold to ~2.
 */
import { TwinAYin } from '../../pitchlab/src/detectors/twinA-mainthread';
import { TwinBYin } from '../../pitchlab/src/detectors/twinB-worklet';
import { PitchEngineV2 } from '../../pitchlab/src/detectors/pitch-core-v2';
import { computeCmnd, parabolicTau } from '../../pitchlab/src/detectors/yin-core';
import { makeVoice, makeNoise, biquad, FS } from './z3_gen';

const SR = FS, F = 2048, H = 2048;
const { x: VOICE, gtF: GTF } = makeVoice();
const NF = 1 + Math.floor((VOICE.length - F) / H);
const cents = (f: number, r: number) => 1200 * Math.log2(f / r);

function framesMix(x: Float32Array): Float32Array[] {
  const out: Float32Array[] = [];
  for (let k = 0; k < NF; k++) out.push(x.subarray(k * H, k * H + F));
  return out;
}

function minCmnd(fr: Float32Array): { tau: number; depth: number } {
  // prod tau range: 75..1600 Hz
  const tauMin = Math.max(2, Math.floor(SR / 1600));
  const tauMax = Math.min(F - 1, Math.floor(SR / 75));
  const { cmnd } = computeCmnd(fr, tauMax, tauMin);
  let best = tauMin, bestV = Infinity;
  for (let tau = tauMin; tau <= tauMax; tau++) if (cmnd[tau] < bestV) { bestV = cmnd[tau]; best = tau; }
  return { tau: parabolicTau(cmnd, best), depth: bestV };
}

function detectorFine(det: { f: number; v: boolean }[]): number {
  let fine = 0, miss = 0, n = 0;
  for (let k = 0; k < NF; k++) {
    const gt = GTF[Math.floor(k * H + F / 2)];
    n++;
    if (!det[k].v || det[k].f <= 0) { miss++; continue; }
    if (Math.abs(cents(det[k].f, gt)) <= 50) fine++;
  }
  return (100 * fine) / n;
}

function runAll(x: Float32Array) {
  const a: { f: number; v: boolean }[] = [];
  const d = new TwinAYin();
  for (const fr of framesMix(x)) { const r = d.detect(fr, SR); a.push({ f: r.f0, v: r.f0 > 0 }); }
  const b: { f: number; v: boolean }[] = [];
  const d2 = new TwinBYin();
  const y = biquad(biquad(x, 'hp', 80), 'lp', 2000);
  for (const fr of framesMix(y)) { const r = d2.detect(fr, SR); b.push({ f: r.f0, v: r.f0 > 0 }); }
  const v: { f: number; v: boolean }[] = [];
  const e = new PitchEngineV2({ binCents: 10 });
  const raw = framesMix(x).map(fr => { const r = e.processFrame(fr, SR, H); return { f: r.f0, v: r.voiced }; });
  for (let k = 0; k < NF; k++) v.push(raw[Math.min(NF - 1, k + 3)]);
  return { twinA: detectorFine(a), twinB: detectorFine(b), v2: detectorFine(v) };
}

console.log('=== E5: SNR sweep — dip depth (prod tau range 75..1600) + detector fine% ===');
console.log('SNR   | depth p10/p50/p90 | frames depth<0.15 | twinA | twinB | V2');
const noise = makeNoise();
for (const snr of [Infinity, 20, 15, 10, 7, 5, 2, 0]) {
  const mix = new Float32Array(VOICE);
  if (snr !== Infinity) {
    const a = 0.11 / Math.pow(10, snr / 20);
    for (let i = 0; i < mix.length; i++) mix[i] += a * noise[i];
  }
  const depths = framesMix(mix).map(minCmnd).map(r => r.depth).sort((p, q) => p - q);
  const p = (q: number) => depths[Math.floor(q * depths.length)].toFixed(3);
  const below = (100 * depths.filter(v => v < 0.15).length / depths.length).toFixed(1);
  const f = runAll(mix);
  console.log(`${snr === Infinity ? 'clean' : String(snr).padEnd(5)} | ${p(0.1)}/${p(0.5)}/${p(0.9)} | ${below.padEnd(5)}            | ${f.twinA.toFixed(0)}   | ${f.twinB.toFixed(0)}  | ${f.v2.toFixed(0)}`);
}

// cross-check: trough depth at the TRUE tau only (the "voice dip" the threshold must catch)
console.log('\ntrough depth AT the true period (tau = sr/gt +-few):');
for (const snr of [10, 7, 5, 2, 0]) {
  const mix = new Float32Array(VOICE);
  const a = 0.11 / Math.pow(10, snr / 20);
  for (let i = 0; i < mix.length; i++) mix[i] += a * noise[i];
  const atTrue: number[] = [];
  framesMix(mix).forEach((fr, k) => {
    const gt = GTF[Math.floor(k * H + F / 2)];
    const tau0 = Math.round(SR / gt);
    const { cmnd } = computeCmnd(fr, Math.min(F - 1, tau0 + 4), Math.max(2, tau0 - 4));
    let m = Infinity;
    for (let t = Math.max(2, tau0 - 4); t <= tau0 + 4 && t < cmnd.length; t++) m = Math.min(m, cmnd[t]);
    atTrue.push(m);
  });
  const s = atTrue.sort((p, q) => p - q);
  console.log(`SNR ${snr}: depth at true tau p10 ${s[Math.floor(s.length * 0.1)].toFixed(3)} p50 ${s[Math.floor(s.length / 2)].toFixed(3)} p90 ${s[Math.floor(s.length * 0.9)].toFixed(3)} | <0.15: ${(100 * s.filter(v => v < 0.15).length / s.length).toFixed(1)}%`);
}
===== END FILE: corpus/z3-repro/z3_e5_depth.ts =====

===== FILE: corpus/z3-repro/out_e5_depth.txt | bytes: 1068 | nl: yes | sha256: 8ae6174aa3dd1b6dc7d3c465a552735e4b2462a4bdae47fbd409a4a9717fb5aa =====
=== E5: SNR sweep — dip depth (prod tau range 75..1600) + detector fine% ===
SNR   | depth p10/p50/p90 | frames depth<0.15 | twinA | twinB | V2
clean | 0.000/0.000/0.000 | 100.0            | 86   | 100  | 100
20    | 0.008/0.010/0.012 | 100.0            | 86   | 100  | 100
15    | 0.024/0.030/0.037 | 100.0            | 86   | 100  | 100
10    | 0.071/0.087/0.108 | 99.2             | 86   | 100  | 100
7     | 0.131/0.158/0.195 | 37.2             | 24   | 40  | 100
5     | 0.189/0.228/0.280 | 0.6              | 8   | 1  | 100
2     | 0.306/0.368/0.448 | 0.0              | 9   | 0  | 14
0     | 0.395/0.476/0.573 | 0.0              | 9   | 0  | 0

trough depth AT the true period (tau = sr/gt +-few):
SNR 10: depth at true tau p10 12.006 p50 19.199 p90 28.070 | <0.15: 0.0%
SNR 7: depth at true tau p10 13.728 p50 18.869 p90 26.070 | <0.15: 0.0%
SNR 5: depth at true tau p10 13.517 p50 17.983 p90 25.165 | <0.15: 0.0%
SNR 2: depth at true tau p10 12.621 p50 17.264 p90 24.358 | <0.15: 0.0%
SNR 0: depth at true tau p10 12.108 p50 16.981 p90 24.028 | <0.15: 0.0%
===== END FILE: corpus/z3-repro/out_e5_depth.txt =====

===== FILE: corpus/z3-repro/z3_e7a_lib110.ts | bytes: 2417 | nl: yes | sha256: 88ae4c10924c275ee9c1be9d37d9452ec9ecb9507be3b613b981c11336259049 =====
/**
 * E7a — libsonare 1.1.0 (as locked) pitchYin/pitchPyin on the 14 bench signals
 * (WITH the shipped jitter bug — same signals as Z2 bench.json, so numbers are
 * comparable). Aggregate fine/oct/gross/miss + per-signal for the pyin row.
 */
const sonare = require('/home/z/my-project/pitchlab/node_modules/@libraz/libsonare');
const { buildSignals } = require('../../pitchlab/src/bench/signals.ts');

const F = 2048, H = 512;
const classify = (c: number) => {
  const a = Math.abs(c);
  if (a <= 50) return 'fine';
  if (a >= 1150 && a <= 1250) return 'octave';
  if (a >= 650 && a <= 850) return 'fifth';
  return 'gross';
};

function run(fnName: 'pitchYin' | 'pitchPyin', fmin: number) {
  const sigs = buildSignals(44100);
  const agg = { fine: 0, oct: 0, gross: 0, miss: 0, phantom: 0, voicedGT: 0, unv: 0, frames: 0 };
  const per: string[] = [];
  for (const sig of sigs) {
    const r = sonare[fnName](sig.samples, sig.sr, F, H, fmin, 1600);
    const nF = Math.min(r.f0.length, Math.floor((sig.samples.length - F) / H) + 1);
    let fine = 0, oct = 0, gross = 0, miss = 0, ph = 0, v = 0;
    for (let k = 0; k < nF; k++) {
      const t = (k * H + F / 2) / sig.sr;
      const gt = sig.gt(t);
      if (sig.voiced(t)) {
        v++;
        if (!(r.voicedFlag[k] && r.f0[k] > 0)) { miss++; continue; }
        const cls = classify(1200 * Math.log2(r.f0[k] / gt));
        if (cls === 'fine') fine++; else if (cls === 'octave') oct++; else gross++;
      } else if (r.voicedFlag[k] && r.f0[k] > 0) ph++;
    }
    agg.fine += fine; agg.oct += oct; agg.gross += gross; agg.miss += miss; agg.phantom += ph; agg.voicedGT += v; agg.frames += nF;
    per.push(`${sig.name}: fine ${fine}/${v} oct ${oct} gross ${gross} miss ${miss}`);
  }
  const t = agg.voicedGT;
  console.log(`[${fnName} fmin=${fmin}] AGG over voiced-GT frames: fine ${(100 * agg.fine / t).toFixed(1)}% oct ${(100 * agg.oct / t).toFixed(1)}% gross ${(100 * agg.gross / t).toFixed(1)}% miss ${(100 * agg.miss / t).toFixed(1)}% | phantom(frames) ${agg.phantom}`);
  return per;
}

async function main() {
  await sonare.init();
  for (const [fn, fmin] of [['pitchYin', 65], ['pitchPyin', 65], ['pitchYin', 150], ['pitchPyin', 150]] as const) {
    const per = run(fn, fmin as number);
    if (fn === 'pitchPyin' && fmin === 65) console.log('  ' + per.join('\n  '));
  }
}
main().catch(e => { console.error('FAIL', e); process.exit(1); });
===== END FILE: corpus/z3-repro/z3_e7a_lib110.ts =====

===== FILE: corpus/z3-repro/out_e7a_lib110.txt | bytes: 1135 | nl: yes | sha256: f74e3c07a7fb10fb2186f338cb1774264d3d57966a08be79a6c35fc8ce97a91c =====
[pitchYin fmin=65] AGG over voiced-GT frames: fine 99.3% oct 0.3% gross 0.2% miss 0.3% | phantom(frames) 5
[pitchPyin fmin=65] AGG over voiced-GT frames: fine 54.8% oct 27.7% gross 17.1% miss 0.4% | phantom(frames) 0
  sine-440: fine 0/169 oct 0 gross 169 miss 0
  saw-110: fine 169/169 oct 0 gross 0 miss 0
  complex-220: fine 0/169 oct 169 gross 0 miss 0
  missing-fund-220: fine 0/169 oct 169 gross 0 miss 0
  noise-white: fine 0/0 oct 0 gross 0 miss 0
  breath-pink-35dB: fine 0/0 oct 0 gross 0 miss 0
  consonants-220: fine 120/125 oct 0 gross 0 miss 5
  vibrato-330: fine 169/169 oct 0 gross 0 miss 0
  gliss-220-440: fine 169/169 oct 0 gross 0 miss 0
  leaps-220: fine 122/169 oct 42 gross 2 miss 3
  quiet-vocal-30dB: fine 0/169 oct 169 gross 0 miss 0
  lowmale-110: fine 169/169 oct 0 gross 0 miss 0
  weak-fund-330: fine 0/169 oct 0 gross 169 miss 0
  vocal-formant-220: fine 169/169 oct 0 gross 0 miss 0
[pitchYin fmin=150] AGG over voiced-GT frames: fine 82.3% oct 0.2% gross 0.2% miss 17.4% | phantom(frames) 5
[pitchPyin fmin=150] AGG over voiced-GT frames: fine 71.8% oct 10.6% gross 0.1% miss 17.4% | phantom(frames) 0
===== END FILE: corpus/z3-repro/out_e7a_lib110.txt =====

===== FILE: corpus/z3-repro/out_e7b_lib1100.txt | bytes: 1136 | nl: yes | sha256: 901b39c9a4992bff7bb93302a31d9dd40e345c9d14c25175f5d0972f488f6034 =====
[pitchYin fmin=65] AGG over voiced-GT frames: fine 80.7% oct 0.0% gross 0.2% miss 19.2% | phantom(frames) 4
[pitchPyin fmin=65] AGG over voiced-GT frames: fine 97.7% oct 1.1% gross 0.4% miss 0.8% | phantom(frames) 41
  sine-440: fine 169/169 oct 0 gross 0 miss 0
  saw-110: fine 169/169 oct 0 gross 0 miss 0
  complex-220: fine 169/169 oct 0 gross 0 miss 0
  missing-fund-220: fine 169/169 oct 0 gross 0 miss 0
  noise-white: fine 0/0 oct 0 gross 0 miss 0
  breath-pink-35dB: fine 0/0 oct 0 gross 0 miss 0
  consonants-220: fine 118/125 oct 0 gross 2 miss 5
  vibrato-330: fine 169/169 oct 0 gross 0 miss 0
  gliss-220-440: fine 169/169 oct 0 gross 0 miss 0
  leaps-220: fine 131/169 oct 22 gross 6 miss 10
  quiet-vocal-30dB: fine 169/169 oct 0 gross 0 miss 0
  lowmale-110: fine 169/169 oct 0 gross 0 miss 0
  weak-fund-330: fine 169/169 oct 0 gross 0 miss 0
  vocal-formant-220: fine 169/169 oct 0 gross 0 miss 0
[pitchYin fmin=150] AGG over voiced-GT frames: fine 80.0% oct 0.0% gross 0.2% miss 19.9% | phantom(frames) 4
[pitchPyin fmin=150] AGG over voiced-GT frames: fine 80.6% oct 1.1% gross 17.4% miss 0.8% | phantom(frames) 18
===== END FILE: corpus/z3-repro/out_e7b_lib1100.txt =====

===== FILE: corpus/z3-repro/z3_e8_bench.ts | bytes: 2264 | nl: yes | sha256: 6aaa3f857c5392dc448f812c78297c75fa186d26586d647536da2d0425de539f =====
/**
 * E8 — bench rerun AFTER the GT fix (vocal-formant-220 gt now tracks the
 * instantaneous f0). Same config as the old bench.json "hop512-recommended":
 * F2048/H512. Compare per-detector vocal-formant row before (flat-220 GT) vs
 * after (true GT): the stand's own ~24c RMS error leaves the fine budget.
 */
import { runDetector } from '../../pitchlab/src/bench/runner';
import { buildSignals } from '../../pitchlab/src/bench/signals';
import * as fs from 'fs';

async function main() {
  const sonare = require('/home/z/my-project/pitchlab/node_modules/@libraz/libsonare');
  await sonare.init();
  const sigs = buildSignals(44100);
  const before = JSON.parse(fs.readFileSync('/home/z/my-project/pitchlab/results/bench.json', 'utf8'));
  const beforeRows = (before.configs['hop512-recommended'] as any[]);
  const out: any = { generatedAt: new Date().toISOString(), note: 'after GT fix (vocal-formant gt tracks instantaneous f0)', rows: [] };
  for (const id of ['twinA-main', 'twinB-worklet', 'core-v2', 'core-v2-j8', 'lib-yin', 'lib-pyin'] as const) {
    const r = await runDetector(id, sigs, 2048, 512);
    const vf = r.perSignal['vocal-formant-220'];
    const old = beforeRows.find((x: any) => x.id === id)?.perSignal['vocal-formant-220'];
    const row = {
      id,
      vf_fine_after: `${vf.fine}/${vf.voicedGT}`,
      vf_median_after: +vf.medianAbsCents.toFixed(2),
      vf_fine_before: old ? `${old.fine}/${old.voicedGT}` : null,
      vf_median_before: old ? +old.medianAbsCents?.toFixed(2) : null,
      agg_fine_pct: +(100 * r.agg.fine / r.agg.voicedGT).toFixed(1),
      agg_oct_pct: +(100 * r.agg.octave / r.agg.voicedGT).toFixed(1),
      agg_gross_pct: +(100 * r.agg.grossOther / r.agg.voicedGT).toFixed(1),
      agg_miss_pct: +(100 * r.agg.miss / r.agg.voicedGT).toFixed(1),
    };
    out.rows.push(row);
    console.log(`${id.padEnd(14)} | vocal-formant med: before ${row.vf_median_before ?? '—'} -> after ${row.vf_median_after} | fine ${row.vf_fine_after} | agg fine ${row.agg_fine_pct}% oct ${row.agg_oct_pct}% miss ${row.agg_miss_pct}%`);
  }
  fs.writeFileSync('/home/z/my-project/pitchlab/results/bench-after-gtfix.json', JSON.stringify(out, null, 1));
}
main().catch(e => { console.error('FAIL', e); process.exit(1); });
===== END FILE: corpus/z3-repro/z3_e8_bench.ts =====

===== FILE: corpus/z3-repro/bench-after-gtfix.json | bytes: 1617 | nl: no | sha256: e9afb0d03f23f1fda9ba6db3a25d6b42c00ed6f060db245a4206905d396cd0c0 =====
{
 "generatedAt": "2026-11-13T13:24:24.876Z",
 "note": "after GT fix (vocal-formant gt tracks instantaneous f0)",
 "rows": [
  {
   "id": "twinA-main",
   "vf_fine_after": "168/169",
   "vf_median_after": 14.58,
   "vf_fine_before": "169/169",
   "vf_median_before": 13.89,
   "agg_fine_pct": 98.3,
   "agg_oct_pct": 0.8,
   "agg_gross_pct": 0.7,
   "agg_miss_pct": 0
  },
  {
   "id": "twinB-worklet",
   "vf_fine_after": "169/169",
   "vf_median_after": 8.53,
   "vf_fine_before": "167/169",
   "vf_median_before": 16.15,
   "agg_fine_pct": 99,
   "agg_oct_pct": 0.3,
   "agg_gross_pct": 0.1,
   "agg_miss_pct": 0.7
  },
  {
   "id": "core-v2",
   "vf_fine_after": "169/169",
   "vf_median_after": 9.15,
   "vf_fine_before": "167/169",
   "vf_median_before": 19.83,
   "agg_fine_pct": 99.2,
   "agg_oct_pct": 0.1,
   "agg_gross_pct": 0.5,
   "agg_miss_pct": 0.2
  },
  {
   "id": "core-v2-j8",
   "vf_fine_after": "169/169",
   "vf_median_after": 10.09,
   "vf_fine_before": "167/169",
   "vf_median_before": 19.83,
   "agg_fine_pct": 99.1,
   "agg_oct_pct": 0.2,
   "agg_gross_pct": 0.4,
   "agg_miss_pct": 0.3
  },
  {
   "id": "lib-yin",
   "vf_fine_after": "169/169",
   "vf_median_after": 9.89,
   "vf_fine_before": "167/169",
   "vf_median_before": 16.66,
   "agg_fine_pct": 99.3,
   "agg_oct_pct": 0.3,
   "agg_gross_pct": 0.2,
   "agg_miss_pct": 0.3
  },
  {
   "id": "lib-pyin",
   "vf_fine_after": "169/169",
   "vf_median_after": 9.89,
   "vf_fine_before": "167/169",
   "vf_median_before": 16.66,
   "agg_fine_pct": 54.8,
   "agg_oct_pct": 27.7,
   "agg_gross_pct": 17.1,
   "agg_miss_pct": 0.4
  }
 ]
}
===== END FILE: corpus/z3-repro/bench-after-gtfix.json =====

===== FILE: corpus/z3-repro/pitch-core-v2-fixA.ts | bytes: 12060 | nl: yes | sha256: 4a239a13b9815e599d7091e6c7d4fdbb7221acf69a7d5f9634793bc2f1324e70 =====
/**
 * PitchCoreV2 — unified pitch engine core (prototype for beLive pitch zone).
 *
 * Architecture (single source of truth for octave/fifth policy — THE stabilizer):
 *
 *   [detector backend]  ->  [VAD gate]  ->  [HMM stabilizer (pYIN-lite)]  ->  [musical layer]
 *   full CMND dips         adaptive floor    Beta(2,18) thresholds +         midi note + cents
 *   (all candidates,       + absolute        2-layer fixed-lag Viterbi
 *    no single-point        0.003 gate       (voiced bins | unvoiced mirror)
 *    pick)
 *
 * pYIN parameters follow librosa `pitch.py` (verified 2026-11-10):
 *   - threshold weights from Beta(2,18) CDF: I_x(2,18) = 1 - (1-x)^19 - 19x(1-x)^18
 *     (librosa uses 100 uniform thresholds + beta CDF bin masses; we use K=16 by
 *      default — documented deviation for CPU, same distribution shape)
 *   - switch_prob = 0.01 (voiced<->unvoiced), stay 0.99
 *   - pitch states at `binCents` (librosa 10 cents; J8 preset 20 cents)
 *   - max_transition_rate = 35.92 octaves/s -> semitones/frame, capped at 12
 *   - no_trough_prob = 0.01 (no dip below any threshold -> mass to unvoiced)
 *
 * Deviations from librosa (documented, deliberate):
 *   - fixed-lag Viterbi (L frames) instead of full-song Viterbi: bounded latency
 *   - K thresholds 16 (not 100), observation mass goes to FIRST dip below each
 *     threshold (canonical pYIN paper formulation)
 *   - VAD gate with adaptive noise floor (librosa has none)
 *   - octave/fifth policy lives ONLY here — detector/quantizer never override
 */

import { computeCmnd, parabolicTau, rms } from '../../pitchlab/src/detectors/yin-core';

export interface PitchFrameV2 {
  /** 0 when unvoiced */
  f0: number;
  /** smoothed voiced probability from the HMM (0..1) */
  conf: number;
  voiced: boolean;
  midi: number;
  /** cents deviation from nearest equal-tempered note (-50..+50) */
  cents: number;
  /** raw RMS of the frame (diagnostics) */
  rms: number;
}

export interface CoreOptions {
  fmin?: number;        // default 65.4 (C2)
  fmax?: number;        // default 1046.5 (C6)
  binCents?: number;    // pitch-state resolution; librosa 10, J8 preset 20
  nThresholds?: number; // Beta CDF grid K; librosa 100, default 16
  switchProb?: number;  // 0.01 (librosa)
  noTroughProb?: number;// 0.01 (librosa)
  lag?: number;         // fixed-lag Viterbi commit delay in frames
  absGate?: number;     // absolute RMS gate (competitors 0.003-0.005)
  floorFactor?: number; // adaptive noise floor multiplier
  maxSemitonesCap?: number; // cap of semitones per frame (12)
}

/** Beta(2,18) CDF in closed form (a=2,b=18 integers) */
function beta2_18_cdf(x: number): number {
  const t = Math.min(1, Math.max(0, x));
  return 1 - Math.pow(1 - t, 19) - 19 * t * Math.pow(1 - t, 18);
}

export class PitchEngineV2 {
  private opts: Required<CoreOptions>;
  private nBins: number;
  private thresholds: number[];
  private thrWeights: number[];
  private maxJumpBins: number;
  /** triangle local transition over voiced bins (normalized rows) */
  private localT: Float32Array; // [nBins x nBins] as flat (band-limited build on the fly)
  private alpha: Float32Array;       // forward/Viterbi delta (2*nBins)
  private scratchDelta: Float32Array; // reused per-frame scratch (no per-frame alloc)
  private scratchBp: Int32Array;
  private obsScratch: Float64Array;
  private backptr: Int32Array[] = [];// backpointers ring (lag+1 frames)
  private noiseFloor = 0.003;
  private initialized = false;

  constructor(o: CoreOptions = {}) {
    this.opts = {
      fmin: o.fmin ?? 65.4,
      fmax: o.fmax ?? 1046.5,
      binCents: o.binCents ?? 10,
      nThresholds: o.nThresholds ?? 16,
      switchProb: o.switchProb ?? 0.01,
      noTroughProb: o.noTroughProb ?? 0.01,
      lag: o.lag ?? 3,
      absGate: o.absGate ?? 0.003,
      floorFactor: o.floorFactor ?? 2.5,
      maxSemitonesCap: o.maxSemitonesCap ?? 12,
    };
    const { fmin, fmax, binCents, nThresholds } = this.opts;
    this.nBins = Math.max(8, Math.round((1200 * Math.log2(fmax / fmin)) / binCents));
    // thresholds uniform on [0,1], weights = Beta(2,18) CDF bin masses (librosa style)
    this.thresholds = [];
    this.thrWeights = [];
    for (let k = 0; k < nThresholds; k++) {
      const t0 = k / nThresholds, t1 = (k + 1) / nThresholds;
      this.thresholds.push(t1 === 1 ? 0.999 : t1);
      this.thrWeights.push(beta2_18_cdf(t1) - beta2_18_cdf(t0));
    }
    // local transition width: librosa max_transition_rate=35.92 oct/s
    this.maxJumpBins = 0; // set per call from hop
    this.localT = new Float32Array(0);
    this.alpha = new Float32Array(2 * this.nBins);
    this.scratchDelta = new Float32Array(2 * this.nBins);
    this.scratchBp = new Int32Array(2 * this.nBins);
    this.obsScratch = new Float64Array(this.nBins);
  }

  private binToHz(b: number): number {
    return this.opts.fmin * Math.pow(2, (b * this.opts.binCents) / 1200);
  }
  private hzToBin(f: number): number {
    return Math.round((1200 * Math.log2(f / this.opts.fmin)) / this.opts.binCents);
  }

  /**
   * Process one frame (trailing-edge convention: frame covers [t, t+F)).
   * sr + hop determine HMM max jump. Returns the COMMITTED frame (lag L behind).
   */
  processFrame(frame: Float32Array, sr: number, hop = frame.length): PitchFrameV2 {
    const r = rms(frame);
    // FIX-A (Z3): the floor may only RISE on frames that FAIL the current gate
    // (quiet frames ARE the noise estimate). Loud/voiced frames never pump the
    // floor, so a steady tone cannot self-gate (the 14 s / 56 s suffocation bug,
    // pitch-core-v2.ts:124-126). Trade-off, documented: a noise level that ramps
    // up slowly and stays above the frozen gate passes VAD; broadband noise is
    // still rejected by the no-trough mass of the observation layer. Design-level
    // successor: minimum-statistics window (Martin 2001) — Stage E.
    const gatePre = Math.max(this.opts.absGate, this.noiseFloor * this.opts.floorFactor);
    if (r < gatePre) {
      this.noiseFloor = Math.max(1e-6, r); // quiet frame -> floor = observed quiet level
    }
    const gate = Math.max(this.opts.absGate, this.noiseFloor * this.opts.floorFactor);
    const passesVad = r >= gate;

    // ---- observation over pitch bins
    const obs = this.obsScratch;
    obs.fill(0);
    let voicedMass = 0;
    let noTroughMass = 0;
    if (passesVad) {
      const tauMax = Math.min(Math.floor(sr / this.opts.fmin), frame.length - 1);
      const { cmnd } = computeCmnd(frame, tauMax, 1);
      const tauMin = Math.max(2, Math.floor(sr / this.opts.fmax) - 2);
      // all local minima (dips) with parabolic refinement
      const dips: { tau: number; depth: number }[] = [];
      for (let tau = tauMin; tau < tauMax; tau++) {
        if (cmnd[tau] < cmnd[tau - 1] && cmnd[tau] <= cmnd[tau + 1] && cmnd[tau] < 1) {
          dips.push({ tau: parabolicTau(cmnd, tau), depth: cmnd[tau] });
        }
      }
      // pYIN observation: for each threshold, first dip below it gets Beta weight
      for (let k = 0; k < this.thresholds.length; k++) {
        const th = this.thresholds[k];
        const first = dips.find(d => d.depth < th);
        if (first) {
          const f = sr / first.tau;
          if (f >= this.opts.fmin && f <= this.opts.fmax) {
            const b = this.hzToBin(f);
            obs[b] += this.thrWeights[k];
            voicedMass += this.thrWeights[k];
          }
        } else {
          noTroughMass += this.thrWeights[k];
        }
      }
    }
    // unvoiced observation mass
    const unvoicedMass = Math.max(0, Math.min(1,
      1 - voicedMass + noTroughMass * this.opts.noTroughProb));
    if (!passesVad) { obs.fill(0); voicedMass = 0; }
    const voicedProbSmoothInput = Math.min(1, voicedMass);

    // ---- HMM step (2*nBins states: v bins, then u mirror)
    const nB = this.nBins;
    const nStates = 2 * nB;
    const maxSemis = Math.min(
      this.opts.maxSemitonesCap,
      Math.max(2, Math.round(35.92 * 12 * (hop / sr))), // librosa max_transition_rate
    );
    // semitones -> bins: 100 cents per semitone
    this.maxJumpBins = Math.max(1, Math.round((maxSemis * 100) / this.opts.binCents));
    // (re)build band if needed
    if (this.localT.length !== nStates) {
      this.localT = new Float32Array(nStates);
      this.alpha = new Float32Array(nStates);
    }

    const alpha = this.alpha;
    const obsV = obs, obsU = unvoicedMass / nB;
    if (!this.initialized) {
      const init = 1 / nStates;
      for (let s = 0; s < nStates; s++) alpha[s] = init;
      this.initialized = true;
    }

    // Viterbi delta update with backpointers
    const W = this.maxJumpBins;
    const sw = this.opts.switchProb;
    const stay = 1 - sw;
    const newDelta = this.scratchDelta;
    // bp is stored in the traceback ring -> must be a fresh snapshot each frame
    // (3.8 KB/frame @ 10-cent bins; see ARCHITECTURE for the ring-buffer optimization)
    const bp = new Int32Array(nStates);
    bp.fill(-1);

    // precompute best predecessor per voiced bin: argmax over voiced sources (local)
    // transition: v_b' <- {v_b (|b-b'|<=W, triangle), u_b' (switch)} ; u_b' <- {v_b' (switch), u_b' (stay)}
    for (let b2 = 0; b2 < nB; b2++) {
      // best voiced predecessor with triangle weight
      let bestV = -1, bestVP = -1;
      const lo = Math.max(0, b2 - W), hi = Math.min(nB - 1, b2 + W);
      for (let b1 = lo; b1 <= hi; b1++) {
        // triangle weight: peak at b1==b2
        const dist = Math.abs(b1 - b2);
        const w = 1 - dist / (W + 1);
        const p = alpha[b1] * w * stay;
        if (p > bestVP) { bestVP = p; bestV = b1; }
      }
      // from unvoiced mirror of same bin (switch)
      const pU = alpha[nB + b2] * sw;
      const obsP = obsV[b2] > 0 ? obsV[b2] : 1e-12;
      if (bestVP >= pU) {
        newDelta[b2] = bestVP * obsP;
        bp[b2] = bestV;
      } else {
        newDelta[b2] = pU * obsP;
        bp[b2] = nB + b2;
      }
      // unvoiced state u_b2
      const fromV = alpha[b2] * sw;              // voiced -> unvoiced mirror switch
      const fromU = alpha[nB + b2] * stay;       // unvoiced stays
      const obsUw = obsU > 0 ? obsU : 1e-12;
      if (fromV >= fromU) { newDelta[nB + b2] = fromV * obsUw; bp[nB + b2] = b2; }
      else { newDelta[nB + b2] = fromU * obsUw; bp[nB + b2] = nB + b2; }
    }
    // normalize (scaling) to avoid underflow
    let ssum = 0;
    for (let s = 0; s < nStates; s++) ssum += newDelta[s];
    if (ssum <= 0) ssum = 1;
    for (let s = 0; s < nStates; s++) alpha[s] = newDelta[s] / ssum;

    // ring of backpointers for fixed-lag commit
    this.backptr.push(bp);
    if (this.backptr.length > this.opts.lag + 1) this.backptr.shift();

    // voiced probability (mass on voiced half) — reported from CURRENT estimate
    let vmass = 0;
    for (let b = 0; b < nB; b++) vmass += alpha[b];
    const conf = Math.min(1, vmass);

    // current (lag-0) estimate — used by callers during warmup
    let cur = 0, curP = -1;
    for (let s = 0; s < nStates; s++) if (alpha[s] > curP) { curP = alpha[s]; cur = s; }
    const currentVoiced = cur < nB;
    const currentF0 = currentVoiced ? this.binToHz(cur) : 0;

    // fixed-lag commit: traceback from current argmax through stored backpointers
    let committed = cur;
    for (let i = this.backptr.length - 1; i > 0; i--) {
      committed = this.backptr[i][committed] >= 0 ? this.backptr[i][committed] : committed;
      // bp[i][committed] maps frame i -> i-1
    }
    // committed now points at the OLDEST stored frame (t - lag)

    if (committed < nB) {
      const f0 = this.binToHz(committed);
      const midi = 69 + 12 * Math.log2(f0 / 440);
      return {
        f0, conf, voiced: true,
        midi, cents: (midi - Math.round(midi)) * 100, rms: r,
        currentF0, currentVoiced,
      };
    }
    return { f0: 0, conf, voiced: false, midi: 0, cents: 0, rms: r, currentF0, currentVoiced };
  }

  reset() {
    this.initialized = false;
    this.backptr = [];
    this.noiseFloor = this.opts.absGate;
  }
}
===== END FILE: corpus/z3-repro/pitch-core-v2-fixA.ts =====

===== FILE: corpus/z3-repro/out_e1_toljs.txt | bytes: 474 | nl: yes | sha256: ac9b7b6a4dc67eae0fa884d167464591d064062ecd2213614659efbd087b0db0 =====
сигнал             нот | top ±50¢ | top ±100¢ | покрыто | ошибки: окт | др.>100¢ | в (50;60]¢ от всех ошибок
чисто +15¢          26 |   83.9 |   99.4 |   99.6 |   0.0 |   0.1 | 107/111
чисто +25¢          26 |   95.2 |   99.4 |   99.7 |   0.0 |   0.3 | 27/32
чисто +35¢          26 |   80.2 |   99.4 |   99.4 |   0.0 |   0.0 | 134/136
SNR10 +25¢          62 |   92.5 |   97.5 |   97.5 |   0.0 |   0.0 | 30/35
===== END FILE: corpus/z3-repro/out_e1_toljs.txt =====

===== FILE: corpus/z3-repro/lib110/z3_e7b.ts | bytes: 2430 | nl: yes | sha256: 5dcbc6ecaf403b9963f4daaf80ec26a075f8a6f87e728d9a6064867e12f4f29e =====
/**
 * E7b — libsonare 1.10.0 (as locked) pitchYin/pitchPyin on the 14 bench signals
 * (WITH the shipped jitter bug — same signals as Z2 bench.json, so numbers are
 * comparable). Aggregate fine/oct/gross/miss + per-signal for the pyin row.
 */
const sonare = require('/home/z/my-project/scripts/z3/lib110/node_modules/@libraz/libsonare');
const { buildSignals } = require('../../../pitchlab/src/bench/signals.ts');

const F = 2048, H = 512;
const classify = (c: number) => {
  const a = Math.abs(c);
  if (a <= 50) return 'fine';
  if (a >= 1150 && a <= 1250) return 'octave';
  if (a >= 650 && a <= 850) return 'fifth';
  return 'gross';
};

function run(fnName: 'pitchYin' | 'pitchPyin', fmin: number) {
  const sigs = buildSignals(44100);
  const agg = { fine: 0, oct: 0, gross: 0, miss: 0, phantom: 0, voicedGT: 0, unv: 0, frames: 0 };
  const per: string[] = [];
  for (const sig of sigs) {
    const r = sonare[fnName](sig.samples, sig.sr, F, H, fmin, 1600);
    const nF = Math.min(r.f0.length, Math.floor((sig.samples.length - F) / H) + 1);
    let fine = 0, oct = 0, gross = 0, miss = 0, ph = 0, v = 0;
    for (let k = 0; k < nF; k++) {
      const t = (k * H + F / 2) / sig.sr;
      const gt = sig.gt(t);
      if (sig.voiced(t)) {
        v++;
        if (!(r.voicedFlag[k] && r.f0[k] > 0)) { miss++; continue; }
        const cls = classify(1200 * Math.log2(r.f0[k] / gt));
        if (cls === 'fine') fine++; else if (cls === 'octave') oct++; else gross++;
      } else if (r.voicedFlag[k] && r.f0[k] > 0) ph++;
    }
    agg.fine += fine; agg.oct += oct; agg.gross += gross; agg.miss += miss; agg.phantom += ph; agg.voicedGT += v; agg.frames += nF;
    per.push(`${sig.name}: fine ${fine}/${v} oct ${oct} gross ${gross} miss ${miss}`);
  }
  const t = agg.voicedGT;
  console.log(`[${fnName} fmin=${fmin}] AGG over voiced-GT frames: fine ${(100 * agg.fine / t).toFixed(1)}% oct ${(100 * agg.oct / t).toFixed(1)}% gross ${(100 * agg.gross / t).toFixed(1)}% miss ${(100 * agg.miss / t).toFixed(1)}% | phantom(frames) ${agg.phantom}`);
  return per;
}

async function main() {
  await sonare.init();
  for (const [fn, fmin] of [['pitchYin', 65], ['pitchPyin', 65], ['pitchYin', 150], ['pitchPyin', 150]] as const) {
    const per = run(fn, fmin as number);
    if (fn === 'pitchPyin' && fmin === 65) console.log('  ' + per.join('\n  '));
  }
}
main().catch(e => { console.error('FAIL', e); process.exit(1); });
===== END FILE: corpus/z3-repro/lib110/z3_e7b.ts =====

===== FILE: corpus/z3-repro/lib110/package.json | bytes: 97 | nl: no | sha256: d14edf2e58683b32bcad0799664b7058e3cb2bca5cdac998daf6c7aa229aa2a0 =====
{"name":"lib110","version":"1.0.0","private":true,"dependencies":{"@libraz/libsonare":"^1.10.0"}}
===== END FILE: corpus/z3-repro/lib110/package.json =====

===== FILE: corpus/z4-repro/README.txt | bytes: 3554 | nl: yes | sha256: e9f500eba7f3747c12e405802b55b49303c8977899a57352a2aa003e0a0fc280 =====
Z4-REPRO · конкурентный бенч HUB-022: верификация + замеры T1/T2/T3 + пикеры · 13.11.2026
Окружение: Node 24, tsx 4.23 (npx), pitchlab с npm install (vitest 5).
Прогоны: cd pitchlab && npx tsx ../scripts/z4/<script>.ts  (эта папка — архивная копия;
импорты ../../pitchlab рассчитаны на scripts/z4/).

Скрипты:
  z4_e1_snap.ts       T1: nearest-note snap поверх V2 (vocalfor blend, гейт 0.4 st),
                      хопы 512/2048, s = 0/0.3/0.5/1.0 → out_z4_e1_snap.txt
  z4_e2_drift.ts      T2: octave-drift counter (порт vocalfor verbatim, relock 10/26)
                      против median-3 на контролируемых порчах мелодии → out_z4_e2_drift.txt
  z4_e3_confgate.ts   T3: свип гейта conf (HMM-постериор V2) 0.30–0.80 на 12 сигналах
                      (вкл. SNR 10/5/2, шум, фрикативы) → out_z4_e3_confgate.txt
  z4_e4_yintol.ts     пикеры: first-dip-0.15 vs tolerance-0.44 (vocalfor v2) vs
                      B+REF-WIN±300¢ — чистые/SNR-свип/бас-миксы → out_z4_e4_yintol.txt

competitors/ — верификационные копии исходников (скачаны 13.11.2026):
  pitch-detect.js, pitch-smoothing.js        vocalfor (открытые модули)
  pitchtrainer-index/-detector/-period/-constants.js   pitchtrainer (движок = McLeod MPM)
  vocarena-bundle/-pitchtrack/-engine.js     vocarena (YIN CMND 0.15/first-dip — в чанке)
  kodastudio.html                            маркеры частотного домена
  ⚠ ЛИЦЕНЗИИ: файлы — только как доказательство верификации клейм бенча;
  паттерны в продукт не копируются (решение Hub §5).

Выводы: out_z4_*.txt; интерпретация и таблицы — CENTER12-Z4-COMPETITOR-RESPONSE.md
(§1 верификация клейм, §2 замеры, §3 диспозиция T1–T7), решения — DECISIONS.md D-12…D-16.

Оговорки честности:
  - Пороги 0.44/0.48/0.4st — чужие константы, сняты с кода, НЕ калиброваны на живых
    записях (перенос — только через калибровку на MVSEP-корпусе).
  - E1: агрегаты сняты с портом «лач на первом кадре после паузы»; финальный модуль
    display/snap.ts первый кадр пропускает (как vocalfor) — расхождение ≤1 кадра/сегмент.
  - Пойманные и исправленные баги этой сессии (все три — мои, найдены по NaN/таймауту
    и по несходимости с Z3-числами, задокументированы в RESPONSE §5/§6):
      1) gaussOf(rnd) вернул генератор — умножение на функцию дало NaN-сигнал (E3);
      2) makeNoise() внутри посэмплового цикла — O(n²), таймаут 10 мин (E4);
      3) computeCmnd с урезанным tauMin — кумулятив без d(1..tauLo-1) завышал CMND
         в начале окна REF-WIN до ~tau → 99% miss (E4-C; Z3-версия выживала, потому
         что брала argmin без порога).
===== END FILE: corpus/z4-repro/README.txt =====

===== FILE: corpus/z4-repro/z4_e1_snap.ts | bytes: 6744 | nl: yes | sha256: 794f22c18a0398179abc0dbb171323b769da92d6f766743beb0af2cfb79c5d73 =====
/**
 * Z4-E1 (T1) — nearest-note snap: что даёт и что ломает.
 * Паттерн vocalfor (pitch-smoothing.js): target = robust*(1-s) + nearest*s,
 * гейт |robust - display| < 0.4 полутона, snapStrength по умолчанию 0.
 * У нас display-слой = V2 (Viterbi уже сглаживает), snap — опция поверх.
 *
 * Сигналы: vocal-formant-220 (джиттер ±66c, GT честный), vibrato-330 (±50c @6Гц),
 * detune+30c / detune-35c (певец стабильно мимо ноты). Хопы 512 и 2048 (каденция
 * меняет работу гейта 0.4 st на вибрато).
 *
 * Метрики: needleJitter (RMS межкадрового хода стрелки, ¢), locked% (|display-note|<=5¢),
 * truth med/p90 |display-GT| (¢), vibrato depth preserved (%).
 */
import { PitchEngineV2 } from '../../pitchlab/src/detectors/pitch-core-v2';
import { buildSignals } from '../../pitchlab/src/bench/signals';

const SR = 44100;

/** порт blend-логики vocalfor (гейт 0.4 st, blend к ближайшей ноте) */
function snapify(midi: number[], s: number): number[] {
  const out: number[] = new Array(midi.length);
  let display = midi[0] ?? 0;
  for (let k = 0; k < midi.length; k++) {
    const m = midi[k];
    if (m <= 0) { out[k] = 0; display = 0; continue; }
    const jump = Math.abs(m - (display || m));
    const target = jump < 0.4 && s > 0 ? m * (1 - s) + Math.round(m) * s : m;
    display = target;
    out[k] = target;
  }
  return out;
}

interface SnapStats {
  jitterRms: number; locked: number; truthMed: number; truthP90: number; vibDepth?: number;
}

function runV2Midi(samples: Float32Array, hop: number): { midi: number[]; gtMidi: number[] } {
  const F = 2048;
  const eng = new PitchEngineV2({ binCents: 10, lag: 3 });
  const midi: number[] = [];
  const gtMidi: number[] = [];
  for (let k = 0; k * hop + F <= samples.length; k++) {
    const fr = samples.subarray(k * hop, k * hop + F);
    const r = eng.processFrame(fr, SR, hop);
    midi.push(r.voiced ? r.midi : 0);
    const t = (k * hop + F / 2) / SR;
    // GT для этих сигналов — константная нота или вибрато; возьмём честно из сигнала
    gtMidi.push(0); // заполним снаружи
  }
  return { midi, gtMidi };
}

function stats(midi: number[], disp: number[], gt: number[], vibAmp = 0): SnapStats {
  const dCents: number[] = [], tAbs: number[] = [];
  let locked = 0, voiced = 0;
  let prev = 0;
  const jumps: number[] = [];
  for (let k = 0; k < midi.length; k++) {
    if (midi[k] <= 0 || gt[k] <= 0) { prev = 0; continue; }
    voiced++;
    const c = (disp[k] - Math.round(disp[k])) * 100; // ¢ от ближайшей ноты
    if (Math.abs(c) <= 5) locked++;
    if (prev > 0) jumps.push(Math.abs(disp[k] - prev) * 100);
    prev = disp[k];
    tAbs.push(Math.abs(disp[k] - gt[k]) * 100);
    dCents.push(c);
  }
  tAbs.sort((a, b) => a - b);
  const jit = Math.sqrt(jumps.reduce((s, v) => s + v * v, 0) / Math.max(1, jumps.length));
  let vibDepth: number | undefined;
  if (vibAmp > 0) {
    // глубина видимой модуляции: (p95-p5)/2 от центов относительно ноты
    const sorted = [...dCents].sort((a, b) => a - b);
    const p5 = sorted[Math.floor(0.05 * sorted.length)];
    const p95 = sorted[Math.floor(0.95 * sorted.length)];
    vibDepth = (100 * ((p95 - p5) / 2)) / vibAmp;
  }
  return {
    jitterRms: jit,
    locked: voiced ? (100 * locked) / voiced : 0,
    truthMed: tAbs[Math.floor(tAbs.length / 2)] ?? NaN,
    truthP90: tAbs[Math.floor(0.9 * tAbs.length)] ?? NaN,
    vibDepth,
  };
}

// --- сигналы
const BS = buildSignals(SR);
const vocal = BS.find(s => s.name === 'vocal-formant-220')!;
const vibrato = BS.find(s => s.name === 'vibrato-330')!;

function constSignal(f0: number, dur = 2): { x: Float32Array; midi: number } {
  const n = Math.floor(SR * dur);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    let s = 0;
    for (let h = 1; h <= 8; h++) s += (0.5 / h) * Math.sin(2 * Math.PI * f0 * h * t);
    x[i] = 0.3 * s;
  }
  return { x, midi: 69 + 12 * Math.log2(f0 / 440) };
}
const sharp30 = constSignal(220 * Math.pow(2, 30 / 1200)); // +30¢ от A3
const flat35 = constSignal(220 * Math.pow(2, -35 / 1200)); // -35¢ от A3

console.log('=== Z4-E1 (T1): nearest-note snap поверх V2 — vocalfor-паттерн, s = snapStrength ===\n');

for (const hop of [512, 2048]) {
  const frameMs = ((hop / SR) * 1000).toFixed(1);
  console.log(`--- hop ${hop} (${frameMs} мс/кадр) ---`);
  const cases: { name: string; sig: Float32Array; gtMidi: number[]; vibAmp?: number }[] = [
    { name: 'vocal-formant-220 (джиттер ±66¢)', sig: vocal.samples, gtMidi: [] },
    { name: 'vibrato-330 (±50¢ @6Гц)', sig: vibrato.samples, gtMidi: [], vibAmp: 50 },
    { name: 'detune +30¢ (певец стабильно выше)', sig: sharp30.x, gtMidi: [] },
    { name: 'detune -35¢ (певец стабильно ниже)', sig: flat35.x, gtMidi: [] },
  ];
  console.log('сигнал                            s=0        s=0.3      s=0.5      s=1.0');
  for (const c of cases) {
    // GT midi по кадрам
    const F = 2048;
    const NF = Math.floor((c.sig.length - F) / hop) + 1;
    const gt: number[] = [];
    for (let k = 0; k < NF; k++) {
      const t = (k * hop + F / 2) / SR;
      const f = c.name.includes('vibrato') ? (vibrato.gt as (t: number) => number)(t)
        : c.name.includes('vocal-formant') ? (vocal.gt as (t: number) => number)(t)
          : (c.name.includes('+30') ? sharp30.midi : flat35.midi);
      gt.push(c.name.includes('detune') ? f : 69 + 12 * Math.log2(f / 440));
    }
    const { midi } = runV2Midi(c.sig, hop);
    const row: string[] = [];
    for (const s of [0, 0.3, 0.5, 1.0]) {
      const disp = snapify(midi, s);
      const st = stats(midi, disp, gt, c.vibAmp ?? 0);
      const cell = c.vibAmp
        ? `vib${st.vibDepth?.toFixed(0)}% jit${st.jitterRms.toFixed(1)}`
        : `jit${st.jitterRms.toFixed(1)} lk${st.locked.toFixed(0)} e${st.truthMed.toFixed(0)}/${st.truthP90.toFixed(0)}`;
      row.push(cell.padEnd(11));
    }
    console.log(`${c.name.padEnd(34)}${row.join('')}`);
  }
  console.log('');
}

console.log('Легенда: jit = RMS межкадрового хода стрелки (¢); lk = % кадров в ±5¢ от ноты;');
console.log('e = med/p90 |display-GT| (¢); vib = сохранённая глубина вибрато (% от ±50¢).');
console.log('Гейт snap: |midi - display| < 0.4 полутона (порт vocalfor).');
===== END FILE: corpus/z4-repro/z4_e1_snap.ts =====

===== FILE: corpus/z4-repro/out_z4_e1_snap.txt | bytes: 1849 | nl: yes | sha256: 74596dc09914c416bec24a1138e4de17d42a795305d034180963767835800e03 =====
npm warn exec The following package was not found and will be installed: tsx@4.23.15
=== Z4-E1 (T1): nearest-note snap поверх V2 — vocalfor-паттерн, s = snapStrength ===

--- hop 512 (11.6 мс/кадр) ---
сигнал                            s=0        s=0.3      s=0.5      s=1.0
vocal-formant-220 (джиттер ±66¢)  jit10.2 lk17 e19/46jit8.7 lk17 e19/44jit8.9 lk27 e17/40jit11.0 lk98 e20/44
vibrato-330 (±50¢ @6Гц)           vib90% jit14.7vib63% jit10.3vib45% jit7.4vib90% jit27.9
detune +30¢ (певец стабильно выше)jit0.0 lk0 e0/0jit0.0 lk0 e9/9jit0.0 lk0 e15/15jit0.0 lk100 e30/30
detune -35¢ (певец стабильно ниже)jit0.0 lk0 e5/5jit0.0 lk0 e14/14jit0.0 lk0 e20/20jit0.0 lk100 e35/35

--- hop 2048 (46.4 мс/кадр) ---
сигнал                            s=0        s=0.3      s=0.5      s=1.0
vocal-formant-220 (джиттер ±66¢)  jit22.4 lk19 e23/53jit16.9 lk19 e23/53jit11.2 lk26 e23/53jit10.9 lk98 e21/46
vibrato-330 (±50¢ @6Гц)           vib90% jit48.5vib90% jit45.0vib90% jit43.1vib90% jit36.6
detune +30¢ (певец стабильно выше)jit0.0 lk0 e0/0jit0.0 lk0 e9/9jit0.0 lk0 e15/15jit0.0 lk100 e30/30
detune -35¢ (певец стабильно ниже)jit0.0 lk0 e5/5jit0.0 lk0 e14/14jit0.0 lk0 e20/20jit0.0 lk100 e35/35

Легенда: jit = RMS межкадрового хода стрелки (¢); lk = % кадров в ±5¢ от ноты;
e = med/p90 |display-GT| (¢); vib = сохранённая глубина вибрато (% от ±50¢).
Гейт snap: |midi - display| < 0.4 полутона (порт vocalfor).
npm notice
npm notice New major version of npm available! 11.19.1 -> 12.2.2
npm notice Changelog: https://github.com/npm/cli/releases/tag/v12.2.2
npm notice To update run: npm install -g npm@12.2.2
npm notice
===== END FILE: corpus/z4-repro/out_z4_e1_snap.txt =====

===== FILE: corpus/z4-repro/z4_e2_drift.ts | bytes: 7034 | nl: yes | sha256: bf15f834de44640683ebfe4cab6af3fd06cd39e8c2148bb32aba235c9a079beb =====
/**
 * Z4-E2 (T2) — octave-drift counter (vocalfor MicSmoother, октавная ветка) vs альтернативы.
 * vocalfor сам ВЫКЛЮЧИЛ octaveSnap в проде (комментарий в pitch-smoothing.js:
 * «привязка+перезахват на реальных данных сами вносили октавные скачки»).
 *
 * Геометрия (v2, чистая): 8 нот × 25 кадров, 46 мс/кадр, границы нот на кратных 25.
 *   ноты: 55 57 59 60 62 64 [легит. октава ↑] 76 74
 * Порчи:
 *   A: одиночные флипы +12st в кадрах {17, 63, 171} (по одной ноте, вдали от границ);
 *   B: транзиент-лок 8 кадров (90–97) внутри ноты 3 (60);
 *   C: устоявшийся лок 25 кадров (100–124) ровно на ноте 4 (62);
 *   D: легитимный прыжок певца 64→76 в кадре 150 — «исправлять» НЕЛЬЗЯ.
 *
 * Защитники: none / median-3 / vocalfor-порт (octSnap OFF — их прод) /
 * vocalfor-порт (octSnap ON, relock 10) / relock 26.
 * Метрики: octWrong (|disp-CLEAN|≥11st); flipsFixed; B-возврат; C-держание;
 * D-подавление (кадры 150–161, display утащен вниз) и D-принятие (латентность).
 */
console.log('=== Z4-E2 (T2): octave-drift counter — контролируемые порчи мелодии (v2) ===\n');

const FR = 25, FRAME_MS = 46;
const NOTES = [55, 57, 59, 60, 62, 64, 76, 74];
const N = NOTES.length * FR;
const CLEAN: number[] = [];
for (let n = 0; n < NOTES.length; n++) for (let k = 0; k < FR; k++) CLEAN.push(NOTES[n]);

const D_AT = 150;                 // легитимный прыжок 64→76
const A_FLIP = new Set([17, 63, 171]);
const B0 = 90, B1 = 97;           // транзиент 8 кадров
const C0 = 100, C1 = 124;         // устоявшийся 25 кадров (ровно нота 4)

function corrupted(v: string): number[] {
  const x = [...CLEAN];
  if (v.includes('A')) for (const k of A_FLIP) x[k] += 12;
  if (v.includes('B')) for (let k = B0; k <= B1; k++) x[k] += 12;
  if (v.includes('C')) for (let k = C0; k <= C1; k++) x[k] += 12;
  return x; // D — в самой мелодии (нота 6 = 76)
}

function median3(x: number[]): number[] {
  const out = [...x];
  for (let k = 1; k < x.length - 1; k++) {
    out[k] = [x[k - 1], x[k], x[k + 1]].sort((a, b) => a - b)[1];
  }
  return out;
}

/** порт vocalfor MicSmoother.push: ring-3 гибрид-медиана + октавная ветка + confirm + EMA(fast) */
function micSmoother(x: number[], octaveSnap: boolean, relockFrames = 10): number[] {
  let display = 0, lastTime = 0;
  const ring: number[] = [];
  let pendingNote: number | null = null, pendingCount = 0, octaveDriftCount = 0;
  const med = (v: number[]) => {
    const s = [...v].sort((a, b) => a - b);
    const m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  const out: number[] = [];
  for (let k = 0; k < x.length; k++) {
    const rawMidi = x[k], t = k * FRAME_MS;
    if (!(rawMidi > 0)) { out.push(display); continue; }
    const gap = lastTime ? t - lastTime : Infinity;
    if (gap > 260) { ring.length = 0; display = 0; pendingNote = null; pendingCount = 0; }
    lastTime = t;
    let candidate = rawMidi, snappedOctave = false;
    if (octaveSnap && display > 0) {
      const diff = rawMidi - display, absDiff = Math.abs(diff);
      if (absDiff >= 8 && absDiff <= 16) {
        const shifted = rawMidi - Math.sign(diff) * 12;
        if (Math.abs(shifted - display) < absDiff) { candidate = shifted; snappedOctave = true; }
      }
    }
    if (snappedOctave) {
      octaveDriftCount++;
      if (octaveDriftCount >= relockFrames) {
        display = rawMidi; ring.length = 0; ring.push(rawMidi);
        pendingNote = null; pendingCount = 0; octaveDriftCount = 0;
        out.push(display); continue;
      }
    } else octaveDriftCount = 0;
    ring.push(candidate);
    if (ring.length > 3) ring.shift();
    const windowMedian = med(ring);
    const robust = Math.abs(candidate - windowMedian) > 1.1 ? windowMedian : candidate;
    if (display === 0) { display = robust; pendingNote = null; pendingCount = 0; out.push(display); continue; }
    const jump = Math.abs(robust - display);
    if (jump > 1) {
      const sameNote = pendingNote !== null && Math.abs(robust - pendingNote) < 0.7;
      pendingNote = robust; pendingCount = sameNote ? pendingCount + 1 : 1;
      if (pendingCount < 2) { display += (robust - display) * 0.04; out.push(display); continue; }
    } else { pendingNote = null; pendingCount = 0; }
    let alpha: number;
    if (jump > 1.6) alpha = 0.85; else if (jump > 0.7) alpha = 0.7;
    else if (jump > 0.3) alpha = 0.5; else alpha = 0.35;
    display += (robust - display) * alpha;
    out.push(display);
  }
  return out;
}

function evaluate(name: string, raw: number[], disp: number[]) {
  let octWrong = 0;
  for (let k = 0; k < N; k++) if (Math.abs(disp[k] - CLEAN[k]) >= 11) octWrong++;
  let flipsFixed = 0;
  for (const k of A_FLIP) if (Math.abs(disp[k] - CLEAN[k]) <= 1) flipsFixed++;
  let bRec = -1;
  for (let k = B1 + 1; k < B1 + 30; k++) if (Math.abs(disp[k] - CLEAN[k]) <= 1) { bRec = k - B1 - 1; break; }
  let cHeld = 0;
  for (let k = C0; k <= C1; k++) if (Math.abs(disp[k] - CLEAN[k]) <= 1) cHeld++;
  let dSup = 0;
  for (let k = D_AT; k < D_AT + 12; k++) if (76 - disp[k] > 6) dSup++;
  let dAcc = -1;
  for (let k = D_AT; k < N; k++) if (Math.abs(disp[k] - 76) <= 1) { dAcc = k - D_AT; break; }
  console.log(
    `${name.padEnd(33)} octWrong:${String(octWrong).padStart(3)}  A исправл:${flipsFixed}/3  B возврат:${bRec < 0 ? '—' : bRec}к  C держит:${cHeld}/25  D: подавл ${String(dSup).padStart(2)}к / принят ${dAcc < 0 ? '—' : dAcc}к`,
  );
}

const guards: { name: string; fn: (x: number[]) => number[] }[] = [
  { name: 'нет защиты (raw)', fn: x => x },
  { name: 'median-3', fn: median3 },
  { name: 'vocalfor octSnap OFF (их прод)', fn: x => micSmoother(x, false) },
  { name: 'vocalfor octSnap ON relock=10', fn: x => micSmoother(x, true, 10) },
  { name: 'vocalfor octSnap ON relock=26', fn: x => micSmoother(x, true, 26) },
];

for (const [tag, desc] of [
  ['A', 'A: одиночные флипы +12st (кадры 17/63/171)'],
  ['B', 'B: транзиент-лок 8 кадров (90–97, нота 60)'],
  ['C', 'C: устоявшийся лок 25 кадров (100–124, нота 62)'],
  ['D', 'D: только легитимный прыжок 64→76 (кадр 150)'],
  ['ABC', 'A+B+C вместе (без D-акцента)'],
  ['ABCD', 'все порчи сразу'],
] as const) {
  console.log(`--- ${desc} ---`);
  const raw = corrupted(tag);
  for (const g of guards) evaluate(g.name, raw, g.fn(raw));
  console.log('');
}
===== END FILE: corpus/z4-repro/z4_e2_drift.ts =====

===== FILE: corpus/z4-repro/out_z4_e2_drift.txt | bytes: 5220 | nl: yes | sha256: 10d01b83bdd0faeae67ed09f307139f5ef1e705f58fc673afa183769d99332ad =====
=== Z4-E2 (T2): octave-drift counter — контролируемые порчи мелодии (v2) ===

--- A: одиночные флипы +12st (кадры 17/63/171) ---
нет защиты (raw)                  octWrong:  3  A исправл:0/3  B возврат:0к  C держит:25/25  D: подавл  0к / принят 0к
median-3                          octWrong:  0  A исправл:3/3  B возврат:0к  C держит:25/25  D: подавл  0к / принят 0к
vocalfor octSnap OFF (их прод)    octWrong:  2  A исправл:3/3  B возврат:0к  C держит:23/25  D: подавл  2к / принят 3к
vocalfor octSnap ON relock=10     octWrong:  9  A исправл:3/3  B возврат:0к  C держит:23/25  D: подавл  9к / принят 9к
vocalfor octSnap ON relock=26     octWrong: 45  A исправл:2/3  B возврат:0к  C держит:23/25  D: подавл 12к / принят —к

--- B: транзиент-лок 8 кадров (90–97, нота 60) ---
нет защиты (raw)                  octWrong:  8  A исправл:3/3  B возврат:0к  C держит:25/25  D: подавл  0к / принят 0к
median-3                          octWrong:  8  A исправл:3/3  B возврат:0к  C держит:25/25  D: подавл  0к / принят 0к
vocalfor octSnap OFF (их прод)    octWrong:  9  A исправл:3/3  B возврат:2к  C держит:25/25  D: подавл  2к / принят 3к
vocalfor octSnap ON relock=10     octWrong:  9  A исправл:3/3  B возврат:0к  C держит:23/25  D: подавл  9к / принят 9к
vocalfor octSnap ON relock=26     octWrong: 25  A исправл:2/3  B возврат:0к  C держит:23/25  D: подавл 12к / принят —к

--- C: устоявшийся лок 25 кадров (100–124, нота 62) ---
нет защиты (raw)                  octWrong: 25  A исправл:3/3  B возврат:0к  C держит:0/25  D: подавл  0к / принят 0к
median-3                          octWrong: 25  A исправл:3/3  B возврат:0к  C держит:0/25  D: подавл  0к / принят 0к
vocalfor octSnap OFF (их прод)    octWrong: 24  A исправл:3/3  B возврат:0к  C держит:0/25  D: подавл  2к / принят 3к
vocalfor octSnap ON relock=10     octWrong: 32  A исправл:3/3  B возврат:0к  C держит:7/25  D: подавл  9к / принят 9к
vocalfor octSnap ON relock=26     octWrong: 25  A исправл:2/3  B возврат:0к  C держит:23/25  D: подавл 12к / принят —к

--- D: только легитимный прыжок 64→76 (кадр 150) ---
нет защиты (raw)                  octWrong:  0  A исправл:3/3  B возврат:0к  C держит:25/25  D: подавл  0к / принят 0к
median-3                          octWrong:  0  A исправл:3/3  B возврат:0к  C держит:25/25  D: подавл  0к / принят 0к
vocalfor octSnap OFF (их прод)    octWrong:  2  A исправл:3/3  B возврат:0к  C держит:23/25  D: подавл  2к / принят 3к
vocalfor octSnap ON relock=10     octWrong:  9  A исправл:3/3  B возврат:0к  C держит:23/25  D: подавл  9к / принят 9к
vocalfor octSnap ON relock=26     octWrong: 25  A исправл:2/3  B возврат:0к  C держит:23/25  D: подавл 12к / принят —к

--- A+B+C вместе (без D-акцента) ---
нет защиты (raw)                  octWrong: 36  A исправл:0/3  B возврат:0к  C держит:0/25  D: подавл  0к / принят 0к
median-3                          octWrong: 33  A исправл:3/3  B возврат:0к  C держит:0/25  D: подавл  0к / принят 0к
vocalfor octSnap OFF (их прод)    octWrong: 31  A исправл:3/3  B возврат:2к  C держит:2/25  D: подавл  2к / принят 3к
vocalfor octSnap ON relock=10     octWrong: 32  A исправл:3/3  B возврат:0к  C держит:7/25  D: подавл  9к / принят 9к
vocalfor octSnap ON relock=26     octWrong: 45  A исправл:2/3  B возврат:0к  C держит:23/25  D: подавл 12к / принят —к

--- все порчи сразу ---
нет защиты (raw)                  octWrong: 36  A исправл:0/3  B возврат:0к  C держит:0/25  D: подавл  0к / принят 0к
median-3                          octWrong: 33  A исправл:3/3  B возврат:0к  C держит:0/25  D: подавл  0к / принят 0к
vocalfor octSnap OFF (их прод)    octWrong: 31  A исправл:3/3  B возврат:2к  C держит:2/25  D: подавл  2к / принят 3к
vocalfor octSnap ON relock=10     octWrong: 32  A исправл:3/3  B возврат:0к  C держит:7/25  D: подавл  9к / принят 9к
vocalfor octSnap ON relock=26     octWrong: 45  A исправл:2/3  B возврат:0к  C держит:23/25  D: подавл 12к / принят —к

===== END FILE: corpus/z4-repro/out_z4_e2_drift.txt =====

===== FILE: corpus/z4-repro/z4_e3_confgate.ts | bytes: 5938 | nl: yes | sha256: 4e762631677ace640aa7783f6da8b8795ec5f02a87cb5ccb923c845d30235143 =====
/**
 * Z4-E3 (T3) — «порог неуверенности»: свип гейта по conf (HMM-постериор V2).
 * vocalfor: conf < 0.48 → uncertain (гибрид-фолбэк). Наша ось другая:
 * conf = масса voiced-половины HMM после Viterbi-шага. Где на НАШЕЙ шкале
 * «uncertain», и что теряется/приобретается на 0.48 против наших 0.80?
 *
 * Сигналы: чистые (sine-440, vocal-formant, vibrato, lowmale, weak-fund),
 * шум (white, breath, consonants), тихий вокал, SNR-миксы 10/5/2 на vocal-formant.
 * Гейты: 0.30 / 0.48 / 0.60 / 0.80 (принято = voiced && conf >= gate).
 * Метрики: cov% (покрытие GT-voiced), fineOfGt% (принято и |cents|<=50),
 * errAmongAcc% (среди принятых |cents|>50 — «показал и соврал»), phantom на шуме.
 * Хоп 2048 (J8-каденция 46 мс), окно 2048.
 */
import { PitchEngineV2 } from '../../pitchlab/src/detectors/pitch-core-v2';
import { buildSignals } from '../../pitchlab/src/bench/signals';
import { lcg, gaussOf } from '../z3/z3_gen';

const SR = 44100, F = 2048, H = 2048;
const GATES = [0.30, 0.48, 0.60, 0.80];

interface Sig { name: string; x: Float32Array; gtF: number[]; gtV: boolean[]; unvoicedOnly?: boolean }

function framesOf(x: Float32Array) {
  const out: Float32Array[] = [];
  for (let k = 0; k * H + F <= x.length; k++) out.push(x.subarray(k * H, k * H + F));
  return out;
}

function fromBench(name: string): Sig {
  const s = buildSignals(SR).find(b => b.name === name)!;
  const frs = framesOf(s.samples);
  const gtF: number[] = [], gtV: boolean[] = [];
  for (let k = 0; k < frs.length; k++) {
    const t = (k * H + F / 2) / SR;
    const f = s.gt(t);
    gtF.push(f); gtV.push(s.voiced(t));
  }
  return { name, x: s.samples, gtF, gtV };
}

/** vocal-formant + белый гауссов шум при заданном SNR */
function snrMix(snrDb: number): Sig {
  const base = fromBench('vocal-formant-220');
  const rnd = lcg(4242);
  let p = 0;
  for (let i = 0; i < base.x.length; i++) p += base.x[i] * base.x[i];
  const rmsV = Math.sqrt(p / base.x.length);
  const a = rmsV / Math.pow(10, snrDb / 20);
  const gauss = gaussOf(rnd); // (!) gaussOf возвращает ГЕНЕРАТОР — вызывать, не умножать
  const x = new Float32Array(base.x.length);
  for (let i = 0; i < x.length; i++) x[i] = base.x[i] + a * gauss();
  return { name: `vocal-formant SNR${snrDb}`, x, gtF: base.gtF, gtV: base.gtV };
}

const SIGS: Sig[] = [
  fromBench('sine-440'),
  fromBench('vocal-formant-220'),
  fromBench('vibrato-330'),
  fromBench('lowmale-110'),
  fromBench('weak-fund-330'),
  fromBench('quiet-vocal-30dB'),
  snrMix(10), snrMix(5), snrMix(2),
  fromBench('noise-white'),
  fromBench('breath-pink-35dB'),
  fromBench('consonants-220'),
];

console.log('=== Z4-E3 (T3): свип гейта conf (HMM-постериор V2), hop 2048 ===\n');
console.log('сигнал                          cov/err при gate=');
console.log('                                0.30         0.48         0.60         0.80');

for (const sig of SIGS) {
  const eng = new PitchEngineV2({ binCents: 10, lag: 3 });
  const frs = framesOf(sig.x);
  const rows: string[] = [];
  for (const g of GATES) {
    let cov = 0, fine = 0, accErr = 0, acc = 0, phantom = 0;
    let voicedGT = 0, unvoicedGT = 0;
    // сдвиг на lag для честного сравнения с GT (committed кадр отстаёт)
    const results = frs.map(fr => eng.processFrame(fr, SR, H));
    const LAG = 3;
    for (let k = 0; k < frs.length; k++) {
      const kk = Math.min(results.length - 1, k + LAG);
      const r = results[kk];
      const accepted = r.voiced && r.conf >= g;
      if (sig.gtV[k]) {
        voicedGT++;
        if (accepted) {
          acc++; cov++;
          const c = Math.abs(1200 * Math.log2(r.f0 / sig.gtF[k]));
          if (c <= 50) fine++; else accErr++;
        }
      } else {
        unvoicedGT++;
        if (accepted) phantom++;
      }
    }
    const covP = voicedGT ? (100 * cov) / voicedGT : 0;
    const fineP = voicedGT ? (100 * fine) / voicedGT : 0;
    const errA = acc ? (100 * accErr) / acc : 0;
    const phP = unvoicedGT ? (100 * phantom) / unvoicedGT : 0;
    rows.push(`${covP.toFixed(0)}/${fineP.toFixed(0)}${unvoicedGT ? `/ph${phP.toFixed(0)}` : ''}      `.padEnd(13));
  }
  console.log(`${sig.name.padEnd(31)} ${rows.join('')}`);
}

console.log('\nЛегенда: cov/fine[/ph] = покрытие GT-voiced % / из них fine (<=50¢) % / фантомы на GT-unvoiced %.');
console.log('errAmongAcc (врёт среди принятых) — в тексте ответа: медианы по сигналам.');

// отдельный блок: «врёт среди принятых» — ключевая ось для uncertain-стейта
console.log('\n=== errAmongAcc % (|cents|>50 среди принятых) ===');
console.log('сигнал                          0.30    0.48    0.60    0.80');
for (const sig of SIGS) {
  const eng = new PitchEngineV2({ binCents: 10, lag: 3 });
  const frs = framesOf(sig.x);
  const results = frs.map(fr => eng.processFrame(fr, SR, H));
  const LAG = 3;
  const rows: string[] = [];
  for (const g of GATES) {
    let acc = 0, accErr = 0;
    for (let k = 0; k < frs.length; k++) {
      if (!sig.gtV[k]) continue;
      const kk = Math.min(results.length - 1, k + LAG);
      const r = results[kk];
      if (r.voiced && r.conf >= g) {
        acc++;
        const c = Math.abs(1200 * Math.log2(r.f0 / sig.gtF[k]));
        if (c > 50) accErr++;
      }
    }
    const e = acc ? (100 * accErr) / acc : NaN;
    rows.push(`${(Number.isNaN(e) ? '—' : e.toFixed(1)).padStart(6)}  `);
  }
  console.log(`${sig.name.padEnd(31)} ${rows.join('')}`);
}
===== END FILE: corpus/z4-repro/z4_e3_confgate.ts =====

===== FILE: corpus/z4-repro/out_z4_e3_confgate.txt | bytes: 2426 | nl: yes | sha256: ae496ff9631c463ce794383c43634b8ee020f36cca66e141d8d730bee15785fa =====
=== Z4-E3 (T3): свип гейта conf (HMM-постериор V2), hop 2048 ===

сигнал                          cov/err при gate=
                                0.30         0.48         0.60         0.80
sine-440                        100/100      100/100      100/100      100/100      
vocal-formant-220               100/100      100/100      100/100      100/100      
vibrato-330                     100/98       100/98       100/98       100/98       
lowmale-110                     100/100      100/100      100/100      100/100      
weak-fund-330                   100/100      100/100      100/100      100/100      
quiet-vocal-30dB                100/100      100/100      100/100      100/100      
vocal-formant SNR10             100/98       100/98       100/98       100/98       
vocal-formant SNR5              100/98       100/98       100/98       100/98       
vocal-formant SNR2              81/79        100/98       100/98       81/81        
noise-white                     0/0/ph0      0/0/ph0      0/0/ph0      0/0/ph0      
breath-pink-35dB                0/0/ph0      0/0/ph0      0/0/ph0      0/0/ph0      
consonants-220                  42/42/ph0      42/42/ph0      42/42/ph0      39/39/ph0      

Легенда: cov/fine[/ph] = покрытие GT-voiced % / из них fine (<=50¢) % / фантомы на GT-unvoiced %.
errAmongAcc (врёт среди принятых) — в тексте ответа: медианы по сигналам.

=== errAmongAcc % (|cents|>50 среди принятых) ===
сигнал                          0.30    0.48    0.60    0.80
sine-440                           0.0     0.0     0.0     0.0  
vocal-formant-220                  0.0     0.0     0.0     0.0  
vibrato-330                        2.3     2.3     2.3     2.3  
lowmale-110                        0.0     0.0     0.0     0.0  
weak-fund-330                      0.0     0.0     0.0     0.0  
quiet-vocal-30dB                   0.0     0.0     0.0     0.0  
vocal-formant SNR10                2.3     2.3     2.3     2.3  
vocal-formant SNR5                 2.3     2.3     2.3     2.3  
vocal-formant SNR2                 2.9     2.9     3.1     0.0  
noise-white                          —       —       —       —  
breath-pink-35dB                     —       —       —       —  
consonants-220                     0.0     0.0     0.0     0.0  
===== END FILE: corpus/z4-repro/out_z4_e3_confgate.txt =====

===== FILE: corpus/z4-repro/z4_e4_yintol.ts | bytes: 8866 | nl: yes | sha256: 7cc840360cbe63096f3f334187d71a53770bc20f4bf10f13640d5555c785bff3 =====
/**
 * Z4-E4 — философия детектора: строгий порог + минимум защиты vs толерантный
 * порог + слои защиты. Верифицируем паттерн vocalfor (pitch-detect.js, [v2]):
 *   A: first-dip < 0.15, иначе нет питча — прод/vocarena-стиль (наш сток);
 *   B: tolerance-rule: absolute best; порог 0.44; earliest local min <=
 *      abs + 0.15*(1-abs) — vocalfor v2 (их комментарий: first-dip был
 *      «главным источником октавных ошибок»);
 *   C: B + REF-WIN окно ±300¢ по эталону (GT) — наш D-10 на толерантном пикере.
 *
 * Сигналы: чистые (октавные ловушки), высокие ноты (контроль алиасинга — мы
 * не децимируем), SNR-миксы (полосовой шум 70–1200, как Z3 E5 — сопоставимость),
 * бас f4saw/f2saw ×0.4 (z3_gen — сопоставимость с Z3 E4).
 * Метрики: fine/oct/gross/miss %, медиана |cents|. Frame 2048, hop 512, 65–2093 Гц.
 */
import { computeCmnd, parabolicTau } from '../../pitchlab/src/detectors/yin-core';
import { buildSignals } from '../../pitchlab/src/bench/signals';
import { makeVoice, makeBass, makeNoise, FS } from '../z3/z3_gen';

const SR = FS, F = 2048, H = 512;
const FMIN = 65, FMAX = 2093;
const TAU_MIN = Math.max(2, Math.floor(SR / FMAX));
const TAU_MAX = Math.floor(SR / FMIN);

interface Pick { f0: number; depth: number }

/** A: first-dip < 0.15 (прод/vocarena) — нет дипа, нет питча */
function pickFirstDip(cmnd: Float32Array, T: number): Pick | null {
  for (let tau = TAU_MIN; tau < T; tau++) {
    if (cmnd[tau] < 0.15) {
      let t = tau;
      while (t + 1 < T && cmnd[t + 1] < cmnd[t]) t++;
      return { f0: SR / parabolicTau(cmnd, t), depth: cmnd[t] };
    }
  }
  return null;
}

/** B: tolerance-rule vocalfor v2 (abs порог 0.44, 15% допуска, ранний минимум) */
function pickTolerance(cmnd: Float32Array, T: number, tauLo: number): Pick | null {
  let absBest = Infinity, absTau = -1;
  for (let tau = tauLo; tau < T; tau++) if (cmnd[tau] < absBest) { absBest = cmnd[tau]; absTau = tau; }
  if (absTau < 0 || absBest > 0.44) return null;
  const tol = absBest + 0.15 * (1 - absBest);
  for (let tau = tauLo; tau < T - 1; tau++) {
    const isMin = cmnd[tau] <= cmnd[tau - 1] && cmnd[tau] < cmnd[tau + 1];
    if (isMin && cmnd[tau] <= tol) return { f0: SR / parabolicTau(cmnd, tau), depth: cmnd[tau] };
  }
  return { f0: SR / parabolicTau(cmnd, absTau), depth: absBest };
}

function framesOf(x: Float32Array): Float32Array[] {
  const out: Float32Array[] = [];
  for (let k = 0; k * H + F <= x.length; k++) out.push(x.subarray(k * H, k * H + F));
  return out;
}

interface Row { name: string; frames: { fr: Float32Array; gt: number; ref: number }[] }

function fromBench(name: string, extra = ''): Row {
  const s = buildSignals(SR).find(b => b.name === name)!;
  const frames = framesOf(s.samples).map((fr, k) => {
    const t = (k * H + F / 2) / SR;
    const f = s.gt(t);
    return { fr, gt: s.voiced(t) ? f : 0, ref: f };
  });
  return { name: name + extra, frames };
}

function sine(f0: number): Row {
  const n = SR * 2;
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = 0.5 * Math.sin(2 * Math.PI * f0 * (i / SR));
  return {
    name: `sine-${f0}`, frames: framesOf(x).map(fr => ({ fr, gt: f0, ref: f0 })),
  };
}

// SNR-миксы: vocal-formant + полосовой шум (как Z3 E5)
function snrRow(snrDb: number): Row {
  const base = buildSignals(SR).find(b => b.name === 'vocal-formant-220')!;
  const noise = makeNoise(2);
  let p = 0;
  for (let i = 0; i < base.samples.length; i++) p += base.samples[i] * base.samples[i];
  const rmsV = Math.sqrt(p / base.samples.length);
  let pn = 0;
  for (let i = 0; i < noise.length; i++) pn += noise[i] * noise[i];
  const rmsN = Math.sqrt(pn / noise.length);
  const scale = (rmsV / rmsN) / Math.pow(10, snrDb / 20);
  const x = new Float32Array(base.samples.length);
  for (let i = 0; i < x.length; i++) x[i] = base.samples[i] + scale * noise[i];
  return {
    name: `vocal-formant SNR${snrDb} (полоса)`,
    frames: framesOf(x).map((fr, k) => {
      const t = (k * H + F / 2) / SR;
      return { fr, gt: base.gt(t), ref: base.gt(t) };
    }),
  };
}

// бас-миксы (z3_gen, r=0.4): голос 26 нот + бас
function bassRow(kind: string, r = 0.4, snrDb?: number): Row {
  const { x: voice, gtF } = makeVoice(6.5);
  const bass = makeBass(kind, gtF, 6.5);
  let p = 0;
  for (let i = 0; i < voice.length; i++) p += voice[i] * voice[i];
  const rmsV = Math.sqrt(p / voice.length);
  const noise = snrDb !== undefined ? makeNoise(6.5) : null;
  const x = new Float32Array(voice.length);
  for (let i = 0; i < x.length; i++) {
    x[i] = voice[i] + r * bass.x[i];
    if (noise) x[i] += (rmsV / Math.pow(10, snrDb! / 20)) * noise[i];
  }
  return {
    name: `+ бас ${kind} ×${r}${snrDb !== undefined ? ` SNR${snrDb}` : ''}`,
    frames: framesOf(x).map((fr, k) => {
      const gt = gtF[Math.floor(k * H + F / 2)];
      return { fr, gt, ref: gt };
    }),
  };
}

const ROWS: Row[] = [
  fromBench('sine-440'),
  fromBench('saw-110'),
  fromBench('complex-220'),
  fromBench('missing-fund-220'),
  fromBench('weak-fund-330'),
  fromBench('lowmale-110'),
  fromBench('vocal-formant-220'),
  sine(880), sine(1046),
  snrRow(10), snrRow(7), snrRow(5), snrRow(2),
  fromBench('noise-white'),
  bassRow('f4saw', 0.4), bassRow('f2saw', 0.4),
  bassRow('f4saw', 0.4, 10),
];

console.log('=== Z4-E4: first-dip-0.15 (A) vs tolerance-0.44 (B, vocalfor v2) vs B+REF-WIN±300¢ (C) ===');
console.log('frame 2048, hop 512, диапазон 65–2093 Гц; fine/oct/gross/miss %, med |cents|');
console.log('сценарий                          A: first-dip       B: tolerance       C: B+REF-WIN\n');

const K300 = Math.pow(2, 300 / 1200);

for (const row of ROWS) {
  const res: [string, string, string] = ['', '', ''];
  const pickers: ((fr: Float32Array, ref: number) => Pick | null)[] = [
    // CMND всегда с полной нормализацией от tau=1 (иначе кумулятив без d(1..tauLo-1)
    // завышает значения в начале окна — поймано на C, которая валилась в 99% miss)
    (fr) => { const { cmnd } = computeCmnd(fr, TAU_MAX, 1); return pickFirstDip(cmnd, TAU_MAX + 1); },
    (fr) => { const { cmnd } = computeCmnd(fr, TAU_MAX, 1); return pickTolerance(cmnd, TAU_MAX + 1, TAU_MIN); },
    (fr, ref) => {
      const tauLo = Math.max(2, Math.floor(SR / (ref * K300)));
      const tauHi = Math.min(F - 2, Math.ceil(SR / (ref / K300)));
      const { cmnd } = computeCmnd(fr, tauHi, 1);
      return pickTolerance(cmnd, tauHi + 1, tauLo);
    },
  ];
  for (let pi = 0; pi < 3; pi++) {
    let fine = 0, oct = 0, gross = 0, miss = 0, n = 0;
    const cents: number[] = [];
    for (const f of row.frames) {
      if (f.gt <= 0) continue;
      n++;
      const p = pickers[pi](f.fr, f.ref);
      if (!p) { miss++; continue; }
      const c = 1200 * Math.log2(p.f0 / f.gt);
      cents.push(Math.abs(c));
      const a = Math.abs(c);
      if (a <= 50) fine++;
      else {
        const m = ((c % 1200) + 1200) % 1200;
        if (Math.min(m, 1200 - m) <= 50) oct++;
        else gross++;
      }
    }
    cents.sort((a, b) => a - b);
    const med = cents.length ? cents[Math.floor(cents.length / 2)] : NaN;
    const pc = (v: number) => (n ? (100 * v) / n : 0).toFixed(0);
    res[pi] = `${pc(fine)}/${pc(oct)}/${pc(gross)}/${pc(miss)} m${Number.isNaN(med) ? '—' : med.toFixed(0)}`.padEnd(18);
  }
  console.log(`${row.name.padEnd(33)}${res[0]}${res[1]}${res[2]}`);
}

// фантомы на шуме отдельно
console.log('\n--- фантомы (шум без голоса, GT unvoiced) ---');
{
  const s = buildSignals(SR).find(b => b.name === 'noise-white')!;
  const frames = framesOf(s.samples);
  const picks = frames.map(fr => {
    const { cmnd } = computeCmnd(fr, TAU_MAX, 1);
    return { a: pickFirstDip(cmnd, TAU_MAX + 1), b: pickTolerance(cmnd, TAU_MAX + 1, TAU_MIN) };
  });
  const phA = picks.filter(p => p.a).length;
  const phB = picks.filter(p => p.b).length;
  console.log(`noise-white: A (0.15): ${((100 * phA) / frames.length).toFixed(1)}%  B (0.44): ${((100 * phB) / frames.length).toFixed(1)}%`);
  const depths = picks.map(p => p.b?.depth ?? 1).sort((a, b) => a - b);
  console.log(`B: глубина дипа p10 ${depths[Math.floor(0.1 * depths.length)].toFixed(2)} p50 ${depths[Math.floor(0.5 * depths.length)].toFixed(2)} p90 ${depths[Math.floor(0.9 * depths.length)].toFixed(2)}`);
}
===== END FILE: corpus/z4-repro/z4_e4_yintol.ts =====

===== FILE: corpus/z4-repro/out_z4_e4_yintol.txt | bytes: 1982 | nl: yes | sha256: 097d891f05c9af108b7ded457afee046ed80ed2b18e04c320fb2af6624f31dbe =====
=== Z4-E4: first-dip-0.15 (A) vs tolerance-0.44 (B, vocalfor v2) vs B+REF-WIN±300¢ (C) ===
frame 2048, hop 512, диапазон 65–2093 Гц; fine/oct/gross/miss %, med |cents|
сценарий                          A: first-dip       B: tolerance       C: B+REF-WIN

sine-440                         100/0/0/0 m0      100/0/0/0 m0      100/0/0/0 m0      
saw-110                          100/0/0/0 m0      100/0/0/0 m0      100/0/0/0 m0      
complex-220                      100/0/0/0 m0      100/0/0/0 m0      100/0/0/0 m0      
missing-fund-220                 100/0/0/0 m0      100/0/0/0 m0      100/0/0/0 m0      
weak-fund-330                    100/0/0/0 m0      100/0/0/0 m0      100/0/0/0 m0      
lowmale-110                      100/0/0/0 m0      100/0/0/0 m0      100/0/0/0 m0      
vocal-formant-220                100/0/0/0 m8      100/0/0/0 m8      100/0/0/0 m9      
sine-880                         100/0/0/0 m0      100/0/0/0 m0      100/0/0/0 m0      
sine-1046                        100/0/0/0 m0      100/0/0/0 m0      100/0/0/0 m0      
vocal-formant SNR10 (полоса)     99/0/0/1 m8       100/0/0/0 m8      100/0/0/0 m8      
vocal-formant SNR7 (полоса)      27/3/3/67 m11     100/0/0/0 m8      100/0/0/0 m8      
vocal-formant SNR5 (полоса)      0/0/0/100 m—      99/1/0/0 m8       100/0/0/0 m8      
vocal-formant SNR2 (полоса)      0/0/0/100 m—      78/8/2/13 m10     74/0/0/26 m8      
noise-white                      0/0/0/0 m—        0/0/0/0 m—        0/0/0/0 m—        
+ бас f4saw ×0.4                 66/3/23/8 m3      87/0/12/0 m3      100/0/0/0 m2      
+ бас f2saw ×0.4                 0/100/0/0 m1200   10/90/0/0 m1200   100/0/0/0 m2      
+ бас f4saw ×0.4 SNR10           0/61/3/36 m2400   69/12/19/0 m5     100/0/0/0 m3      

--- фантомы (шум без голоса, GT unvoiced) ---
noise-white: A (0.15): 0.0%  B (0.44): 0.0%
B: глубина дипа p10 1.00 p50 1.00 p90 1.00
===== END FILE: corpus/z4-repro/out_z4_e4_yintol.txt =====

