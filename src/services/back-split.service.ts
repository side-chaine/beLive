/**
 * Back-split Service (P1→P8) — доп. обработка вокала lead/back после основной
 * разделки MVSEP. Отдельная лёгкая джоба: свой манифест в TrackRecord.backSplit,
 * свой ключ в сторе (`back:<trackId>`), свой поллинг с таймаутами и backoff.
 *
 * P8: авто-старта после main больше нет — пользовательский вход `startBackSplit(trackId)`
 * (кнопка «Back» в каталоге → модалка подтверждения); `maybeStartBackSplit(..., {userInitiated:true})`
 * вызывается из него. `resumeBackSplitJobs` — только resume уже начатых джоб после reload.
 * Kill-switch (`isBackSplitAvailable()`): `localStorage['belive:back-split']='off'` или
 * `VITE_ENABLE_BACK_SPLIT === '0'` → кнопка скрыта, вход заблокирован (по умолчанию доступно).
 *
 * Важно: lead сохраняется в `leadData`, back — в `stemsData.backing`; `vocalsData`
 * не перезаписывается (P7 на паузе), `track-saved` не кидается, worker `/cancel` не вызывается.
 */

import {
  submitLeadBackSplit,
  downloadLeadBackStems,
  pollStatusDetailed,
  isWithinDailyLimit,
  isMvsepAuthError,
  MVSEP_LEADBACK_MODEL,
  MVSEP_LEADBACK_RENDER_ID,
  MvsepError,
} from './mvsep.service';
import {
  getTrack,
  updateTrackField,
  getBackSplitResumableTracks,
} from './idb.service';
import type { BackSplitManifest, BackSplitStatus, TrackRecord } from './idb.service';
import { useMvsepStore } from '../stores/mvsep.store';
import { useMvsepKeyStore } from '../stores/mvsep-key.store';

/** Provisional, log-only. Не калибровать по 6 трекам. */
export const BACK_SPLIT_RMS_MIN = 1e-4;
const POLL_SILENCE_MS = 3 * 60 * 60 * 1000;   // как MAX_POLL_TIME
const POLL_ABSOLUTE_MS = 6 * 60 * 60 * 1000;  // как ABSOLUTE_MAX_POLL_TIME
const LOCK_RETRY_DELAYS_MS = [5_000, 15_000, 30_000];
const ERROR_BACKOFF_MS = [15_000, 30_000, 60_000, 120_000, 300_000];
const MAX_CONSECUTIVE_ERRORS = 5;
const MAX_NOT_FOUND = 3;
const RESUME_WINDOW_MS = 24 * 60 * 60 * 1000;

export const BACK_JOB_KEY = (trackId: number) => `back:${trackId}`;

// ─── Доступность ────────────────────────────────────────────

/**
 * P8-03: внутренний kill-switch (откат без релиза): `localStorage['belive:back-split'] === 'off'`
 * (или build-env `VITE_ENABLE_BACK_SPLIT === '0'`) прячет кнопку «Back» и блокирует вход.
 * По умолчанию доступно — кнопка видна всем, предупреждение = модалка.
 */
export function isBackSplitAvailable(): boolean {
  try { if (localStorage.getItem('belive:back-split') === 'off') {return false;} } catch { /* ignore */ }
  return import.meta.env.VITE_ENABLE_BACK_SPLIT !== '0';
}

// ─── Состояние ──────────────────────────────────────────────

interface BackState {
  trackId: number;
  hash?: string;
  timer: ReturnType<typeof setTimeout> | null;
  startedAt: number;
  lastProgressAt: number;
  pollCount: number;
  notFound: number;
  errors: number;
  lockAttempt: number;
  cancelled: boolean;
}

const active = new Map<number, BackState>(); // key = trackId

async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** Прочитать трек, смёржить манифест и записать. Трека нет → null (не падать). */
async function patchManifest(
  trackId: number,
  patch: Partial<BackSplitManifest>,
): Promise<BackSplitManifest | null> {
  const track = await getTrack(trackId);
  if (!track) {return null;}
  const prev = track.backSplit ?? undefined;
  const now = new Date().toISOString();
  const next: BackSplitManifest = {
    ...prev,
    ...patch,
    status: patch.status ?? prev?.status ?? 'queued',
    rmsBack: patch.rmsBack !== undefined ? patch.rmsBack : (prev?.rmsBack ?? null),
    model: prev?.model ?? MVSEP_LEADBACK_MODEL,
    sepType: prev?.sepType ?? MVSEP_LEADBACK_RENDER_ID,
    createdAt: prev?.createdAt ?? now,
    updatedAt: now,
  };
  await updateTrackField(trackId, { backSplit: next });
  return next;
}

function schedule(st: BackState, ms: number): void {
  if (st.timer) {clearTimeout(st.timer);}
  st.timer = setTimeout(() => { void pollTick(st); }, ms);
}

function stop(st: BackState): void {
  if (st.timer) {clearTimeout(st.timer);}
  st.timer = null;
  active.delete(st.trackId);
  useMvsepStore.getState().removeJob(BACK_JOB_KEY(st.trackId));
}

function nextPollDelay(st: BackState): number {
  if (st.pollCount < 3) {return 10_000;}
  if (st.pollCount < 6) {return 15_000;}
  if (st.pollCount < 11) {return 30_000;}
  return 60_000;
}

// ─── Старт ──────────────────────────────────────────────────

/** P8-02: уже разделено (lead или stemsData.backing — в т.ч. импорт P5-ZIP без манифеста). */
function hasLeadOrBacking(track: TrackRecord): boolean {
  const hasLead = !!(track.leadData && track.leadData.byteLength > 0);
  const hasBacking = !!(track.stemsData && track.stemsData.backing);
  return hasLead || hasBacking;
}

export type StartBackSplitResult = 'started' | 'running' | 'terminal' | 'no_vocals' | 'skipped_quota' | 'unavailable';

/**
 * P8: пользовательский вход (кнопка «Back» → модалка → подтверждение).
 * Тонкая обёртка (логику не дублирует): проверки состояния → maybeStartBackSplit(userInitiated).
 * Вход — `track.vocalsData` (исходный вокал-микс; не effectiveVocals).
 */
export async function startBackSplit(trackId: number): Promise<StartBackSplitResult> {
  if (!isBackSplitAvailable()) {return 'unavailable';}
  if (active.has(trackId)) {return 'running';}

  const track = await getTrack(trackId);
  if (!track) {return 'terminal';}

  const st = track.backSplit?.status;
  if (st === 'done' || st === 'empty' || hasLeadOrBacking(track)) {return 'terminal';} // P8-02
  if (!track.vocalsData || track.vocalsData.byteLength === 0) {return 'no_vocals';}

  const hasByok = !!useMvsepKeyStore.getState().apiKey?.trim();
  if (!hasByok && !isWithinDailyLimit()) {return 'skipped_quota';} // БЕЗ записи в манифест!

  await maybeStartBackSplit(
    trackId,
    new Blob([track.vocalsData], { type: track.vocalsType ?? 'audio/mpeg' }),
    { userInitiated: true },
  );
  return 'started';
}

/**
 * После main done: решаем, нужна ли back-split. Авто — один раз:
 * финальные статусы (failed/interrupted/…) второй джоб не запускают.
 */
export async function maybeStartBackSplit(
  trackId: number,
  vocalsBlob: Blob | null | undefined,
  opts?: { userInitiated?: boolean },
): Promise<void> {
  if (!isBackSplitAvailable() || !vocalsBlob) {return;}
  if (active.has(trackId)) {return;}

  const track = await getTrack(trackId);
  if (!track) {return;}
  // P8-02: уже есть lead или stemsData.backing — не пересплитивать (напр. импорт P5-ZIP без манифеста).
  if (hasLeadOrBacking(track)) {return;}

  const bytes = await vocalsBlob.arrayBuffer();
  const sha = await sha256Hex(bytes);

  const m = track.backSplit;
  if (m) {
    if (m.status === 'queued' || m.status === 'waiting_lock' || m.status === 'processing') {
      return; // уже идёт
    }
    if (m.status === 'done' || m.status === 'empty') {
      return; // P8: терминальный статус — никогда не перезапускаем (даже userInitiated)
    }
    if (!opts?.userInitiated && (
      m.status === 'failed' || m.status === 'interrupted' || m.status === 'cancelled' ||
      m.status === 'cancelled_after_submit' || m.status === 'skipped_quota'
    )) {
      return; // P8: авто-входа больше нет; повтор — только по кнопке (userInitiated)
    }
  }

  const hasByok = !!useMvsepKeyStore.getState().apiKey?.trim();
  if (!hasByok && !isWithinDailyLimit()) {
    await patchManifest(trackId, { status: 'skipped_quota', sourceVocalsSha256: sha, rmsBack: null });
    console.info('[BackSplit] skipped_quota', { trackId });
    return; // тихо: основной трек жив
  }

  const now = Date.now();
  const st: BackState = {
    trackId,
    timer: null,
    startedAt: now,
    lastProgressAt: now,
    pollCount: 0,
    notFound: 0,
    errors: 0,
    lockAttempt: 0,
    cancelled: false,
  };
  active.set(trackId, st);
  await patchManifest(trackId, { status: 'queued', sourceVocalsSha256: sha, rmsBack: null });
  useMvsepStore.getState().addJob(BACK_JOB_KEY(trackId), trackId, track.title || '', 'beLive', undefined, 'back');
  useMvsepStore.getState().updateJobStatus(BACK_JOB_KEY(trackId), 'queued');

  await submitOrRetry(st, bytes, track);
}

async function submitOrRetry(st: BackState, bytes: ArrayBuffer, track: TrackRecord): Promise<void> {
  const base = (track.title || `track-${track.id}`)
    .replace(/\.[a-z0-9]+$/i, '')
    .trim() || `track-${track.id}`;
  const fileName = `${base}-vocals.mp3`;

  try {
    const { hash } = await submitLeadBackSplit(bytes, fileName);
    if (st.cancelled) {
      await patchManifest(st.trackId, { status: 'cancelled_after_submit', hash });
      document.dispatchEvent(new CustomEvent('tracks-changed', { detail: { source: 'back-split-status' } }));
      active.delete(st.trackId);
      return;
    }
    await patchManifest(st.trackId, { status: 'processing', hash });
    useMvsepStore.getState().updateJobStatus(BACK_JOB_KEY(st.trackId), 'processing');
    st.hash = hash;
    st.startedAt = Date.now();
    st.lastProgressAt = Date.now();
    st.pollCount = 0;
    st.notFound = 0;
    st.errors = 0;
    schedule(st, 10_000);
  } catch (err) {
    const code = err instanceof MvsepError ? err.code : 'BACK_SPLIT_SUBMIT_ERROR';
    if (code === 'MVSEP_LIMIT_REACHED') {
      await finish(st, 'skipped_quota', code); // тихо
      return;
    }
    if (code === 'CONCURRENT_LIMIT' && st.lockAttempt < LOCK_RETRY_DELAYS_MS.length) {
      await patchManifest(st.trackId, { status: 'waiting_lock' });
      const delay = LOCK_RETRY_DELAYS_MS[st.lockAttempt++];
      st.timer = setTimeout(() => { void submitOrRetry(st, bytes, track); }, delay);
      return;
    }
    await finish(st, 'failed', code);
  }
}

// ─── Поллинг ────────────────────────────────────────────────

async function pollTick(st: BackState): Promise<void> {
  if (!active.has(st.trackId) || !st.hash) {return;}

  const now = Date.now();
  if (now - st.startedAt > POLL_ABSOLUTE_MS || now - st.lastProgressAt > POLL_SILENCE_MS) {
    await finish(st, 'failed', 'BACK_SPLIT_TIMEOUT');
    return;
  }

  try {
    const { status } = await pollStatusDetailed(st.hash);
    if (!active.has(st.trackId)) {return;} // отменили, пока ждали ответ
    if (status === 'done') {
      useMvsepStore.getState().updateJobStatus(BACK_JOB_KEY(st.trackId), 'downloading');
      await handleDonePoll(st);
    } else if (status === 'failed') {
      await finish(st, 'failed', 'MVSEP_FAILED');
    } else if (status === 'not_found') {
      st.notFound++;
      if (st.notFound >= MAX_NOT_FOUND) {
        await finish(st, 'failed', 'MVSEP_NOT_FOUND');
      } else {
        schedule(st, nextPollDelay(st));
      }
    } else {
      // waiting / processing
      st.lastProgressAt = now;
      st.notFound = 0;
      st.errors = 0;
      st.pollCount++;
      schedule(st, nextPollDelay(st));
    }
  } catch (err) {
    await onPollError(st, err);
  }
}

async function onPollError(st: BackState, err: unknown): Promise<void> {
  if (isMvsepAuthError(err)) {
    // Сессия поправится логином; потолок — POLL_ABSOLUTE_MS.
    schedule(st, 300_000);
    return;
  }
  st.errors++;
  if (st.errors >= MAX_CONSECUTIVE_ERRORS) {
    const code = err instanceof MvsepError ? err.code : 'BACK_SPLIT_POLL_ERROR';
    await finish(st, 'failed', code);
    return;
  }
  schedule(st, ERROR_BACKOFF_MS[Math.min(st.errors - 1, ERROR_BACKOFF_MS.length - 1)]);
}

async function handleDonePoll(st: BackState): Promise<void> {
  let res: { lead: Blob; back: Blob | null };
  try {
    res = await downloadLeadBackStems(st.hash!);
  } catch (err) {
    // Отменили, пока шло скачивание: не перетирать cancelled_after_submit на failed.
    if (st.cancelled || !active.has(st.trackId)) {return;}
    st.errors++;
    if (st.errors >= MAX_CONSECUTIVE_ERRORS) {
      const code = err instanceof MvsepError ? err.code : 'BACK_SPLIT_DOWNLOAD_ERROR';
      await finish(st, 'failed', code);
      return;
    }
    schedule(st, ERROR_BACKOFF_MS[Math.min(st.errors - 1, ERROR_BACKOFF_MS.length - 1)]);
    return;
  }
  if (!active.has(st.trackId)) {return;}

  const lead = { data: await res.lead.arrayBuffer(), type: res.lead.type || 'audio/flac' };
  const back = res.back
    ? { data: await res.back.arrayBuffer(), type: res.back.type || 'audio/flac' }
    : null;
  // Отмена могла прийти во время await'ов arrayBuffer.
  if (st.cancelled || !active.has(st.trackId)) {return;}

  const status = await completeBackSplit(st.trackId, lead, back, {
    hash: st.hash,
    isCancelled: () => st.cancelled || !active.has(st.trackId),
  });
  // Отменённую джобу cancelBackSplit уже снял из стора и active — stop не нужен.
  if (status === 'cancelled' || st.cancelled || !active.has(st.trackId)) {return;}
  stop(st);
}

// ─── Финал ─────────────────────────────────────────────────

/**
 * Записать результат: lead → leadData, back (только при сигнале) → stemsData.backing.
 * `vocalsData` не трогается; `track-saved` не кидается.
 */
export async function completeBackSplit(
  trackId: number,
  lead: { data: ArrayBuffer; type: string } | null,
  back: { data: ArrayBuffer; type: string } | null,
  meta: { hash?: string; isCancelled?: () => boolean },
): Promise<BackSplitStatus> {
  const track = await getTrack(trackId);
  if (!track) {return 'failed';}
  // Отмена после чтения трека: ничего не писать.
  if (meta.isCancelled?.()) {return 'cancelled';}

  let rmsBack: number | null = null;
  let rmsFailed = false;
  if (back) {
    try {
      rmsBack = await computeRms(back.data);
    } catch {
      rmsFailed = true;
    }
  }
  // Отмена во время RMS-декода.
  if (meta.isCancelled?.()) {return 'cancelled';}

  const hasSignal = !!back && !rmsFailed && rmsBack !== null && rmsBack > BACK_SPLIT_RMS_MIN;

  const status: BackSplitStatus = rmsFailed ? 'failed' : (hasSignal ? 'done' : 'empty');
  const errorCode = rmsFailed ? 'RMS_DECODE_FAILED' : undefined;

  const prev = track.backSplit;
  const now = new Date().toISOString();
  const next: BackSplitManifest = {
    ...prev,
    status,
    hash: meta.hash ?? prev?.hash,
    model: MVSEP_LEADBACK_MODEL,
    sepType: MVSEP_LEADBACK_RENDER_ID,
    sourceVocalsSha256: prev?.sourceVocalsSha256,
    rmsBack,
    leadBytes: lead ? lead.data.byteLength : prev?.leadBytes,
    backBytes: back ? back.data.byteLength : prev?.backBytes,
    createdAt: prev?.createdAt ?? now,
    updatedAt: now,
    errorCode,
  };

  const updates: Partial<TrackRecord> = { backSplit: next };
  if (lead) {
    updates.leadData = lead.data;
    updates.leadType = lead.type;
  }
  if (hasSignal && back) {
    const stemsData = { ...(track.stemsData ?? {}), backing: { data: back.data, type: back.type } };
    updates.stemsData = stemsData;
    updates.stemsMode = true;
  }
  // Последняя точка перед записью: отмена не должна оставить результат.
  if (meta.isCancelled?.()) {return 'cancelled';}
  await updateTrackField(trackId, updates);

  console.info('[BackSplit]', {
    trackId,
    status: next.status,
    rmsBack,
    threshold: BACK_SPLIT_RMS_MIN,
    backBytes: next.backBytes ?? null,
  });
  document.dispatchEvent(new CustomEvent('tracks-changed', { detail: { source: 'back-split-complete' } }));
  return status;
}

interface AudioCtxLike {
  decodeAudioData(data: ArrayBuffer): Promise<AudioBuffer>;
  close?: () => Promise<void>;
}

function makeAudioContext(): AudioCtxLike {
  if (typeof OfflineAudioContext !== 'undefined') {
    return new OfflineAudioContext(1, 44100, 44100);
  }
  const g = globalThis as {
    AudioContext?: typeof AudioContext;
    webkitAudioContext?: typeof AudioContext;
  };
  const Ctor = g.AudioContext ?? g.webkitAudioContext;
  if (!Ctor) {throw new Error('NO_AUDIO_CONTEXT');}
  return new Ctor();
}

/** RMS по всем каналам. decodeAudioData получает копию — он детачит буфер! */
async function computeRms(data: ArrayBuffer): Promise<number> {
  const ctx = makeAudioContext();
  try {
    const audio = await ctx.decodeAudioData(data.slice(0));
    let sum = 0;
    let n = 0;
    for (let ch = 0; ch < audio.numberOfChannels; ch++) {
      const channel = audio.getChannelData(ch);
      for (let i = 0; i < channel.length; i++) {
        sum += channel[i] * channel[i];
        n++;
      }
    }
    return n > 0 ? Math.sqrt(sum / n) : 0;
  } finally {
    await ctx.close?.();
  }
}

async function finish(
  st: BackState,
  status: BackSplitStatus,
  errorCode?: string,
): Promise<void> {
  stop(st);
  await patchManifest(st.trackId, { status, errorCode });
  console.info('[BackSplit]', {
    trackId: st.trackId,
    status,
    errorCode: errorCode ?? null,
    hash: st.hash ?? null,
  });
  document.dispatchEvent(new CustomEvent('tracks-changed', { detail: { source: 'back-split-complete' } }));
}

// ─── Отмена ────────────────────────────────────────────────

/**
 * «Не ждать»: поллинг стоп, прогресс убрать, worker /cancel НЕ дёргать,
 * результат после отмены не ждать/не писать.
 */
export async function cancelBackSplit(
  trackId: number,
): Promise<'cancelled' | 'cancelled_after_submit' | null> {
  const track = await getTrack(trackId);
  if (!track?.backSplit) {return null;}

  const hasHash = !!(track.backSplit?.hash || active.get(trackId)?.hash);

  const st = active.get(trackId);
  if (st) {
    st.cancelled = true;
    if (st.timer) {clearTimeout(st.timer); st.timer = null;}
    active.delete(trackId);
  }
  useMvsepStore.getState().removeJob(BACK_JOB_KEY(trackId));

  if (hasHash) {
    await patchManifest(trackId, { status: 'cancelled_after_submit' });
    document.dispatchEvent(new CustomEvent('tracks-changed', { detail: { source: 'back-split-status' } }));
    console.info('[BackSplit] cancelled_after_submit', { trackId });
    return 'cancelled_after_submit';
  }
  await patchManifest(trackId, { status: 'cancelled' });
  document.dispatchEvent(new CustomEvent('tracks-changed', { detail: { source: 'back-split-status' } }));
  return 'cancelled';
}

// ─── Resume после перезагрузки ──────────────────────────────

/** Подобрать живые back-джобы из IDB: свежий hash → поллинг, иначе `interrupted`. */
export async function resumeBackSplitJobs(): Promise<void> {
  if (!isBackSplitAvailable()) {return;}
  try {
    const tracks = await getBackSplitResumableTracks();
    for (const track of tracks) {
      if (active.has(track.id)) {continue;}
      const m = track.backSplit;
      if (!m) {continue;}

      const fresh = Date.now() - (Date.parse(m.updatedAt) || 0) <= RESUME_WINDOW_MS;
      if (!m.hash || !fresh) {
        await patchManifest(track.id, { status: 'interrupted' });
        document.dispatchEvent(new CustomEvent('tracks-changed', { detail: { source: 'back-split-status' } }));
        console.info('[BackSplit] interrupted', { trackId: track.id });
        continue;
      }

      const now = Date.now();
      const st: BackState = {
        trackId: track.id,
        hash: m.hash,
        timer: null,
        startedAt: now,
        lastProgressAt: now,
        pollCount: 0,
        notFound: 0,
        errors: 0,
        lockAttempt: 0,
        cancelled: false,
      };
      active.set(track.id, st);
      useMvsepStore.getState().addJob(BACK_JOB_KEY(track.id), track.id, track.title || '', 'beLive', undefined, 'back');
      useMvsepStore.getState().updateJobStatus(BACK_JOB_KEY(track.id), 'processing');
      schedule(st, 3_000);
    }
  } catch (err) {
    // Ошибка IDB не должна валить boot.
    console.warn('[BackSplit] resume error:', err);
  }
}
