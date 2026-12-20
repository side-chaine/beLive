/**
 * P5: «вокал» = без бэка.
 * Если back-split выделил lead (`leadData`), вокал-стемом (Voc) играем/детектим/экспортим его;
 * иначе — исходные `vocalsData` (треки без back-split).
 */
export interface VocalsFields {
  vocalsData?: ArrayBuffer | null;
  vocalsType?: string | null;
  leadData?: ArrayBuffer | null;
  leadType?: string | null;
}

export function effectiveVocals(
  track: VocalsFields | null | undefined,
): { data: ArrayBuffer; type: string } | null {
  if (!track) {return null;}
  if (track.leadData && track.leadData.byteLength > 0) {
    return { data: track.leadData, type: track.leadType ?? 'audio/mpeg' };
  }
  if (track.vocalsData && track.vocalsData.byteLength > 0) {
    return { data: track.vocalsData, type: track.vocalsType ?? 'audio/mpeg' };
  }
  return null;
}
