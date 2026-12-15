import { describe, expect, it } from 'vitest';
import { normalizePlatePosition, usePlateStore } from '../plate.store';

describe('plate.store layout', () => {
  it('normalizes center to left', () => {
    expect(normalizePlatePosition('center')).toBe('left');
  });

  it('normalizes unknown values to left', () => {
    expect(normalizePlatePosition(undefined)).toBe('left');
    expect(normalizePlatePosition(null)).toBe('left');
    expect(normalizePlatePosition('diagonal')).toBe('left');
    expect(normalizePlatePosition(42)).toBe('left');
  });

  it('keeps valid positions', () => {
    expect(normalizePlatePosition('left')).toBe('left');
    expect(normalizePlatePosition('right')).toBe('right');
  });

  it('setPosition never stores center', () => {
    usePlateStore.getState().setPosition('center' as never);
    expect(usePlateStore.getState().position).toBe('left');
  });

  it('setPosition stores right', () => {
    usePlateStore.getState().setPosition('right');
    expect(usePlateStore.getState().position).toBe('right');
  });

  it('migrate converts persisted center to left and keeps other settings', () => {
    const migrate = usePlateStore.persist.getOptions().migrate;
    expect(migrate).toBeTypeOf('function');

    const out = migrate!({ position: 'center', width: 55, glowIntensity: 10 }, 0) as {
      position: string;
      width: number;
      glowIntensity: number;
    };

    expect(out.position).toBe('left');
    expect(out.width).toBe(55);
    expect(out.glowIntensity).toBe(10);
  });

  it('migrate keeps right untouched', () => {
    const migrate = usePlateStore.persist.getOptions().migrate;
    const out = migrate!({ position: 'right', width: 70 }, 0) as { position: string };
    expect(out.position).toBe('right');
  });
});
