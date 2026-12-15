#!/bin/sh
# install-hooks · разложить версионированные хуки из .codebuddy/hooks/git в .git/hooks.
# Запускать после клона: .git/hooks не версионируется, поэтому источник правды — репозиторий.
set -e
ROOT=$(git rev-parse --show-toplevel)
for h in pre-commit pre-push; do
  cp "$ROOT/.codebuddy/hooks/git/$h" "$ROOT/.git/hooks/$h"
  chmod +x "$ROOT/.git/hooks/$h"
  echo "installed .git/hooks/$h"
done
chmod +x "$ROOT/.codebuddy/hooks/frozen-trace.sh"
echo "ok"
