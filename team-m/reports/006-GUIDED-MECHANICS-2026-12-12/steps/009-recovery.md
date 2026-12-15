# STEP 009 · recovery after browser crash

- **owner_instruction:** продолжение «вставь трек» после падения страницы на шаге 008b
- **action:** восстановительная цепочка из 3 кликов без решений OWNER внутри:
  1. `button.bl-welcome__skip-btn` («Пропустить →») — Welcome снова появился в новом page context;
  2. header `Catalog` — `button:has-text("Catalog"):not(#catalog-btn)`;
  3. вкладка `ЗАГРУЗКА` — `button:has-text("ЗАГРУЗКА")`.
- **state_before:** about:blank (браузер потерял страницу)
- **state_after:** вкладка ЗАГРУЗКА снова открыта, ПОРТ видим.

## Артефакты и SHA-256

| artifact | sha256 |
|---|---|
| screenshots/009-restored-upload-tab.png | `ebff7a7a8500bf085fefc71f11936a25163fd00dc7e27cda24062d2d2d330170` |
| dom/009-restored-upload-tab.json | `345f5b2a62338bb3a7c6f3d025aad0113c4cd4f87d916274e08748669db297b0` |
| console/009-restored-upload-tab.log | `9f649e501e1af522d342991fd580bca3f80b062d5dc1bf123f318e38495fd0e9` |

- console: 1 error (`telegram-widget.js` ERR_CONNECTION_CLOSED, внешний), 2 warnings (auth refresh abort).
