# 702 · P0-1 вход ОТКЛОНЁН · 24.11.2026

Присланный JSON **не проходит** P0-1. Это живой микрофонный/bridged-тап
на 30 кадров, а не офлайн-контур с озвученного фрагмента. HOLD R43 не снят.

## ЧТО ПРИШЛО

```text
status.ready                 true      — диагностика готова, не вход R43
status.input.decisionVoiced  30        — ЕДИНСТВЕННОе совпавшее условие
status.input.source          "live"    — ОЖИДАЛОСЬ "offline"
status.input.offlineStatus   "loading" — ОЖИДАЛОСЬ "ready"
status.input.offlineFrames   0         — должно быть > 0
offlineStatsDtSec            null      — ОЖИДАЛОСЬ 0.023197
rawHopSec                    0.048     — живой 48 мс, не офлайн 0.023197
```

## ПОЧЕМУ ТАК

По коду `PitchCanvas.tsx:684–719`: `source` становится `offline` только когда
`getA8RawSource()` вернул `status='ready'` и `frames.length > 0`. Иначе
берётся скользящее окно стора — то есть живой/снапшотный фид.
`a8-raw-source.ts:80–98`: офлайн-анализ стартует только если
`getVocalsUrl()` нашёл URL вокального стема в
`window.__belive.trackUrls.vocalsUrl` / `hybridEngine.vocalsUrl` /
`pipeline.vocalsUrl`. В присланном замере этого нет: `offlineFrames=0`,
`offlineStatus=loading`, `rawHopSec=0.048`.

## ЧТО ДЕЛАТЬ

1. В песке `http://localhost:3000/beLive/?s702=1&a8=1&oct=1&octTier=1&solo=vocal&a8octfix=1`
   загрузить **трек с вокальным стемом** (в каталоге — `DUO` / `FULL`;
   обычный mic-режим не подходит), запустить воспроизведение.
2. Дождаться, пока офлайн-контур дойдёт до `ready`. Перед повторным замером
   можно проверить диагностику в консоли:

```js
copy(JSON.stringify({
  source: window.__pvizA8?.raw?.source ?? null,
  offline: window.__pvizA8?.raw?.offline ?? null,
  hasVocalsUrl: !!(
    window.__belive?.trackUrls?.vocalsUrl
    || window.__belive?.hybridEngine?.vocalsUrl
    || window.__belive?.pipeline?.vocalsUrl
  )
}, null, 2))
```

Ожидаемо: `source='offline'`, `offline.status='ready'`, `offline.frames>0`,
`offline.progress=100`, `hasVocalsUrl=true`.

3. Перейти в заведомо озвученный куплет, F5 не делать после готовности,
   повторить P0-1-замер:

```js
copy(JSON.stringify({
  status: __pviz.r43().status(),
  offlineStatsDtSec: __pvizA8.raw.offline?.stats?.dtSec ?? null,
  rawHopSec: __pvizA8.raw?.hopSec ?? null,
  snapshot: __pviz.r43().snapshot()
}, null, 2))
```

Плюс JPEG того же места с полным URL и временем `mm:ss`.

## ГЕЙТ

```text
offlineStatus = 'ready'
source        = 'offline'
decisionVoiced > 0
offlineStatsDtSec = 0.023197
озвученный куплет + JPEG с URL-подписью
```

Пока хоть одно поле не совпало — штамповочный пакет не собирается,
11 SHA не трогаются, NO-GO без изменений.
