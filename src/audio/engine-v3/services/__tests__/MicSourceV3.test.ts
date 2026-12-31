import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MicSourceV3, MicAcquireError } from '../MicSourceV3';

function makeStream(): MediaStream {
  const track = { stop: vi.fn() };
  return { getTracks: () => [track] } as unknown as MediaStream;
}

describe('MicSourceV3 · #9 acquire refcount / setDevice / dispose', () => {
  let getUserMedia: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.clear();
    getUserMedia = vi.fn();
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia },
      configurable: true,
    });
  });

  it('acquire/release refcount: second acquire reuses stream, release stops at zero', async () => {
    const stream = makeStream();
    getUserMedia.mockResolvedValue(stream);
    const mic = new MicSourceV3();

    const s1 = await mic.acquire();
    const s2 = await mic.acquire();
    expect(s1).toBe(stream);
    expect(s2).toBe(stream);
    expect(getUserMedia).toHaveBeenCalledTimes(1);

    mic.release();
    expect(stream.getTracks()[0].stop).not.toHaveBeenCalled();
    mic.release();
    expect(stream.getTracks()[0].stop).toHaveBeenCalledTimes(1);
    expect(mic.isActive).toBe(false);
  });

  it('concurrent acquire shares one getUserMedia call', async () => {
    const stream = makeStream();
    let resolve!: (s: MediaStream) => void;
    getUserMedia.mockImplementation(() => new Promise<MediaStream>((r) => { resolve = r; }));
    const mic = new MicSourceV3();
    const p1 = mic.acquire();
    const p2 = mic.acquire();
    resolve(stream);
    const [a, b] = await Promise.all([p1, p2]);
    expect(a).toBe(stream);
    expect(b).toBe(stream);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
  });

  it('failed acquire rolls back refCount for every caller', async () => {
    getUserMedia.mockRejectedValue(Object.assign(new Error('denied'), { name: 'NotAllowedError' }));
    const mic = new MicSourceV3();
    await expect(mic.acquire()).rejects.toBeInstanceOf(MicAcquireError);
    await expect(mic.acquire()).rejects.toBeInstanceOf(MicAcquireError);
    expect((mic as unknown as Record<string, any>)._refCount).toBe(0);
  });

  it('setDevice reopens live stream on new device; failure resets refCount and throws', async () => {
    const s1 = makeStream();
    const s2 = makeStream();
    getUserMedia.mockResolvedValueOnce(s1).mockResolvedValueOnce(s2);
    const mic = new MicSourceV3();
    await mic.acquire();
    await mic.setDevice('mic-2');
    expect(mic.deviceId).toBe('mic-2');
    expect(s1.getTracks()[0].stop).toHaveBeenCalled();
    expect(mic.isActive).toBe(true);
    expect((mic as unknown as Record<string, any>)._refCount).toBe(1);

    getUserMedia.mockRejectedValueOnce(Object.assign(new Error('denied'), { name: 'NotAllowedError' }));
    await expect(mic.setDevice('mic-3')).rejects.toBeInstanceOf(MicAcquireError);
    expect((mic as unknown as Record<string, any>)._refCount).toBe(0);
    expect(mic.isActive).toBe(false);
  });

  it('dispose() stops stream and resets counters', async () => {
    const stream = makeStream();
    getUserMedia.mockResolvedValue(stream);
    const mic = new MicSourceV3();
    await mic.acquire();
    mic.dispose();
    expect(stream.getTracks()[0].stop).toHaveBeenCalled();
    expect((mic as unknown as Record<string, any>)._refCount).toBe(0);
    expect(mic.isActive).toBe(false);
  });
});
