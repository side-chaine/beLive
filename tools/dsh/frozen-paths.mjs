// tools/dsh/frozen-paths.mjs — ОДИН источник FROZEN-списка для всех агентов beLive.
//
// Зачем файл: на 16.11 список живёт в трёх местах и они РАСХОДЯТСЯ.
//   team-m/tools/team.mjs:52           — 4 пути
//   .codebuddy/hooks/frozen-trace.sh   — 6 путей (и это то, что реально работает хуком)
//   rules/RULES-CORE-v1.0.md §6        — 5 путей + приватные поля `_`
// Здесь — ОБЪЕДИНЕНИЕ (строго безопаснее: лишний запрет можно снять, потерянный — нет).
// Расхождение источников 007 доложил Боссу; файл не «переизбирает» правило, а собирает его.
//
// Потребители: tools/mcp/belive-mcp.mjs · tools/dsh/frozen-guard.mjs · тесты.

/** Каталог-префикс (с «/» на конце) или точный файл. Пути — от корня репо, через «/». */
export const FROZEN_PATHS = Object.freeze([
  'src/audio/engine-v3/',
  'src/audio/core/AudioEngineV2.ts',
  'src/audio/compat/patchV1.ts',
  'src/Rehearsal/bridge/',
  'src/bridges/',
  'src/services/track.orchestrator.ts',
  'vendor/',
]);

/** Нормализация: срезает префикс репо, «./», Windows-бэкслеши, схлопывает «//». */
export function normalizePath(p) {
  let s = String(p ?? '').trim();
  if (!s) return '';
  s = s.replace(/\\/g, '/');
  s = s.replace(/\/{2,}/g, '/');
  if (s.startsWith('./')) s = s.slice(2);
  return s;
}

/**
 * Путь относительно корня репо, если он под ним лежит.
 * Абсолютный путь ВНЕ репо остаётся как есть (и FROZEN-матчер его не заденет).
 */
export function toRepoRelative(p, repoRoot) {
  const s = normalizePath(p);
  if (!repoRoot) return s;
  const root = normalizePath(repoRoot).replace(/\/+$/, '');
  if (s === root) return '';
  if (s.startsWith(root + '/')) return s.slice(root.length + 1);
  return s;
}

/** Возвращает сработавший FROZEN-префикс или null. */
export function frozenHit(relPath) {
  const s = normalizePath(relPath);
  if (!s) return null;
  for (const f of FROZEN_PATHS) {
    if (f.endsWith('/')) {
      const base = f.slice(0, -1);
      if (s === base || s.startsWith(f)) return f;
    } else if (s === f) {
      return f;
    }
  }
  return null;
}

/** Человеческая строка отказа — одна на все харнессы, чтобы агенты читали одно и то же. */
export function frozenReason(relPath, hit, legalPass) {
  return [
    `FROZEN: правка ${relPath} заблокирована (зона ${hit}).`,
    legalPass
      ? `Законный проход открыт: FROZEN_REQUEST=${legalPass}`
      : 'Законный проход — GO Босса: FROZEN_REQUEST=<путь к одобренному запросу>.',
    'Попытка пишется в team-m/decisions.log.',
  ].join(' ');
}
