import { PitchEngine } from '../../audio/pitch/pitch-engine';
import { PitchEngineV2Adapter } from './PitchEngineV2Adapter';
import type { PitchEngineLike, PitchV2Context } from './types';

/**
 * Единственная точка подмены. Без ?s702PitchV2=1 возвращается ровно
 * тот же new PitchEngine(), что был всегда ⇒ прод/песок без флага не меняется.
 *
 * 902 (16.11): в ПРОД-СБОРКЕ флаг больше не работает — нужен `import.meta.env.DEV`.
 * Раньше `?s702PitchV2=1` включал V2-движок и в проде, хотя карточка §2.8
 * заявляла «прод V1-only»: DEV-гейт закрывал только контролы, не фабрику.
 */
export function createPitchEngine(
  useV2: boolean,
  ctx: PitchV2Context,
  role: 'vocal' | 'mic',
): PitchEngineLike {
  if (!useV2 || !import.meta.env.DEV) {return new PitchEngine();}
  return new PitchEngineV2Adapter(ctx, role);
}
