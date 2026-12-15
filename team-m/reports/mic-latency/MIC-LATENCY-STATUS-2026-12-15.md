# MIC-LATENCY · СТАТУС: RESEARCH / PARTIAL · 2026-12-15

**Решение OWNER (дословно, 2026-12-15 ~14:40 MSK):**
> «ну как ушла, все равно где-то 20мс есть! ставим эту разработку в статус исследования! потому что я уверен что
> в будущем или уже скоро мы приблизимся к 0мс!»

**Статус задачи №1 (задержка микрофона): RESEARCH / PARTIAL.** Не «готово», не закрыта.
- Сделано (код, 3 файла monitor, OWNER OVERRIDE): A+B (MICRO-PACK-01) + `'default'` alias fix (MICRO-PACK-02) —
  `DeviceManager.ts` `a13e097d…`, `MonitorRouter.ts` `b7cb68db…`, `MonitorAwaken.test.ts` `341df8de…`;
  tsc 0, `MonitorAwaken` 13/13 PASS; DIRTY 458; 11 модулей Phase 3a не тронуты.
- Подтверждено OWNER: исходная ~100 мс задержка ушла; осталось **~20 мс** (субъективно; точный readout после #2 —
  запрошен у OWNER: ожидание `{localTap:1, micDelay:0, monitorEl:false, monitorLive:false}`, если ещё `monitorEl:true` —
  #2 не подхвачен/hard reload нужен).
- Что это значит: G14 (`outputLatency` +52 мс) и буфер `<audio>` (если A применён) убраны; остаток ~20 мс —
  предположительно: вход ADC/драйвер + `baseLatency` контекста (~10 мс) + `outputLatency` (оценка Chrome) + ОС/наушники;
  точный бюджет не измерен — это следующая фаза исследования.

## Следующая фаза (research; без правок кода до MICRO-PACK/GO)
1. **Замерить остаток по звеньям**: `baseLatency`, `outputLatency`, фактический `localTap/monitorEl`, input (getUserMedia),
   сравнение проводные/BT, dev/prod; проверить, применён ли A (`monitorEl:false`).
2. **Кандидаты к «→0»**: `latencyHint` (interactive vs numeric), sampleRate/размер буфера WebAudio, путь mic→destination
   (MediaStreamSource vs AudioWorklet/MediaStreamTrackProcessor), `AudioContext.setSinkId`/sink, Chrome-флаги/платформа,
   отказ от лишних узлов/контекстов; оценить физический floor (ADC+DAC) — «0 мс» как цель приближения, не обещание.
3. **Критерий**: измеримое снижение остатка и отсутствие регрессий (репетиция с треком, BT, echo/feedback).
4. Ничего не запускаем без OWNER GO; 006 — расследование/протокол, 007 — verify, оператор — по MICRO-PACK.

— записано 007 / Пич_о, 2026-12-15

## Дополнение 14:4x — после MICRO-PACK-02 (default alias) + reload
- OWNER: «ооо вот сейчас лучше!» — подтверждает улучшение после применения `'default'`-алиаса (A: local path без `<audio>`).
- Статус остаётся **RESEARCH / PARTIAL** (OWNER: «всё равно где-то 20 мс есть… ставим в статус исследования»); цель — приближаться к 0 мс.
- Запрошен readout после reload для фиксации факта: ожидание `{localTap:1, micDelay:0, monitorEl:false, monitorLive:false}`.
- OWNER (после hard reload, ~14:36 MSK): «а вот сейчас после перезагрузки и как будто бы и 20мс не ощущается!» —
  до reload, вероятно, работал старый модуль/элемент; после reload A+B+#2 применены. Факт: Hall-мониторинг OWNER — задержка не ощущается.
  Остаётся: readout (localTap:1, micDelay:0, monitorEl:false) + проверка репетиции с треком (голос/Reference синхронно); статус = RESEARCH/PARTIAL (цель → 0 мс).

## 14:45 · ЗАКРЫТО (OWNER ACCEPT)
- OWNER: «1 и 2 все сделано! работает! закрывайте! красавчики!» — readout + репетиция с треком подтверждены после hard reload.
- Итог: `MIC-LATENCY-FINAL-REPORT-2026-12-15.md`; задача закрыта. RESEARCH-цель «→0 мс» — отдельная будущая инициатива.

## 14:55 · ПРОД-ПУШ (OWNER temporary GO)
- OWNER: «может сразу фикс закинем в ПРОД? ... Пушить теперь ты так-же можешь!» → ветка `fix/mic-latency-prod-2026-12-15` от `origin/main` (`a1072dc`), только 3 файла monitor (+ tests), commit `9615050`, tsc 0 / MonitorAwaken 13/13; ветка запушена в origin.
- Ждёт: PR → merge в main (protected; мерж у OWNER/UI) → deploy.yml (GitHub Pages) → проверка app.mybelive.com. Канон-дерево не тронуто (HEAD e0476d6, DIRTY 458).
