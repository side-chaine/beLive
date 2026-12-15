#!/usr/bin/env bash
# pregate — прогнать PR Gate на пакете ДО сдачи, на текущем origin/main.
#
# Зачем: автор мерил свою базу, а на origin/main уже появились новые ratchet-гейты
# (verify:typecheck, verify:lint-baseline) — пакет падал на воротах, и каждый такой
# красный стоил круга автор → CEO → ворота.
#
# Что делает:
#   1. git fetch origin, берёт origin/main (не локальную ветку и не базу пакета).
#   2. Проверяет, что база пакета = origin/main. Нет — падает «база X, main Y, rebase».
#   3. Поднимает чистый временный worktree от origin/main и применяет туда пакет.
#   4. Прогоняет ровно набор PR Gate: secrets, deps-manifest, typecheck,
#      lint-baseline, asany, tests, verify:ci, build.
#   5. Проверяет MANIFEST: BASE, маршрут, файлы, «что не проверено».
#   6. Проверяет, что файлы пакета не лезут в FROZEN без FROZEN-REQUEST.
#   7. Печатает по строке на гейт: PASS/FAIL + число. Код возврата = число FAIL.
#
# Запуск:
#   npm run pregate                      # пакет = рабочее дерево (diff от базы + untracked)
#   npm run pregate -- --ref my/branch   # пакет = коммиты базы..ref
#   npm run pregate -- --patch pkg.patch # пакет = готовый патч
#
# Флаги:
#   --base REF        база пакета (по умолчанию merge-base HEAD origin/main)
#   --ref REF         взять пакет из коммитов, а не из рабочего дерева
#   --patch FILE      применить патч-файл
#   --manifest FILE   манифест пакета (по умолчанию ./MANIFEST.md)
#   --skip-manifest   не требовать манифест (прогон самого main)
#   --no-fetch        не делать git fetch (offline / уже свежий origin)
#   --fresh           npm ci в worktree вместо симлинка node_modules
#   --keep            оставить временный worktree и логи
#
# Границы: ничего в CI не меняет, workflow не трогает, в репозиторий не пишет.

set -uo pipefail

ORIGIN_MAIN="origin/main"
BASE_REF=""
PKG_REF=""
PATCH_FILE=""
MANIFEST=""
SKIP_MANIFEST=0
DO_FETCH=1
FRESH_INSTALL=0
KEEP=0

while [ $# -gt 0 ]; do
  case "$1" in
    --base) BASE_REF="${2:-}"; shift 2 ;;
    --ref) PKG_REF="${2:-}"; shift 2 ;;
    --patch) PATCH_FILE="${2:-}"; shift 2 ;;
    --manifest) MANIFEST="${2:-}"; shift 2 ;;
    --skip-manifest) SKIP_MANIFEST=1; shift ;;
    --no-fetch) DO_FETCH=0; shift ;;
    --fresh) FRESH_INSTALL=1; shift ;;
    --keep) KEEP=1; shift ;;
    -h|--help) sed -n '2,40p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "pregate: неизвестный флаг $1" >&2; exit 2 ;;
  esac
done

say() { printf '%s\n' "$*"; }
fail_early() { printf 'FAIL  %-16s %s\n' "$1" "$2"; exit 1; }

ROOT=$(git rev-parse --show-toplevel 2>/dev/null) || { echo "pregate: не git-репозиторий" >&2; exit 2; }
cd "$ROOT" || exit 2

# --- 1. свежий origin/main ---------------------------------------------------
if [ "$DO_FETCH" = 1 ]; then
  git fetch --quiet origin main 2>/dev/null || say "WARN  fetch              не удалось, беру локальный $ORIGIN_MAIN"
fi
MAIN_SHA=$(git rev-parse --verify "$ORIGIN_MAIN" 2>/dev/null) || fail_early "origin/main" "нет ref $ORIGIN_MAIN — сделай git fetch origin"
MAIN_SHORT=$(git rev-parse --short "$MAIN_SHA")

# --- 2. база пакета = origin/main -------------------------------------------
if [ -z "$BASE_REF" ]; then
  BASE_REF=$(git merge-base HEAD "$ORIGIN_MAIN" 2>/dev/null)
fi
BASE_SHA=$(git rev-parse --verify "$BASE_REF" 2>/dev/null) || fail_early "base" "не разрешается база '$BASE_REF'"
BASE_SHORT=$(git rev-parse --short "$BASE_SHA")

if [ "$BASE_SHA" != "$MAIN_SHA" ]; then
  fail_early "base" "база $BASE_SHORT, main $MAIN_SHORT, rebase"
fi
say "PASS  base             $BASE_SHORT = $ORIGIN_MAIN"

# --- 3. пакет и временный worktree -----------------------------------------
TMP=$(mktemp -d "${TMPDIR:-/tmp}/pregate.XXXXXX") || exit 2
WT="$TMP/wt"
mkdir -p "$TMP/logs"

cleanup() {
  if [ "$KEEP" = 0 ]; then
    git worktree remove --force "$WT" >/dev/null 2>&1
    rm -rf "$TMP"
  else
    say "INFO  worktree         $WT (оставлен)"
  fi
}
trap cleanup EXIT INT TERM

git worktree add --quiet --detach "$WT" "$MAIN_SHA" >/dev/null 2>&1 \
  || fail_early "worktree" "не удалось поднять worktree от $MAIN_SHORT"

CHANGED="$TMP/changed.txt"
: > "$CHANGED"

if [ -n "$PATCH_FILE" ]; then
  [ -f "$PATCH_FILE" ] || fail_early "patch" "нет файла $PATCH_FILE"
  git -C "$WT" apply --whitespace=nowarn "$PATCH_FILE" >"$TMP/logs/apply.log" 2>&1 \
    || fail_early "patch" "не применился к $MAIN_SHORT (см. $TMP/logs/apply.log)"
  { git -C "$WT" diff --name-only "$MAIN_SHA"
    git -C "$WT" ls-files --others --exclude-standard; } > "$CHANGED"
elif [ -n "$PKG_REF" ]; then
  git rev-parse --verify "$PKG_REF" >/dev/null 2>&1 || fail_early "ref" "нет ref $PKG_REF"
  git diff --binary "$BASE_SHA" "$PKG_REF" > "$TMP/pkg.patch"
  if [ -s "$TMP/pkg.patch" ]; then
    git -C "$WT" apply --whitespace=nowarn "$TMP/pkg.patch" >"$TMP/logs/apply.log" 2>&1 \
      || fail_early "patch" "diff $BASE_SHORT..$PKG_REF не применился к $MAIN_SHORT"
  fi
  git diff --name-only "$BASE_SHA" "$PKG_REF" > "$CHANGED"
else
  git diff --binary "$BASE_SHA" > "$TMP/pkg.patch"
  if [ -s "$TMP/pkg.patch" ]; then
    git -C "$WT" apply --whitespace=nowarn "$TMP/pkg.patch" >"$TMP/logs/apply.log" 2>&1 \
      || fail_early "patch" "рабочее дерево не применилось к $MAIN_SHORT (rebase?)"
  fi
  git diff --name-only "$BASE_SHA" > "$CHANGED"
  # untracked тоже часть пакета
  git ls-files --others --exclude-standard -z | while IFS= read -r -d '' f; do
    mkdir -p "$WT/$(dirname "$f")" && cp -p "$f" "$WT/$f" 2>/dev/null
  done
  git ls-files --others --exclude-standard >> "$CHANGED"
fi

PKG_COUNT=$(grep -c . "$CHANGED" 2>/dev/null || true)
[ -z "$PKG_COUNT" ] && PKG_COUNT=0
say "PASS  patch            $PKG_COUNT файл(ов) поверх $MAIN_SHORT"

# --- 4. зависимости в worktree ---------------------------------------------
if [ "$FRESH_INSTALL" = 1 ] || grep -qE '^(package\.json|package-lock\.json)$' "$CHANGED"; then
  ( cd "$WT" && npm ci --silent ) >"$TMP/logs/npm-ci.log" 2>&1
  if [ $? -ne 0 ]; then
    say "FAIL  install          npm ci (см. $TMP/logs/npm-ci.log)"
    INSTALL_OK=0
  else
    say "PASS  install          npm ci"
    INSTALL_OK=1
  fi
else
  ln -s "$ROOT/node_modules" "$WT/node_modules" 2>/dev/null
  say "PASS  install          symlink node_modules"
  INSTALL_OK=1
fi

FAILED=0
FAILED_NAMES=()

hint() {
  # число из лога: «652/651», «1102 passed», «1190/1190 warn» — иначе пусто
  grep -oE '[0-9]+/[0-9]+|[0-9]+ (passed|warn|warning|findings?|errors?|file\(s\))' "$1" 2>/dev/null | tail -1
}

run_gate() {
  local name="$1"; shift
  local log="$TMP/logs/$name.log"
  ( cd "$WT" && "$@" ) >"$log" 2>&1
  local rc=$?
  local h; h=$(hint "$log")
  if [ $rc -eq 0 ]; then
    printf 'PASS  %-16s %s\n' "$name" "${h:-ok}"
  else
    printf 'FAIL  %-16s %s\n' "$name" "${h:-exit $rc}"
    FAILED=$((FAILED + 1))
    FAILED_NAMES+=("$name")
  fi
}

has_script() {
  ( cd "$WT" && node -e "const s=require('./package.json').scripts||{};process.exit(s['$1']?0:1)" 2>/dev/null )
}

# --- 5. MANIFEST и FROZEN — дешёвое раньше медленного ------------------------
if [ "$SKIP_MANIFEST" = 0 ]; then
  [ -z "$MANIFEST" ] && MANIFEST="$ROOT/MANIFEST.md"
  if [ ! -f "$MANIFEST" ]; then
    printf 'FAIL  %-16s %s\n' "manifest" "нет $MANIFEST — передай --manifest или --skip-manifest"
    FAILED=$((FAILED + 1)); FAILED_NAMES+=("manifest")
  else
    missing=()
    grep -qiE '^[[:space:]>*|-]*BASE[[:space:]]*[:=]' "$MANIFEST" || missing+=("BASE")
    grep -qiE 'маршрут|route' "$MANIFEST" || missing+=("маршрут")
    grep -qiE 'файл|files' "$MANIFEST" || missing+=("файлы")
    grep -qiE 'не проверено|not verified' "$MANIFEST" || missing+=("что не проверено")
    if [ ${#missing[@]} -eq 0 ]; then
      printf 'PASS  %-16s %s\n' "manifest" "4/4 поля"
    else
      printf 'FAIL  %-16s %s\n' "manifest" "нет: ${missing[*]}"
      FAILED=$((FAILED + 1)); FAILED_NAMES+=("manifest")
    fi
  fi
else
  say "SKIP  manifest         по флагу"
fi

FROZEN_HIT=""
while IFS= read -r f; do
  [ -z "$f" ] && continue
  case "$f" in
    src/audio/engine-v3/*|src/Rehearsal/bridge/*|src/audio/compat/patchV1.ts|src/bridges/*|src/services/track.orchestrator.ts|vendor/*)
      FROZEN_HIT="$FROZEN_HIT $f" ;;
  esac
done < "$CHANGED"

if [ -z "$FROZEN_HIT" ]; then
  printf 'PASS  %-16s %s\n' "frozen" "0 файл(ов)"
else
  REQUESTED=0
  if [ -n "$MANIFEST" ] && [ -f "$MANIFEST" ] && grep -qi "FROZEN-REQUEST" "$MANIFEST"; then
    REQUESTED=1
  fi
  if [ "$REQUESTED" = 1 ]; then
    printf 'PASS  %-16s %s\n' "frozen" "FROZEN-REQUEST есть:$FROZEN_HIT"
  else
    printf 'FAIL  %-16s %s\n' "frozen" "без FROZEN-REQUEST:$FROZEN_HIT"
    FAILED=$((FAILED + 1)); FAILED_NAMES+=("frozen")
  fi
fi

# --- 6. гейты PR Gate (набор берём из package.json самого origin/main) ------
if [ "$INSTALL_OK" = 1 ]; then
  [ -f "$WT/scripts/check-secrets.mjs" ] && run_gate "secrets" node scripts/check-secrets.mjs
  [ -f "$WT/scripts/check-manifest.mjs" ] && run_gate "deps-manifest" node scripts/check-manifest.mjs

  if has_script "verify:typecheck"; then
    run_gate "typecheck" npm run --silent verify:typecheck
  else
    run_gate "typecheck" npx tsc --noEmit
  fi

  has_script "verify:lint-baseline" && run_gate "lint-baseline" npm run --silent verify:lint-baseline
  has_script "verify:asany" && run_gate "asany" npm run --silent verify:asany
  run_gate "tests" npm test -- --run
  run_gate "verify:ci" npm run --silent verify:ci
  run_gate "build" npm run --silent build
else
  say "SKIP  gates            install не прошёл"
  FAILED=$((FAILED + 1))
  FAILED_NAMES+=("install")
fi

# --- итог -------------------------------------------------------------------
say ""
if [ "$FAILED" -eq 0 ]; then
  say "PREGATE OK · $MAIN_SHORT · $PKG_COUNT файл(ов)"
  exit 0
fi
say "PREGATE FAIL · $FAILED · ${FAILED_NAMES[*]}"
exit "$FAILED"
