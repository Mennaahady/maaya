import { describe, expect, it } from 'vitest';
import { FREE_APPS, freeAppsFor } from './free-apps';

const names = (services: string[], question = '') => freeAppsFor(services.map(id => ({ id })), question).map(app => app.id);

describe('free apps we recommend', () => {
  it('shows Sekka under the metro guides and under no other guide', () => {
    expect(names(['metro-tickets'])).toEqual(['sekka']);
    expect(names(['metro-subscription'])).toEqual(['sekka']);
    expect(names(['passport-egyptians'])).toEqual([]);
    expect(names([])).toEqual([]);
  });

  it('shows Sekka for a question about getting somewhere', () => {
    for (const question of ['how do I get to Tahrir from Maadi', 'which microbus goes to Giza', 'public transport to the airport', 'أروح العتبة ازاي', 'ازاي اروح المطار', 'محتاج مواصلات لإسكندرية']) expect(names([], question), question).toEqual(['sekka']);
  });

  it('stays out of other questions', () => {
    for (const question of ['how do I renew my passport', 'register a business', 'عايز اطلع بطاقة', 'ازاي اجدد رخصة العربية']) expect(names([], question), question).toEqual([]);
  });

  it('says only Greater Cairo and Alexandria, in both languages, over https', () => {
    const [sekka] = FREE_APPS;
    expect(sekka.offer.en).toContain('Greater Cairo and Alexandria');
    expect(sekka.offer.ar).toContain('القاهرة الكبرى وإسكندرية');
    expect([sekka.website.en, sekka.website.ar]).toEqual(['https://sekka-eg.com/en/', 'https://sekka-eg.com']);
  });
});
