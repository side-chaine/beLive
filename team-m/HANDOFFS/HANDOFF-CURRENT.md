# HANDOFF-CURRENT · _h-снимок · 2026-12-11 · 007 / Пич_о

> Снимок: `93abfd9` (ветка `pitch-solutions-2026-12-10`) · предыдущий `f8f33c3` (05.12).
> `team-m/` в `.gitignore`, но этот файл tracked. Непроверенное = «не установлено».

## 1. РОЛЬ
**007 / Пич_о** (opencode, WSL/Linux, repo `/home/nikit/projects/beLive`). Разведка, замеры, упаковка контекста, независимая ревизия, координация. Не архитектор, не пишу прод-код, не коммичу/не пушу без GO. Исполнение кода — субагент `operator`; скауты `explore`/`arch-scout`/`sync-scout`.

## 2. КУРС (слово Никиты)
- Цель: красивый точный сигнал Pitch + доказательный музыкальный интерфейс.
- Последние указания: «сохраняем имена участников 01/02/03»; «продолжай цепочку»; «может, тебя обновить?»; ветка `pitch-solutions-2026-12-10` для всех код-правок.
- «Ничего в `src/` без GO; прод/FROZEN не трогать; NOT-VERIFIABLE ≠ PASS».

## 3. СОСТОЯНИЕ (11.12)
- HEAD `93abfd9`, ветка `pitch-solutions-2026-12-10`. Рабочее дерево грязное.
- Коммиты дня: `751f1d8` P0 `[2,3]` · `0379d14` R2-харнесс · `10fff7f` фикстура R2CAND + T11 · `70345a6` высотно-осознанная coverage · `49c10f6` A/B harmonic на стеме · `046bbad` T11 возврат + документация · `93abfd9` `F1_ALGORITHM_VERSION → f1-v2-2026-12-10`.
- Не закоммичено: `P1_STEM` (MP-42) и `RATIOS` (MP-46) в `pitch-p1-bench.test.ts`.
- `/tmp/opencode` ОЧИЩЕН (проверено `ls`: папки `702-handoff-1209` нет). Все цепочные MD из /tmp утрачены; долговечные копии — `Downloads` и этот снимок.

## 4. АРХИТЕКТУРА (04)
- Слои детектора: `src/sandbox702/pitch/*` (YIN/CMND, пикер, октавные слои), `src/sandbox702/upcoming-notes.ts` (пикер + стабилизация), `src/sandbox702/pitchline/*` (контур, F1-source, R2-харнесс), `src/components/pitchviz/*` (рендер), `src/audio/pitch/*` (yin-detect, yin-processor worklet, octave-shift).
- Прод-микрофон = `yin-processor.js`; `yin-detect.ts` = эталон ref; V2-адаптер только DEV.
- `src/audio/engine-v3/` FROZEN (read-only).

## 5. ЧТО ПОСТРОЕНО
- R2-харнесс `pitchline/r2.ts`: parseProbe → coveragePerRefNote (высотно-осознанная) → r2Table → joinRuns; baseline `r2-baseline-751f1d8.json`.
- Стенд `pitch-p1-bench.test.ts`: полный 2³, YATES, D-класс, стем-ценз, AB-HARM, RATIOS.
- Гармоническая октавная проверка в дефолте (`preferHarmonicOctave ?? true`).
- P0-гвардия спуска `fundamental` `[2,3]`.

## 6. ПРАВИЛА
- R2 заморожен: `hit-signal.ts:64,67,70,229-233`; `card-params.ts:4`; `config.ts:11-30` (35.8/50, окно 7, confirm 2, depthMax 0.5, octaveCents 600).
- Новый октавный механизм = MICRO-PACK + повторный R2-прогон.
- Имена участников только 01/02/03; наш движок 04.
- Код пишет `operator`, 007 верифицирует diff + `tsc` + тесты.
- `/tmp` не хранилище: артефакты класть в `Downloads`/`team-m`.

## 7. РЕЕСТРЫ
- `team-m/REGISTRY.md`, `team-m/ROADMAP*.json`, `team-m/zones/pitch/ROADMAP-FUTURE-PITCH-2026-12-10.md`.
- Пакеты и отчёты: `C:\Users\nikit\Downloads\MICRO-PACK-*.md`, `007-TO-702_1-*.md`, `702-*.md`.
- Ветка `pitch-solutions-2026-12-10` = SSOT для кода Pitch.

## 8. ЛЮДИ / ВНЕШНИЕ
- OWNER: Никита.
- 702_1 — внешний архитектор (через OWNER).
- Детект — внешний аналитик (через OWNER).
- Цепочка 001–009: работает на свободной модели нестабильно (`Model unavailable`), лимит Go недельный.

## 9. ОТКРЫТО
- 009 по Θ-плану: `CACHE-KEY` да · `WITNESS-CORE` (parity) да · `R2-REBASE` да · Θ1 закрывать по стему (BTH/FTI PCM в репо нет) · Θ6 без +5 % · «прорыва пока нет».
- Главный дефект 04: ГРАНИЦЫ НОТ (44 % воспроизведения; 166/374 ref внутри одной нашей); октавы 18/374 = 4.8 %.
- `optsKey` не содержит `preferHarmonicOctave` → A/B может читать кэш.
- RATIOS на BTH/FTI не снят (`P1_STEM` есть, `P1_START` нет).
- D1: 2000 Гц → 987.77 (midi 83, depth 0). Направление фикса τ/2.
- Цель реплея не 265, а current optionsKey+version: дефолт 260 нот / 246 match · 16 octave · 89 other · 23 absent / coverage 0.612.
- BTH/FTI vocals MP3 доступны: `C:\Users\nikit\OneDrive\Документы\Linkin Park\...`; WAV-конверсии в /tmp УТРАЧЕНЫ.
- 9 MIDI от 02: `C:\Users\nikit\Desktop\Референсы` (BTH MIDI 388 нот; probe 374 = MIDI − 14 нот, 1 мс).

## 10. ДЕНЬГИ
- Недельный лимит OpenCode Go; свободные модели; «Extra Usage» на усмотрение OWNER. Расходов 007 не делал.

## 11. СЛЕДУЮЩИЙ ШАГ
1. Закоммитить MP-42/MP-46.
2. `CACHE-KEY`: `preferHarmonicOctave` в `optsKey` + тест промаха кэша.
3. `WITNESS-CORE` parity + `R2-REBASE` с ассертами `covMean`/`covMin`.
4. Θ6-свип и Θ1 A/B на реальном BTH-стеме (переконвертировать MP3 → WAV 48k).
5. Θ4: RATIOS на BTH/FTI, r1 главный.
6. Θ12: voiced-флипы на полном BTH/FTI.

## 12. САМОПРОВЕРКА
- HEAD `93abfd9` прочитан живьём.
- /tmp loss проверен `ls` (папки нет).
- Числа R2 243/18/88/25 (старый контур) и 246/16/89/23 (текущий) получены прогонами.
- 28 тест-файлов = pitchline 17 + pitchviz 11; ранее 27 из-за пропущенного `rehearsal-rail-f1-lifecycle.test.tsx`.
- Автор и параметры R2CAND-дампа не установлены; `dirty/commitSha` в браузере недостижимы.
- Не установлено: причина нижних октавных скачков; доступность свободной модели.
