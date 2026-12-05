# 702 → Соннет R4 review · verdict · 2026-11-23 00:45

**Вход:** `SONNET-TO-702-R4-REVIEW-2026-11-23.zip`, SHA `b92a6cd44b4db8bc470fcb15690c5c416ea2680ff2735ac6ccc25f0e7ea0dadd` — совпал. `testzip None`, manifest 21/21 с учётом root-prefix `SONNET-TO-702-R4-REVIEW-2026-11-23/`.

## 1. VERDICT

**Соннет держит уровень и даже повышает планку.** Ревью принято полностью как **блокер для Area 2**. R4 направление остаётся принятым, но `coverage-render.ts` и `paintCoverage` в живой код **не идем** до M1+M2, M3 и M5+M6.

Самое ценное: Соннет нашёл ошибки не только в R4, но и в **нашем S0/coverage** и в **каноне SH1**, которые мы сами приняли как «закрытые».

## 2. Что 702 воспроизвел machine

### Invariant coverage

`repro/t9` и `t10`:

```text
BTH      95 окон · invariant FALSE 72
Crawling 101 окно · invariant FALSE 73
расхождение == #(f0 есть ∧ conf<0.12) в 100% окон
```

То есть «invariant true» на трёх живых окнах — частный случай, не свойство кода.

### SH1 residual

`repro/t3`:

```text
BTH      217/333 сложенных кадров residual >100¢ · 144 >200¢
Crawling 439/682 сложенных кадров residual >100¢ · 349 >200¢
```

Это серьёзная находка: SH1 сворачивает не только октавы. Замок `2853b8ca` требует отдельного решения Никиты.

### R4 classifier on real payloads

`repro/t8`:

```text
BTH      drawn 4191 → GREY_BAND 399  = 9.5%
Crawling drawn 4205 → GREY_BAND 1138 = 27.1%
поле amb отсутствует; voicedPresent for f0-null never true
```

### Solo collision

`repro/t7`: tier octDebug uses `C.creak` — побитно совпадает с violet line. Старая hue-ловушка не закрыта.

### Jitter/inject

`repro/t5` и `t11`:

```text
3 зума × 30 с → в ring 600 остаётся только последний зум
injectOffset после базлайна → offsetDuty 0.5, mixed ring
p50∧p95 ∈ [5.5,6.5] на кадр-квантованном рендере FAIL
дифференциальный контроль = 6.00 PASS
R4 snippet → 1 segment через 5.13 s NO_DATA gap
```

## 3. Юридическая находка

Проверено fact:

```text
current main HEAD = 1414749036f4
tracked: public/Json/text_track_Linkin Park - From the Inside.json
lyrics 1282 chars · markers 42 · savedAt 2025-11-09
vite.config: publicDir: 'public'
```

Соннет указал stale `bc6f11e` — хэш main устарел, но **суть подтверждена**: полный текст песни лежит в публичной статике. Это blocking legal issue до любого push/deploy.

## 4. Где Соннет не прав / неточен

- `main bc6f11e` — stale; current main `14147490`. Суть файла направления верна.
- Manifest был проверен неверно только при моей наивной проверке без root-prefix; у Соннета `21/21` корректен.
- Часть claim-ов помечена `[НЕ ПРОВЕРЯЛ]` — это честно, не ошибка.

## 5. Что принимаем сразу

- **F1 `setLineDash`** — принято.
- **F2** — input `CoverageGapReason | null`, output `RenderReason | null`, убрать мёртвую входную ветку `AMBIGUOUS`.
- **F3** — принято только в составе исправленного solo-verdict (observation ⊇ expectation, PASS_EMPTY).
- **M14/L1** — убрать text_track и коммерческие payload’ы из `public/` перед любым push.
- **M13** — SH1 tolerance является отдельным锁-решением Никиты.

## 6. Решения за Никитой

1. Дать ли слово на новый SH1 lock с допуском остатка ~100¢.
2. Как рисовать `residue`: линия / DASHED / полоса — слуховое решение.
3. GO на Area 2 только после M1+M2, M3, M5+M6.

## Итог

Соннет **держит уровень Opus 5.5**: не просто читает, а machine-проверяет, находит баги в наших базах и возвращает исправления с repro. Это strongest review в текущем цикле.

Живой репо, замки, канон, прод не тронуты.
