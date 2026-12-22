/**
 * Rehearsal Recorder (C2 · P1): обычная репетиция → журнал (practice_log).
 *
 * - Отдельный слот от сценарной практики: `active`-кэш в idb.ts не используется;
 *   пишем напрямую через getDB/tx/req и сериализуем через enqueueWrite из './idb'.
 * - Best-effort: ошибки IDB глотаются, плеер не ломают.
 * - Активное время без пауз; пауза > 5 мин закрывает сессию; heartbeat 30 с.
 * - Сессия < 60 с активного времени → 'cancelled' (не считается).
 */
import { getDB, tx, req } from '../idb.service';
import { enqueueWrite } from './idb';
import { localDay } from './date';
import { useAudioStore } from '../../stores/audio.store';
import { useTrackStore } from '../../stores/track.store';
import { useModeStore } from '../../stores/mode.store';
import { usePracticeStore } from '../../stores/practice-session.store';
import { useUserProfileStore } from '../../stores/user-profile.store';
import type { SessionRecord } from './types';

const STORE = 'practice_log';
const HEARTBEAT_MS = 30_000;
const PAUSE_CLOSE_MS = 5 * 60_000;
const MIN_SESSION_MS = 60_000;
const REACHED_FULL_RATIO = 0.9;

interface Acc {
  id: string;
  ownerId: string;
  trackId: string;
  title: string | null;
  artist: string | null;
  startedAt: number;
  lastTickAt: number | null;
  activeMs: number;
  rateStart: number;
  rateEnd: number;
  reachedFull: boolean;
  pauseTimer: ReturnType<typeof setTimeout> | null;
}

let acc: Acc | null = null;
let heartbeatId: ReturnType<typeof setInterval> | null = null;

function newId(): string {
  const c = globalThis.crypto as Crypto | undefined;
  if (c?.randomUUID) {return c.randomUUID();}
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function nowMs(): number {
  return Date.now();
}

function buildRecord(a: Acc, status: SessionRecord['status'], endedAt: number | null): SessionRecord {
  const lastSeenAt = endedAt ?? nowMs();
  return {
    id: a.id,
    kind: 'session',
    at: a.startedAt,
    day: localDay(new Date(a.startedAt)),
    ownerId: a.ownerId,
    startedAt: a.startedAt,
    endedAt,
    lastSeenAt,
    pausedMs: 0,
    durationMs: a.activeMs,
    status,
    trackId: a.trackId,
    trackTitle: a.title,
    trackArtist: a.artist,
    scenarioId: null,
    blockId: null,
    blockType: null,
    label: null,
    passes: 0,
    rateStart: a.rateStart,
    rateEnd: a.rateEnd,
    reachedFull: a.reachedFull,
    source: 'rehearsal',
  };
}

async function putRecord(rec: SessionRecord): Promise<void> {
  try {
    await enqueueWrite(async () => {
      const db = await getDB();
      await req(tx(db, STORE, 'readwrite').put(rec));
    });
  } catch {
    /* best-effort: журнал не ломает репетицию */
  }
}

/** Начислить активное время с прошлого тика; обновить rateEnd/reachedFull. */
function tick(): void {
  const a = acc;
  if (!a || a.lastTickAt === null) {return;}
  const now = nowMs();
  a.activeMs += Math.max(0, now - a.lastTickAt);
  a.lastTickAt = now;
  const audio = useAudioStore.getState();
  a.rateEnd = audio.playbackRate;
  if (!a.reachedFull && audio.duration > 0 && audio.currentTime >= REACHED_FULL_RATIO * audio.duration) {
    a.reachedFull = true;
  }
}

function clearTimers(): void {
  if (heartbeatId !== null) {clearInterval(heartbeatId); heartbeatId = null;}
  if (acc?.pauseTimer != null) {clearTimeout(acc.pauseTimer); acc.pauseTimer = null;}
}

/** Закрыть текущую сессию (если есть), записать и объявить rehearsal:recorded. */
function closeAcc(): void {
  const a = acc;
  if (!a) {return;}
  tick();
  acc = null;
  clearTimers();
  const endedAt = nowMs();
  const status: SessionRecord['status'] = a.activeMs >= MIN_SESSION_MS ? 'ended' : 'cancelled';
  void putRecord(buildRecord(a, status, endedAt));
  if (typeof document !== 'undefined') {
    document.dispatchEvent(new CustomEvent('rehearsal:recorded', {
      detail: { trackId: a.trackId, status, durationMs: a.activeMs, reachedFull: a.reachedFull },
    }));
  }
}

function startIfNeeded(): void {
  if (acc) {return;}
  const audio = useAudioStore.getState();
  const track = useTrackStore.getState().currentTrack;
  if (!audio.isPlaying || !track?.id || audio.duration <= 0) {return;}
  if (useModeStore.getState().mode !== 'rehearsal') {return;}
  if (usePracticeStore.getState().isActive) {return;}
  const now = nowMs();
  acc = {
    id: newId(),
    ownerId: useUserProfileStore.getState().currentUser?.id ?? 'guest',
    trackId: String(track.id),
    title: track.title ?? null,
    artist: track.artist ?? null,
    startedAt: now,
    lastTickAt: now,
    activeMs: 0,
    rateStart: audio.playbackRate,
    rateEnd: audio.playbackRate,
    reachedFull: false,
    pauseTimer: null,
  };
  heartbeatId = setInterval(() => {
    tick();
    // на паузе не пишем 'open' (нет активного времени) — меньше записей в очередь
    if (acc && acc.lastTickAt !== null) {void putRecord(buildRecord(acc, 'open', null));}
  }, HEARTBEAT_MS);
}

function onPlayback(): void {
  const audio = useAudioStore.getState();
  if (acc) {tick();}
  if (audio.isPlaying) {
    startIfNeeded();
    if (acc) {
      if (acc.pauseTimer != null) {clearTimeout(acc.pauseTimer); acc.pauseTimer = null;}
      if (acc.lastTickAt === null) {acc.lastTickAt = nowMs();}
    }
    return;
  }
  if (acc) {
    acc.lastTickAt = null;
    if (acc.pauseTimer != null) {clearTimeout(acc.pauseTimer);}
    acc.pauseTimer = setTimeout(() => { closeAcc(); }, PAUSE_CLOSE_MS);
  }
}

function onTrackChange(): void {
  const id = String(useTrackStore.getState().currentTrack?.id ?? '');
  if (acc && acc.trackId !== id) {
    closeAcc();
    if (useAudioStore.getState().isPlaying) {startIfNeeded();}
  }
}

function onModeChange(): void {
  if (useModeStore.getState().mode !== 'rehearsal') {closeAcc();}
}

/**
 * Подписки записывающего рекордера. Возвращает cleanup (закрывает сессию и снимает подписки).
 */
export function initRehearsalRecorder(): () => void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {return () => {};}

  const unsubAudio = useAudioStore.subscribe(onPlayback);
  const unsubTrack = useTrackStore.subscribe(onTrackChange);
  const unsubMode = useModeStore.subscribe(onModeChange);
  const onPracticeStarted = (): void => { closeAcc(); };
  const onVisibility = (): void => { if (document.visibilityState === 'hidden') {closeAcc();} };
  const onPageHide = (): void => { closeAcc(); };

  document.addEventListener('practice:started', onPracticeStarted);
  document.addEventListener('visibilitychange', onVisibility);
  window.addEventListener('pagehide', onPageHide);
  startIfNeeded();

  return () => {
    closeAcc();
    unsubAudio();
    unsubTrack();
    unsubMode();
    document.removeEventListener('practice:started', onPracticeStarted);
    document.removeEventListener('visibilitychange', onVisibility);
    window.removeEventListener('pagehide', onPageHide);
  };
}

/** Только для тестов: сбросить аккумулятор и таймеры без записи. */
export function resetRehearsalRecorderForTests(): void {
  clearTimers();
  acc = null;
}
