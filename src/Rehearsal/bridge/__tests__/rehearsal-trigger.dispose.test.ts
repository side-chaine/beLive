import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { RehearsalTriggerBridge } from '../rehearsal-trigger.bridge';
import { useRehearsalSessionStore } from '../../store/rehearsal-session.store';

class FakeWorker {
  onmessage: ((e: MessageEvent) => void) | null = null;
  postMessage = vi.fn();
  terminate = vi.fn();
}

describe('RehearsalTriggerBridge · dispose снимает подписку на session store (утечка на каждый мост)', () => {
  beforeEach(() => {
    vi.stubGlobal('Worker', FakeWorker as unknown as typeof Worker);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.getElementById('bl-rehearsal-status')?.remove();
  });

  it('dispose() вызывает unsubscribe от useRehearsalSessionStore.subscribe ровно один раз', () => {
    const unsub = vi.fn();
    const subSpy = vi.spyOn(useRehearsalSessionStore, 'subscribe').mockReturnValue(unsub as unknown as () => void);
    const pc = {
      onControlMessage: null,
      onHardReset: null,
      getClockOffset: () => 0,
      controlChannel: { send: vi.fn() },
    } as unknown as ConstructorParameters<typeof RehearsalTriggerBridge>[0];

    const bridge = new RehearsalTriggerBridge(pc, 'student');
    expect(subSpy).toHaveBeenCalledTimes(1);

    bridge.dispose();
    expect(unsub).toHaveBeenCalledTimes(1);
    expect(document.getElementById('bl-rehearsal-status')).toBeNull();
  });
});
