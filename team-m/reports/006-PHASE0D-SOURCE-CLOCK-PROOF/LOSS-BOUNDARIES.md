# LOSS-BOUNDARIES

Четыре источника потерь раздельно. Если счётчика нет → `NOT-VERIFIABLE`.

| level | loss | detection mechanism | counter / sequence evidence | owner | distinguishable | status |
|---|---|---|---|---|---|---|
| source · yin | кадр не произведён/не отправлен (gate, silence, баг) | нет | нет: сообщение без id/index (`yin-processor.js:164-171`) | audio thread | NO | NOT-VERIFIABLE |
| source · pcm | блок не отправлен | по разрыву `blockIndex` | `blockIndex` монотонно растёт (`pcm-capture.processor.js:37`) | audio thread | YES | CONFIRMED (sequence есть) |
| source · analyser | тик таймера потерян | нет | нет: `setInterval` без счётчика (`pitch-engine.ts:183-185`) | main thread | NO | NOT-VERIFIABLE |
| delivery · yin | потеря/переупорядочивание сообщений | нет | нет id | MessagePort | NO | NOT-VERIFIABLE |
| delivery · pcm | потеря блока | разрыв `blockIndex` у получателя | `blockIndex` | MessagePort | YES (если получатель сравнит) | CONFIRMED (механизм есть) |
| collector · PitchEngine | перезапись в ring, потеря listener-событий | нет счётчика; ring фиксированный | capacity 300 (`ring-buffer.ts:13-23`); push без drop-count (`pitch-engine.ts:349-354`) | PitchEngine | PARTIAL (ёмкость известна, потери не считаются) | NOT-VERIFIABLE |
| collector · adapter | потеря исходной идентичности | нет | новый объект кадра (`PitchEngineV2Adapter.ts:293-300,479-486`) | adapter | NO | CONFIRMED as identity loss |
| display-ring | потеря при отрисовке/троттлинге | троттлинг 50 мс | нет счётчика; `pitchTelemetry` троттлит (`pitchTelemetry.ts:34-49` по 005-B) | PitchLine/telemetry | NO | NOT-VERIFIABLE (троптлинг документирован, потери не считаются) |

## Сводка

```text
source:      yin NOT-VERIFIABLE · pcm CONFIRMED (blockIndex) · analyser NOT-VERIFIABLE
delivery:    yin NOT-VERIFIABLE · pcm detectable
collector:   NOT-VERIFIABLE (ring overwrite без счётчика)
display-ring: NOT-VERIFIABLE (throttle by design)
```

## Замечания

- Наличие `blockIndex` — единственная точка, где потери на пути «источник → коллектор» в принципе различимы.
- `PitchRingBuffer` перезаписывает старые сэмплы, но нигде не инкрементит счётчик дропов; заявление «мы потеряли N кадров» сейчас непроверяемо.
- Все `NOT-VERIFIABLE` означают отсутствие доказательств в разрешённом режиме, а не доказанное отсутствие потерь.
