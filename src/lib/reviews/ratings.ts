/** One person's star rating of one place. Ratings from people are never blended with licensed ratings. */
export type PlaceRatingReport = { accountId: string; placeId: string; stars: number; at: string };

export type RatingOptions = { minReports: number; windowDays: number };
/** Same bar as costs and agreement: five different people, recent. */
export const DEFAULT_RATING_OPTIONS: RatingOptions = { minReports: 5, windowDays: 365 };

export type RatingSummary =
  | { status: 'insufficient'; count: number; needed: number }
  | { status: 'ok'; count: number; mean: number; distribution: Record<1 | 2 | 3 | 4 | 5, number> };

const DAY = 24 * 60 * 60 * 1000;

/**
 * Summarise people's ratings of one place. Each account counts once (its latest rating in the window),
 * ratings outside 1 to 5 or outside the window are ignored, and nothing is shown until enough
 * different people have rated.
 */
export function summarizeRatings(reports: PlaceRatingReport[], placeId: string, now: Date = new Date(), options: RatingOptions = DEFAULT_RATING_OPTIONS): RatingSummary {
  const since = now.getTime() - options.windowDays * DAY;
  const latest = new Map<string, PlaceRatingReport>();
  for (const report of reports) {
    if (report.placeId !== placeId || !Number.isInteger(report.stars) || report.stars < 1 || report.stars > 5) continue;
    const at = Date.parse(report.at);
    if (Number.isNaN(at) || at < since || at > now.getTime()) continue;
    const kept = latest.get(report.accountId);
    if (!kept || Date.parse(kept.at) < at) latest.set(report.accountId, report);
  }
  const counted = [...latest.values()];
  if (counted.length < options.minReports) return { status: 'insufficient', count: counted.length, needed: options.minReports };
  const distribution: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const report of counted) distribution[report.stars as 1 | 2 | 3 | 4 | 5] += 1;
  const mean = counted.reduce((sum, report) => sum + report.stars, 0) / counted.length;
  return { status: 'ok', count: counted.length, mean: Math.round(mean * 10) / 10, distribution };
}

export type RankMode = 'closest' | 'rated';

/**
 * Order places. "closest" is by distance. "rated" puts places that enough people have rated first,
 * best first, then everything else by distance, so an unrated place is never ranked as if it were bad.
 */
export function rankPlaces<T extends { id: string }>(items: { place: T; meters: number }[], summaries: Record<string, RatingSummary | undefined>, mode: RankMode): { place: T; meters: number }[] {
  const byDistance = [...items].sort((a, b) => a.meters - b.meters);
  if (mode === 'closest') return byDistance;
  const rated = byDistance.filter(item => summaries[item.place.id]?.status === 'ok');
  const unrated = byDistance.filter(item => summaries[item.place.id]?.status !== 'ok');
  rated.sort((a, b) => {
    const sa = summaries[a.place.id] as Extract<RatingSummary, { status: 'ok' }>;
    const sb = summaries[b.place.id] as Extract<RatingSummary, { status: 'ok' }>;
    return sb.mean - sa.mean || sb.count - sa.count || a.meters - b.meters;
  });
  return [...rated, ...unrated];
}
