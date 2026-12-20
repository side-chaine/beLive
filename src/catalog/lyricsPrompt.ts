/**
 * P2 (2026-12-20): guard однократного автопоказа модалки текста.
 * Отмена/закрытие не должны открывать модалку повторно для того же трека.
 * Ручной путь (SyncEditorPanel → Blocks → BlockEditorModal) не затрагивается.
 */
const STORAGE_PREFIX = 'belive:lyrics-prompted:';
const prompted = new Set<number>();

export function wasLyricsPrompted(trackId: number): boolean {
  if (prompted.has(trackId)) { return true; }
  try {
    if (sessionStorage.getItem(`${STORAGE_PREFIX}${trackId}`) === '1') {
      prompted.add(trackId);
      return true;
    }
  } catch {
    // sessionStorage недоступен — остаётся память набора
  }
  return false;
}

export function markLyricsPrompted(trackId: number): void {
  prompted.add(trackId);
  try {
    sessionStorage.setItem(`${STORAGE_PREFIX}${trackId}`, '1');
  } catch {
    // ignore
  }
}
