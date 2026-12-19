import { existsSync } from 'node:fs';
import { join } from 'node:path';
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

describe('Egypt Trains, the free app that says where the train is', () => {
  const trains = FREE_APPS.find(app => app.id === 'egypt-trains');

  it('shows for a question about a train, next to InEgypt, which also answers train questions', () => {
    for (const question of ['what time is the train to Aswan', 'how late is my train', 'train station in Giza', 'railway timetable', 'القطر وصل فين', 'مواعيد القطارات لأسوان', 'حجز تذكرة قطار', 'ركبت بالقطر ولا الأتوبيس', 'السكة الحديد فيها تأخير']) expect(names([], question), question).toContain('egypt-trains');
  });

  it('stays out of Qatar, the verb to train, the metro and other questions', () => {
    for (const question of ['visa for Qatar', 'تأشيرة قطر', 'سفر لدولة قطر', 'the company must train two Egyptian assistants', 'train my staff', 'القطري', 'how do I renew my passport', 'الميترو بيقفل امتى']) expect(names([], question), question).not.toContain('egypt-trains');
  });

  it('does not take the metro guides from Sekka', () => {
    expect(names(['metro-tickets'])).toEqual(['sekka']);
    expect(names(['metro-subscription'])).toEqual(['sekka']);
  });

  it('is on the list, with the name and the line the makers sent, over https, the same page in both languages', () => {
    expect(trains).toBeDefined();
    expect(trains!.name.ar).toBe('قطارات مصر - القطر وصل فين');
    expect(trains!.name.en).toBe('Egypt Trains');
    expect([trains!.website.en, trains!.website.ar]).toEqual(['https://egypttrains.com/train-app?lang=en', 'https://egypttrains.com/train-app']);
    expect(trains!.offer.ar).toContain('رقم الرصيف');
    expect(trains!.offer.en).toContain('platform');
  });

  it('claims nothing about being checked, official or tied to the railway', () => {
    const text = [trains!.offer.en, trains!.offer.ar, trains!.name.en, trains!.name.ar].join(' ');
    expect(text).not.toMatch(/verified|official|approved|government|authority|checked|endorsed/i);
    expect(text).not.toMatch(/رسمي|موثق|معتمد|حكومي|هيئة|الحكومة|موافق/);
  });
});

describe('every free app has its logo file', () => {
  it('finds the file under public/', () => {
    for (const app of FREE_APPS) expect(existsSync(join(process.cwd(), 'public', app.logo)), app.id).toBe(true);
  });
});
