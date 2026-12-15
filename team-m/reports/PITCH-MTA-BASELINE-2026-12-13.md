# PITCH · MTA BASELINE SNAPSHOT · 2026-12-13

**Задача:** T0.1 (Roadmap v0.5.6) · **Режим:** READ-ONLY · **Код не менялся.**
**Репо:** `/home/nikit/projects/beLive` · **Ветка:** `pitch-solutions-2026-12-10` · **HEAD:** `d4b3adedc2eda7b45dfa298a3c82829bd17fc483`
**Контракт:** MTA v0.5.4 FINAL, SHA-256 `0b945b2cc58aef1adcb71928e6a9978d4f07733cd88026f8a5e6bc45f2dcb9a7`
**Roadmap:** v0.5.6, SHA-256 `8b35d7510f09e2426153c5ad4ef7e552a2e34aae47da17a62ecb522fae67bad5`

> Каждое число имеет источник: `ARTIFACT+path+SHA` / `REPRODUCIBLE_BY_COMMAND` / `NOT-VERIFIABLE`.
> Ни одно число не названо измеренным без источника (правило CEO).

## 1. Тестовые показатели (живой прогон 13.12)

| показатель | значение | источник |
|---|---|---|
| `r2.test.ts` | **11/11** | REPRODUCIBLE_BY_COMMAND: `npx vitest run src/sandbox702/__tests__/r2.test.ts` |
| `pitch-p1-bench.test.ts` | **10/10** | REPRODUCIBLE_BY_COMMAND: `npx vitest run src/sandbox702/__tests__/pitch-p1-bench.test.ts` |
| `options-key.test.ts` | **8/8** | REPRODUCIBLE_BY_COMMAND: `npx vitest run src/sandbox702/pitchline/__tests__/options-key.test.ts` |
| `f1-persistent-cache.test.ts` | **8/8** | REPRODUCIBLE_BY_COMMAND: `npx vitest run src/sandbox702/pitchline/__tests__/f1-persistent-cache.test.ts` |

**Расхождение с roadmap v0.5.6:** в T0.1 указано `f1-persistent-cache 7/7`, живой прогон даёт **8/8** (в P1-пакет добавлен тест изоляции варианта). Roadmap-строка устарела; baseline = 8/8. Документ v0.5.6 не менялся, пока он на CEO review.

## 2. Контуры X/Y на реальных референсах

| стем | X | Y | источник |
|---|---:|---:|---|
| BTH | 290 нот | 246 нот | ARTIFACT: `team-m/reports/CONTOUR-TRACE-2026-12-11.json`, SHA-256 `cca31e49cd72142859f1508721412881c0c5a4ee07dc20cf96d5eba054ddfd1f` |
| FTI | 265 нот | 242 ноты | тот же артефакт |

Digest16 контуров (из trace): BTH X `94b5203512ca1a2c`, Y `7fbc1364bca2e076`; FTI X `c014b8d94dbbe26a`, Y `ed86e94b6c8d2b04`.

## 3. Аудио-источники

| файл | SHA-256 | источник |
|---|---|---|
| BTH ffmpeg 48k | `adff3dad86274edfe385d28f865f4c1f4416f38aa063644c6b6ca5d2d8db127c` | ARTIFACT: `team-m/reports/TH6-B2B5-DUMP-2026-12-11.json`, SHA-256 `ec51e31ec2d21348a97f46cbb1417672d1223f0201239e257f30a05e5f7bb128` |
| FTI ffmpeg 48k | `8eb1ad9aeea91836b0832fbf70ab2b5e8272a828c494d2530668133598ee6db5` | тот же артефакт |
| BTH browser-decode 48k | `d4173403c88c85f599e6c0529bf0eb2a1fa3b1e62895591ee87db238846c4a84` | тот же артефакт |

## 4. Слепой A/B пакет

ARTIFACT: `team-m/reports/AB-XY-BLIND-2026-12-11.json`, SHA-256 `39a89813a565eecf878ae9f08893b41664b06575f078a821a23a26bc92a186ff` (mapping sealed).

## 5. NOT-VERIFIABLE

| показатель | почему |
|---|---|
| браузерный дамп 260/246/16/89/23, cov 0.612 | нет дампа и `sourceAudioSha256`; автор и параметры не установлены |
| prod-bundle variant behavior | `PARTIAL`: минифицированный bundle не импортируем, трек не загружен |
| полный UI playback/render | трек не загружался в этом цикле |
| Dock и внешние потребители store | вне репо |

## 6. Одна строка

**Baseline зафиксирован с источниками: тесты 11/11, 10/10, 8/8, 8/8 (f1-persistent-cache живой 8/8 против устаревшего 7/7 в roadmap), контуры BTH 290/246 и FTI 265/242 из trace `cca31e49…`, SHA стемов из дампа `ec51e31e…`; браузерный 260-дамп остаётся NOT-VERIFIABLE.**

— 007 / Пич_о, 2026-12-13
