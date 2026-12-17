import { describe, expect, it, vi } from 'vitest';
import { PARTNERS } from './partners';
import { logoUrl, partnerSource, rowsToPartners, type PartnerRow } from './source';

const row = (over: Partial<PartnerRow> = {}): PartnerRow => ({
  id: 'fresh', name: 'Fresh', offer_en: 'Fresh food.', offer_ar: 'أكل طازة.', phone: '+20 10 00000000', website: 'https://fresh.example/',
  logo_path: '/partners/logos/fresh.png', logo_width: 200, logo_height: 60, pilot: false, topics: ['property'], rank: 100, ...over,
});

describe('partners from the database', () => {
  it('turns rows into the list the app reads, in the owner\'s order, dropping a bad row alone', () => {
    const list = rowsToPartners([row({ id: 'b', rank: 2 }), row({ id: 'a', rank: 2, pilot: true, topics: [] }), row({ id: 'first', rank: 1 }), row({ id: 'bad', website: 'http://x.example/' })]);
    expect(list.map(p => p.id)).toEqual(['first', 'a', 'b']);
    expect(list[1]).toMatchObject({ pilot: true });
    expect(list[1].topics).toBeUndefined();
    expect(list[0]).toMatchObject({ offer: { en: 'Fresh food.', ar: 'أكل طازة.' }, logo: { src: '/partners/logos/fresh.png', width: 200, height: 60 }, topics: ['property'] });
  });

  it('uses the copy built into the app when there is no database, or it cannot be read', async () => {
    expect(await partnerSource(null)()).toEqual(PARTNERS);
    expect(await partnerSource(async () => null)()).toEqual(PARTNERS);
    expect(await partnerSource(async () => { throw new Error('down'); })()).toEqual(PARTNERS);
  });

  it('takes an empty table at its word: no partners', async () => {
    expect(await partnerSource(async () => [])()).toEqual([]);
  });

  it('asks the database at most once a minute, and keeps the last answer if it goes down', async () => {
    let now = 0;
    const read = vi.fn<() => Promise<PartnerRow[] | null>>().mockResolvedValueOnce([row()]).mockResolvedValueOnce(null);
    const source = partnerSource(read, () => now);
    expect((await source()).map(p => p.id)).toEqual(['fresh']);
    now = 30_000;
    await source();
    expect(read).toHaveBeenCalledTimes(1);
    now = 61_000;
    expect((await source()).map(p => p.id)).toEqual(['fresh']);
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('passes on only a plain logo file name from the partner-logos bucket', () => {
    const env = { NEXT_PUBLIC_SUPABASE_URL: 'https://abc.supabase.co', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon-key-1234567890-abcdef' };
    expect(logoUrl('fresh.png', env)).toBe('https://abc.supabase.co/storage/v1/object/public/partner-logos/fresh.png');
    for (const bad of ['../x.png', 'x.html', 'X.png', 'a/b.png', 'x.svg?y']) expect(logoUrl(bad, env)).toBeNull();
    expect(logoUrl('fresh.png', {})).toBeNull();
  });
});
