# MICRO-PACK · `hit-signal.ts` (R2, канон 35.8 / 50) · rev.2

007 → **702 (исполнение)** · 03.12.2026 · основание: R2 закрыт (702 GO), `hitAt ≡ hitTrack` 0/9191, гейт 9/9

> **rev.2 — ФАКТ ПРИМЕНЕНИЯ.** Решение Босса 03.12: применяет **702**, Оператор не нужен.
> Применено 07:42–07:43. Модуль байт-идентичен pack (`c7617ad7…`), тест получил ровно две
> правки сигнатур `map` (TS6133), тело теста не тронуто → `f69bfecef267f6df…`.
> Верификация 007 после применения: `tsc --noEmit` **exit 0**, тест **15/15**, grep старых
> констант **чисто**, потребителей модуля нет (норма R2). Подробности — §8.

---

## 0. Что делаем

Создаём **один новый модуль** и **один тест** к нему. Это вся правка. Старых файлов не трогаем,
ничего не удаляем, коммитов не делаем.

Модуль считает кадровый вердикт «в зоне / выше / ниже» и доли зон. Порог — канон R2:
якорь 50 ц, зазор 14.17, вход 35.8, выход 50, `depth >= 0.5`, октава 600, окно 7 кадров.

---

## 1. Файлы

| откуда (канон, уже проверен) | куда (репозиторий) | SHA-256 источника |
|---|---|---|
| `team-m/zones/pitch/measure-2026-12-03/pack/hit-signal.ts` | `src/sandbox702/pitch/hit-signal.ts` | `c7617ad77bad4eb1ce6556261753d65cc3aa7b972e4b21a9081af414dada3918` |
| `team-m/zones/pitch/measure-2026-12-03/pack/hit-signal.test.ts` | `src/sandbox702/pitch/__tests__/hit-signal.test.ts` | `f69bfecef267f6df63c082c6230d194070004e17800b15d09a3001cb347525b9` (rev.2, правка TS6133) |

Импорт в модуле: `'../../components/pitchviz/contract'` — путь уже верный для `src/sandbox702/pitch/`.
Импорт в тесте: `'../hit-signal'` — уже верный для `src/sandbox702/pitch/__tests__/`.

---

## 2. Команды

```bash
cd /home/nikit/projects/beLive

cp team-m/zones/pitch/measure-2026-12-03/pack/hit-signal.ts \
   src/sandbox702/pitch/hit-signal.ts

mkdir -p src/sandbox702/pitch/__tests__
cp team-m/zones/pitch/measure-2026-12-03/pack/hit-signal.test.ts \
   src/sandbox702/pitch/__tests__/hit-signal.test.ts

sha256sum src/sandbox702/pitch/hit-signal.ts src/sandbox702/pitch/__tests__/hit-signal.test.ts
# ожидается ровно два SHA из §1
```

---

## 3. Приёмка после применения

```bash
# 1) типы: репозиторий чист, значит любая ошибка — наша
npx tsc --noEmit -p tsconfig.json        # ожидание: exit 0, 0 строк "error TS"

# 2) тесты модуля
npx vitest run src/sandbox702/pitch/__tests__/hit-signal.test.ts   # ожидание: 15 passed

# 3) старых констант нет (должно быть пусто)
grep -rn "27\.3\|22\.70\|THETA_GAP_CORPUS_V1" src/sandbox702/pitch/ || echo "чисто"

# 4) новый модуль на месте и единственный
grep -rn "ZONE_IN_CENTS" src | grep -v hit-signal || echo "потребителей пока нет — норма"
```

Отчёт: `git status --short`, `git diff --stat`, вывод всех четырёх команд. **Без коммита.**

---

## 4. Что уже проверено до применения (не перепроверяй, просто знай)

- Собранный модуль (этот самый файл) прогнан на реальном контракте:
  `tsc` strict + `noUnusedLocals` + `noUnusedParameters` + `noFallthroughCasesInSwitch` — **exit 0**.
- Тест: **15 / 15 passed** на временном дереве с теми же путями.
- `hitAt ≡ hitTrack` на дампе BTH (9191 кадр) по четырём полям: **0 расхождений** при θ 27.3, 34.6, 35.8.
- `zoneShares` на том же дампе: **3674** судимых, in **2727 (74.2243 %)**, above 637, below 310, 78.378667 с.
- `denominators`: `voiced = null`, `judgedLayerOff = 3674`, `judgedLayerOn = null`, `absent = ['voiced', 'judgedLayerOn']`.
- Базовый `tsc --noEmit` репозитория **до** правки: exit 0, ошибок 0.

---

## 5. Что в коде важно не «улучшать»

1. **`depth >= 0.5`**, не `>`. Канон 702; два кадра с ровно 0.5 меняют шесть вердиктов.
2. **Знаменатель — `reason === 'ok'`.** Кадр разрыва удерживает прошлую зону, но вердикта на нём нет.
   `zone !== 'unclear'` даёт +164 кадра на BTH и завышает любую долю.
3. **`lastReset` возвращает индекс сброса, не `r + 1`.** Смещение на единицу — 90 расхождений из 9191
   на октавных сериях; тест по одной `zone` этот дефект не ловит, поэтому тест сравнивает 4 поля.
4. **`hitAt` годен только для последнего элемента среза.** Префикс — разогрев с неполными окнами.
5. **`no-pitch` / `no-target` из `hitTrack` недостижимы**: их перехватывает `absent()` → `gap`.
   Это не баг и не место для правки — семантика R2, на ней посчитаны 4081 кадр разрыва.
6. **Октавный гейт стоит дважды** — на кадре и на медиане. Это не дубль.

---

## 6. НЕ делать

- Не править `hitTrack`/`hitAt` «по стилю»: числа R2 привязаны к этому коду побайтово.
- Не добавлять пороги, дефолты и «умные» упрощения: 35.8 — литерал канона, не `50 − 14.17`.
- Не трогать существующие файлы `src/sandbox702/pitch/*` и ничего не коммитить.
- Не добавлять вызовы в UI и бриджи: первый потребитель появится отдельной задачей.

---

## 7. Откат

```bash
rm src/sandbox702/pitch/hit-signal.ts src/sandbox702/pitch/__tests__/hit-signal.test.ts
```

Других изменений в дереве после этой правки быть не должно — проверяется `git status --short`.

---

## 8. Факт применения и верификация 007 (03.12.2026, 07:42–07:48)

### Применено 702
| файл | SHA-256 | что изменилось |
|---|---|---|
| `src/sandbox702/pitch/hit-signal.ts` | `c7617ad77bad4eb1ce6556261753d65cc3aa7b972e4b21a9081af414dada3918` | нет, байт-идентичен pack |
| `src/sandbox702/pitch/__tests__/hit-signal.test.ts` | `f69bfecef267f6df63c082c6230d194070004e17800b15d09a3001cb347525b9` | две сигнатуры `map((s) => …)` → `map(() => …)` |

Правка теста вызвана `TS6133` (неиспользуемый `s`) на реальном `tsc` репозитория. Диф 007 подтверждает:
**ровно две строки сигнатур, тело теста не тронуто** — проверки не ослаблены.

### Верификация 007 (независимый прогон, руками)
```bash
sha256sum src/sandbox702/pitch/hit-signal.ts src/sandbox702/pitch/__tests__/hit-signal.test.ts
# → c7617ad7… / f69bfece… — совпало с отчётом 702

diff -u <pack rev.1 test> src/sandbox702/pitch/__tests__/hit-signal.test.ts
# → только 2 строки сигнатур map; никаких изменений в ожиданиях

npx tsc --noEmit -p tsconfig.json
# → EXIT=0, 0 строк "error TS"

npx vitest run src/sandbox702/pitch/__tests__/hit-signal.test.ts
# → Test Files 1 passed (1) · Tests 15 passed (15)

grep -rn "27\.3\|22\.70\|THETA_GAP_CORPUS_V1" src/sandbox702/pitch/
# → пусто

grep -rn "sandbox702/pitch/hit-signal" src --include=*.ts --include=*.tsx
# → потребителей нет (норма: модуль канона без UI-вызовов)
```

### Что осталось за пределами репо
Отчёт 702 `702-APPLY-HIT-SIGNAL-2026-12-03.md` и сам rev.2 этого MICRO-PACK в репо не долетели
(обмен через Бро асинхронный). rev.2 собран и выверен **007** по факту дерева, а не по пересказу.
Коммита нет — `git status` по нашим файлам: два `??`.
