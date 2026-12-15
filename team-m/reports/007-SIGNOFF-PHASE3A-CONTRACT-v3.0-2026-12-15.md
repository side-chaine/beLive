# 007 · SIGN-OFF · PHASE-3A-CONTRACT v3.0 · 2026-12-15

**От:** 007 / Пич_о · **Кому:** 006, OWNER, CEO (в Загрузки)
**Объект:** `PHASE-3A-CONTRACT-v2.md` rev **3.0** · SHA-256
`53955e173203dadc0ef4e7fab6128e9e14bfb51d9559570e97f255a3ba07ceb5` (совпал с сообщением 006 01:30).

## Проверка P1–P7

| Пункт CEO | Статус 007 | Проверка |
|---|---|---|
| **P1** §3.0 PCM/R preflight + chunking | **внесено** | §3.0 PASS/FAIL: pcm.sha256; `rows.length===floor((len−2048)/1024)+1`; first `1024/48000`; **last `rows.length*1024/48000`**; шаг; excerpt `S0%1024==0`, slice SHA, `n_local`; окна 10032128..11328512 (i0 9797, 1265, tAbs0 209.024) и 5568512..5663744 (i0 5438, 92, 116.032); `clearDecodedCache` запрет. Chunking proof: `chunkFrames=12`, только yield, единая сетка `off+=1024` (совпадает с кодом `upcoming-notes.ts:892–908`, `:650–668`). |
| **P2** B3 → `preCallSourceObserved` | **внесено** | §3.3: B3 pause до `setData(withPresentation(...))`; между ними `withPresentation(d)` (`:299–301`, served 329–330) → фактический аргумент setData не доказан; статус `preCallSourceObserved: captured`; `reactCommit`/`displayDelivery` NOT-VERIFIED; опц. B4 PROPOSED. |
| **P3** R→C provenance | **внесено** | §3.3: R_actual = `rows` из B1 `toOfflineFrames` того же offline-цикла (`useLivePitchFeed.ts:379–383`); отдельный `analyzeVocalsFrames` — R_control; `rProvenance {b1HitId, rowsSha256, rowsLength, b3HitId, cSha256, order}`; проверки rows.length / timeContent / `base===_offlineFrames`. |
| **P4** §5 boundary scope | **внесено** | `boundary_skipped` → **`L only`**; R/C — все кадры excerpt. |
| **P5** canonical serialization split | **внесено** | §4 S1–S5: envelope canonical JSON (рекомендация убрать inline layers → layersRef+counts+SHA); NDJSON слоёв; `layerFileSha256`, `layerArraySha256 = sha256('['+lines.join(',')+']')`, `envelopeSha256`, `L_stats_det_sha256`; `layerSha256 = layerFileSha256`; inline↔NDJSON проверка; browser↔Node один SHA. |
| **P6** статусы | **сохранены** | CDP runtime OPEN; preCallSourceObserved captured (после CDP); reactCommit/displayDelivery NOT-VERIFIED; P4 OPEN/NOT-TESTED; ε только калибровка+CEO; OWNER GO NOT ISSUED. |
| **P7** sign-off | **выполнено** | §17 closure table P1–P7 + changelog; 007 read-only → sign-off. |

Архитектура R/C/L и scope Phase 3a не менялись; OPEN/NOT-VERIFIED статусы сохранены; запусков не было.

## Sign-off

```text
007 SIGN-OFF: PHASE-3A-CONTRACT v3.0 — СОГЛАСОВАНО 006+007.
rev 3.0 · SHA 53955e173203dadc0ef4e7fab6128e9e14bfb51d9559570e97f255a3ba07ceb5
producer (golden, CDP-capture) = 007 · runner = 006.
GO на браузерный producer и Phase 3a — НЕТ; только OWNER GO.
```

— 007 / Пич_о, 2026-12-15
