# STEP 008 · drop attempts (FAILED ×2, no retry)

- **owner_instruction:** «нажми на порт и вставь трек `C:\Users\nikit\Downloads\Metallica - The Unforgiven II.zip`»
- **action:** browser_drop в ПОРТ (drop-зона)

## Попытка 1 (008)

- paths: `/mnt/c/Users/nikit/Downloads/Metallica - The Unforgiven II.zip`
- результат: **FAILED** — `File access denied: ... outside allowed roots. Allowed roots: /home/nikit/projects/beLive/.playwright-mcp, /home/nikit/projects/beLive`
- UI-действие не произошло.

## Staging (явно, не retry)

- zip скопирован в `/home/nikit/projects/beLive/.playwright-mcp/uploads/`
- SHA-256 совпадает с оригиналом: `5dd8a15b99b9bd99a29690712492446c221b50c2dd5ea5a1bdd4f4e7f0d9a54f` (111 126 523 bytes)

## Попытка 2 (008b)

- paths: staged copy
- результат: **FAILED** — `Target page, context or browser has been closed` во время drop-action; страница стала `about:blank`.
- вывод: 106 MB drag-payload роняет isolated page. Повтор не делался.

## Артефакты и SHA-256

| artifact | sha256 |
|---|---|
| screenshots/008-drop-ready-zip.png | `9eec6aaff04a8290fefdc44e314745a4b350026f0713f62a3b5fc42ad8a373ee` |
| dom/008-drop-ready-zip.json | `3fa3300216202227b9ea9fc089b82f71c2193a8a26c1edb6917abc31649149b6` |
| console/008-drop-ready-zip.log | `70dafa8ae75661c3f747bf8950626f19fb03b2ed9696089920f0553de2074f80` |
| screenshots/008b-drop-ready-zip.png | `3878570f4a62a0d65f57cf1754e0269e56ec797f4e36e26b44c172eb6e800401` |
| dom/008b-drop-ready-zip.json | `7e032b5e068456c010bebd83026795904fb903827cc360871013138e112e4caa` |
| console/008b-drop-ready-zip.log | `8244bba88be0b62a7e4395f5ad8839ee394e16c040dcd709e31a5bdd12a704a7` |
