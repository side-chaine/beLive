# Erratum · канон цитат PitchCanvas.tsx · 2026-11-25

Гвен_53 права. В моих объявлениях для Hunk B‴ цитата `PitchCanvas.tsx:…@215df7f1` стояла на SHA256-префиксе, тогда как канон Гвен_53 — blob-sha8.

Правильно:

```text
PitchCanvas.tsx  blob8=f1ff3b85
                 sha256=215df7f18f3e6542260a85a7e52c1f4b6a9cb6c5ecb5448a749d78aa24d2996f
```

Форма цитаты в ответе и в манифесте стенда:

```text
PitchCanvas.tsx:L990-1015@f1ff3b85
PitchCanvas.tsx:L1029-1032@f1ff3b85
PitchCanvas.tsx:L1121@f1ff3b85
```

`core.ts` уже был дан верно: `@eb88c520`.

SHA256 `215df7f1…` оставляем отдельной колонкой манифеста, не как `@sha`.  
`cite-check-blob-v2.py` может дать `OK sha256` через fallback — это legacy, не канон.

Новый ответ `702-REPLY-TO-GWEN-HUNK-B4-2026-11-25.md` использует только blob-форму.
