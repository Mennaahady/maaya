// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { GET } from '@/app/api/health/route';
import { catalog } from '@/lib/procedures/catalog';
import { buildHealth, EXPIRY_WARNING_DAYS } from './health';

const procedure = catalog[0];
const sourceDates = catalog.flatMap(p => p.sources.map(s => s.reviewBy));
const earliest = [...sourceDates].sort()[0];
const at = (iso: string) => new Date(`${iso}T10:00:00Z`);

describe('buildHealth', () => {
  it('is ok while every source has more than a week left', () => {
    const health = buildHealth(catalog, {}, at('2026-12-02'));
    expect(health.status).toBe('ok');
    expect(health.sources.every(source => source.state === 'fresh')).toBe(true);
  });

  it('asks for attention when a source is within a week of its review-by day, and says which', () => {
    const near = new Date(Date.parse(`${earliest}T10:00:00Z`) - EXPIRY_WARNING_DAYS * 86_400_000);
    const health = buildHealth(catalog, {}, near);
    expect(health.status).toBe('attention');
    expect(health.sources[0]).toMatchObject({ reviewBy: earliest, daysLeft: EXPIRY_WARNING_DAYS, state: 'expiring' });
  });

  it('shows a source as expired the day after its review-by day, and counts the review-by day itself as still valid', () => {
    const lastDay = buildHealth(catalog, {}, at(earliest));
    expect(lastDay.sources[0]).toMatchObject({ daysLeft: 0, state: 'expiring' });
    const after = new Date(Date.parse(`${earliest}T10:00:00Z`) + 86_400_000);
    const health = buildHealth(catalog, {}, after);
    expect(health.status).toBe('attention');
    expect(health.sources[0]).toMatchObject({ daysLeft: -1, state: 'expired' });
  });

  it('lists the most urgent source first, and covers every source of every procedure', () => {
    const health = buildHealth(catalog, {}, at('2026-12-02'));
    expect(health.sources.map(s => s.daysLeft)).toEqual([...health.sources.map(s => s.daysLeft)].sort((a, b) => a - b));
    expect(health.sources).toHaveLength(catalog.reduce((sum, p) => sum + p.sources.length, 0));
    expect(health.sources.some(s => s.procedure === procedure.id)).toBe(true);
  });

  it('reports which features are set up and switched on, as yes or no only', () => {
    const none = buildHealth(catalog, {}, at('2026-12-02')).features;
    expect(none).toEqual({ accounts: false, aiSummary: false, aiSummaryOn: true, googleRatings: false, googleRatingsOn: true, sharedRateLimit: false });
    const env = { NEXT_PUBLIC_SUPABASE_URL: 'https://x.supabase.co', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'k'.repeat(30), ANTHROPIC_API_KEY: 'sk-secret', GOOGLE_PLACES_API_KEY: 'gk-secret', AI_SUMMARY_ENABLED: 'false' };
    const some = buildHealth(catalog, env, at('2026-12-02'));
    expect(some.features).toEqual({ accounts: true, aiSummary: true, aiSummaryOn: false, googleRatings: true, googleRatingsOn: true, sharedRateLimit: true });
    expect(JSON.stringify(some)).not.toMatch(/sk-secret|gk-secret|supabase\.co|kkkkk/);
  });
});

describe('the health route', () => {
  it('answers with JSON that is never cached', async () => {
    const response = GET();
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    const body = await response.json();
    expect(['ok', 'attention']).toContain(body.status);
    expect(Array.isArray(body.sources)).toBe(true);
  });
});
