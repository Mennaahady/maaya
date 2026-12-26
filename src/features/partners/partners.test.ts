import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import nextConfig from '../../../next.config';
import { catalog } from '@/knowledge/procedures/catalog';
import { PARTNERS, PARTNERS_PATH, fetchPartners, logoSrc, parsePartners, partnersFor, savePartners, savedPartners } from './partners';

const file = (path: string) => resolve(process.cwd(), path);
const served = () => JSON.parse(readFileSync(file('src/features/partners/built-list.json'), 'utf8')) as { version: number; partners: Record<string, unknown>[] };

const good = {
  id: 'second', name: 'Second Business', offer: { en: 'Something.', ar: 'حاجة.' },
  phone: '+20 10 00000000', website: 'https://example.com/', logo: { src: '/partners/second.svg', width: 200, height: 60 },
};
const list = (...partners: unknown[]) => ({ version: 1, partners });

function fakeStore(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return { data, getItem: (key: string) => data[key] ?? null, setItem: (key: string, value: string) => { data[key] = value; }, removeItem: (key: string) => { delete data[key]; } };
}

describe('The partner list built into the app', () => {
  // The copy shown when the database cannot be read, so a mistake in it must fail here and not vanish quietly in the app.
  it('has no entry the app would drop, and every logo is there and made of plain shapes', () => {
    const raw = served();
    expect(PARTNERS_PATH).toBe('/partners/list.json');
    expect(parsePartners(raw)).toHaveLength(raw.partners.length);
    for (const partner of parsePartners(raw)!) {
      expect(existsSync(file(`public${partner.logo.src}`))).toBe(true);
      if (partner.logo.src.endsWith('.svg')) expect(readFileSync(file(`public${partner.logo.src}`), 'utf8')).not.toMatch(/<script|<foreignObject|\son\w+=/i);
    }
  });

  it('is also the copy built into the app', () => {
    expect(PARTNERS).toEqual(parsePartners(served()));
  });

  // Ankhora was taken off on 19 December 2026 at the owner's request: it is not a licensed, certified business. Nobody is built in; a partner shows only when the database lists one.
  it('carries no partner, and nothing of Ankhora', () => {
    expect(PARTNERS).toEqual([]);
    expect(JSON.stringify(served())).not.toMatch(/ankhora/i);
    expect(existsSync(file('public/partners/ankhora.svg'))).toBe(false);
  });

  it('may be read by the apps, which are another origin', async () => {
    const rules = await nextConfig.headers!();
    const rule = rules.find(item => item.source === PARTNERS_PATH);
    expect(rule?.headers).toContainEqual({ key: 'Access-Control-Allow-Origin', value: '*' });
  });
});

describe('Reading a partner list', () => {
  it('drops an entry that is not safe or not complete, and keeps the rest', () => {
    const bad = [
      { ...good, id: 'a', website: 'http://example.com/' },
      { ...good, id: 'b', website: 'javascript:alert(1)' },
      { ...good, id: 'c', website: 'https://user:pass@example.com/' },
      { ...good, id: 'd', logo: { ...good.logo, src: 'https://example.com/logo.svg' } },
      { ...good, id: 'e', logo: { ...good.logo, src: '/partners/../secret.svg' } },
      { ...good, id: 'f', logo: { ...good.logo, width: 0 } },
      { ...good, id: 'g', phone: '+20 10; drop' },
      { ...good, id: 'h', offer: { en: 'Only English.' } },
      { ...good, id: 'i', name: 'x'.repeat(61) },
      { ...good, id: 'Not A Slug' },
      null, 'text',
    ];
    expect(parsePartners(list(good, ...bad))).toEqual([good]);
  });

  it('keeps a pilot listing marked as one, and any other entry unmarked', () => {
    const [pilot, paid] = parsePartners(list({ ...good, id: 'trial', pilot: true }, { ...good, id: 'paying', pilot: false }))!;
    expect(pilot.pilot).toBe(true);
    // A listing that is not a pilot carries no mark at all, so an old list reads exactly as before.
    expect(paid).toEqual({ ...good, id: 'paying' });
    expect('pilot' in paid).toBe(false);
  });

  it('drops an entry whose pilot mark is not plainly true or false, so a trial is never shown as paid by mistake', () => {
    expect(parsePartners(list(good, { ...good, id: 'a', pilot: 'yes' }, { ...good, id: 'b', pilot: 1 }, { ...good, id: 'c', pilot: null }))).toEqual([good]);
  });

  it('keeps one entry for each id', () => {
    expect(parsePartners(list(good, { ...good, name: 'Again' }))).toEqual([good]);
  });

  it('accepts an empty list, so the last partner can be taken down', () => {
    expect(parsePartners(list())).toEqual([]);
  });

  it('refuses what is not a list it understands', () => {
    for (const value of [null, 'x', [], { partners: [good] }, { version: 2, partners: [good] }, { version: 1 }, list({ ...good, phone: '' })]) {
      expect(parsePartners(value)).toBeNull();
    }
  });
});

describe('Fetching the partner list', () => {
  const answer = (body: unknown, ok = true) => vi.fn().mockResolvedValue({ ok, json: async () => body });

  it('asks our own website, sending nothing about the person', async () => {
    const fetcher = answer(list(good));
    expect(await fetchPartners('https://maayaapp.com', fetcher)).toEqual([good]);
    expect(fetcher).toHaveBeenCalledWith('https://maayaapp.com/partners/list.json', expect.objectContaining({ credentials: 'omit', cache: 'no-cache' }));
  });

  it('gives nothing when the website cannot be read', async () => {
    expect(await fetchPartners('', answer(list(good), false))).toBeNull();
    expect(await fetchPartners('', vi.fn().mockRejectedValue(new Error('offline')))).toBeNull();
    expect(await fetchPartners('', vi.fn().mockResolvedValue({ ok: true, json: async () => { throw new Error('not json'); } }))).toBeNull();
    expect(await fetchPartners('', answer('<html>'))).toBeNull();
  });

  it('keeps the last list on the device, and ignores a damaged one', () => {
    const store = fakeStore();
    expect(savedPartners(store)).toBeNull();
    savePartners(store, [good]);
    expect(savedPartners(store)).toEqual([good]);
    savePartners(store, []);
    expect(savedPartners(store)).toEqual([]);
    expect(savedPartners(fakeStore({ 'maaya.partners.v1': '{' }))).toBeNull();
    expect(savedPartners(undefined)).toBeNull();
  });

  it('takes a logo from the website, which is where every listing now comes from', () => {
    expect(logoSrc(good, 'https://maayaapp.com')).toBe('https://maayaapp.com/partners/second.svg');
    expect(logoSrc(good, '')).toBe('/partners/second.svg');
  });
});

describe('Partners under an answer', () => {
  const tours = { ...good, id: 'tours', topics: ['tours'] };
  const notary = { ...good, id: 'notary-help', topics: ['notary-appointment'] };
  const listed = parsePartners(list(good, tours, notary))!;

  it('keeps topics, drops a bad one alone, and leaves them out when there are none', () => {
    expect(parsePartners(list({ ...good, topics: ['visiting', 'Bad Topic', 7, 'visiting'] }))![0].topics).toEqual(['visiting']);
    expect(parsePartners(list({ ...good, topics: [] }))![0]).toEqual(good);
  });

  it('shows the partner whose topic is the service, and none otherwise', () => {
    expect(partnersFor(listed, [{ id: 'notary-appointment' }]).map(p => p.id)).toEqual(['notary-help']);
    expect(partnersFor(listed, [{ id: 'landline-new' }])).toEqual([]);
    expect(partnersFor(listed, [])).toEqual([]);
  });

  it('never matches a whole topic of the catalogue, so a tours partner stays off passport and residence answers', () => {
    const shelf = parsePartners(list({ ...good, id: 'shelf', topics: ['visiting'] }))!;
    const visiting = catalog.filter(procedure => procedure.category === 'visiting');
    expect(visiting.length).toBeGreaterThan(0);
    expect(partnersFor(shelf, visiting)).toEqual([]);
    for (const question of ['how do I renew my residence permit', 'tourist visa on arrival', 'passport office hours', 'تجديد الإقامة', 'تأشيرة سياحية']) {
      expect(partnersFor(listed, visiting, 1, question), question).toEqual([]);
    }
  });

  it('shows a tours partner when the question is about trips, in English, Arabic or Franco', () => {
    for (const question of ['can you recommend a tour of the pyramids', 'day trip to Luxor temples', 'things to do in Hurghada', 'عايز احجز جولة في الأهرامات', 'رحلة نيلية في أسوان', '3ayez gawla fel ahramat']) {
      expect(partnersFor(listed, [], 1, question).map(p => p.id), question).toEqual(['tours']);
    }
  });

  it('shows a tours partner for the ways a tourist really asks, with no word like "tour" in them', () => {
    for (const question of [
      'I am a tourist, what can I do around Egypt?', 'trips around Egypt', 'I want to travel around Egypt as a tourist', 'where should I go as a tourist in Egypt',
      'best places in Egypt for tourists', 'Egypt itinerary 10 days', 'visit Luxor and Aswan', 'I want to see Siwa and Dahab', 'hire a driver for a week',
      'أنا سائح عايز أزور مصر', 'عايز أزور الأقصر وأسوان', 'أماكن سياحية في مصر', 'برنامج سياحي لأسبوع', 'عايز أعمل سياحة في مصر', 'ana 3ayez azour masr',
    ]) {
      expect(partnersFor(listed, [], 1, question).map(p => p.id), question).toEqual(['tours']);
    }
  });

  it('keeps the tours card off paper questions that use the same words', () => {
    for (const question of [
      'where should I go to renew my residence permit', 'where to go for a tourist visa extension', 'what to do in Egypt if I lose my passport', 'I will visit the passport office in Aswan',
      'visit the tax office in Luxor', 'what can I do in Egypt on a tourist visa', 'أروح فين أجدد الإقامة في الأقصر', 'تأشيرة سياحية لأسوان',
    ]) {
      expect(partnersFor(listed, [], 1, question), question).toEqual([]);
    }
  });

  it('shows a tours partner for the plain ways a visitor asks, with no tour word and no named sight', () => {
    for (const question of [
      'I am visiting Egypt next month, what should I do?', 'I am coming to Egypt for a holiday', 'how many days do I need in Egypt', 'is Luxor worth visiting',
      'tickets to the Egyptian museum', 'I want to go to Giza', 'best time to visit Egypt', 'Egypt trip for a family with kids', 'what is there to do in Cairo',
      'I have 3 days in Cairo', 'Cairo to Luxor trip', 'I want to explore Egypt', 'traveling to Egypt in december, any ideas', 'weekend trip from Cairo',
      'I am a new tourist in Egypt', 'first time in Cairo',
      'رحلة لأسوان', 'أنا جاي مصر في إجازة', 'تذاكر المتحف المصري', 'أنا سائح جديد في مصر', 'عايز أتفرج على المعالم', 'مصر فيها إيه أشوفه', 'رحلة يوم واحد من القاهرة',
      'برنامج لـ ٥ أيام في مصر', 'ana 3ayez a3mel rehla fi masr', 'fein a7sen makan azoro fi masr', 'ana sa2e7 gdeed fi masr',
    ]) {
      expect(partnersFor(listed, [], 1, question).map(p => p.id), question).toEqual(['tours']);
    }
  });

  it('keeps the tours card off paper, work, health and housing questions that use the same words', () => {
    for (const question of [
      'I want to visit a doctor in Cairo', 'visit the university in Cairo to enrol', 'my family is coming to Egypt, what visa do they need', 'how many days do I need to renew in Cairo',
      'first time renting a flat in Cairo', 'how do I get from Cairo airport to the city', 'bank holiday hours in Egypt', 'I am a tourist and need a SIM card', 'is my trip insurance valid for a work permit',
      'visit the court in Alexandria', 'I am coming to Egypt to work, which documents', 'what is there to do about a stolen phone in Cairo', 'tickets to the court hearing',
      'أروح الجامعة في القاهرة', 'جاي مصر أشتغل وعايز عقد', 'رحلة طيران من مصر', 'رحلة لمكتب الجوازات في القاهرة', 'عايز أروح مستشفى في القاهرة', 'إجازة من الشغل في مصر', 'تأمين على رحلة',
    ]) {
      expect(partnersFor(listed, [], 1, question), question).toEqual([]);
    }
  });

  it('shows a rentals partner when the question is about finding a flat to rent, not for anything else in a flat', () => {
    const rentals = parsePartners(list({ ...good, id: 'rentals', topics: ['flats'] }))!;
    for (const question of ['how do I rent a flat in Maadi', 'looking for a furnished apartment', 'apartment for rent in Zamalek', 'where can I find accommodation', 'عايز شقة للإيجار في المعادي', 'بدور على سكن مفروش', 'إيجار شقة مفروشة', '3ayez sha2a lel egar']) {
      expect(partnersFor(rentals, [], 1, question).map(p => p.id), question).toEqual(['rentals']);
    }
    for (const question of ['how do I pay the gas bill in my flat', 'my visa finish soon', 'how to renew my passport', 'ايه المطلوب لتجديد البطاقة']) {
      expect(partnersFor(rentals, [], 1, question), question).toEqual([]);
    }
  });

  it('shows no partner to someone in trouble', () => {
    const rentals = parsePartners(list({ ...good, id: 'rentals', topics: ['flats', 'help-numbers'] }))!;
    for (const question of ['fire in my furnished apartment', 'someone robbed my rented flat', 'حريق في شقة إيجار']) {
      expect(partnersFor(rentals, [{ id: 'help-numbers' }], 1, question), question).toEqual([]);
    }
  });

  it('shows one at most, in the owner\'s order, unless asked for more', () => {
    const both = [{ id: 'notary-appointment' }];
    expect(partnersFor(listed, both, 1, 'a tour after the notary').map(p => p.id)).toEqual(['tours']);
    expect(partnersFor(listed, both, 2, 'a tour after the notary').map(p => p.id)).toEqual(['tours', 'notary-help']);
  });

  it('shows a partner for a word topic of the question, such as translation, in English, Arabic or Franco', () => {
    const translator = parsePartners(list({ ...good, id: 'translator', topics: ['translation'] }))!;
    for (const question of ['where can I get my degree translated', 'عايز ترجمة معتمدة للشهادة', 'fein targama mo3tamada']) {
      expect(partnersFor(translator, [], 1, question).map(p => p.id), question).toEqual(['translator']);
    }
    expect(partnersFor(translator, [], 1, 'renew my passport')).toEqual([]);
  });

  it('shows an Arabic school partner when the question is about learning Arabic, in English, Arabic or Franco', () => {
    const school = parsePartners(list({ ...good, id: 'school', topics: ['arabic-lessons'] }))!;
    for (const question of [
      'where can I learn Arabic in Cairo', 'Arabic classes for foreigners', 'Arabic course for beginners', 'I want to study Arabic', 'best school to learn Egyptian Arabic',
      'how do I learn to speak Arabic', 'looking for an Arabic tutor', 'private lessons in Arabic', 'Arabic language school in Maadi', 'teach me Egyptian Arabic',
      'عايز أتعلم عربي', 'كورس لغة عربية للأجانب', 'دروس عربي للأجانب', 'مدرسة لتعليم اللغة العربية للأجانب', 'عايز اتعلم اللغة العربية', 'ana 3ayez at3alem 3arabi',
    ]) {
      expect(partnersFor(school, [], 1, question).map(p => p.id), question).toEqual(['school']);
    }
  });

  it('keeps the Arabic school card off questions that only mention Arabic, a car, or papers', () => {
    const school = parsePartners(list({ ...good, id: 'school', topics: ['arabic-lessons'] }))!;
    for (const question of [
      'does the clinic speak Arabic', 'I need an Arabic translation of my degree', 'Arabic keyboard on my phone', 'how do I renew my residence permit',
      'my Arabic is bad, how do I renew my passport', 'where do I learn about the metro', 'I want to learn Arabic and renew my residence permit',
      'عايز أشتري عربية مستعملة', 'عربية الأجرة بكام', 'ايه المطلوب لتجديد البطاقة', 'عايز اتعلم اسوق عربية',
    ]) {
      expect(partnersFor(school, [], 1, question), question).toEqual([]);
    }
  });

  it('accepts a logo uploaded since, from our own address only', () => {
    expect(parsePartners(list({ ...good, logo: { ...good.logo, src: '/partners/logos/second.png' } }))).toHaveLength(1);
    expect(parsePartners(list({ ...good, logo: { ...good.logo, src: '/partners/logos/../x.png' } }))).toBeNull();
  });
});
