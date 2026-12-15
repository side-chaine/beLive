import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AudioCrashModal, useAudioContextHealth, getTransport, StemDegradedBanner } from './audio/engine-v3';
// retired: audio.bridge → audio-events (main.tsx)
// retired: lyrics.bridge → lyrics-events in main.tsx
// retired: markers.bridge → markers-events
// retired: track.bridge → track-events
// retired: cover-theme.bridge → cover-events
// retired: stem-reactive.bridge → stem-reactive events in main.tsx
import { initTrackEventListeners } from './services/track.actions';
import { CatalogPanel } from './components/CatalogPanel';
import { Header } from './components/Header';
import { WagonTrain } from './components/WagonTrain';
import { RehearsalLyrics } from './components/RehearsalLyrics';
import { TonOverlay } from './components/ton/TonOverlay';
import { KaraokeLyricsBoard } from './components/KaraokeLyricsBoard';
import { LiveSubtitle } from './components/LiveSubtitle';
import { CameraPreview } from './components/CameraPreview';
import { LiveControls } from './components/LiveControls';
import { ControlDeck } from './components/ControlDeck';
import { BillyDock } from './components/BillyDock/BillyDock';
import { AiCoachPanel } from './features/ai-coach';
import { Sandbox702Layer } from './sandbox702/Sandbox702Layer';
import { PitchVizBridge } from './sandbox702/PitchVizBridge';
// TC-PITCH-04: Removed PianoOverlay import (now PitchTab in dock)

// retired: textStyle.bridge → text-style-events (main.tsx)

// retired: plate.bridge → plate-events
// retired: performance.bridge

import { initBillyBridge } from './billy/billy.service';
// retired: takes.bridge → takes-events in main.tsx

import { useSyncStore } from './sync/store/sync.store';
import BlockEditorModal from './blocks/components/BlockEditorModal';
import SyncEditorPanel from './sync/components/SyncEditorPanel';
import { SyncLyrics } from './sync/components/SyncLyrics';
// retired: sync.bridge → useSyncStore directly

// retired: time-sync
import { initTriggerVisualService } from './triggers/trigger-visual.service';
import { TriggerDebugOverlay } from './triggers/TriggerDebugOverlay';
import { PlaybackPerfOverlay } from './components/PlaybackPerfOverlay';
import { TrackInfoBoard } from './components/TrackInfoBoard/TrackInfoBoard';
import { useTrackInfoStore } from './stores/trackInfo.store';
import { useModeStore } from './stores/mode.store';
import { useBackgroundManagers } from './hooks/useBackgroundManagers';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { usePerformanceTier } from './hooks/usePerformanceTier';
// retired: monitor.bridge → monitor-events (main.tsx)

import { BlockScenesModal } from './components/BlockScenesModal';
import { useShowStore } from './stores/show.store';
import { ShowEditor } from './components/Show/ShowEditor';
import { FeatureOverlay } from './components/Show/FeatureOverlay';
import { PresenterDock } from './components/Show/PresenterDock';
import { useAppStore } from './stores/app.store';
import { authService } from './services/auth.service';
import { WelcomePage } from './components/welcome/WelcomePage';
import { LoadingSplash } from './components/welcome/LoadingSplash';
import { SplashSimple } from './components/welcome/SplashSimple';
import { StartCarousel } from './components/start/StartCarousel';
import { UserRoom } from './components/profile/UserRoom';
import { useUIStore } from './stores/ui.store';
import { useUserProfileStore } from './stores/user-profile.store';
import { mvsepPollingService } from './services/mvsep-polling.service';
import { FeedScreen } from './feed/FeedScreen';
import { useFeedStore } from './catalog/feed/feed.store';
import { useHasTrack } from './stores/track.store';
import { useLyricsStore } from './stores/lyrics.store';
import { useMarkersStore } from './stores/markers.store';
// retired: metrics.bridge → metrics data frozen in store

import { initSyncLifecycle } from './services/metrics-sync.service';
import { handleRehearsalDeepLink, connectRehearsalSession } from './Rehearsal/services/deep-link.service';

// Guided tour is deliberately OFF the critical path: the chunk is requested
// only after the splash has finished and the app surface is live. Nothing from
// src/hints/ (except the tiny settings store) is pulled into first paint.
const HintLayer = lazy(() => import('./hints/HintLayer').then((m) => ({ default: m.HintLayer })));

export function isRehearsalSceneReady(
  hasTrack: boolean,
  linesCount: number,
  markersCount: number,
): boolean {
  return hasTrack && linesCount > 0 && markersCount > 0;
}

export default function App() {
  const mode = useModeStore((s) => s.mode);
  const syncOpen = useSyncStore((s) => s.open);
  const trackInfoOpen = useTrackInfoStore((s) => s.isOpen);
  const showActive = useShowStore(s => s.activeMode !== 'entry' && !s.featureActive && !s.isPresenting);
  const isPresenting = useShowStore(s => s.isPresenting);
  const featureActive = useShowStore(s => s.featureActive);
  useBackgroundManagers();
  useKeyboardShortcuts();
  usePerformanceTier();
  const { isHealthy } = useAudioContextHealth(getTransport()!);

  const surface = useAppStore(s => s.surface);
  const authChecked = useAppStore(s => s.authChecked);
  const appMode = useUIStore(s => s.appMode);
  // MP-05: сцена репетиции (плашка, PitchLine, Билли) живёт только с треком.
  const hasTrack = useHasTrack();
  const catalogOpen = useUIStore((s) => s.catalogOpen);
  const linesCount = useLyricsStore((s) => s.lines.length);
  const markersCount = useMarkersStore((s) => s.markers.length);
  const rehearsalSceneReady = isRehearsalSceneReady(hasTrack, linesCount, markersCount);

  useEffect(() => {
    if (surface !== 'app') {return;}
    initTrackEventListeners();
    // const cleanupAudio = initAudioBridge();  // retired → audio-events in main.tsx
    // const cleanupLyrics = initLyricsBridge();  // retired → lyrics-events in main.tsx
    // const cleanupSync = initSyncBridge();  // retired → useSyncStore directly
    // const cleanupTimeSync = initTimeSync();  // retired
    const cleanupTrigger = initTriggerVisualService();
    // const cleanupStemReactive = initStemReactiveBridge();  // retired → stem-reactive events in main.tsx
    // const cleanupTextStyle = initTextStyleBridge();  // retired → text-style-events in main.tsx
    // const cleanupPerformance = initPerformanceBridge();  // retired
    const cleanupBilly = initBillyBridge();
    // retired: takes.bridge → takes-events in main.tsx
    // const cleanupExercise = initExerciseBridge();  // retired — exercise-events in main.tsx
    // const cleanupMonitor = initMonitorBridge();  // retired → monitor-events in main.tsx
    // const cleanupMetrics = initMetricsBridge();  // retired
    const cleanupMetricsSync = initSyncLifecycle();

    // MVSEP: Resume orphaned stem separation jobs after tab close
    setTimeout(() => {
      mvsepPollingService.resumeOrphanedJobs().catch((err) => {
        console.error('[MVSEP] Boot resume failed:', err);
      });
    }, 2000); // Delay: IDB needs to be ready

    return () => {
      // cleanupAudio();  // retired
      // cleanupLyrics();  // retired → lyrics-events in main.tsx
      // cleanupSync();  // retired
      cleanupTrigger();
      // cleanupStemReactive();  // retired → stem-reactive events in main.tsx
      // cleanupPerformance();  // retired
      cleanupBilly();
      // cleanupTakes();  // retired → takes-events in main.tsx
      // cleanupExercise();  // retired
      // cleanupMetrics();  // retired
      cleanupMetricsSync();
    };
  }, [surface]);

  // Surface-reactive class — синхронизирует html класс с surface
  useEffect(() => {
    const html = document.documentElement;
    if (surface === 'welcome') {
      html.classList.add('bl-surface-welcome');
    } else {
      html.classList.remove('bl-surface-welcome');
    }
    return () => html.classList.remove('bl-surface-welcome');
  }, [surface]);

  // Auth check — ALWAYS settles. `authChecked` gates the whole app render, so a
  // rejected promise used to leave the app blank behind the fading splash.
  // `refreshSession` is now bounded; this catch is the second, final guard.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    let stopKeepAlive: (() => void) | undefined;
    let disposed = false;

    const settle = (isValid: boolean) => {
      useAppStore.getState().setSurface(isValid ? 'app' : 'welcome');
      useAppStore.getState().setAuthChecked(true);
      // JWT живёт 15 минут — продлеваем заранее, чтобы API не падал с 401
      if (isValid && !disposed) {stopKeepAlive = authService.startSessionKeepAlive();}
    };

    if (params.has('auth')) {
      authService.handleCallback(params)
        .then(async (data) => {
          if (data) {
            const { useUserProfileStore } = await import('./stores/user-profile.store');
            useUserProfileStore.getState().createOAuthProfile(data);
          } else {
            console.warn('[auth] handleCallback returned null!');
          }
          useAppStore.getState().setSurface('app');
          useAppStore.getState().setAuthChecked(true);
          window.history.replaceState({}, '', '/');
        })
        .catch((e) => {
          console.warn('[auth] handleCallback failed:', e);
          settle(false);
        });
      return;
    }
    if (params.has('auth_error')) {
      console.warn('[auth] OAuth error:', params.get('auth_error'));
      window.history.replaceState({}, '', '/');
    }
    authService.checkExistingAuth()
      .then(settle)
      .catch((e) => {
        console.warn('[auth] checkExistingAuth failed:', e);
        settle(false);
      });

    return () => { disposed = true; stopKeepAlive?.(); };
  }, []);

  // Auto-catalog
  const openedCatalogRef = useRef(false);
  useEffect(() => {
    if (surface === 'app' && !openedCatalogRef.current) {
      const { isReturning } = useUserProfileStore.getState();
      if (!isReturning) {
        useUIStore.getState().setCatalogOpen(true);
      }
      openedCatalogRef.current = true;
    }
  }, [surface]);

  // Rehearsal Video Bridge: Deep-link ?room= — создаёт bridge и плашку статуса
  useEffect(() => {
    handleRehearsalDeepLink().then((rehearsalLink) => {
      if (rehearsalLink) {
        connectRehearsalSession(rehearsalLink);
      }
    });
  }, []);

  // TC-107-14: Deep-link ?post= — scroll to post on feed
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const postId = params.get('post');
    if (!postId || surface !== 'app') {return;}

    const timer = setTimeout(() => {
      const { posts, fetchFeed } = useFeedStore.getState();
      if (posts.length === 0) {
        fetchFeed().then(() => {
          const found = useFeedStore.getState().posts.find(p => p.id === postId);
          if (!found) {
            console.warn(`[deep-link] Post ${postId} not found`);
          }
        });
      } else {
        const found = posts.find(p => p.id === postId);
        if (!found) {
          console.warn(`[deep-link] Post ${postId} not found or deleted`);
        }
      }
      const feedEl = document.querySelector('.aurora-stage');
      feedEl?.scrollTo({ top: 0, behavior: 'smooth' });
    }, 500);

    return () => clearTimeout(timer);
  }, [surface]);

  // Трёхэтапный старт (решение Никиты, 06.11):
  //   1) authChecked === false → простой загрузчик «beLive + точки» (SplashSimple),
  //      никакого видео/крыльев — только лёгкий фидбэк загрузки.
  //   2) authChecked && surface === 'welcome' → страница регистрации (WelcomePage).
  //      Видео-сплеш НЕ показываем — иначе он перекрывает регу (был баг на проде).
  //   3) authChecked && surface === 'app' → видео-сплеш с крыльями (LoadingSplash),
  //      затем приложение. Старт анимации ИМЕННО после реги/пропуска.
  const [splashGone, setSplashGone] = useState(false);
  useEffect(() => {
    if (!import.meta.env.DEV) return
    const trackId = new URLSearchParams(window.location.search).get('rehearseTrack')
    if (!trackId) return
    void (async () => {
      const { getAllTracks } = await import('./services/idb.service')
      const { loadTrack } = await import('./services/track.actions')
      const records = await getAllTracks()
      const index = records.findIndex((r) => String(r.id) === trackId)
      if (index < 0) return
      (window as any).trackCatalog = { tracks: records, currentTrackIndex: index }
      useUserProfileStore.getState().setAuthChecked(true)
      useUserProfileStore.getState().setSurface('app')
      useModeStore.getState().setMode('rehearsal')
      useUIStore.getState().setCatalogOpen(false)
      setSplashGone(true)
      // eslint-disable-next-line no-console
      console.log('[dev-rehearsal]', JSON.stringify({ trackId, index }))
      await loadTrack(index, { autoplay: false, openSyncEditor: false })
    })()
  }, [])
  const showVideoSplash = !splashGone && authChecked && surface === 'app';
  const splash = showVideoSplash ? (
    <LoadingSplash authReady={authChecked} onComplete={() => setSplashGone(true)} />
  ) : null;

  return (
    <>
      {!authChecked && <SplashSimple />}
      {authChecked && (surface === 'welcome' ? <WelcomePage /> : (
        <>
          <Header />
          <CatalogPanel />
          {appMode === 'feed' ? <FeedScreen /> : (
          <div id="belive-react" data-track-info={trackInfoOpen ? 'active' : 'inactive'}>
          <BlockEditorModal />
          <BlockScenesModal />
          {mode === 'rehearsal' && !catalogOpen && !syncOpen && !showActive && !featureActive && (
            <>
              {/* C61: витрина возможностей на пустой сцене (место бывшей
                  надписи Welcome). Сама скрывается, когда загружен трек. */}
              <StartCarousel enabled={splashGone} />
              {rehearsalSceneReady && (
                <>
                  <div data-wagon-train-wrapper>
                    <WagonTrain />
                  </div>
                  <RehearsalLyrics />
                </>
              )}
              {/* Питч-анализатор монтируется внутри слоя 902 (Sandbox702Layer) —
                  он открывается кнопкой AI Coach. Отдельного монтажа здесь нет. */}
            </>
          )}
          {syncOpen && !showActive && !featureActive && <SyncLyrics />}
          {(mode === 'karaoke' || mode === 'concert') && !showActive && !featureActive && <KaraokeLyricsBoard />}
          {!showActive && !featureActive && <CameraPreview />}
          {!showActive && !featureActive && <LiveSubtitle />}
          {!showActive && !featureActive && <LiveControls />}
          {syncOpen ? (
            <SyncEditorPanel />
          ) : showActive ? (
            <ShowEditor />
          ) : (
            <ControlDeck />
          )}
          {featureActive && <FeatureOverlay />}
          {isPresenting && <PresenterDock />}
          {!catalogOpen && !showActive && !featureActive && <BillyDock />}
          {rehearsalSceneReady && mode === 'rehearsal' && !catalogOpen && !syncOpen && !showActive && !featureActive && <AiCoachPanel />}
          <TonOverlay />
          {/* 902 · песок: левая колонка телеметрии + правая колонка Билли в одном каркасе.
              Без ?s702=1 слой не рендерится и не публикует CSS-переменные. */}
          {/* P0 · headless-бридж кадров питча → pitchViz.store (полотно). Только под ?s702=1. */}
          {typeof window !== 'undefined' && rehearsalSceneReady && mode === 'rehearsal' && !catalogOpen && !syncOpen && !showActive && !featureActive && <PitchVizBridge />}
          <Sandbox702Layer active={splashGone && surface === 'app' && rehearsalSceneReady && mode === 'rehearsal' && !catalogOpen && !syncOpen && !showActive && !featureActive} />
          {!showActive && !featureActive && <TriggerDebugOverlay />}
          {!showActive && !featureActive && <PlaybackPerfOverlay />}
          <AudioCrashModal visible={!isHealthy} />
          {/* C1–C3 (PR-2): немодальный баннер деградации стемов. Не блокирует UI. */}
          <StemDegradedBanner />
          {trackInfoOpen && <TrackInfoBoard />}
          {surface === 'profile' && <UserRoom />}
        </div>
          )}
        </>
      ))}
      {splashGone && surface === 'app' && (
        <Suspense fallback={null}>
          <HintLayer />
        </Suspense>
      )}
      {splash}
    </>
  );
}

