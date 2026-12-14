import { describe, expect, it } from 'vitest';
import { findIssues, normalizeDigits } from './redaction';

describe('normalizeDigits', () => {
  it('turns Arabic-Indic and Persian digits into ASCII', () => {
    expect(normalizeDigits('٠١٢٣٤٥٦٧٨٩ ۰۱۲')).toBe('0123456789 012');
  });
});

describe('findIssues', () => {
  it('flags a 14-digit national ID as blocking and does not echo it back', () => {
    const [issue] = findIssues({ steps: 'My ID is 29901011234567 and they copied it' });
    expect(issue).toMatchObject({ field: 'steps', kind: 'id', severity: 'fix' });
    expect(issue.excerpt).not.toContain('29901011234567');
  });

  it('finds an ID written with Arabic digits and spaces', () => {
    const issues = findIssues({ steps: 'رقمي ٢٩٩٠١ ٠١٠١ ١٢٣٤٥' });
    expect(issues.map(i => i.kind)).toContain('id');
  });

  it('flags Egyptian phone numbers in local and international form', () => {
    expect(findIssues({ steps: 'call 01012345678' })[0]).toMatchObject({ kind: 'phone', severity: 'fix' });
    expect(findIssues({ steps: 'call +20 10 1234 5678' })[0]).toMatchObject({ kind: 'phone', severity: 'fix' });
  });

  it('flags other long numbers but not ordinary amounts or years', () => {
    expect(findIssues({ steps: 'reference 123456789012' })[0]).toMatchObject({ kind: 'number', severity: 'fix' });
    expect(findIssues({ steps: 'I paid 150 pounds in 2026 on the 3rd visit' })).toEqual([]);
  });

  it('flags an email address', () => {
    expect(findIssues({ advice: 'write to sara.k@example.com' })[0]).toMatchObject({ kind: 'email', severity: 'fix' });
  });

  it('holds stories that may name an individual, in English and Arabic', () => {
    expect(findIssues({ steps: 'Mr. Hassan told me to come back' })[0]).toMatchObject({ kind: 'person', severity: 'hold' });
    expect(findIssues({ steps: 'قالي الأستاذ محمد ارجع بكرة' })[0]).toMatchObject({ kind: 'person', severity: 'hold' });
    expect(findIssues({ steps: 'The clerk at the counter told me to come back' })).toEqual([]);
  });

  it('holds allegations instead of blocking them', () => {
    expect(findIssues({ steps: 'He asked for a bribe' })[0]).toMatchObject({ kind: 'allegation', severity: 'hold' });
    expect(findIssues({ steps: 'طلب رشوة عشان يخلّص الورق' })[0]).toMatchObject({ kind: 'allegation', severity: 'hold' });
    expect(findIssues({ steps: 'I paid the fee at the window' })).toEqual([]);
  });

  it('reports each kind once per field', () => {
    const issues = findIssues({ steps: 'bribe, another bribe, a third bribe' });
    expect(issues).toHaveLength(1);
  });

  it('ignores empty fields', () => {
    expect(findIssues({ steps: '', advice: '' })).toEqual([]);
  });
});

describe('rude words in a story', () => {
  it.each(['the clerk was an idiot', 'what a stupid office', 'fucking queue all day', 'الموظف ده حمار', 'يا ابن الكلب', 'وكان الراجل غبي جدا', 'a7a the line was long'])('is noted but not blocked: %s', steps => {
    expect(findIssues({ steps })).toContainEqual(expect.objectContaining({ kind: 'insult', severity: 'hold' }));
  });
  it.each(['I paid the garbage fee', 'دفعت رسوم الزبالة', 'the office was dirty, المكتب وسخ', 'we went past the zoo حديقة الحيوان', 'the assessment took a class hour', 'دكتور الحميات', 'Scunthorpe office'])('leaves ordinary words alone: %s', steps => {
    expect(findIssues({ steps }).map(issue => issue.kind)).not.toContain('insult');
  });
});
