import { describe, expect, it } from 'vitest';
import { catalog } from '@/knowledge/procedures/catalog';
import { searchProcedures } from './search';

/**
 * The same asks said the way different people say them: Franco-Arabic (Arabic in Latin letters, each person spells it
 * their own way), English synonyms, and Egyptian Arabic variants. One of the listed services must be among the first
 * four answers, so a question is never met with nothing. Add a line here when a real question misses.
 */
const PHRASINGS: [string, string[]][] = [
  // franco
  ['ayez a3mel ta2meen se7y', ['health-insurance-family']],
  ['3ayez a3mel kart ta2meen se7y', ['health-insurance-family']],
  ['3ayez a3mel basbor', ['passport-new']],
  ['el basbor da3', ['passport-replacement']],
  ['3ayez a3mel rokhset 2eyada', ['driving-licence-new']],
  ['3ayez agaded rokhset el 3arabeya', ['vehicle-licence-renew']],
  ['3ayez a3mel beta2et ra2am 2awmy', ['national-id-lost','national-id-renew']],
  ['3ayez a3mel shahadet milad', ['birth-certificate-first','birth-certificate-copy']],
  ['3ayez a3mel fish w tashbeeh', ['criminal-record-certificate']],
  ['3ayez a3mel tawkeel', ['remote-general-poa-cases','vehicle-sale-poa','pension-poa','general-poa-banks']],
  ['3ayez abee3 3arabeyety', ['vehicle-sale-contract','vehicle-ownership-transfer','vehicle-sale-poa']],
  ['3ayez a3mel e2ama', ['residence-apply','residence-types','residence-permit-appointment']],
  ['3ayez a3mel kart tamween', ['ration-card-activation','ration-add-family']],
  ['3ayez a3mel khat mobile gedeed', ['mobile-line-new']],
  ['3ayez a3mel net fel beet', ['home-internet-new']],
  ['3ayez a3mel 7esab fel bank', ['bank-account-open']],
  ['3ayez a3mel betaka daribeya', ['tax-card']],
  ['3ayez a3mel segel tegary', ['commercial-register-individual']],
  ['3ayez a3mel 3ad kahraba gedeed', ['electricity-new-connection']],
  ['3ayez adfa3 el mokhalfat', ['vehicle-fines-pay','driving-fines-pay']],
  ['3ayez a3mel ta2meenat egtema3eya', ['social-insurance-number','new-job-insurance']],
  ['3ayez a3mel ta2sheera', ['egypt-e-visa']],
  ['3ayez amded el ta2sheera', ['tourist-stay-extension']],
  ['3ayez a3mel ta7weel 3arabeya', ['vehicle-ownership-transfer']],
  ['3ayez a3mel shahadet wafah', ['death-certificate']],
  ['3ayez a3mel 2esimet gawaz', ['marriage-certificate-copy']],
  ['3ayez a3mel shahadet talaa2', ['divorce-certificate-copy']],
  ['3ayez a3mel tasree7 3amal', ['foreigner-work-permit']],
  ['3ayez asafer ba3d el gaysh', ['military-travel-permit']],
  ['3ayez a3mel ta2geel gaysh', ['military-study-deferment']],
  // english synonyms
  ['I want to get medical insurance', ['health-insurance-family']],
  ['how do I get health cover for my family', ['health-insurance-family']],
  ['where do I renew my passport', ['passport-new','passport-replacement']],
  ['my passport was stolen', ['passport-replacement']],
  ['I need a driver license', ['driving-licence-new']],
  ['how to register a car', ['vehicle-first-licence']],
  ['sell my car', ['vehicle-sale-contract','vehicle-ownership-transfer','vehicle-sale-poa']],
  ['buy a used car checks', ['vehicle-data-verify']],
  ['how to get a work visa', ['foreigner-work-permit']],
  ['I want to open a bank account', ['bank-account-open']],
  ['register a company in egypt', ['commercial-register-individual','trade-name-reservation']],
  ['get a sim card', ['mobile-line-new','phone-registration']],
  ['bring my phone from abroad', ['phone-registration']],
  ['wifi at home', ['home-internet-new']],
  ['pay my electricity', ['electricity-bill']],
  ['pay my kids school fees', ['school-fees-pay']],
  ['pension money', ['pensions-view','pension-poa']],
  ['asylum seeker registration', ['refugee-registration']],
  ['I am being harassed', ['harassment-help']],
  ['my husband beats me', ['domestic-violence-help']],
  ['emergency number', ['help-numbers']],
  ['notary appointment', ['notary-appointment']],
  ['marriage certificate copy', ['marriage-certificate-copy']],
  ['exam seat number', ['exam-seat-number']],
  ['college admission', ['university-preferences']],
  ['certificate equivalence', ['degree-equivalence']],
  ['ration card lost', ['ration-card-replacement']],
  ['how much cash can I carry', ['travel-cash-limits']],
  ['what can I bring through customs', ['customs-visitor-allowance','customs-returning-resident']],
  ['international driving license', ['international-driving-permit']],
  // arabic variants
  ['عايز اعمل كارت التأمين الصحي', ['health-insurance-family']],
  ['ازاي اطلع تأمين صحي للعيلة', ['health-insurance-family']],
  ['التأمين الطبي', ['health-insurance-family']],
  ['عايز اطلع رخصة قيادة', ['driving-licence-new']],
  ['رخصة العربية خلصت', ['vehicle-licence-renew']],
  ['عايز ابيع عربيتي', ['vehicle-sale-contract','vehicle-ownership-transfer','vehicle-sale-poa']],
  ['عايز افتح حساب في البنك', ['bank-account-open']],
  ['عايز اطلع بطاقة ضريبية', ['tax-card']],
  ['عايز اعمل سجل تجاري', ['commercial-register-individual']],
  ['عايز اركب كهربا في شقتي', ['electricity-new-connection']],
  ['فاتورة الكهربا', ['electricity-bill']],
  ['عايز نت في البيت', ['home-internet-new']],
  ['عايز اسجل موبايل من بره', ['phone-registration']],
  ['عايز اسجل موبايل جاي من بره', ['phone-registration']],
  ['عايز اسجل التليفون اللي جاي من برا', ['phone-registration']],
  ['مصاريف المدرسة', ['school-fees-pay']],
  ['رقم الجلوس', ['exam-seat-number']],
  ['معادلة الشهادة', ['degree-equivalence']],
  ['تصريح عمل للأجانب', ['foreigner-work-permit']],
  ['عايز اقدم لجوء', ['refugee-registration']],
  ['زوجي بيضربني', ['domestic-violence-help']],
  ['اتحرش بيا', ['harassment-help']],
  ['ارقام الطوارئ', ['help-numbers']],
  ['تأجيل التجنيد للدراسة', ['military-study-deferment']],
  ['تصريح سفر للتجنيد', ['military-travel-permit']],
  ['المعاش بتاعي', ['pensions-view','pension-poa']],
  ['رقمي التأميني', ['social-insurance-number']],
  ['عايز اطلع تأمينات للشغل الجديد', ['new-job-insurance']],
  ['كشف طبي للشغل', ['medical-form-111']],
];

describe('search finds the service however the question is phrased', () => {
  for (const [query, wanted] of PHRASINGS) {
    it(`"${query}"`, () => {
      const ids = searchProcedures(catalog, query, 'en').map(hit => hit.procedure.id).slice(0, 4);
      expect(ids.some(id => wanted.includes(id))).toBe(true);
    });
  }
});
