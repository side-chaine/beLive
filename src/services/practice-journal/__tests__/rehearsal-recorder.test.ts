import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const h = vi.hoisted(() => ({ put: vi.fn() }));

vi.mock('../../idb.service', () => ({
  getDB: async () => ({}),
  tx: () => ({ put: h.put }),
  req: async () => undefined,
}));

import { initRehearsalRecorder, resetRehearsalRecorderForTests } from '../rehearsal-recorder.service';
import { useAudioStore } from '../../../stores/audio.store';
import { useTrackStore } from '../../../stores/track.store';
import { useModeStore } from '../../../stores/mode.store';
import { usePracticeStore } from '../../../stores/practice-session.store';
import { useUserProfileStore } from '../../../stores/user-profile.store';
import { useLoopStore } from '../../../stores/loop.store';
import type { TrackMeta } from '../../../stores/track.store';

// enqueueWrite сериализует записи (heartbeat 'open' → финальная): прокачиваем очередь глубже
const flush = async (): Promise<void> => {
  for (let i = 0; i < 1000; i++) { await Promise.resolve(); }
};

const track = (id: string): TrackMeta => ({ id, title: `Song ${id}`, artist: 'Artist', index: 0 });

const play = (patch: Partial<ReturnType<typeof useAudioStore.getState>> = {}): void => {
  useAudioStore.setState({ isPlaying: true, currentTime: 10, duration: 200, playbackRate: 1, ...patch });
};
const stop = (): void => { useAudioStore.setState({ isPlaying: false }); };
const last = (): Record<string, unknown> | undefined =>
  h.put.mock.calls
    .map((c) => c[0] as Record<string, unknown>)
    .filter((r) => r.status !== 'open')
    .at(-1);

describe('C2 P1 · rehearsal-recorder', () => {
  let off: () => void = () => {};
  beforeEach(() => {
    vi.useFakeTimers();
    h.put.mockReset();
    resetRehearsalRecorderForTests();
    useAudioStore.setState({ isPlaying: false, currentTime: 0, duration: 0, playbackRate: 1 });
    useTrackStore.setState({ currentTrack: track('7') });
    useModeStore.setState({ mode: 'rehearsal' });
    usePracticeStore.setState({ isActive: false });
    useUserProfileStore.setState({ currentUser: null });
    off = initRehearsalRecorder();
  });
  afterEach(() => {
    off();
    resetRehearsalRecorderForTests();
    h.put.mockReset();
    vi.useRealTimers();
  });

  it('play 65 с → ended, durationMs ≥ 60000, source rehearsal, reachedFull false', async () => {
    play();
    vi.advanceTimersByTime(65_000);
    stop();
    vi.advanceTimersByTime(5 * 60_000 + 1); // пауза > 5 мин закрывает сессию
    await flush();
    expect(last()).toMatchObject({ status: 'ended', source: 'rehearsal', trackId: '7', reachedFull: false, ownerId: 'guest' });
    expect(Number(last()?.durationMs)).toBeGreaterThanOrEqual(60_000);
  });

  it('play 59 с + стоп → cancelled (не считается)', async () => {
    play();
    vi.advanceTimersByTime(59_000);
    stop();
    vi.advanceTimersByTime(5 * 60_000 + 1);
    await flush();
    expect(last()).toMatchObject({ status: 'cancelled' });
  });

  it('пауза 4 мин не мешает: 20 с + 45 с = 65 с → ended', async () => {
    play();
    vi.advanceTimersByTime(20_000);
    stop();
    vi.advanceTimersByTime(4 * 60_000);
    play();
    vi.advanceTimersByTime(45_000);
    stop();
    vi.advanceTimersByTime(5 * 60_000 + 1);
    await flush();
    expect(last()).toMatchObject({ status: 'ended' });
    expect(Number(last()?.durationMs)).toBeGreaterThanOrEqual(60_000);
  });

  it('пауза > 5 мин → авто-закрытие ended', async () => {
    play();
    vi.advanceTimersByTime(65_000);
    stop();
    vi.advanceTimersByTime(5 * 60_000 + 1);
    await flush();
    expect(last()).toMatchObject({ status: 'ended' });
  });

  it('currentTime ≥ 90% duration → reachedFull true', async () => {
    play({ currentTime: 95, duration: 100 });
    vi.advanceTimersByTime(65_000);
    stop();
    vi.advanceTimersByTime(5 * 60_000 + 1);
    await flush();
    expect(last()).toMatchObject({ status: 'ended', reachedFull: true });
  });

  it('смена currentTrack.id → старая закрыта, новая стартует', async () => {
    play();
    vi.advanceTimersByTime(65_000);
    useTrackStore.setState({ currentTrack: track('8') });
    await flush();
    expect(last()).toMatchObject({ trackId: '7', status: 'ended' });
    vi.advanceTimersByTime(65_000);
    stop();
    vi.advanceTimersByTime(5 * 60_000 + 1);
    await flush();
    expect(last()).toMatchObject({ trackId: '8' });
  });

  it('practice:started → rehearsal закрыт; mode !== rehearsal → не стартует', async () => {
    play();
    vi.advanceTimersByTime(65_000);
    document.dispatchEvent(new CustomEvent('practice:started'));
    await flush();
    expect(last()).toMatchObject({ status: 'ended' });

    h.put.mockReset();
    useModeStore.setState({ mode: 'concert' });
    play();
    vi.advanceTimersByTime(65_000);
    stop();
    await flush();
    expect(h.put).not.toHaveBeenCalled();
  });

  it('скрытие вкладки → flush; повторное скрытие не дублирует', async () => {
    play();
    vi.advanceTimersByTime(65_000);
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    await flush();
    expect(h.put.mock.calls.filter((c) => (c[0] as { status: string }).status !== 'open')).toHaveLength(1);
    document.dispatchEvent(new Event('visibilitychange'));
    await flush();
    expect(h.put.mock.calls.filter((c) => (c[0] as { status: string }).status !== 'open')).toHaveLength(1);
    Object.defineProperty(document, 'visibilityState', { value: 'visible', configurable: true });
  });

  it('ошибка IDB (put rejects) не берёт', async () => {
    h.put.mockImplementation(() => { throw new Error('idb'); });
    play();
    vi.advanceTimersByTime(65_000);
    expect(() => stop()).not.toThrow();
    await flush();
  });

  it('конец трека (currentTime ≥ 99% duration) → закрытие сразу, без 5-мин паузы', async () => {
    play({ currentTime: 100, duration: 100 });
    vi.advanceTimersByTime(65_000);
    useAudioStore.setState({ currentTime: 100, duration: 100, isPlaying: false });
    await flush();
    expect(last()).toMatchObject({ status: 'ended', reachedFull: true });
  });

  it('heartbeat диспатчит rehearsal:progress', async () => {
    const events: Array<Record<string, unknown>> = [];
    const onProgress = (e: Event) => { events.push((e as CustomEvent).detail as Record<string, unknown>); };
    document.addEventListener('rehearsal:progress', onProgress);
    play();
    vi.advanceTimersByTime(30_000);
    document.removeEventListener('rehearsal:progress', onProgress);
    expect(events.length).toBeGreaterThan(0);
    expect(events[0]).toMatchObject({ trackId: '7' });
    expect(Number(events[0].durationMs)).toBeGreaterThanOrEqual(30_000);
  });

  it('петля: 3 круга → 3 PassRecord, session.passes 3, progress.passes', async () => {
    useLoopStore.setState({ isLooping: true, loopStartTime: 10, loopEndTime: 20, loopBlockIds: ['b1'] });
    const progress: Array<Record<string, unknown>> = [];
    const onProgress = (e: Event) => { progress.push((e as CustomEvent).detail as Record<string, unknown>); };
    document.addEventListener('rehearsal:progress', onProgress);
    play({ currentTime: 10, duration: 200 });
    await flush();
    for (let lap = 0; lap < 3; lap++) {
      useAudioStore.setState({ currentTime: 19.9 }); // prevTime для детекта
      useAudioStore.setState({ currentTime: 20.05 }); // crossed
      vi.advanceTimersByTime(1_100);
    }
    document.removeEventListener('rehearsal:progress', onProgress);
    await flush();
    const passes = h.put.mock.calls.map((c) => c[0] as Record<string, unknown>).filter((r) => r.kind === 'pass');
    expect(passes).toHaveLength(3);
    expect(passes.map((p) => p.passIndex)).toEqual([1, 2, 3]);
    expect(passes[0]).toMatchObject({ blockId: 'b1', sessionId: expect.any(String) });
    const sessions = h.put.mock.calls.map((c) => c[0] as Record<string, unknown>).filter((r) => r.kind === 'session');
    expect(sessions.some((r) => r.status === 'open')).toBe(true); // open-запись сразу на старте
    expect(sessions.at(-1)?.passes).toBe(3);
    expect(progress.some((d) => d.passes === 3)).toBe(true);
  });

  it('петля: прерванный круг (стоп на середине) не считается', async () => {
    useLoopStore.setState({ isLooping: true, loopStartTime: 10, loopEndTime: 20, loopBlockIds: ['b1'] });
    play({ currentTime: 10, duration: 200 });
    await flush();
    useAudioStore.setState({ currentTime: 19.9 });
    useAudioStore.setState({ currentTime: 20.05 });
    vi.advanceTimersByTime(1_100);
    useAudioStore.setState({ currentTime: 15 }); // середина второго круга
    stop();
    vi.advanceTimersByTime(5 * 60_000 + 1);
    await flush();
    const passes = h.put.mock.calls.map((c) => c[0] as Record<string, unknown>).filter((r) => r.kind === 'pass');
    expect(passes).toHaveLength(1);
  });

  it('петля: wrap и crossed считаются, дебаунс 1 с не плодит pass', async () => {
    useLoopStore.setState({ isLooping: true, loopStartTime: 10, loopEndTime: 20, loopBlockIds: ['b1'] });
    play({ currentTime: 19.5, duration: 200 });
    await flush();
    useAudioStore.setState({ currentTime: 19.9 }); // prevTime
    useAudioStore.setState({ currentTime: 20.05 }); // crossed
    useAudioStore.setState({ currentTime: 20.10 }); // в том же круге, дебаунс
    await flush();
    expect(h.put.mock.calls.map((c) => c[0] as Record<string, unknown>).filter((r) => r.kind === 'pass')).toHaveLength(1);
    vi.advanceTimersByTime(1_100);
    useAudioStore.setState({ currentTime: 10.2 }); // wrap (prev 20.10 → cur 10.2)
    await flush();
    expect(h.put.mock.calls.map((c) => c[0] as Record<string, unknown>).filter((r) => r.kind === 'pass')).toHaveLength(2);
  });
});
