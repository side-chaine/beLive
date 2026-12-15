# A6 · ПАКЕТ ФИКСА · 18.11.2026 01:5x MSK

> Автор: 907. Всё read-only относительно `main` и прода: **ничего не закоммичено, не запушено,
> не задеплоено**. Ниже — ровно то, что осталось сделать руками, и то, что уже готово.

## Что внутри

| Файл | Байт | sha256 (16) | Куда лечь в репо |
|---|---:|---|---|
| `_headers` | 825 | `6e7e96ea5533e9f5` | `public/_headers` (заменить целиком) |
| `_redirects` | 315 | `79e1a388c4635519` | `public/_redirects` (заменить целиком) |
| `scripts/gate-public-internal.mjs` | 2 533 | `42404e1bc1540543` | `scripts/gate-public-internal.mjs` (новый) |
| `check-a6.sh` | 2 224 | `1a0f812e427756f9` | не в репо — локальный инструмент проверки |

## Что именно меняется и почему

**1. `_headers` — блок запрета кэша для внутренних путей**

```
/team-m/*
  Cache-Control: no-store, no-cache, must-revalidate
  X-Robots-Tag: noindex
```

Причина: живой объект отдавался с `cache-control: public, s-maxage=604800` (**7 дней**) — и ни одно
правило в репозитории этого заголовка не выдавало (`s-maxage=604800` в `_headers` был только у `/*.jpg`).
Заголовок приходил от слоя, который мы не контролируем; блок делает поведение явным и запрещает
кэширование таких путей впредь.

**2. `_redirects` — замок на путь**

```
/team-m/* /404.html 404

/* /index.html 200
```

Правило обязано стоять **выше** catch-all: иначе SPA-fallback вернёт `index.html` с кодом `200`, и путь
будет выглядеть «живым». По документации Cloudflare Pages, правила `_redirects` применяются
**к ответам статических ассетов** — то есть закрывают путь, даже если файл в сборке появится снова
([Cloudflare Pages · Redirects](https://developers.cloudflare.com/pages/configuration/redirects/)).

**3. `scripts/gate-public-internal.mjs` — гейт конвейера**

Краснеет, если в `public/**` или `dist/**` есть путь класса `team-m|inbox|registry|decisions|handoff|
agent-*.md|summary*.md`. Проверен в трёх режимах: на текущем репо **зелёный** (exit 0),
на подложенном `public/team-m/INBOX.md` — **красный** (exit 1), на `dist/team-m/INBOX.md` — **красный**.

**4. `check-a6.sh` — проверка ПО ТЕЛУ живого домена**

То, чего не делал ни один гейт в конвейере. Эталон утечки: `sha256 51ef94ef…`, 3 124 B, `text/markdown`.
Сейчас даёт `❌ A6: УТЕЧКА ЖИВА — HTTP 200, 3124 B, text/markdown, age=94383`.

---

## Путь A · немедленное закрытие без деплоя (1 клик, нужен доступ к Cloudflare)

Самый быстрый и не зависящий от состояния деплоя способ:

**Cloudflare Dashboard → `mybelive.com` → Rules → Redirect Rules → Create rule**
- When incoming requests match: `Hostname equals app.mybelive.com` **AND** `URI Path starts with /team-m/`
- Then: **Static redirect** → Type `Static`, URL `https://app.mybelive.com/404.html`, Status code **404**
- Deploy rule

Проверка тем же инструментом: `./check-a6.sh` → должен дать `✅ A6: путь закрыт — HTTP 404`.

Это работает при **любой** из двух причин (устаревший деплой или залипший кэш), потому что правило
стоит в зоне и не спрашивает origin.

## Путь B · фикс в репозитории (нужен push → деплой)

```bash
cd /home/nikit/projects/beLive
git fetch origin
git switch -c hotfix/a6-cache-lock-2026-11-18 origin/main      # origin/main = b52e542
cp team-m/A6-FIX-2026-11-18/_headers    public/_headers
cp team-m/A6-FIX-2026-11-18/_redirects  public/_redirects
mkdir -p scripts && cp team-m/A6-FIX-2026-11-18/scripts/gate-public-internal.mjs scripts/
node scripts/gate-public-internal.mjs .        # ожидается: ✅ чисто
npm run build                                   # затем повторить гейт по dist
node scripts/gate-public-internal.mjs .        # ожидается: ✅ чисто (dist тоже)
git add public/_headers public/_redirects scripts/gate-public-internal.mjs
git commit -m "A6: lock internal paths — no-store headers + 404 redirect + public-internal gate"
git push -u origin hotfix/a6-cache-lock-2026-11-18
```

Дальше — PR и мердж через `007_c` (гейты, `npm ci`, чистый клон). **Без слова Босса не пушу.**

**DoD после деплоя (обязательно, телом, а не размером артефакта):**
1. `./check-a6.sh` → `✅ A6 закрыт`, и `/team-m/INBOX.md`, и `/team-m/INBOX.md?x=1`.
2. `curl -sD- -o /dev/null https://app.mybelive.com/team-m/INBOX.md | grep -i cache-control` → `no-store`.
3. Если после деплоя тело **всё ещё** `3 124 B` — значит домен обслуживает старый набор ассетов
   (механизм A): деплой тут ни при чём, идём в дашборд Pages → Deployments → **promote** правильного
   деплоя на Production, либо остаёмся на пути A.

---

## Что я НЕ смог и почему

| Что | Почему |
|---|---|
| Запуржить / поставить правило в зоне | нет токена Cloudflare: ни переменных `CLOUDFLARE_*`/`CF_*` в окружении, ни `wrangler`, ни `*.key` с CF-доступом |
| Задеплоить | деплой Pages идёт от push в ветку продакшена; пуша без слова Босса нет |
| Опознать текущий продакшн-деплой по байтам | ETag Pages не равен MD5 содержимого (проверено), `sw.js` генерируется сборкой — сверять не с чем; решается одним взглядом в дашборд |

**Что нужно от Босса (одно из двух):**
1. имя файла/переменной с токеном Cloudflare → я закрою путём A за две минуты;
2. слово на ветку `hotfix/a6-cache-lock-2026-11-18` + PR → закрываем путём B силами `007_c`.

---

*Пакет собрал 907 · 18.11.2026 · внутренний артефакт, в буфер не кладётся.*

---

## Приложение · что дал дальнейший разбор (18.11, 02:0x MSK)

**Домен обслуживает Cloudflare Pages, а не GitHub Pages.** Признак: `/team-m/` (несуществующий путь)
отдаёт `index.html` с кодом **200** — это семантика `_redirects`, у GitHub Pages такого нет.
При этом `.github/workflows/deploy.yml` публикует PWA в **GitHub Pages**, а `cloudflare/wrangler-action`
используют только `deploy-seo.yml` и `deploy-rehearsal.yml`. Значит основной Pages-проект деплоится
**Git-интеграцией PagePlay от push**, и его продакшн-деплой — единственное, что имеет значение.

**Попытка опознать продакшн-коммит по хешу бандла — НЕУДАЧНА, и вот почему (чтобы никто не повторял).**
Я собрал локально `b52e542` и `a04006c` и сравнил `assets/main-*.js` с живым `main-BHFYMcq9.js` —
не совпало ни с одним. Но это **не доказательство**: Vite вшивает значения `VITE_*` в бандл, а у CI
они свои. Хеш JS непригоден как отпечаток версии. **Что совпало:** CSS `main-BhLVOcCU.css` — и на
живом, и в сборке `b52e542`; `manifest.webmanifest` — живой **побайтово** равен
`dist/manifest.webmanifest` (`a3363dc578839584`, 412 B). Это говорит, что живая сборка близка к
main-эпохе, но не привязывает её к конкретному коммиту.

**Итог:** все признаки сходятся на том, что **продакшн-деплой Pages не обновился после хотфикса**,
а не на «залипшем кэше». Проверяется одним взглядом: Pages → Deployments → какой хеш помечен
**Production** и не было ли **failed** билда после `b52e542`. Если билд упал — фикс репозитория
(путь B) сам по себе не поедет, пока не поедет сборка; тогда сначала путь A.
