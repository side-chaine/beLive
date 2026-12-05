# 702 · R4.3 browser selftest receipt · 2026-11-23

Источник: браузер Никиты, консоль sandbox `http://localhost:3000/beLive/...`, команда:

```js
copy(JSON.stringify(__pviz.r43().selftest(), null, 2))
```

Время: 2026-11-23 20:53 GMT+3. Код не правил на этом шаге — только зафиксировал machine-факт.

## 1. Фактический вывод

```json
{
  "inventNegative": {
    "points": 5,
    "inventedPoints": 5,
    "byVerdict": {
      "ok": 0,
      "no-witness": 2,
      "out-of-cell": 1,
      "out-of-live": 1,
      "hold-out-of-run": 1
    },
    "byProvenance": {
      "offline-midi": 2,
      "live-cents": 1,
      "held-offset": 1,
      "absent": 1
    },
    "disagreeCount": 0
  },
  "tauLock": {
    "tau50": {
      "cents1100": false,
      "cents1300": false,
      "cents2400": true
    },
    "tau100": {
      "cents1100": true,
      "cents1300": true
    }
  },
  "octfix": {
    "L2": {
      "baseEvents": 0,
      "appliedOn": 0,
      "eatenByStabilize": 1
    },
    "L3": {
      "baseEvents": 1,
      "appliedOff": 0,
      "appliedOn": 1
    }
  }
}
```

## 2. Сверка с ожиданием 702

| Гейт | Ожидалось | Получено | Статус |
|---|---|---|---|
| T-INVENT negative | 5 точек, 5 заблокировано | `5/5` | PASS |
| byVerdict | no-witness 2 · out-of-cell 1 · out-of-live 1 · hold-out-of-run 1 | точно | PASS |
| byProvenance | offline 2 · live 1 · held 1 · absent 1 | точно | PASS |
| τ=50 | ±11 false · ±13 false · ±24 true | точно | PASS |
| τ=100 | ±11 true · ±13 true | точно | PASS |
| L=2 | base 0 · applied 0 · eaten 1 | точно | PASS |
| L=3 | base 1 · off 0 · on 1 | точно | PASS |

**Вердикт: 7/7 machine-gates подтверждены в живом браузере.**

## 3. Что это доказывает

- Fail-closed gate работает: дорисовка и подставленные live/held значения не проходят в stroke-буфер.
- Замок Никиты виден числом: `τ=50` отсекает ±11/±13, `τ=100` их впускает.
- Локальный FIX-1 принят: двухкадровый залп честно помечен как съеденный stabilize, а не как пропавший без объяснения.
- `?a8octfix` переключает только `applied`; реестр и счётчики событий не переписываются.

## 4. Оговорка

Это **синтетический self-test**, не реальный трек. T-REAL по BTH/Crawling остаётся прежним:

```text
eligible 0 · folded 0 · doubleCountOk true · rawFoldEligible 0
```

Значит R4.3-ledger остаётся диагностикой, а не repair-слоем.

## 5. Следующий факт для Центра

Нужен `__pviz.r43().status()` из **озвученного** фрагмента:

```text
offlineStatus = ready
source = offline
decisionVoiced > 0
```

После этого собирается Center gate-пакет: browser selftest receipt + status + snapshot + tsc 0 + targeted 18/18.

---

Подпись: 702 · 2026-11-23 · machine receipt.
