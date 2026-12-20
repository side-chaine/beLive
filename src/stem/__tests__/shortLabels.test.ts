import { describe, it, expect } from 'vitest';
import { BUILTIN_STEMS } from '../stemTypes';

describe('P3 · короткие подписи стемов', () => {
  it('vocals → Voc, backing → Back', () => {
    expect(BUILTIN_STEMS.vocals.shortLabel).toBe('Voc');
    expect(BUILTIN_STEMS.backing.shortLabel).toBe('Back');
  });
});
