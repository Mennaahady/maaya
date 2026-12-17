export type IssueKind = 'id' | 'number' | 'phone' | 'email' | 'person' | 'allegation' | 'insult';

/** `fix` blocks submission until the text is changed. `hold` lets the user continue; a moderator reviews it first. */
export type Severity = 'fix' | 'hold';

export type Issue = { field: string; kind: IssueKind; severity: Severity; excerpt: string };

const EASTERN_ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

/** Turn Arabic-Indic and Persian digits into ASCII so the number checks work in Arabic text. */
export function normalizeDigits(text: string): string {
  return text.replace(/[٠-٩۰-۹]/g, ch => {
    const eastern = EASTERN_ARABIC_DIGITS.indexOf(ch);
    return String(eastern >= 0 ? eastern : PERSIAN_DIGITS.indexOf(ch));
  });
}

const PHONE = /^(?:\+?20|0)?1[0125]\d{8}$/;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const NUMBER_RUN = /\d(?:[\s-]?\d){7,}/g;

// A passport number as it is printed: a letter and then seven to nine digits.
const PASSPORT = /\b[A-Za-z]\d{7,9}\b/;

const PERSON_EN = /\b(?:Mr|Mrs|Ms|Dr|Eng|Officer|Captain|Major|Colonel|Sheikh)\.?\s+[A-Z][a-z]+/;
const PERSON_AR = /(?:الأستاذ|الأستاذة|أستاذ|أستاذة|الدكتور|الدكتورة|دكتور|دكتورة|المهندس|مهندس|الباشمهندس|الحاج|الحاجة|الضابط|الظابط|النقيب|الرائد|العقيد|اللواء|الشيخ)\s+[؀-ۿ]+/;

const ALLEGATION_EN = /\b(?:bribe|bribed|bribery|corrupt|corruption|stole|stolen|steal|theft|fraud|extort|extortion|blackmail|kickback)\b/i;
const ALLEGATION_AR = /(?:رشوة|رشوه|رشاوي|فساد|سرقة|سرق|نصب|ابتزاز|إتاوة|اتاوة|كوميشن)/;

// Insults and swearing only. Words that also mean something ordinary (rubbish, dirty, animal) are left out.
const INSULT_EN = /\b(?:fuck\w*|motherfuck\w*|shit(?:ty|head)?|bitch\w*|asshole\w*|bastard\w*|dickhead\w*|whore|slut|idiots?|idiotic|moron\w*|stupid|a7a|sharmoo?ta?|kosom\w*|5awal)\b/i;
// Arabic has no \b, so the word must not sit inside another. "و", "ال" and "يا" may be joined to its front.
const INSULT_AR = /(?<![\p{L}])(?:و)?(?:ال)?(?:حمار|حمير|غبي|غبية|أغبياء|اغبيا|متخلف|متخلفين|شرموطة|شرموط|خول|متناك|عرص|احا|أحا|كسم\p{L}*|(?:ابن|ولاد|اولاد|أولاد) (?:ال)?(?:كلب|وسخة|متناكة)|يا (?:كلب|حيوان|زبالة))(?![\p{L}])/u;

function mask(digits: string): string {
  return digits.length <= 4 ? '••••' : `${digits.slice(0, 2)}••••${digits.slice(-2)}`;
}

/** Find sensitive details in the text fields of a story. Heuristic: it flags, it never proves. */
export function findIssues(fields: Record<string, string>): Issue[] {
  const issues: Issue[] = [];
  const seen = new Set<string>();
  const add = (field: string, kind: IssueKind, severity: Severity, excerpt: string) => {
    const key = `${field}:${kind}`;
    if (seen.has(key)) return;
    seen.add(key);
    issues.push({ field, kind, severity, excerpt });
  };

  for (const [field, raw] of Object.entries(fields)) {
    if (!raw) continue;
    const text = normalizeDigits(raw);

    for (const match of text.matchAll(NUMBER_RUN)) {
      const digits = match[0].replace(/\D/g, '');
      if (digits.length === 14) add(field, 'id', 'fix', mask(digits));
      else if (PHONE.test(digits)) add(field, 'phone', 'fix', mask(digits));
      else if (digits.length >= 9) add(field, 'number', 'fix', mask(digits));
    }

    const passport = text.match(PASSPORT);
    if (passport) add(field, 'number', 'fix', mask(passport[0].slice(1)));

    const email = text.match(EMAIL);
    if (email) add(field, 'email', 'fix', email[0]);

    const person = raw.match(PERSON_EN) ?? raw.match(PERSON_AR);
    if (person) add(field, 'person', 'hold', person[0]);

    const allegation = raw.match(ALLEGATION_EN) ?? raw.match(ALLEGATION_AR);
    if (allegation) add(field, 'allegation', 'hold', allegation[0]);

    const insult = raw.match(INSULT_EN) ?? raw.match(INSULT_AR);
    if (insult) add(field, 'insult', 'hold', insult[0]);
  }
  return issues;
}
