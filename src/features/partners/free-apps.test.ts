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

  it('shows InEgypt when a visitor asks about travel or getting around', () => {
    for (const question of ['things to do in Luxor', 'is there a train to Aswan', 'how do tourists get around Cairo', 'أماكن أزورها في مصر', 'ميعاد القطار لأسوان']) expect(names([], question), question).toContain('inegypt');
  });

  it('keeps InEgypt off papers, the metro guides and other questions', () => {
    for (const question of ['how do I renew my passport', 'tourist visa extension', 'where do I train my staff', 'عايز أجدد الإقامة']) expect(names([], question), question).not.toContain('inegypt');
    expect(names(['metro-tickets'])).toEqual(['sekka']);
    expect(names(['tourist-stay-extension'])).toEqual([]);
  });

  it('gives InEgypt’s own line, says it is for iPhone and has a paid tier', () => {
    const app = FREE_APPS.find(entry => entry.id === 'inegypt')!;
    expect(app.offer.en).toContain('Free iPhone app for visiting and getting around Egypt');
    expect(app.offer.en).toContain('optional paid');
    expect(app.offer.ar).toContain('للآيفون');
    expect(app.offer.ar).toContain('اختياري');
    expect([app.website.en, app.website.ar]).toEqual(['https://inegypt.app/', 'https://inegypt.app/ar/']);
  });
});
