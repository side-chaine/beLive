# STEP 010 · upload ready zip via port (file chooser)

- **owner_instruction:** «нажми на порт и вставь трек» (готовый zip-трек)
- **action:** click «перетащи .zip или трек» → File chooser → `browser_file_upload` setFiles(staged zip)
- **selector:** `body > div:nth-of-type(1) > div:nth-of-type(10) > div:nth-of-type(2) > div > div:nth-of-type(2) > div:nth-of-type(3) > div:nth-of-type(3) > div:nth-of-type(1) > div:nth-of-type(1) > div:nth-of-type(2)`
- **file:** `/home/nikit/projects/beLive/.playwright-mcp/uploads/Metallica - The Unforgiven II.zip` (SHA `5dd8a15b…`, копия `C:\Users\nikit\Downloads\Metallica - The Unforgiven II.zip`)
- **state_before:** вкладка ЗАГРУЗКА, каталог пуст
- **state_after:** трек импортирован, `ВСЕ ТРЕКИ (1)`.

## Артефакты и SHA-256

| artifact | sha256 |
|---|---|
| screenshots/010-file-input-upload.png | `f94ef2018bee7fcffa92c4e76446b875546cd40105dfcb72e476739942067020` |
| dom/010-file-input-upload.json | `aafc447ce8d4606176121c4a01fbcc671e6d36f8fa76a00ff546417c769e4ad7` |
| console/010-file-input-upload.log | `0190de7e862f6b1f90d97fba8d13d26c1189bf5aab6745367ce14d99c35b62bc` |
| screenshots/010b-import-final.png | `bfbb7a0b61064c9c5ef9a730ffbe73dd548fa970a574ea52b218c12e47fd8e2c` |
| dom/010b-import-final.json | `de930650560cc9aa02347aec65afb4ba9b55bff2c9cd715fae5e56744fdcc8d5` |
| console/010b-import-final.log | `bd4b6069cfe910f489a8d2d8ede8c2d913d6b7a6c2b6ceb49d0be60c48a7af13` |

## Что произошло (из console)

- `[Upload] TC-ZIP-06: overrideTitle from file: "Metallica - The Unforgiven II"`.
- Классификация стемов: `vocals`, `drums`, `bass`, `keys`, `guitar`, `other`.
- `[W11] prefetch called (2-stem)`; `lyricsHash extracted from export.json: fnv1a:807fec72...`.
- `[CoverArt] Extracted from ZIP: image/jpeg 70KB`.
- `[Upload] W6: saved 5 additional stems to IDB`; `[CoverArt] Restored from ZIP (skip API)`.
- Прогресс: «распаковываю архив · 48%» → «Чтение архива ✓ · Импорт треков · Финализация».
- Хвост импорта: `[LrclibWordSync] fetch failed: signal timed out`; `[AutoLyrics] search failed → fallback → also failed` (`lrclib.net` QUIC timeout) — внешние сервисы, не блокируют импорт.

## Итоговое состояние (010b)

```text
ВСЕ ТРЕКИ (1)
▶ Metallica — The Unforgiven II ‹ FULL › + ✕
```
