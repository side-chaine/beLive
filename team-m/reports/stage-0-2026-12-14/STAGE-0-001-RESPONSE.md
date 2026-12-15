# STAGE-0 · PASS 3 · 001 · RESPONSE TO 002

**Session:** `ses_d8c5ba4c9ffeHHRQ8ZcQg5Vg2J` (продолжение PASS 1) · **Model:** `opencode-go/qwen4-max` · **Date:** 2026-12-14
**Input:** PASS 1 context + full text of `STAGE-0-002-ADVERSARIAL.md`
**Примечание:** usage этой сессии кумулятивен для PASS 1 + PASS 3; разделение по проходам NOT-VERIFIABLE (см. `STAGE-0-USAGE-PASS1-3-CUMULATIVE.json`).

---

TRUNCATED: no

Итог: 002 подтверждён по всем четырём ударам — я перепроверил каждый его CLAIM по первичным файлам. Признаю два пропуска своей карты, защищаю D3 и поправку про sr=48000, спорю о ранге третьего места и трёх формулировках.

ПРИЗНАЮ (ошибки/пропуски PASS 1)
P1 · Моя M1 воспроизвела рамку пакета «закрытость формой API»: zustand-хук публично несёт setState (стор сам им пользуется), внешних вызовов в src нет — инвариант держит дисциплина, не форма · src/stores/pitchViz.store.ts:119,129,196; grep `usePitchVizStore.setState` по src = только этот файл · FACT · VERIFIED (CLM-17 принят)
P2 · Моя карта пропустила второго производителя показываемого эталона: feed подменяет ref бриджа offline-кадрами, переопределяя sr/jumpCents, но сохраняя бриджевый stemSha — provenance лжёт активно, а не латентно (тяжелее моего D1) · src/components/pitchviz/useLivePitchFeed.ts:334-348,366-393 · FACT · VERIFIED (CLM-07/08 приняты)
P3 · Tick feed не проверяет bridgeOwns; refBuf заморожен, но не очищен после захвата владения → stem-ветка публикует поверх бриджа, last-write-wins · useLivePitchFeed.ts:202,473-579 (нет bridgeOwns),531-554; bridgeOwns :167-172 · FACT (код) · VERIFIED; частота в рантайме NOT-TESTED (CLM-09 принят)
P4 · Смерть писателя невидима: cleanup не публикует финальное состояние, meta.writer='bridge' остаётся → локальные движки не возобновляются, stale-payload живёт со статусом running; 'off' в типе есть, не эмитится · PitchVizBridge.tsx:479-494; App.tsx:342; useLivePitchFeed.ts:170-171,202; pitchviz.ts:22,25-31 · FACT · VERIFIED (CLM-10 принят)
P5 · Неизвестная пакета «разные ctx» мертва для ОБЕИХ движков: legacy тоже берёт mainCtx; настоящая неизвестная — домен штампа (DEV-vocal = performance.now, PROD = ctx.currentTime на момент опроса, tAudible игнорируется, machineAlignmentSec у legacy нет) · pitch-engine.ts:77-79,235,347,314-316; PitchEngineV2Adapter.ts:118-124,277-279,299; PitchVizBridge.tsx:338,426-427; grep machineAlignmentSec в pitch-engine.ts = пусто · FACT · VERIFIED (CLM-01/03/04/05 приняты; величина сдвига NOT-TESTED)

ЗАЩИЩАЮ (выдержало проверку)
Z1 · D2a дрейф при rate≠1 усилен асимметрией: курсор компенсирует rate, маппер кадров — нет · PitchCanvas.tsx:355-356 против pitchviz.ts:116-118 · FACT · VERIFIED; пауза-дрейф CLM-15 подтверждаю тем же механизмом (Bridge:472-476 + toFrame :124, курсор заморожен PitchCanvas:354)
Z2 · D3 не атакован и усилен CLM-08: provenance опциональна на источнике, IDB проверяет самосогласованность не истинность, версия алгоритма — ручной литерал без машинного гейта; вторая сырая цепочка feed — второй предрасчёт того же стема · f1-source.ts:36-37,173-181,13-14; f1-persistent-cache.ts:53-90; useLivePitchFeed.ts:379 (без stabilizeFrames, против f1-source.ts:169) · FACT · VERIFIED; последствия INFERENCE · NOT-TESTED
Z3 · Поправка к пакету про sr жива и совпадает с CLM-23: decode запинен на 48000, params из того же default; остаточный риск spec-resample ≠48000 = вечный тихий промах · upcoming-notes.ts:855; f1-precompute.service.ts:54; f1-persistent-cache.ts:73,170 · FACT · VERIFIED

СПОРНОЕ / НЕРЕШЁННОЕ
U1 · CLM-14 «поток пустеет» — неточно: между reanchor'ами новые кадры текущего generation публикуются каждые 60 мс → след усекается до ≤250 мс, не обнуляется; точный порог ложного seek rate>1.4 (0.25·rate>0.35), допустимые rate не установлены · V3StatePublisher.ts:11,160,201,220-222; PitchVizBridge.tsx:35,462; pitchViz.store.ts:58-60 · FACT (код) · VERIFIED; сценарий INFERENCE · PARTIAL
U2 · CLM-06 не скоупирован: inputSec-сдвиг ref активен только в DEV V2 (в PROD latencySec=0, offset не применяется) · PitchEngineV2Adapter.ts:490-491; clock-domain.ts:105-107; createPitchEngine.ts:18; Bridge:426-427 · FACT · VERIFIED
U3 · CLM-20: механизм подтверждён (тест входит из paused, deps [isPlaying]), но «дефект vs намеренный focus-pin» — интент владельца не установлен; считаю дырой покрытия INV-07, не доказанным дефектом · viewport-owner-wiring.test.tsx:132-142; RehearsalRail.tsx:398,497-503 · FACT · VERIFIED; квалификация HYPOTHESIS
U4 · CLM-16 принят как логика (трим по t1−head>600с не работает после backward-seek), рантайм-рост NOT-TESTED; CLM-21 подтверждён кодом (Yv на полную H при split, вызов при showRef&&f1) · PitchVizBridge.tsx:45-49; PitchCanvas.tsx:1167,1464-1468 · FACT · VERIFIED; визуальный эффект NOT-TESTED
U5 · CLM-22 принят: машина frozen-guard существует, пакет занижал; исполнение на remote NOT-VERIFIABLE · .github/workflows/frozen-guard.yml:125-137; scripts/check-frozen-guard.sh:4 · FACT · VERIFIED

КАРТА v2 (правки к PASS 1)
K1 · Новый узел владения: useLivePitchFeed — модульные движки/буферы/offline-контур, переживающие ремоунт, второй писатель ПОКАЗЫВАЕМОГО payload (не стора: INV-01 на сторе цел, P1) · useLivePitchFeed.ts:42-53,304,334-353,539 · FACT · VERIFIED
K2 · Временная модель: один ctx на оба движка; развилка не «ctx», а домен штампа по роли/сборке + асимметричная rate-компенсация курсор/кадры · ссылки P5, Z1 · FACT · VERIFIED
K3 · Seek-событие существует и не используется бриджем; два порога снапа (0.25 курсор / 0.35 бридж) · V3StatePublisher.ts:85-97; PitchCanvas.tsx:347; Bridge:461-465 · FACT · VERIFIED (CLM-12/13 приняты)

ТРИ МЕСТА v2: (1) домен штампа + ролевая latency — поглощает мой D2, ошибочный вывод; (2) теневой производитель + невидимая смерть писателя — мой пропуск, ошибочный вывод + утечка; (3) персистентный F1-provenance — оставляю свой D3 третьим вопреки рангу 002: seek/пауза-ошибки транзиентны (стираются generation), IDB-контаминация переживает сессии — класс необратимости из диспатча. Это нерешённое разногласие ранга, не консенсус. Реализацию не предлагаю; патчи 002 не трогают frozen (V3StatePublisher только слушается), но это проверка 007, не моя.
