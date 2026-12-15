// src/sandbox702/pitch/verdict-adapter.ts · F3 · единственный адаптер вердикта.
// near выключен; keyMemberOf не создаётся. Единственный знаменатель — reason === 'ok'.
import type { CardVerdict } from './card-params';

export type Verdict = 'in' | 'off' | 'unjudged';

export function verdictOf(v: CardVerdict | null | undefined): Verdict {
  if (!v) {return 'unjudged';}
  if (v.reason !== 'ok') {return 'unjudged';}
  if (v.zone === 'unclear') {return 'unjudged';} // недостижимо, но держим защиту
  return v.zone === 'in' ? 'in' : 'off';
}
