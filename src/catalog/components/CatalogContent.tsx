import { useEffect, useState, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { CoverArt } from '../../components/CoverArt';
import { useTrackStore } from '../../stores/track.store';
import { useCatalogStore } from '../store/catalog.store';
import { useGhostStore } from '../../stores/ghost.store';
import { useUserProfileStore } from '../../stores/user-profile.store';
import { parseTrackName } from '../types';
import { T } from '../theme';
import { GhostTrackCard } from './GhostTrackCard';
import { slugify } from '../../utils/slugify';
import { CAMELOT_NAMES_RU, compatibleKeys, matchesCamelotFilter } from '../camelot-wheel';

const TG_API_URL = 'https://belive-feed-bot.nikitosss007.workers.dev/tracks';

interface TgTrack {
  id: string; title: string; artist: string; slug: string;
  type: string; fileIds: { instrumental?: string; full?: string };
  fileSize: number; fileName: string;
}

const TG_DL_MAX_ATTEMPTS = 3;
const TG_DL_MIN_BPS = 300_000;
const TG_DL_TIMEOUT_SAFETY = 2;
// Пол со временем ожидания. Раньше здесь было 30 секунд — и это обрывало
// закачку ровно на середине: полный ZIP со стемами весит десятки мегабайт,
// а у треков из Telegram `fileSize` часто не заполнен, поэтому таймаут
// всегда упирался в пол. Снаружи это выглядело как «дошло до половины,
// сбросилось в ноль и пропало» (AbortError + retry с чистого листа).
const TG_DL_MIN_TIMEOUT_MS = 10 * 60_000;

/**
 * Сколько ждать закачку: по размеру, но не меньше десяти минут.
 *
 * `fileSize / BPS` даёт СЕКУНДЫ, а таймер ждёт миллисекунды — без `* 1000`
 * формула возвращала секунды, и `Math.max(30_000, …)` всегда выбирал пол.
 * То есть таймаут не зависел от размера вообще: любой файл обрывался на
 * 30-й секунде.
 */
export function computeDownloadTimeout(fileSize: number | undefined): number {
  const bySizeMs = ((fileSize || 0) / TG_DL_MIN_BPS) * TG_DL_TIMEOUT_SAFETY * 1000;
  return Math.max(TG_DL_MIN_TIMEOUT_MS, bySizeMs);
}

// Каталог и стемы на воркере закрыты JWT.
//
// Токен живёт 15 минут и намеренно НЕ персистится (сессию держит httpOnly
// cookie, см. user-profile.store partialize). Поэтому перед запросом его
// надо либо взять из стора, либо молча продлить через /auth/refresh —
// иначе после перезагрузки страницы каталог отдаёт 401 и список пуст.
//
// Один общий inflight на все вызовы. После перезагрузки страница делает
// несколько запросов сразу (каталог, стемы, повтор после 401), и без
// дедупликации каждый шёл в /auth/refresh. При ротации refresh-токена
// параллельные продления гасят друг друга: первое инвалидирует старый
// refresh, остальные получают 401 и разлогинивают пользователя — хотя
// сессия была жива. Теперь все ждут один и тот же промис.
let inflightRefresh: Promise<string | null> | null = null;

/** Экспортируется для теста на дедупликацию — больше нигде не нужен. */
export async function ensureFeedToken(force = false): Promise<string | null> {
  const current = useUserProfileStore.getState().currentUser?.authToken;
  if (!force && current) {return current;}
  if (inflightRefresh) {return inflightRefresh;}

  inflightRefresh = (async () => {
    try {
      const { authService } = await import('../../services/auth.service');
      const session = await authService.refreshSession();
      if (!session) {return null;}
      await authService.applySession(session);
      return useUserProfileStore.getState().currentUser?.authToken ?? null;
    } finally {
      // Снимаем ровно по завершении: следующий 401 начнёт новое продление,
      // но параллельные вызовы этого не сделают.
      inflightRefresh = null;
    }
  })();

  return inflightRefresh;
}

export function isTransient(err: unknown): boolean {
  if (!err || typeof err !== 'object') {return false;}
  const e = err as { name?: string; message?: string };
  if (e.name === 'AbortError') {return true;}
  if (e.message && ['server5xx', 'truncated', 'no-reader'].includes(e.message)) {return true;}
  return /fetch|network|timeout|stream/i.test(e.message || '');
}

export async function downloadTgTrack(
  t: TgTrack,
  handleZip: (file: File, onProgress?: (pct: number) => void) => Promise<void>,
  setSearchQuery: (q: string) => void,
  fetcher: typeof fetch = fetch,
  authToken?: string,
): Promise<void> {
  const fileId = t.fileIds?.instrumental || t.fileIds?.full;
  if (!fileId) {return;}
  setSearchQuery('');
  const gid = 'ghost_' + Date.now();
  useGhostStore.getState().addGhost({ id: gid, title: t.title, artist: t.artist, phase: 'download', progress: 0 });
  const baseUrl = TG_API_URL.replace('/tracks', '');
  if (baseUrl === TG_API_URL) { useGhostStore.getState().updateGhost(gid, { phase: 'error' }); return; }
  const timeoutMs = computeDownloadTimeout(t.fileSize);
  let attempt = 0;
  while (attempt < TG_DL_MAX_ATTEMPTS) {
    attempt++;
    const ac = new AbortController();
    const to = setTimeout(() => ac.abort(), timeoutMs);
    try {
      const resp = await fetcher(baseUrl + '/download/' + fileId, {
        signal: ac.signal,
        headers: authToken ? { Authorization: `Bearer ${authToken}` } : {},
      });
      if (resp.status === 401) {
        // Без входа файл не отдаётся — это не сбой сети, повторять нечего.
        console.error('[TG] download требует входа: 401');
        useGhostStore.getState().updateGhost(gid, { phase: 'error' }); return;
      }
      if (!resp.ok) {
        // Тело ответа теперь содержит настоящую причину от Telegram
        // (TG_FILE_NOT_FOUND / FILE_TOO_LARGE_FOR_BOT_API / TG_GETFILE_FAILED).
        // Без этого в консоли был только код, и отладить было нечем.
        const body = await resp.text().catch(() => '');
        console.error('[TG] download failed:', resp.status, body.slice(0, 300));
        if (resp.status >= 500) {throw new Error('server5xx');}
        useGhostStore.getState().updateGhost(gid, { phase: 'error' }); return;
      }
      const reader = resp.body?.getReader();
      if (!reader) {throw new Error('no-reader');}
      const chunks: Uint8Array[] = [];
      let received = 0;
      const contentLength = resp.headers.get('Content-Length');
      const total = contentLength ? parseInt(contentLength, 10) : 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) {break;}
        if (value) { chunks.push(value); received += value.length; if (total > 0) {useGhostStore.getState().updateGhost(gid, { progress: Math.round((received / total) * 100) });} }
      }
      if (total > 0 && received < total) {throw new Error('truncated');}
      clearTimeout(to);
      const blob = new Blob(chunks as BlobPart[], { type: resp.headers.get('Content-Type') || 'application/zip' });
      useGhostStore.getState().updateGhost(gid, { phase: 'extract', progress: 0 });
      const fn = t.artist ? `${t.artist} - ${t.title}.zip` : `${t.title}.zip`;
      await handleZip(new File([blob], fn, { type: 'application/zip' }), (pct) => useGhostStore.getState().updateGhost(gid, { progress: pct }));
      useGhostStore.getState().updateGhost(gid, { phase: 'done', progress: 100 });
      break;
    } catch (err) {
      clearTimeout(to);
      if (attempt < TG_DL_MAX_ATTEMPTS && isTransient(err)) { useGhostStore.getState().updateGhost(gid, { phase: 'download', progress: 0 }); continue; }
      console.error('[TG] Download failed:', err);
      useGhostStore.getState().updateGhost(gid, { phase: 'error' });
      return;
    }
  }
}

interface CatalogContentProps {
  color: string;
  handleZip: (file: File, onProgress?: (pct: number) => void) => Promise<void>;
  play: (index: number) => void;
  del: (id: string | number, label: string) => void;
}

export function CatalogContent({ handleZip, play }: CatalogContentProps) {
  const tracks = useTrackStore(s => s.tracksMeta);
  const searchQuery = useCatalogStore(s => s.searchQuery);
  const setSearchQuery = useCatalogStore(s => s.setSearchQuery);
  const selectedTrackId = useCatalogStore(s => s.selectedTrackId);
  const selectTrack = useCatalogStore(s => s.selectTrack);
  const ghosts = useGhostStore(s => s.ghosts);
  const camelotFilter = useCatalogStore(s => s.camelotFilter);
  const camelotLibrary = useCatalogStore(s => s.camelotLibrary);
  const resetCamelotFilter = useCatalogStore(s => s.resetCamelotFilter);
  const setCamelotMode = useCatalogStore(s => s.setCamelotMode);
  const colorMode = useCatalogStore(s => s.colorMode);
  const toggleColorMode = useCatalogStore(s => s.toggleColorMode);
  const centerTab = useCatalogStore(s => s.centerTab);
  const setCenterTab = useCatalogStore(s => s.setCenterTab);
  const myMusicIds = useCatalogStore(s => s.myMusicIds);
  const collectEdit = useCatalogStore(s => s.collectEdit);
  const startCollectionEdit = useCatalogStore(s => s.startCollectionEdit);
  const cancelCollectionEdit = useCatalogStore(s => s.cancelCollectionEdit);
  const finishCollectionEdit = useCatalogStore(s => s.finishCollectionEdit);
  const addToMyMusic = useCatalogStore(s => s.addToMyMusic);
  const removeFromMyMusic = useCatalogStore(s => s.removeFromMyMusic);
  // ADD21 (§2): набор в плейлист — «+»/«✓» в строках видны только в этом режиме
  const isBuilding = useCatalogStore(s => s.isBuilding);
  const buildingTracks = useCatalogStore(s => s.buildingTracks);
  const buildingName = useCatalogStore(s => s.buildingName);
  const savePlaylist = useCatalogStore(s => s.savePlaylist);
  const cancelBuilding = useCatalogStore(s => s.cancelBuilding);

  // C1.1 ADD5: тултип «+» (портал; сверху; на первой строке — flip вниз; delay 150ms).
  const [addTip, setAddTip] = useState<{ id: number; top: number; left: number; place: 'top' | 'bottom' } | null>(null);
  const addTipTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const clearAddTip = useCallback(() => {
    if (addTipTimer.current) {clearTimeout(addTipTimer.current); addTipTimer.current = null;}
    setAddTip(null);
  }, []);
  useEffect(() => () => {
    if (addTipTimer.current) {clearTimeout(addTipTimer.current);}
  }, []);
  const showAddTip = (el: HTMLElement, id: number) => {
    const r = el.getBoundingClientRect();
    if (addTipTimer.current) {clearTimeout(addTipTimer.current);}
    addTipTimer.current = setTimeout(() => {
      const place: 'top' | 'bottom' = r.top >= 56 ? 'top' : 'bottom';
      setAddTip({
        id,
        top: place === 'top' ? r.top - 8 : r.bottom + 8,
        left: r.left + r.width / 2,
        place,
      });
    }, 150);
  };

  const [tgTracks, setTgTracks] = useState<TgTrack[]>([]);
  const [tgError, setTgError] = useState<false | 'auth' | 'other'>(false);
  const trackListRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  // Fetch Telegram tracks — вынесено для переиспользования
  const fetchTgTracks = useCallback(() => {
    let cancelled = false;
    (async () => {
      let token = await ensureFeedToken();
      if (!token) {throw new Error('AUTH_REQUIRED');}
      let resp = await fetch(TG_API_URL, { headers: { Authorization: `Bearer ${token}` } });
      if (resp.status === 401) {
        // Токен протух (живёт 15 минут) — продлеваем один раз и повторяем.
        token = await ensureFeedToken(true);
        if (!token) {throw new Error('AUTH_REQUIRED');}
        resp = await fetch(TG_API_URL, { headers: { Authorization: `Bearer ${token}` } });
      }
      if (!resp.ok) {throw new Error(`catalog ${resp.status}`);}
      const data = await resp.json();
      if (!cancelled && data?.tracks) {setTgTracks(data.tracks);}
    })().catch((err) => {
      if (!cancelled) {setTgError(err?.message === 'AUTH_REQUIRED' ? 'auth' : 'other');}
    });
    return () => { cancelled = true; };
  }, []);

  // Fetch Telegram tracks on mount
  useEffect(() => {
    const cancel = fetchTgTracks();
    return cancel;
  }, [fetchTgTracks]);

  // Listen for tg-upload-complete → refresh catalog
  useEffect(() => {
    const handler = () => {
      fetchTgTracks();
    };
    document.addEventListener('tg-upload-complete', handler);
    return () => document.removeEventListener('tg-upload-complete', handler);
  }, [fetchTgTracks]);

  // Auto-scroll to bottom when new tracks added
  useEffect(() => {
    if (trackListRef.current) {
      trackListRef.current.scrollTo({ top: trackListRef.current.scrollHeight, behavior: 'smooth' });
    }
  }, [tracks.length]);

  // Auto-scroll when ghost added
  useEffect(() => {
    if (ghosts.length > 0 && trackListRef.current) {
      setTimeout(() => trackListRef.current?.scrollTo({ top: trackListRef.current.scrollHeight, behavior: 'smooth' }), 100);
    }
  }, [ghosts.length]);

  // Polling fallback: после tg-upload-complete, 3 попытки с 5с интервалом
  // (митигация KV eventual consistency — трек может появиться не сразу)
  useEffect(() => {
    let attempts = 0;
    const handler = () => {
      const poll = setInterval(() => {
        attempts++;
        if (attempts >= 3) {
          clearInterval(poll);
          return;
        }
        fetchTgTracks();
      }, 5000);
    };
    document.addEventListener('tg-upload-complete', handler);
    return () => document.removeEventListener('tg-upload-complete', handler);
  }, [fetchTgTracks]);

  // Listener #1 of 2: ghost cleanup. Сопряжённый listener в CatalogLayout управляет навигацией. НЕ объединять.
  useEffect(() => {
    const handler = (_e: Event) => {
      const gs = useGhostStore.getState().ghosts;
      if (gs.length > 0) {
        useGhostStore.getState().removeGhost(gs[0].id);
      }
    };
    document.addEventListener('track-saved', handler);
    return () => document.removeEventListener('track-saved', handler);
  }, []);

  // TC-TG-05: Main list = all IDB tracks. Search shows dropdown overlay.
  // C1.1: Камелот-фильтр (exact/compatible) сужает список; при key=null — все треки.
  const camelotActive = camelotFilter.key !== null;
  const filtered = tracks.filter((t) =>
    matchesCamelotFilter(camelotLibrary.byTrack[Number(t.id)]?.key ?? null, camelotFilter),
  );
  const hiddenNoKey = camelotActive
    ? tracks.filter((t) => (camelotLibrary.byTrack[Number(t.id)]?.key ?? null) === null).length
    : 0;
  const collectionTracks = tracks.filter((t) => myMusicIds.includes(Number(t.id)));
  const q = searchQuery.toLowerCase().trim();
  const showingTg = q.length >= 2;
  const idbMatches = q ? tracks.filter(t => t.title?.toLowerCase().includes(q) || t.artist?.toLowerCase().includes(q)) : [];
  const tgMatches = showingTg ? tgTracks.filter(t => t.title?.toLowerCase().includes(q) || t.artist?.toLowerCase().includes(q)) : [];
  const showDropdown = showingTg && (idbMatches.length > 0 || tgMatches.length > 0);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, overflow: 'hidden' }}>
      {/* Search input — always visible */}
      <div ref={searchRef} style={{ position: 'relative', flexShrink: 0, marginBottom: 8 }}>
        <input
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Найти трек..."
          style={{
            width: '100%', background: 'rgba(0,0,0,0.3)', color: '#fff',
            border: `1px solid ${T.border2}`, borderRadius: T.r, padding: '8px 12px',
            fontSize: 12, boxSizing: 'border-box', outline: 'none',
          }}
        />
        {searchQuery && (
          <span
            onClick={() => setSearchQuery('')}
            style={{
              position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
              cursor: 'pointer', color: T.dim, fontSize: 14, zIndex: 1, lineHeight: 1,
            }}
          >
            ✕
          </span>
        )}
        {showDropdown && searchRef.current && createPortal(
          <div
            className="bl-catalog-scroll"
            style={{
              position: 'fixed',
              left: searchRef.current.getBoundingClientRect().left,
              top: searchRef.current.getBoundingClientRect().bottom + 4,
              width: searchRef.current.getBoundingClientRect().width,
              maxHeight: '50vh', overflow: 'auto',
              zIndex: 999999,
              background: T.bg, border: `1px solid ${T.border2}`,
              borderTop: '2px solid #FF8C00', borderRadius: T.rL,
              boxShadow: '0 8px 32px rgba(0,0,0,0.5)',
            }}
          >
            {idbMatches.length > 0 && (
              <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.08em', color: '#4CAF50', padding: '6px 8px 2px', textTransform: 'uppercase' }}>
                В каталоге
              </div>
            )}
            {idbMatches.map(t => {
              const p = parseTrackName(t.title || '');
              const lb = p.artist ? `${p.artist} — ${p.title}` : p.title || `Track ${t.index + 1}`;
              return (
                <div
                  key={t.id}
                  onClick={() => { selectTrack(Number(t.id)); setSearchQuery(''); }}
                  style={{ display: 'flex', alignItems: 'center', padding: '8px 12px', cursor: 'pointer', borderBottom: `1px solid ${T.border}` }}
                >
                  <CoverArt url={t.coverArtUrl} title={t.title} size={28} borderRadius={5} />
                  <span style={{ flex: 1, fontSize: 12, marginLeft: 8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: T.text }}>{lb}</span>
                  <span style={{ fontSize: 10, color: T.dim, flexShrink: 0 }}>▶</span>
                </div>
              );
            })}
            {tgMatches.length > 0 && (
              <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.08em', color: '#FF8C00', padding: '6px 8px 2px', textTransform: 'uppercase' }}>
                В Telegram
              </div>
            )}
            {tgMatches.map(t => {
              const hasFile = !!(t.fileIds?.instrumental || t.fileIds?.full);
              const label = (t.artist?.trim() && t.title?.trim())
                ? `${t.artist.trim()} — ${t.title.trim()}`
                : (t.title?.trim() || t.artist?.trim() || t.slug || t.id);
              return (
                <div
                  key={t.id}
                  onClick={hasFile ? async () => {
                    const token = await ensureFeedToken();
                    await downloadTgTrack(t, handleZip, setSearchQuery, fetch, token ?? undefined);
                  } : undefined}
                  title={hasFile ? undefined : 'файл недоступен'}
                  style={{ display: 'flex', alignItems: 'center', padding: '8px 12px', cursor: hasFile ? 'pointer' : 'help', borderBottom: `1px solid ${T.border}`, opacity: hasFile ? 1 : 0.7 }}
                >
                  <div style={{ width: 28, height: 28, borderRadius: 5, background: `${T.orange}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: T.orange, flexShrink: 0 }}>☁</div>
                  <span style={{ flex: 1, fontSize: 12, marginLeft: 8, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: T.text }}>{label}</span>
                  {!hasFile && <span style={{ fontSize: 9, color: T.dim, marginLeft: 6, flexShrink: 0 }}>нет файла</span>}
                </div>
              );
            })}
          </div>,
          document.body
        )}
      </div>
      {tgError && tgError !== 'auth' && <div style={{ fontSize: 10, color: T.mute, marginBottom: 8, textAlign: 'center', flexShrink: 0 }}>TG каталог недоступен</div>}

      {/* ADD22: центр = вкладки «Каталог» / «Коллекции»; инструменты Камелота — только в «Каталоге» */}
      <div className="bl-center-tabs" role="tablist" aria-label="Центр каталога" onKeyDown={(e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') {return;}
        e.preventDefault();
        setCenterTab(centerTab === 'catalog' ? 'collection' : 'catalog');
      }}>
        <button
          type="button"
          role="tab"
          data-testid="center-tab-catalog"
          aria-selected={centerTab === 'catalog'}
          className={`bl-center-tab${centerTab === 'catalog' ? ' bl-center-tab--active' : ''}`}
          onClick={() => setCenterTab('catalog')}
        >
          <span className="bl-center-tab-label">Каталог</span>
          <span className="bl-center-tab-count">{tracks.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          data-testid="center-tab-collection"
          aria-selected={centerTab === 'collection'}
          className={`bl-center-tab${centerTab === 'collection' ? ' bl-center-tab--active' : ''}`}
          onClick={() => setCenterTab('collection')}
        >
          <span className="bl-center-tab-label">Коллекции</span>
          <span className="bl-center-tab-count">
            {tracks.filter((t) => myMusicIds.includes(Number(t.id))).length}
          </span>
        </button>
        <span style={{ flex: 1 }} />
        {centerTab === 'catalog' && camelotActive && (
          <button
            type="button"
            data-testid="camelot-reset-chip"
            className="bl-camelot-reset"
            onClick={resetCamelotFilter}
          >Сбросить фильтр</button>
        )}
        {centerTab === 'catalog' && (
          <div className="bl-list-tools">
            <button
              type="button"
              data-testid="camelot-compatible-toggle"
              className={`bl-list-tool${camelotFilter.mode === 'compatible' ? ' bl-list-tool--on' : ''}`}
              aria-label="Совместимые тональности"
              aria-pressed={camelotFilter.mode === 'compatible'}
              title={camelotFilter.mode === 'compatible' && camelotFilter.key !== null
                ? `Совместимые: ${compatibleKeys(camelotFilter.key).join(' · ')}`
                : 'Совместимые тональности'}
              onClick={() => setCamelotMode(camelotFilter.mode === 'compatible' ? 'exact' : 'compatible')}
            >±</button>
            <button
              type="button"
              data-testid="camelot-spectrum-toggle"
              className={`bl-list-tool bl-list-tool--text${colorMode === 'spectrum' ? ' bl-list-tool--on' : ''}`}
              aria-pressed={colorMode === 'spectrum'}
              onClick={toggleColorMode}
            >Спектр</button>
          </div>
        )}
      </div>

      {isBuilding && (
        <div className="bl-playlist-builder-bar" data-testid="playlist-builder-bar">
          <span className="bl-playlist-builder-text" data-testid="playlist-builder-text">
            ● Набор в плейлист «{buildingName.trim() || 'новый плейлист'}» · {buildingTracks.length} треков
          </span>
          <button
            type="button"
            data-testid="playlist-builder-save"
            className="bl-playlist-builder-save"
            disabled={buildingTracks.length === 0}
            onClick={savePlaylist}
          >Сохранить</button>
          <button
            type="button"
            data-testid="playlist-builder-cancel"
            className="bl-playlist-builder-cancel"
            onClick={cancelBuilding}
          >Отмена</button>
        </div>
      )}

      {collectEdit && (
        <div className="bl-playlist-builder-bar bl-collection-bar" data-testid="collection-edit-bar">
          <span className="bl-playlist-builder-text" data-testid="collection-edit-text">
            ● Добавление в коллекцию · {myMusicIds.length} треков
          </span>
          <button type="button" data-testid="collection-edit-done" className="bl-playlist-builder-save" onClick={finishCollectionEdit}>Готово</button>
          <button type="button" data-testid="collection-edit-cancel" className="bl-playlist-builder-cancel" onClick={cancelCollectionEdit}>Отмена</button>
        </div>
      )}

      {centerTab === 'collection' && (
        <div className="bl-coll-head" data-testid="collection-head">
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="bl-coll-title">Моя коллекция</div>
            <div className="bl-coll-meta" data-testid="collection-count">{collectionTracks.length} треков</div>
          </div>
          <button type="button" data-testid="collection-add-btn" className="bl-coll-add" onClick={startCollectionEdit}>+ Добавить треки</button>
        </div>
      )}

      {/* Track list */}
      <div ref={trackListRef} className="bl-track-list" style={{ flex: 1, overflow: 'auto' }}>
        {centerTab === 'collection' ? (
          collectionTracks.length === 0 ? (
            <div className="bl-coll-empty" data-testid="collection-empty">
              <div>В коллекции пока нет треков</div>
              <button type="button" className="bl-coll-add" onClick={startCollectionEdit}>+ Добавить треки из каталога</button>
            </div>
          ) : (
            collectionTracks.map((t, i) => {
              const p = parseTrackName(t.title || '');
              const lb = p.artist ? `${p.artist} — ${p.title}` : p.title || `Track ${t.index + 1}`;
              const key = camelotLibrary.byTrack[Number(t.id)]?.key ?? null;
              return (
                <div key={t.id ?? i} className="bl-track-row" data-testid={`collection-row-${t.id}`} onClick={() => selectTrack(Number(t.id))}>
                  <span className="bl-track-cover">
                    <CoverArt url={t.coverArtUrl} title={t.title} size={32} borderRadius={6} />
                  </span>
                  <span style={{ flex: 1, fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: T.text, marginLeft: 8 }}>{lb}</span>
                  {key && <span className="bl-coll-key" title={CAMELOT_NAMES_RU[key]}>{key}</span>}
                  <button
                    type="button"
                    className="bl-row-x"
                    data-testid={`collection-remove-${t.id}`}
                    aria-label={`Убрать из коллекции: ${lb}`}
                    onClick={(e) => { e.stopPropagation(); void removeFromMyMusic(Number(t.id)); }}
                  >×</button>
                  <button
                    type="button"
                    data-testid="track-go-btn"
                    className="bl-track-go-btn"
                    aria-label={`Репетировать: ${lb}`}
                    onClick={(e) => { e.stopPropagation(); play(t.index); }}
                  ><span aria-hidden="true">▶</span><span>GO</span></button>
                </div>
              );
            })
          )
        ) : filtered.length === 0 ? (
          camelotActive ? (
            <div data-testid="camelot-empty-filter" style={{ color: T.mute, fontSize: 11, padding: 12 }}>
              В тональности {camelotFilter.key} пока нет треков
              <button
                type="button"
                data-testid="camelot-empty-reset"
                className="bl-camelot-reset"
                onClick={resetCamelotFilter}
                style={{ marginLeft: 8 }}
              >Сбросить фильтр</button>
            </div>
          ) : (
            <div style={{ color: T.mute, fontSize: 11, padding: 12 }}>Нет треков</div>
          )
        ) : (
          filtered.map((t, i) => {
            const pending = t.mvsepStatus === 'processing';
            const selected = selectedTrackId !== null && Number(t.id) === selectedTrackId;
            const p = parseTrackName(t.title || '');
            const lb = p.artist ? `${p.artist} — ${p.title}` : p.title || `Track ${t.index + 1}`;
            return (
              <div
                key={t.id ?? i}
                role={pending ? undefined : 'button'}
                tabIndex={pending ? -1 : 0}
                aria-disabled={pending || undefined}
                aria-label={pending ? `${lb} — обрабатывается` : `Выбрать ${lb}`}
                aria-pressed={selected || undefined}
                className={`bl-track-row${pending ? ' bl-track-row-pending' : ''}${selected ? ' bl-track-row-selected' : ''}`}
                onClick={() => { if (pending) {return;} selectTrack(Number(t.id)); }}
                onKeyDown={(e) => {
                  if (pending) {return;}
                  if (e.target !== e.currentTarget) {return;}
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    selectTrack(Number(t.id));
                  }
                }}
                style={{
                  display: 'flex', alignItems: 'center', padding: '6px 10px', borderRadius: T.r,
                  marginBottom: 2, background: T.surface,
                  border: `1px solid ${T.border}`, cursor: pending ? 'default' : 'pointer',
                }}
              >
                <span className="bl-track-cover">
                  <CoverArt url={t.coverArtUrl} title={t.title} size={32} borderRadius={6} />
                  <span className="bl-track-play" aria-hidden="true">▶</span>
                </span>
                <span
                  style={{
                    flex: 1, fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap', color: T.text, marginLeft: 8,
                  }}
                >
                  {lb}
                </span>
                {pending && (
                  <span style={{
                    marginLeft: 6, fontSize: 10, color: '#9a9a9a', flexShrink: 0,
                    animation: 'bl-pending-breathe 1.6s ease-in-out infinite',
                  }}>обработка…</span>
                )}
                {(() => {
                  if (pending) {return null;}
                  const slug = slugify(t.title || '');
                  const inTg = tgTracks.some(tg => tg.slug === slug);
                  if (inTg) {return <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 5px', borderRadius: 3, border: '1px solid #A855F766', color: '#A855F7', letterSpacing: '0.05em', flexShrink: 0, marginLeft: 6 }}>☁</span>;}
                  return null;
                })()}
                <div className="bl-track-actions">
                  {!pending && (isBuilding || collectEdit) && (() => {
                    const isCollection = collectEdit && !isBuilding;
                    const active = isCollection
                      ? myMusicIds.includes(Number(t.id))
                      : buildingTracks.some(e => e.trackId === Number(t.id));
                    const verb = isCollection
                      ? (active ? 'Убрать из коллекции' : 'Добавить в коллекцию')
                      : (active ? 'Убрать из плейлиста' : 'Добавить в плейлист');
                    return (
                      <button
                        type="button"
                        data-testid="track-add-btn"
                        className={`bl-track-add${active ? ' bl-track-add--in' : ''}`}
                        aria-label={`${verb}: ${lb}`}
                        aria-pressed={active}
                        aria-describedby={!active && addTip?.id === Number(t.id) ? 'track-add-tooltip' : undefined}
                        onMouseEnter={(e) => { if (!active) {showAddTip(e.currentTarget, Number(t.id));} }}
                        onMouseLeave={clearAddTip}
                        onFocus={(e) => { if (!active) {showAddTip(e.currentTarget, Number(t.id));} }}
                        onBlur={clearAddTip}
                        onClick={(e) => {
                          e.stopPropagation();
                          clearAddTip();
                          const st = useCatalogStore.getState();
                          if (isCollection) {
                            if (active) { void st.removeFromMyMusic(Number(t.id)); }
                            else { void addToMyMusic(Number(t.id)); }
                          } else if (active) {
                            st.removeFromBuildingPlaylist(Number(t.id));
                          } else {
                            st.addToBuildingPlaylist({ trackId: Number(t.id), title: lb, addedAt: new Date().toISOString() });
                          }
                        }}
                      >{active ? '✓' : '+'}</button>
                    );
                  })()}
                  <button
                    type="button"
                    data-testid="track-go-btn"
                    className="bl-track-go-btn"
                    aria-label={`Репетировать: ${lb}`}
                    disabled={pending}
                    onClick={(e) => {
                      e.stopPropagation();
                      const resolved = tracks.find(x => Number(x.id) === Number(t.id));
                      if (!resolved) {
                        (window as any).showAppNotification?.('Трек не найден', 'info');
                        return;
                      }
                      play(resolved.index);
                    }}
                  ><span aria-hidden="true">▶</span><span>GO</span></button>
                </div>
              </div>
            );
          })
        )}
        {centerTab === 'catalog' && hiddenNoKey > 0 && (
          <div data-testid="camelot-hidden-note" style={{ fontSize: 10, color: T.mute, padding: '6px 2px' }}>
            Скрыто: {hiddenNoKey}
          </div>
        )}
        {centerTab === 'catalog' && ghosts.map(g => <GhostTrackCard key={g.id} ghost={g} />)}
      </div>
      {centerTab === 'collection' && (
        <div className="bl-coll-hint" data-testid="collection-hint">
          Коллекция — твои избранные треки · × убирает из коллекции · «+ Добавить треки» открывает каталог в режиме выбора
        </div>
      )}
      {addTip && createPortal(
        <div
          id="track-add-tooltip"
          role="tooltip"
          data-testid="track-add-tooltip"
          className={`bl-track-add-tip bl-track-add-tip--${addTip.place}`}
          style={{ top: addTip.top, left: addTip.left }}
        >
          {collectEdit ? 'Добавить в коллекцию' : 'Добавить в плейлист'}
        </div>,
        document.body,
      )}
    </div>
  );
}
