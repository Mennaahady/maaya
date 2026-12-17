import { describe, expect, it } from 'vitest';
import { copy } from '@/components/home-copy';
import { catalog } from '@/knowledge/procedures/catalog';
import { searchProcedures } from '@/features/search/search';
import { placeIntent } from './intent';

describe('placeIntent', () => {
  const cases: [string, string][] = [
    ['find me a plumber near me', 'plumber'],
    ['I need an electrician', 'electrician'],
    ['pharmacy near me', 'pharmacy'],
    ['Where is the nearest supermarket?', 'supermarket'],
    ['Where can I get cash?', 'bank'],
    ['Find a school or nursery near me', 'group:learning'],
    ['Find a plumber or repair person', 'group:repair'],
    ['gas station', 'fuel'],
    ['a good dentist in Maadi', 'clinic'],
    ['عايز سباك', 'plumber'],
    ['ألاقي سباك أو صنايعي', 'group:repair'],
    ['صيدلية قريبة', 'pharmacy'],
    ['أسحب فلوس كاش منين؟', 'bank'],
    ['فين أقرب سوبر ماركت؟', 'supermarket'],
    ['مدرسة أو حضانة قريبة', 'group:learning'],
    ['محتاج كهربائي', 'electrician'],
    ['عايز أودّي ابني للحضانة', 'nursery'],
    ['دكتور سنان', 'clinic'],
    ['is there a mini market nearby', 'kiosk'],
    ['corner shops near me', 'kiosk'],
    ['a convenience store', 'kiosk'],
    ['فين أقرب ميني ماركت', 'kiosk'],
  ];
  for (const [query, expected] of cases) it(`"${query}" asks for ${expected}`, () => expect(placeIntent(query)).toBe(expected));

  for (const query of [
    'I need a police certificate', 'renew my car licence', 'I lost my national ID', 'replace a lost ration card', 'Get electricity and water in my name', 'how do I book an appointment at the notary',
    'أنقل الكهربا والمية على اسمي', 'محتاج فيش وتشبيه', 'أجدد رخصة العربية', 'بطاقتي الشخصية ضاعت', '', '???',
  ]) {
    it(`"${query}" is not a request for a place`, () => expect(placeIntent(query)).toBeNull());
  }
});

/** Every suggestion on the home page has to lead somewhere, and to the right thing. */
describe('the suggested questions on the home page', () => {
  const expected: Record<string, string> = {
    'Replace a lost ration card': 'ration-card-replacement',
    'I lost my national ID': 'national-id-lost',
    'Renew my car licence': 'vehicle-licence-renew',
    'What can I bring back through customs?': 'customs-',
    'Emergency and help numbers': 'help-numbers',
    'Find a school or nursery near me': 'map:group:learning',
    'Find a plumber or repair person': 'map:group:repair',
    'Pharmacy near me': 'map:pharmacy',
    'Book a residence permit appointment': 'residence-permit-appointment',
    'Sort out my residency papers': 'residence-permit-appointment',
    'Get an e-Visa for Egypt': 'egypt-e-visa',
    'What can I bring into Egypt?': 'customs-',
    'Where can I get cash?': 'map:bank',
    'Where is the nearest supermarket?': 'map:supermarket',
    'أطلع بدل فاقد لبطاقة التموين': 'ration-card-replacement',
    'بطاقتي الشخصية ضاعت': 'national-id-lost',
    'أجدد رخصة العربية': 'vehicle-licence-renew',
    'أرجّع إيه من الجمارك؟': 'customs-',
    'أرقام الطوارئ والمساعدة': 'help-numbers',
    'مدرسة أو حضانة قريبة': 'map:group:learning',
    'ألاقي سباك أو صنايعي': 'map:group:repair',
    'صيدلية قريبة': 'map:pharmacy',
    'أحجز ميعاد لتصريح الإقامة': 'residence-permit-appointment',
    'أظبّط ورق الإقامة': 'residence-permit-appointment',
    'أطلع تأشيرة إلكترونية لمصر': 'egypt-e-visa',
    'أدخّل إيه مصر؟': 'customs-',
    'أسحب فلوس كاش منين؟': 'map:bank',
    'فين أقرب سوبر ماركت؟': 'map:supermarket',
    'Get a new passport': 'passport-new',
    'Transfer car ownership': 'vehicle-ownership-transfer',
    'Register my family for health insurance': 'health-insurance-family',
    'Renew my residence': 'residence-apply',
    'Get my foreign degree recognised': 'degree-equivalence',
    'أطلع جواز سفر جديد': 'passport-new',
    'أنقل ملكية العربية': 'vehicle-ownership-transfer',
    'أسجّل أسرتي في التأمين الصحي': 'health-insurance-family',
    'أجدد الإقامة': 'residence-apply',
    'معادلة شهادتي الأجنبية': 'degree-equivalence',
  };

  for (const language of ['en', 'ar'] as const) {
    for (const [audience, ids] of [
      ['egyptian', ['passport-new', 'vehicle-ownership-transfer', 'health-insurance-family']],
      ['expat', ['residence-apply', 'degree-equivalence']],
    ] as const) {
      it(`${language} ${audience} suggestions offer ${ids.join(', ')}`, () => {
        const offered = copy[language].starts[audience]
          .map(text => searchProcedures(catalog, text, language)[0]?.procedure)
          .filter(procedure => procedure?.audiences.includes(audience))
          .map(procedure => procedure?.id);
        expect(offered).toEqual(expect.arrayContaining([...ids]));
      });
    }
  }

  for (const language of ['en', 'ar'] as const) {
    for (const [audience, list] of Object.entries(copy[language].starts)) {
      for (const text of list) {
        it(`${language} ${audience}: "${text}"`, () => {
          const want = expected[text];
          expect(want, 'every suggestion needs an expected destination here').toBeDefined();
          const procedures = searchProcedures(catalog, text, language);
          if (want.startsWith('map:')) {
            expect(procedures).toEqual([]);
            expect(placeIntent(text)).toBe(want.slice(4));
          } else {
            expect(procedures[0]?.procedure.id ?? 'NOTHING').toContain(want);
          }
        });
      }
    }
  }
});
