#!/usr/bin/env bash
# clipboard.sh — БЕЗОПАСНАЯ запись в буфер обмена Windows из WSL (правило Бро).
#
# ПОЧЕМУ ТАК: консольные методы (`clip.exe`, `[Console]::In`) читают stdin
# в CODEPAGE (cp866/cp1251), а не в UTF-8 → кириллица превращается в ИЕРОГЛИФЫ.
# Причём «наивная» сверка через тот же пайп даёт ЛОЖНЫЙ OK (мусор симметричен).
#
# РЕШЕНИЕ: передаём текст как BASE64 (чистый ASCII — кодировки не участвуют),
# внутри PowerShell декодируем UTF-8 → Set-Clipboard. Сверяем тоже по BASE64.
#
# Использование:
#   printf '%s' "текст" | tools/clipboard.sh
#   tools/clipboard.sh < file.txt
# Выход: 0 = в буфере ровно тот текст (OK); 1 = FAIL (буфер не отдавать).

set -u

TXT="$(cat)"
B64="$(printf '%s' "$TXT" | base64 -w0)"

# ВАЖНО: base64 передаём ЧЕРЕЗ ВРЕМЕННЫЙ ФАЙЛ, а не аргументом командной строки —
# у Windows лимит ~32 КБ на команду (иначе большие тексты молча режутся и сверка падает).
B64FILE="$(mktemp ${TMPDIR:-/tmp}/clipboard.XXXXXX.b64)"
printf '%s' "$B64" > "$B64FILE"
WINB64="$(wslpath -w "$B64FILE" 2>/dev/null || echo "$B64FILE")"

# запись: base64(файл) -> UTF-8 строка -> Set-Clipboard
powershell.exe -NoProfile -Command \
  "\$b=[IO.File]::ReadAllText('$WINB64'); \$t=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String(\$b)); Set-Clipboard -Value \$t" \
  >/dev/null 2>&1
rm -f "$B64FILE"
sleep 0.3

# чтение: clipboard -> UTF-8 байты -> base64
RB64="$(powershell.exe -NoProfile -Command \
  "[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes((Get-Clipboard -Raw)))" 2>/dev/null | tr -d '\r\n')"

# нормализация хвостовых переводов строк (Set-Clipboard может добавить \r\n)
norm_b64() {
  printf '%s' "$1" | base64 -d 2>/dev/null | sed -e 's/[[:space:]]*$//' | base64 -w0
}
W="$(norm_b64 "$B64")"
G="$(norm_b64 "$RB64")"

if [ "$W" = "$G" ]; then
  echo "OK: буфер совпал байт-в-байт (base64, UTF-8)"
  exit 0
fi

echo "FAIL: буфер НЕ совпал — НЕ отдавать." >&2
echo "want: $(printf '%s' "$W" | base64 -d 2>/dev/null | head -c 120)" >&2
echo "got : $(printf '%s' "$G" | base64 -d 2>/dev/null | head -c 120)" >&2
exit 1
