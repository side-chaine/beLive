import { useEffect, useState, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { CoverArt } from '../../components/CoverArt';
import { useTrackStore } from '../../stores/track.store';
import { useCatalogStore } from '../store/catalog.store';
import { useGhostStore } from '../../stores/ghost.store';
import { useUserProfileStore } from '../../stores/user-profile.store';
import { useMvsepStore } from '../../stores/mvsep.store';
import { parseTrackName } from '../types';
import { T, IB } from '../theme';
import { GhostTrackCard } from './GhostTrackCard';
import { batchPublishTracks } from '../../sync/services/batch-publish.service';
import type { BatchTrackProgress, TrackPublishMeta } from '../../sync/services/batch-publish.service';
import { slugify } from '../../utils/slugify';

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

export function CatalogContent({ handleZip, play, del }: CatalogContentProps) {
  const tracks = useTrackStore(s => s.tracksMeta);
  const activeJobs = useMvsepStore(s => s.activeJobs);
  const currentIdx = useTrackStore(s => s.currentTrackIndex);
  const searchQuery = useCatalogStore(s => s.searchQuery);
  const setSearchQuery = useCatalogStore(s => s.setSearchQuery);
  const ghosts = useGhostStore(s => s.ghosts);

  const [tgTracks, setTgTracks] = useState<TgTrack[]>([]);
  const [tgError, setTgError] = useState<false | 'auth' | 'other'>(false);
  const trackListRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const [batchProgress, setBatchProgress] = useState<BatchTrackProgress | null>(null);
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchDone, setBatchDone] = useState(0);
  const [batchTotal, setBatchTotal] = useState(0);
  const [batchErrors, setBatchErrors] = useState(0);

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

  // Publish all ready tracks to Telegram
  const handleBatchPublish = useCallback(() => {
    if (batchRunning) {return;}

    const readyTracks: TrackPublishMeta[] = [];
    const tgSlugs = new Set(tgTracks.map(t => t.slug));

    tracks.forEach(t => {
      const tc = (window as any).trackCatalog;
      const ft = tc?.tracks?.find((tr: any) => String(tr.id) === String(t.id));
      if (!ft) {return;}
      const hasStems = ft?.stemsData && Object.keys(ft.stemsData).length > 0;
      if (!hasStems && !ft.vocalsData) {return;}
      const slug = slugify(t.title || '');
      if (tgSlugs.has(slug)) {return;}
      const p = parseTrackName(t.title || '');
      readyTracks.push({
        trackId: Number(t.id),
        title: p.title || t.title || 'Unknown',
        artist: p.artist || 'Unknown Artist',
      });
    });

    if (readyTracks.length === 0) {return;}

    setBatchRunning(true);
    setBatchDone(0);
    setBatchTotal(readyTracks.length);
    setBatchErrors(0);
    setBatchProgress(null);

    batchPublishTracks(readyTracks, {
      onTrackStart: (p) => setBatchProgress(p),
      onTrackProgress: (p) => setBatchProgress(p),
      onTrackDone: (p) => {
        setBatchDone(d => d + 1);
        setBatchProgress(p);
      },
      onTrackError: (p) => {
        setBatchErrors(e => e + 1);
        setBatchProgress(p);
      },
      onOverallProgress: (done, total, errors) => {
        setBatchDone(done);
        setBatchTotal(total);
        setBatchErrors(errors);
        if (done + errors >= total) {
          setBatchRunning(false);
          fetchTgTracks();
        }
      },
    });
  }, [tracks, tgTracks, batchRunning, fetchTgTracks]);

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
  const filtered = tracks;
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
                  onClick={() => play(t.index)}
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
      {tgError && <div style={{ fontSize: 10, color: T.mute, marginBottom: 8, textAlign: 'center', flexShrink: 0 }}>{tgError === 'auth' ? 'Войди, чтобы открыть каталог' : 'TG каталог недоступен'}</div>}

      {/* Batch publish header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexShrink: 0 }}>
        <div style={{ fontSize: 10, fontWeight: 700, color: T.dim, letterSpacing: '0.05em', flex: 1 }}>
          ВСЕ ТРЕКИ ({tracks.length})
        </div>
        <span
          onClick={handleBatchPublish}
          style={{
            fontSize: 10, fontWeight: 600, padding: '3px 8px', borderRadius: 4,
            background: batchRunning ? 'rgba(168, 85, 247, 0.15)' : 'rgba(168, 85, 247, 0.1)',
            border: `1px solid ${batchRunning ? 'rgba(168, 85, 247, 0.4)' : 'rgba(168, 85, 247, 0.25)'}`,
            color: batchRunning ? 'rgba(168, 85, 247, 0.9)' : 'rgba(192, 132, 252, 0.8)',
            cursor: batchRunning ? 'wait' : 'pointer',
            opacity: batchRunning ? 0.7 : 1,
          }}
        >
          {batchRunning ? `${batchProgress?.title || ''} ${batchDone + batchErrors}/${batchTotal}` : 'Publish'}
        </span>
      </div>

      {/* Track list */}
      <div ref={trackListRef} style={{ flex: 1, overflow: 'auto' }}>
        {filtered.length === 0 ? (
          <div style={{ color: T.mute, fontSize: 11, padding: 12 }}>Нет треков</div>
        ) : (
          filtered.map((t, i) => {
            const pending = t.mvsepStatus === 'processing';
            const backRunning = [...activeJobs.values()].some(
              (j) => j.kind === 'back' && String(j.trackId) === String(t.id),
            );
            const a = t.index === currentIdx;
            const p = parseTrackName(t.title || '');
            const lb = p.artist ? `${p.artist} — ${p.title}` : p.title || `Track ${t.index + 1}`;
            const myMusicIds = useCatalogStore.getState().myMusicIds;
            const inMy = myMusicIds.includes(Number(t.id));
            return (
              <div
                key={t.id ?? i}
                role={pending ? undefined : 'button'}
                tabIndex={pending ? -1 : 0}
                aria-disabled={pending || undefined}
                aria-label={pending ? `${lb} — обрабатывается` : `Воспроизвести ${lb}`}
                className={`bl-track-row${pending ? ' bl-track-row-pending' : ''}`}
                onClick={() => { if (pending) {return;} play(t.index); }}
                onKeyDown={(e) => {
                  if (pending) {return;}
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    play(t.index);
                  }
                }}
                style={{
                  display: 'flex', alignItems: 'center', padding: '6px 10px', borderRadius: T.r,
                  marginBottom: 2, background: a ? T.orangeD : T.surface,
                  border: `1px solid ${a ? T.orange + '22' : T.border}`, cursor: pending ? 'default' : 'pointer',
                }}
              >
                <span className="bl-track-cover">
                  <CoverArt url={t.coverArtUrl} title={t.title} size={32} borderRadius={6} />
                  <span className="bl-track-play" aria-hidden="true">▶</span>
                </span>
                <span
                  style={{
                    flex: 1, fontSize: 12, overflow: 'hidden', textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap', color: a ? T.orange : T.text, marginLeft: 8,
                  }}
                >
                  {a && '▶ '}{lb}
                </span>
                {pending && (
                  <span style={{
                    marginLeft: 6, fontSize: 10, color: '#9a9a9a', flexShrink: 0,
                    animation: 'bl-pending-breathe 1.6s ease-in-out infinite',
                  }}>обработка…</span>
                )}
                {!pending && backRunning && (
                  <span style={{
                    fontSize: 9, fontWeight: 700, padding: '2px 5px', borderRadius: 3,
                    border: '1px solid #81ecec66', color: '#81ecec', letterSpacing: '0.05em',
                    flexShrink: 0, marginLeft: 6, animation: 'bl-pending-breathe 1.6s ease-in-out infinite',
                  }}>Back Vocal…</span>
                )}
                {(() => {
                  if (pending) {return null;}
                  const tc = (window as any).trackCatalog;
                  const ft = tc?.tracks?.find((tr: any) => String(tr.id) === String(t.id));
                  const sc = ft?.stemsData ? Object.keys(ft.stemsData).length : 0;
                  const slug = slugify(t.title || '');
                  const inTg = tgTracks.some(tg => tg.slug === slug);
                  if (inTg) {return <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 5px', borderRadius: 3, border: '1px solid #A855F766', color: '#A855F7', letterSpacing: '0.05em', flexShrink: 0, marginLeft: 6 }}>☁</span>;}
                  if (sc > 2) {return <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 5px', borderRadius: 3, border: '1px solid #4CAF5066', color: '#4CAF50', letterSpacing: '0.05em', flexShrink: 0, marginLeft: 6 }}>‹ FULL ›</span>;}
                  if (ft?.vocalsData || sc === 2) {return <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 5px', borderRadius: 3, border: '1px solid #FF8C0066', color: '#FF8C00', letterSpacing: '0.05em', flexShrink: 0, marginLeft: 6 }}>‹ DUO ›</span>;}
                  return null;
                })()}
                <div className="bl-track-actions">
                  {!inMy && !pending && <IB c={T.green} onClick={(e) => { e.stopPropagation(); useCatalogStore.getState().addToMyMusic(Number(t.id)); }}>+</IB>}
                  <IB c={T.red} onClick={(e) => { e.stopPropagation(); del(t.id, lb); }}>✕</IB>
                </div>
              </div>
            );
          })
        )}
        {ghosts.map(g => <GhostTrackCard key={g.id} ghost={g} />)}
      </div>
    </div>
  );
}
