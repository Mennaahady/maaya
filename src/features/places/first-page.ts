import type { Place } from './types';

/**
 * The places shown before "show more". Each kind present first gets an equal share of its best ranked, so a district
 * full of clinics does not hide the one kiosk round the corner; what is left of the page goes to the best ranked of
 * the rest. The order of `ranked` is kept.
 */
export function firstPage<T extends { place: Pick<Place, 'kind'> }>(ranked: T[], limit: number): T[] {
  if (ranked.length <= limit) return ranked;
  const share = Math.max(1, Math.floor(limit / new Set(ranked.map(item => item.place.kind)).size));
  const taken = new Map<string, number>();
  const picked = new Set<T>();
  for (const item of ranked) {
    const count = taken.get(item.place.kind) ?? 0;
    if (count < share && picked.size < limit) { picked.add(item); taken.set(item.place.kind, count + 1); }
  }
  for (const item of ranked) if (picked.size < limit) picked.add(item);
  return ranked.filter(item => picked.has(item));
}
