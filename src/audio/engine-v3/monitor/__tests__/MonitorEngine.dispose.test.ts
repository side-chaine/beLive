import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MonitorEngine } from '../MonitorEngine';
import { AutoMixController } from '../AutoMixController';
import { PulseCalibrator } from '../PulseCalibrator';

function makeRouter(): any {
  return {
    programInput: { context: { currentTime: 0 } },
    vocalHallInput: { gain: { value: 0.2, cancelScheduledValues: vi.fn(), setValueAtTime: vi.fn(), setTargetAtTime: vi.fn() } },
    setLocalTapEnabled: vi.fn(),
    setRouteMain: vi.fn(),
    setDelayMs: vi.fn(),
  };
}

function makeCtx(): any {
  return { currentTime: 0, sampleRate: 48000, state: 'running', resume: vi.fn(async () => {}) };
}

describe('MonitorEngine · #7 dispose / idempotent setBackend', () => {
  beforeEach(() => {
    delete (window as unknown as Record<string, any>).monitorMix;
  });

  it('second setBackend() stops previous AutoMixController and PulseCalibrator', () => {
    const stopSpy = vi.spyOn(AutoMixController.prototype, 'stop');
    const endSpy = vi.spyOn(PulseCalibrator.prototype, 'endPulseCalibration');
    const engine = new MonitorEngine();
    const r1 = makeRouter();
    engine.setBackend(r1, makeCtx());
    expect(stopSpy).not.toHaveBeenCalled();
    expect(endSpy).not.toHaveBeenCalled();

    const r2 = makeRouter();
    engine.setBackend(r2, makeCtx());
    expect(stopSpy).toHaveBeenCalledTimes(1);
    expect(endSpy).toHaveBeenCalledTimes(1);

    engine.dispose();
    expect(stopSpy).toHaveBeenCalledTimes(2);
    expect(endSpy).toHaveBeenCalledTimes(2);
    stopSpy.mockRestore();
    endSpy.mockRestore();
  });

  it('dispose() clears deviceManager local-route handler', () => {
    const engine = new MonitorEngine();
    const dm: any = { onLocalRouteChange: undefined };
    engine.setBackend(makeRouter(), makeCtx(), dm);
    expect(typeof dm.onLocalRouteChange).toBe('function');
    engine.dispose();
    expect(dm.onLocalRouteChange).toBeUndefined();
  });
});
