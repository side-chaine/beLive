// src/sandbox702/pitch/pass-digest.ts · qualitative pass-digest contract for ?s702=1.
// No DOM, no numbers in UI: the helper returns only qualitative words.
export const S702_PASS_DIGEST_ONLY = true as const;

export type PassDigestInput = {
  share: number | null;
  coverage: number | null;
  rhythm: boolean;
  timingShare: number | null;
  aboveMedianCents: number | null;
  belowMedianCents: number | null;
};

export type PassDigest = {
  verdict: string;
  accuracy: string;
  coverage: string;
  deviation: string;
  autoModal: false;
};

export function qualShare(v: number | null): string {
  if (v === null) return '—';
  if (v >= 0.8) return 'высокая';
  if (v >= 0.6) return 'рабочая';
  return 'низкая';
}

export function qualCoverage(v: number | null): string {
  if (v === null) return '—';
  if (v >= 0.8) return 'высокое';
  if (v >= 0.55) return 'рабочее';
  return 'низкое';
}

export function deviationWord(input: PassDigestInput): string {
  const a = input.aboveMedianCents;
  const b = input.belowMedianCents;
  if (a === null && b === null) return '—';
  if (a === null) return 'вниз';
  if (b === null) return 'вверх';
  if (a > b) return 'чаще вверх';
  if (b > a) return 'чаще вниз';
  return 'ровно';
}

export function passDigest(input: PassDigestInput): PassDigest {
  const accuracy = qualShare(input.share);
  const coverage = qualCoverage(input.coverage);
  const deviation = deviationWord(input);
  const verdict = input.rhythm
    ? (input.timingShare === null ? '—' : input.timingShare >= 0.7 ? 'в долю' : 'мимо доли')
    : accuracy;
  return { verdict, accuracy, coverage, deviation, autoModal: false };
}
