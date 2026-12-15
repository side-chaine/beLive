# 04-ENGINE · как эти файлы ложатся на репозиторий

2026-11-19 · от 902. Репозиторий вы получите отдельно; здесь — **что именно из рабочего дерева
в него ещё не попало** и куда эти файлы класть. Пути внутри `04-ENGINE/` повторяют пути репозитория
(`src/...`), так что копирование — прямое наложением.

## Статус в git (снято 2026-11-19)

- ветка `sandbox`, HEAD `619dad2`, относительно `origin/main`: **ahead 23, behind 35** — то есть
  локальные коммиты есть, но **пуш не делали**, и часть работы не закоммичена вовсе;
- в git из `src/sandbox702` отслеживается 44 файла; всё, что ниже помечено «NEW», в git **нет**.

## NEW — ключевые файлы, которых нет в git

| файл в пакете | роль | зачем нужен |
|---|---|---|
| `src/sandbox702/pitch/source-gate.ts` | гейт источника | закрывает фантомный `ref`: «есть высота» при `rms ≤ 0,0024`, `conf = 0` |
| `src/sandbox702/pitch/pitchviz.ts` | **контракт визуала** | типы, `clockMap`, маски M1/M2/M3, швы, `validatePublish` |
| `src/stores/pitchViz.store.ts` | стор публикации | единственная точка записи; `meta` заменяется целиком |
| `src/sandbox702/PitchVizBridge.tsx` | мост | стем → `ref`, микрофон → `voice`; seek → `generation++` |
| `src/sandbox702/pitch/__tests__/source-gate.test.ts` | тесты гейта | 13 проверок, включая два инварианта |
| `src/sandbox702/pitch/__tests__/pitchviz.test.ts` | тесты контракта | часы live/offline, маски, швы, публикация, sha |

## MOD (изменены, но не закоммичены)

`src/App.tsx` (рендер бриджа при `?s702`) · `src/audio/pitch/pitch-engine.ts` ·
`src/audio/pitch/types.ts` · `src/components/PitchTab.tsx` · `src/stores/pitch.store.ts` ·
`src/stores/pitchViz.store.ts` · `src/sandbox702/pitch/{pitchviz,metrics}.ts`

В пакет положены только те MOD-файлы, которые относятся к питчу. Этого достаточно, чтобы поднять
движок и контракт; остальные изменения репозитория к питчу отношения не имеют.

## Как поднять локально

```bash
npm ci                     # или pnpm i — см. package.json репозитория
npx tsc --noEmit           # ожидаем 0 ошибок
TMPDIR=.tmp-v npx vitest run src/sandbox702   # ожидаем 136/136
npx eslint src/sandbox702  # ожидаем 0 ошибок (7 старых предупреждений)
npm run dev                # приложение; страница питча — ?s702=1
```

## Чего в пакете нет

- `node_modules`, сборки, `.env` — поднимаете из репозитория;
- демо-данных Босса (голосовые тейки) — только цифры в `08-LIVE/`;
- `05-DATA/*-contour-902.json` — это **вход** экспортёра (выход детектора), а не payload; он нужен,
  чтобы пересобрать payload байт в байт: `06-TOOLS/contour-export.ts` → `06-TOOLS/pitchviz-export.mjs`.
