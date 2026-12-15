# STEP 007 · upload tab

- **owner_instruction:** «сейчас нажми на вкладку загркзка» (ЗАГРУЗКА)
- **action:** click `ЗАГРУЗКА` (BUTTON, 158×26, видима)
- **selector:** `body > div:nth-of-type(1) > div:nth-of-type(10) > div:nth-of-type(2) > div > div:nth-of-type(2) > div:nth-of-type(3) > div:nth-of-type(1) > button:nth-of-type(2)`
- **state_before:** CATALOG открыт, вкладка МОЯ МУЗЫКА
- **state_after:** вкладка ЗАГРУЗКА открыта.

## Артефакты и SHA-256

| artifact | sha256 |
|---|---|
| screenshots/007-upload-tab.png | `02e037259a89b6eda70c725b3166be93d3a03dcf83c0663115142eb745d58bfd` |
| dom/007-upload-tab.json | `f94612defd900a5f6d9127d3c2a22aec1f1e2d69de6b24792d31813c63db0d18` |
| console/007-upload-tab.log | `70dafa8ae75661c3f747bf8950626f19fb03b2ed9696089920f0553de2074f80` |

## Что видно на вкладке ЗАГРУЗКА (bodyText)

```text
перетащи .zip или трек
① Отправлено ② Очередь MVSEP ③ Разделение на стемы ④ Загрузка и сборка
кинь трек — разделю его на 7 дорожек
VOC Вокал · DRM Ударные · BAS Бас · GTR Гитара · KEY Клавиши · OTH Прочее · INSTRUM Инструментал
…или .zip с готовыми треками
? что будет   ▶ Ручная загрузка
```

- file inputs (11, все hidden): `audio/*` ×5, `.zip` ×2, `.zip,audio/*` ×1, текст/ lyrics-форматы ×2, `.json` ×2.
- console: 0 errors, 3 warnings (`auth refreshSession AbortError`).

## Механика

1. Кинуть трек/zip в зону загрузки (или file input) → стадии ①–④.
2. Стадия ② называется «Очередь MVSEP», ③ «Разделение на стемы» → это внешний stem-сервис; перед upload нужен явный GO OWNER.
3. Альтернатива: `Ручная загрузка` (разобрать позже).
