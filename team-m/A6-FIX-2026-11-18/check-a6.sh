#!/usr/bin/env bash
# A6 · проверка ПО ТЕЛУ живого домена (то, чего не делал ни один гейт в конвейере).
# Использование: ./check-a6.sh [host]        по умолчанию app.mybelive.com
# Выход: 0 — путь закрыт, 1 — утечка жива, 2 — не удалось замерить.
set -u
HOST="${1:-app.mybelive.com}"
URL="https://$HOST/team-m/INBOX.md"
FAIL=0

probe() { # $1 = url
  curl -s -m 12 --noproxy '*' -o /tmp/a6.body -D /tmp/a6.hdr -w '%{http_code}' "$1" 2>/dev/null || echo 000
}

code=$(probe "$URL")
ctype=$(grep -i '^content-type' /tmp/a6.hdr 2>/dev/null | tr -d '\r' | cut -d' ' -f2 | cut -d';' -f1)
bytes=$(wc -c </tmp/a6.body 2>/dev/null || echo 0)
sha=$(sha256sum /tmp/a6.body 2>/dev/null | cut -c1-16)
age=$(grep -i '^age:' /tmp/a6.hdr 2>/dev/null | tr -d '\r' | cut -d' ' -f2)

# Etalon утечки: sha256 51ef94ef…, 3124 B, text/markdown
if [ "$code" = "404" ] || [ "$code" = "410" ] || [ "$code" = "403" ]; then
  echo "✅ A6: путь закрыт — HTTP $code"
elif [ "$ctype" = "text/markdown" ] || [ "$bytes" = "3124" ] || [ "$sha" = "51ef94efcf07dad0" ]; then
  echo "❌ A6: УТЕЧКА ЖИВА — HTTP $code, $bytes B, $ctype, sha256 $sha, age=${age:-—}"
  FAIL=1
else
  echo "⚠️  A6: путь отвечает, но не утечкой — HTTP $code, $bytes B, $ctype, sha256 $sha"
  echo "    (это может быть заглушка шага 1 — проверьте содержимое: head -3 /tmp/a6.body)"
  FAIL=1
fi

# Второй контур: путь с query не должен отдавать markdown
code2=$(probe "$URL?probe=a6")
ctype2=$(grep -i '^content-type' /tmp/a6.hdr 2>/dev/null | tr -d '\r' | cut -d' ' -f2 | cut -d';' -f1)
if [ "$ctype2" = "text/markdown" ]; then
  echo "❌ A6: путь с query отдаёт markdown (HTTP $code2) — закрывать надо _redirects, а не только файл"
  FAIL=1
else
  echo "✅ A6: путь с query не отдаёт markdown (HTTP $code2, $ctype2)"
fi

echo "---"
[ "$FAIL" = "0" ] && { echo "ИТОГ: A6 закрыт"; exit 0; } || { echo "ИТОГ: A6 НЕ закрыт"; exit 1; }
