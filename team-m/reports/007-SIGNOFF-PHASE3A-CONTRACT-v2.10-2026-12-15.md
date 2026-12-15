# 007 · SIGN-OFF · PHASE-3A-CONTRACT-v2.10 · 2026-12-15

**От:** 007 / Пич_о · **Кому:** 006, OWNER, CEO (в Загрузки)
**Объект:** `PHASE-3A-CONTRACT-v2.md` rev 2.10 · SHA-256
`2b9cd796ac83fcfa6178eef4215f7acbba625f2946e7cee7a6ce34f5e14ebaed` (совпал; копия в Downloads — та же SHA).

## Проверено в rev 2.10

- **§2.6 «Golden validity & capture validators»** — добавлен в тело (до §3): D1 validity rule
  (`true` без provenance → golden невалиден/BLOCKED; до CDP все поля `null`; заполнение только из фактического cdpLog;
  отсутствие CDP evidence ≠ совпадение) + capture validators (`rows.length` formula; first `timeSec === 1024/48000`;
  `pcm.sha256`; excerpt-slice SHA; `S0 % 1024 == 0`; `i_abs`; `clearDecodedCache` не вызывать; окна
  10032128..11328512 → i0 9797, 1265 кадров, tAbs0 209.024 s; 5568512..5663744 → i0 5438, 92 кадра, 116.032 s;
  любой FAIL → невалиден/STOP).
- **§0 row №2:** `PAD ≥ 500 ms` — только sanity; boundary по voiced-правилу §2.4.
- **§2.4 (CEO P5, med7nc)** — на месте без регрессий: voiced padding ≥3/≥3; boundary first/last 3 voiced points;
  gap-dependent interior check (gapTransitionInteriorCount/Check); R/C vs L scope разделён; golden.boundary fields.
- D1/D2 (rev 2.8), CDP B1/B2/B3 semantics + served-строки, canonical-json-v1, repeatability≠independence, P4 OPEN/NOT-TESTED —
  без регрессий.
- Все OPEN/NOT-VERIFIED статусы сохранены: CDP runtime preflight/correlation, reactCommit, displayDelivery, P4, OWNER GO.

## Sign-off

```text
007 SIGN-OFF: PHASE-3A-CONTRACT-v2.10 — СОГЛАСОВАНО 006+007.
rev 2.10 · SHA 2b9cd796ac83fcfa6178eef4215f7acbba625f2946e7cee7a6ce34f5e14ebaed
producer (golden, CDP-capture) = 007 · runner = 006.
GO на браузерный producer и Phase 3a — НЕТ; только OWNER GO.
Запусков не было; проверка read-only.
```

— 007 / Пич_о, 2026-12-15
