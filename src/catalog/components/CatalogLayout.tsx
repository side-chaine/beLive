import { useCallback, useEffect, useState, useRef } from 'react';
import './CatalogLayout.css';
import { CoverArt } from '../../components/CoverArt';
import { UploadPanel } from '../../components/UploadPanel';
import { useTrackStore } from '../../stores/track.store';
import { loadTrack, deleteTrack } from '../../services/track.actions';
import { handleZipFileSelect } from '../../services/upload.actions';
import { useCatalogStore } from '../store/catalog.store';
import { useDeckStore } from '../../stores/deck.store';
import { useSyncStore } from '../../sync/store/sync.store';
import { useUIStore } from '../../stores/ui.store';
import { useSwipe } from '../hooks/useSwipe';
import { CatalogContent } from './CatalogContent';
import { PortPanel } from './PortPanel';
import { T, colBase } from '../theme';
import { TrackCard } from './TrackCard';
import { wasLyricsPrompted, markLyricsPrompted } from '../lyricsPrompt';
import { initAudioAnalysisTriggers, scanLibraryForAnalysis } from '../../services/audio-analysis-queue.service';
import { tracksWord } from '../camelot-wheel';

interface Props { color: string; onClose: () => void; } // deploy-force





export function CatalogLayout({ color, onClose }: Props) {
  const tracks = useTrackStore(s => s.tracksMeta);
  const currentIdx = useTrackStore(s => s.currentTrackIndex);
  const store = useCatalogStore();
  const {
    playlists,
    syncMyMusicFromLegacy, syncPlaylistsFromLegacy,
    startBuildingPlaylist, savePlaylist, deletePlaylist, removeTrackFromPlaylist, loadPlaylist,
    cancelBuilding, isBuilding, buildingName, setBuildingName,
    buildingTracks, editingPlaylistId, startEditingPlaylist,
    addRecentTrack,
  } = store;

  // ADD21-C: раскрытые плейлисты-группы (локальное состояние колонки)
  const [expandedPlaylists, setExpandedPlaylists] = useState<number[]>([]);
  const togglePlaylist = useCallback((id: number) => {
    setExpandedPlaylists((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);
  const [zipBusy, setZipBusy] = useState(false);
  const [zipProgress, setZipProgress] = useState(0);
  const zipBusyRef = useRef(false);
  const [showManual, setShowManual] = useState(false);
  const [pendingLyricsTrackId, setPendingLyricsTrackId] = useState<number|null>(null);
  const [pendingLyricsTitle, setPendingLyricsTitle] = useState('');
  const safetyTimedOut = useRef(false); // guard: safety timeout already reset UI

  const gridRef = useRef<HTMLDivElement>(null);
  const activeFeedColumn = useUIStore(s => s.activeFeedColumn);
  const setActiveFeedColumn = useUIStore(s => s.setActiveFeedColumn);
  const catalogTab = useUIStore(s => s.catalogTab);
  const setCatalogTab = useUIStore(s => s.setCatalogTab);
  const goToUpload = useCallback(() => {
    setCatalogTab('upload');
    setActiveFeedColumn(2);
  }, [setCatalogTab, setActiveFeedColumn]);

  useEffect(() => {
    const el = gridRef.current;
    if (!el) {return;}
    const onScroll = () => { const idx = Math.round(el.scrollLeft / el.clientWidth); if (idx !== activeFeedColumn) {setActiveFeedColumn(idx);} };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [activeFeedColumn, setActiveFeedColumn]);

  useSwipe(gridRef, {
    onSwipeLeft: () => { const n = Math.min(activeFeedColumn + 1, 2); if (n !== activeFeedColumn) { setActiveFeedColumn(n); gridRef.current?.scrollTo({ left: n * (gridRef.current?.clientWidth || 0), behavior: 'smooth' }); } },
    onSwipeRight: () => { const n = Math.max(activeFeedColumn - 1, 0); if (n !== activeFeedColumn) { setActiveFeedColumn(n); gridRef.current?.scrollTo({ left: n * (gridRef.current?.clientWidth || 0), behavior: 'smooth' }); } },
  });

  useEffect(() => {
    if (activeFeedColumn === 0 || !window.history) {return;}
    window.history.replaceState({ catalog: true, column: activeFeedColumn }, '');
    const onPop = () => {
      setActiveFeedColumn(0);
      window.history.replaceState({ catalog: true, column: 0 }, '');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [activeFeedColumn, setActiveFeedColumn]);

  useEffect(() => {
    const dh = (e: Event) => { const d = (e as CustomEvent).detail; if (d?.tab) {useDeckStore.setState({ activeTabId: d.tab, expanded: d.expanded ?? true });} };
    const ch = () => onClose();
    document.addEventListener('deck-set-tab', dh);
    document.addEventListener('catalog-close', ch);
    return () => { document.removeEventListener('deck-set-tab', dh); document.removeEventListener('catalog-close', ch); };
  }, [onClose]);

  useEffect(() => { syncMyMusicFromLegacy(); syncPlaylistsFromLegacy(); }, []);

  // C1.1 + C1.2 ADD9: индекс Камелота (счётчики/фильтр) + авто-анализ.
  // При открытии каталога — дозаполняем библиотеку; импорт (track-saved) → в очередь;
  // tracks-changed (zip/TG/MVSEP/анализ) → перечитать индекс + дозаполнить недостающее.
  const reloadCamelotLibrary = useCatalogStore(s => s.reloadCamelotLibrary);
  useEffect(() => {
    reloadCamelotLibrary();
    void scanLibraryForAnalysis();
    const offAnalysisTriggers = initAudioAnalysisTriggers();
    const onTracks = () => { reloadCamelotLibrary(); };
    document.addEventListener('tracks-changed', onTracks);
    document.addEventListener('track-saved', onTracks);
    return () => {
      offAnalysisTriggers();
      document.removeEventListener('tracks-changed', onTracks);
      document.removeEventListener('track-saved', onTracks);
    };
  }, [reloadCamelotLibrary]);

  // Listen for track-saved event to open upload tab (Listener #2 of 2)
  // Listener #1 (ghost cleanup) lives in CatalogContent.tsx. НЕ объединять.
  useEffect(() => {
    const handler = (e: Event) => {
      const d = (e as CustomEvent).detail;
      if (!d) { return; }
      if (d.hasLyrics) {
        setActiveFeedColumn(1);
        return;
      }
      if (wasLyricsPrompted(d.trackId)) { return; }
      markLyricsPrompted(d.trackId);
      setPendingLyricsTrackId(d.trackId);
      setPendingLyricsTitle(d.title || '');
      setShowManual(true);
      goToUpload();
    };
    document.addEventListener('track-saved', handler);
    return () => document.removeEventListener('track-saved', handler);
  }, [goToUpload]);

  // P2: placeholder готов сразу после submit — модалку текста показываем не дожидаясь стемов.
  useEffect(() => {
    const handler = (e: Event) => {
      const d = (e as CustomEvent).detail;
      if (!d || d.trackId == null) { return; }
      if (wasLyricsPrompted(d.trackId)) { return; }
      markLyricsPrompted(d.trackId);
      setPendingLyricsTrackId(d.trackId);
      setPendingLyricsTitle(d.title || '');
      setShowManual(true);
      goToUpload();
    };
    document.addEventListener('mvsep-placeholder-created', handler);
    return () => document.removeEventListener('mvsep-placeholder-created', handler);
  }, [goToUpload]);

  const play = useCallback((index: number) => {
    loadTrack(index, { autoplay: true, openSyncEditor: false });
    (window as any).beLiveSwitchMode?.('rehearsal');
    useSyncStore.getState().closeSync();
    useDeckStore.setState({ expanded: true, activeTabId: 'mix' });
    const tr = tracks[index]; if (tr?.id) {addRecentTrack(Number(tr.id));}
    onClose();
  }, [onClose, addRecentTrack, tracks]);

  const step = useCallback((dir: 1 | -1) => {
    if (!tracks.length) {return;}
    const next = ((currentIdx ?? 0) + dir + tracks.length) % tracks.length;
    loadTrack(next, { autoplay: true });
    const tr = tracks[next];
    if (tr?.id) {useCatalogStore.getState().selectTrack(Number(tr.id));}
    (window as any).beLiveSwitchMode?.('rehearsal');
    useSyncStore.getState().closeSync();
    useDeckStore.setState({ expanded: true, activeTabId: 'mix' });
  }, [tracks, currentIdx]);

  const del = useCallback((id: string | number, l: string) => {
    if (!confirm(`Delete "${l}"?`)) {return;}
    deleteTrack(Number(id));
    useTrackStore.getState().removeTrack(String(id));
    useCatalogStore.getState().selectTrack(null);
  }, []);

  const handleZip = useCallback(async (file: File, onProgress?: (pct: number) => void) => {
    if (zipBusyRef.current) {return;}
    zipBusyRef.current = true;
    // Guard: skip if already processing (dropzone blocks via zipBusy check separately)
    setZipBusy(true);
    setZipProgress(0);
    safetyTimedOut.current = false;

    // Safety timeout: force-reset zipBusy after 60s if stuck (SceneImport can take 45s+)
    const safetyTimer = setTimeout(() => {
      console.warn('[ZIP] safety timeout — forcing zipBusy=false');
      safetyTimedOut.current = true;
      zipBusyRef.current = false;
      setZipBusy(false);
    }, 60000);

    try {
      await handleZipFileSelect(file, (pct) => { setZipProgress(pct); onProgress?.(pct); });
      clearTimeout(safetyTimer);
      setTimeout(() => document.dispatchEvent(new CustomEvent('tracks-changed', { detail: { source: 'catalog' } })), 2000)
    } catch (err) {
      console.error('[ZIP] handleZip error:', err);
      clearTimeout(safetyTimer);
      alert('ZIP failed.');
    } finally {
      if (import.meta.env.DEV) {console.log('[ZIP] finally called, timedOut=', safetyTimedOut.current);}
      zipBusyRef.current = false;
      clearTimeout(safetyTimer);
      if (!safetyTimedOut.current) {
        setTimeout(() => {
          setZipBusy(false);
          setZipProgress(0);
        }, 800);
      }
    }
  }, []); // no deps — zipBusy/zipProgress are stable setters

  // TG download — не используется в текущей версии (будет восстановлен позже)

  return (
    <div onClick={e => e.stopPropagation()} style={{
      position: 'absolute', inset: 0,
      background: T.bg,
      display: 'flex', flexDirection: 'column',
      color: T.text, fontFamily: 'system-ui, -apple-system, sans-serif',
    }}>
      {/* Grid — fills remaining space */}
      <div ref={gridRef} className="bl-catalog-grid" style={{ flex: 1, minHeight: 0, padding: '8px 16px 0' }}>

        {/* ═══ COL 0: TRACK CARD (C1.0) ═══ */}
        <div className="bl-catalog-col" style={colBase}>
          <TrackCard selectedTrackId={store.selectedTrackId} onDelete={del} />
        </div>

        {/* ═══ COL 1: CATALOG CENTER (search + tracks + TG) ═══ */}
        <div className="bl-catalog-col" style={colBase}>
          <CatalogContent
            color={color}
            handleZip={handleZip}
            play={play}
            del={del}
          />
        </div>

        {/* ═══ COL 2: CATALOG ═══ */}
        <div className="bl-catalog-col" style={colBase}>
          {/* ADD19 (§1): «Загрузка» больше не текст-таб — кнопка-пилюля «+ Добавить трек» (та же goToUpload) */}
          <div style={{ display:'flex', gap:6, marginBottom:8, flexShrink:0, alignItems:'center' }}>
            <button
              type="button"
              data-testid="playlists-tab"
              onClick={()=>setCatalogTab('my-music')}
              className={`bl-pl-tab${catalogTab==='my-music' ? ' bl-pl-tab--active' : ''}${catalogTab==='upload' ? ' bl-pl-tab--return' : ''}`}
            >
              <span className="bl-pl-tab-label">ПЛЕЙЛИСТЫ</span>
              <span className="bl-pl-tab-count" data-testid="playlists-count">{playlists.length}</span>
            </button>
            <button
              type="button"
              data-bl-hint-target="upload"
              data-testid="add-track-btn"
              aria-pressed={catalogTab==='upload'}
              aria-label="Добавить трек"
              onClick={goToUpload}
              className={`bl-add-track${catalogTab==='upload' ? ' bl-add-track--dim' : ''}`}
            ><span className="bl-add-track-plus">+</span> Добавить трек</button>
          </div>

          <div style={{ display:catalogTab==='my-music'?'flex':'none', flexDirection:'column', flex:1, minHeight:0 }}>
            <div className="bl-catalog-scroll" style={{ flex:1, overflow:'auto', paddingRight:2 }}>
              {!isBuilding && (
                <div onClick={()=>startBuildingPlaylist()} data-testid="new-playlist-btn" className="bl-pl-new">
                  <span className="bl-pl-new-plus">+</span>
                  <span className="bl-pl-new-text">
                    <span className="bl-pl-new-title">Новый плейлист</span>
                    <span className="bl-pl-new-sub">дай название и отметь треки плюсиками</span>
                  </span>
                </div>
              )}
              {isBuilding && (
                <div data-testid="playlist-editor-card" className="bl-pl-editor">
                  <input className="bl-pl-editor-input" value={buildingName} onChange={e=>setBuildingName(e.target.value)} placeholder="Название плейлиста" autoFocus />
                  <div data-testid="playlist-editor-status" className="bl-pl-editor-status">{editingPlaylistId != null ? 'Редактирование' : 'Новый плейлист'} · {buildingTracks.length} треков</div>
                  <div className="bl-pl-editor-actions">
                    <button data-testid="playlist-editor-save" className="bl-pl-editor-save" onClick={savePlaylist} disabled={buildingTracks.length===0}>Сохранить</button>
                    <button data-testid="playlist-editor-cancel" className="bl-pl-editor-cancel" onClick={cancelBuilding}>Отмена</button>
                    {editingPlaylistId != null && (
                      <button
                        type="button"
                        data-testid="playlist-editor-delete"
                        className="bl-pl-editor-delete"
                        aria-label={`Удалить плейлист: ${buildingName || 'без названия'}`}
                        onClick={() => { deletePlaylist(editingPlaylistId); cancelBuilding(); }}
                      >✕ Удалить</button>
                    )}
                  </div>
                </div>
              )}
              {playlists.length===0&&!isBuilding&&(
                <div className="bl-pl-empty">Пока нет плейлистов. Нажми «+ Новый плейлист» и отметь треки плюсиками в каталоге.</div>
              )}
              {playlists.map(p=>{
                const open = expandedPlaylists.includes(p.id);
                const covers = p.tracks.slice(0,4).map(entry => tracks.find(x=>Number(x.id)===entry.trackId)?.coverArtUrl ?? null);
                const n = Math.min(p.tracks.length, 4);
                return (
                  <div key={p.id} className="bl-pl-group" data-testid={`playlist-group-${p.id}`}>
                    <div className={`bl-pl-head${open ? ' open' : ''}`} data-testid={`playlist-row-${p.id}`} onClick={()=>togglePlaylist(p.id)}>
                      <div className={`bl-pl-mosaic bl-pl-mosaic--${n}`} data-testid={`playlist-mosaic-${p.id}`}>
                        {n === 0 && <span className="bl-pl-mosaic-empty">♪</span>}
                        {covers.slice(0, n).map((url, idx) => (
                          <span key={idx} className="bl-pl-mosaic-cell">
                            {url ? <img src={url} alt="" /> : <span className="bl-pl-mosaic-fallback">{idx + 1}</span>}
                          </span>
                        ))}
                      </div>
                      <div className="bl-pl-info">
                        <span className="bl-pl-name">{p.name}</span>
                        <span className="bl-pl-meta" data-testid={`playlist-meta-${p.id}`}>{p.tracks.length} {tracksWord(p.tracks.length)}</span>
                      </div>
                      <div className="bl-pl-actions" onClick={(e)=>e.stopPropagation()}>
                        <button type="button" className="bl-pl-play" aria-label={`Загрузить плейлист: ${p.name}`} onClick={()=>loadPlaylist(p.id)}>▶</button>
                        <button type="button" className="bl-pl-edit" aria-label={`Редактировать плейлист: ${p.name}`} onClick={()=>startEditingPlaylist(p.id)}>✎</button>
                      </div>
                    </div>
                    {open && (
                      <div className="bl-pl-tracks" data-testid={`playlist-tracks-${p.id}`}>
                        {p.tracks.map(entry=>{
                          const meta = tracks.find(x=>Number(x.id)===entry.trackId);
                          return (
                            <div key={entry.trackId} className="bl-pl-track" onClick={()=>{ if(meta){play(meta.index);} else {loadPlaylist(p.id);} }}>
                              <CoverArt url={meta?.coverArtUrl ?? null} title={entry.title} size={24} borderRadius={5} />
                              <span className="bl-pl-track-title">{entry.title}</span>
                              <button
                                type="button"
                                className="bl-pl-track-remove"
                                data-testid={`playlist-track-remove-${p.id}-${entry.trackId}`}
                                aria-label={`Убрать из плейлиста: ${entry.title}`}
                                onClick={(e)=>{ e.stopPropagation(); removeTrackFromPlaylist(p.id, entry.trackId); }}
                              >✕</button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
              <div className="bl-pl-sep" />
              <div className="bl-pl-nav">
                <button type="button" className="bl-pl-nav-btn" onClick={()=>step(-1)}>‹ Prev</button>
                <button type="button" className="bl-pl-nav-btn" onClick={()=>step(1)}>Next ›</button>
              </div>
            </div>
          </div>
          {/* ── Upload tab: PORT + Manual upload ── */}
          <div className="bl-catalog-scroll" style={{ display:catalogTab==='upload'?'flex':'none', flexDirection:'column', flex:1, minHeight:0, overflow:'auto', gap:8 }}>
            <PortPanel onZip={handleZip} zipBusy={zipBusy} zipProgress={zipProgress} />

            {/* Manual upload toggle */}
            <div onClick={()=>setShowManual(!showManual)} style={{ padding:'6px 10px', cursor:'pointer', color:T.dim, fontSize:11, borderRadius:T.r, marginTop:8, background:showManual?T.surfaceH:'transparent' }}>
              {showManual?'▲ Ручная загрузка':'▶ Ручная загрузка'}
            </div>
            {showManual&&<div style={{ marginTop:8 }}>
              <UploadPanel autoOpenLyrics={pendingLyricsTrackId!==null} pendingTrackId={pendingLyricsTrackId} pendingTrackTitle={pendingLyricsTrackId?pendingLyricsTitle:null} onClose={()=>{setPendingLyricsTrackId(null);setPendingLyricsTitle('');setShowManual(false);setActiveFeedColumn(1);}} onSaved={()=>{setPendingLyricsTrackId(null);setPendingLyricsTitle('');setShowManual(false);setActiveFeedColumn(1);}} />
            </div>}
          </div>
        </div>
      </div>
      <div className="bl-catalog-dots">
        {[0,1,2].map(i=>(<div key={i} style={{ width:6, height:6, borderRadius:'50%', background:i===activeFeedColumn?'#FF8C00':'rgba(255,255,255,0.2)', transition:'background 0.2s' }} />))}
      </div>
    </div>
  );
}



// @TC-088: Sec replaced by FeedLayout — kept for potential rollback
// function Sec(...) { ... }
/* function Sec({ s, play, tracks, idx, rec }: { s: ShowcaseSection; play: (i: number) => void; tracks: any[]; idx: number; rec: number[] }) {
  ...
} */
