# AUTO-TEST DIGEST · <YYYY-MM-DD> · шаблон (заполняет make_digest.py)

- **Стенд:** `team-m/reports/auto-tests/<date>/` · запуск `bash team-m/reports/auto-tests/nightly.sh` · TREE `<branch>/<head>/<dirty>/<src porcelain>`.
- **Guard:** held-out не в battery (CRA/OSC/PAP/POA/WYU заблокированы) · A-корпус только FTI/ITE/BTH/MET · подписанные директории не пишутся.
- **Regression (по готовым out):** `e2e7` B2-контроль / `e8e9` parity / `e3e5` суммы — OK/FAIL.
- **A-окна:** прогнано N окон (FTI x / ITE y / BTH z) · parity-расхождений 0 ожидается · ошибки 0.
- **MIDI-эталон:** покрытие refActive по окнам (min/median/max) · файлы с SHA.
- **Новые профили/изменения:** записи в `bug-profiles/BUG-PROFILES-*.json` `changelog` (append-only), BP-id списком.
- **Ограничения:** read-only диагностика; без порогов и внедрений; SYN/A/held-out не смешиваются; full_prog=absent.

— 006
