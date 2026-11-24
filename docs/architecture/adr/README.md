# Architecture Decision Records — индекс

16 ADR перенесены из `docs/modernization/` в ходе чистки доков 21.11.2026 («только архитектура»).

## Состав

| ADR | Тема |
|-----|------|
| ADR-0001 | Legacy isolation: project references |
| ADR-0002 | Worklet realm extraction |
| ADR-0003 | Typed global contracts |
| ADR-0004 | V2 legacy removal sequence |
| ADR-0005 | Toolchain upgrade path |
| ADR-0006 | State architecture |
| ADR-0007 | Observability and console policy |
| ADR-0008 | CSP and security baseline |
| ADR-0009 | Testing strategy |
| ADR-0010 | Dev environment and node modules integrity |
| ADR-0011 | Git and doc visibility policy |
| ADR-0012 | Dependency manifest policy |
| ADR-0013 | CI gate architecture |
| ADR-0014 | Monorepo layout |
| ADR-0015 | Frozen zone policy |
| ADR-0016 | W2 entry criterion and deadlock |

## О висячих ссылках

Внутри ADR сохранились исторические ссылки на `./01-BASELINE.md`, `./00-ROADMAP.md`, `./SRI-PATCH.md`, `./findings/FINDING-001-…`, а также на `team-m/REGISTRY.md` и `governance/TEAM-007-ENGINEERING-PROCESS.md`. Эти файлы — рабочие отчёты и реестры, удалённые из `docs/` при чистке 21.11 или живущие вне git (`team-m/`). **Ссылки оставлены как историческая запись и НЕ восстанавливаются** — ADR описывают решение, а не текущий путь к черновику.

Текущая архитектура загрузки лирики и статус исследования — в `../track-loading-pipeline.md` §10 и `../auto-lyrics-master-architecture.md`.
