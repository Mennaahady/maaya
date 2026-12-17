import { describe, expect, it } from 'vitest';
import { cleanText, commonLines, compareToSaved, lineChanges, MIN_READABLE, renderReport, renderReview, reviewExit, type PageResult, type Saved } from './snapshot';

const body = (n: string) => `${n} `.repeat(120).trim();

describe('cleanText', () => {
  it('collapses spaces, drops empty lines and zero-width marks', () => {
    expect(cleanText('  one   two ​\n\n\n  three  ')).toBe('one two\nthree');
  });

  it('drops lines that only change by themselves: bare numbers, clocks and counters', () => {
    const text = ['Real line', '1,204,331', '14:35', 'عدد الزوار 55', 'Another real line'].join('\n');
    expect(cleanText(text)).toBe('Real line\nAnother real line');
  });

  it('keeps a number that sits in a sentence, such as a fee or a deadline', () => {
    expect(cleanText('The fee is 150 pounds')).toBe('The fee is 150 pounds');
  });

  it('stops at the list of similar services, which grows without the page changing', () => {
    const text = ['Real rule', 'خدمات مشابهة', 'Other service', 'Another service'].join('\n');
    expect(cleanText(text)).toBe('Real rule');
  });

  it('drops the captions of a rotating banner, which alternate on their own', () => {
    expect(cleanText(['Rule', 'كلمة الوزير', 'كلمة رئيس الهيئة'].join(String.fromCharCode(10)))).toBe('Rule');
  });

  it('keeps each line once, in order', () => {
    expect(cleanText('a\nb\na')).toBe('a\nb');
  });
});

describe('commonLines', () => {
  it('keeps the lines both readings have, in the first reading’s order, so a line that comes and goes cannot raise an alarm', () => {
    expect(commonLines(['a', 'flaky', 'b'].join(String.fromCharCode(10)), ['b', 'a', 'other'].join(String.fromCharCode(10)))).toBe(['a', 'b'].join(String.fromCharCode(10)));
  });
});

describe('lineChanges', () => {
  it('lists the lines added and removed, not the ones both have', () => {
    expect(lineChanges('a\nb\nc', 'a\nc\nd')).toEqual({ added: ['d'], removed: ['b'] });
  });
});

describe('compareToSaved', () => {
  const saved = (text: string, baseline = false): Saved => ({ text, readAt: '2026-12-09', baseline });
  const read = (text: string): PageResult => ({ url: 'https://x.gov.eg/a', ok: true, text });

  it('says new when nothing is saved', () => {
    expect(compareToSaved(undefined, read(body('a'))).status).toBe('new');
  });

  it('says same when the text is identical', () => {
    expect(compareToSaved(saved(body('a')), read(body('a'))).status).toBe('same');
  });

  it('says changed, with the lines, when the text differs', () => {
    const first = `${body('a')}\nold rule`;
    const second = `${body('a')}\nnew rule`;
    const result = compareToSaved(saved(first), read(second));
    expect(result.status).toBe('changed');
    expect(result.added).toEqual(['new rule']);
    expect(result.removed).toEqual(['old rule']);
  });

  it('never calls an unopened page fine', () => {
    const result = compareToSaved(saved(body('a')), { url: 'https://x.gov.eg/a', ok: false, error: 'timeout' });
    expect(result.status).toBe('unreadable');
    expect(result.reason).toBe('timeout');
  });

  it('never calls an empty shell fine, even when it equals an empty save', () => {
    expect(MIN_READABLE).toBeGreaterThan(33);
    expect(compareToSaved(saved('short'), read('short')).status).toBe('unreadable');
  });

  it('never calls a bot check page a read page, even when it is long enough', () => {
    const challenge = ['UNHCR, the UN Refugee Agency', 'Sorry for the short interruption. We need to quickly check that you are not a robot. This is a routine security check and will be done shortly. Thank you for your patience.'].join('\n');
    expect(challenge.length).toBeGreaterThan(MIN_READABLE);
    for (const text of [challenge, ['Just a moment...', body('x')].join('\n'), ['Attention Required! | Cloudflare', body('x')].join('\n'), `Checking your browser before accessing the site ${body('y')}`]) {
      const result = compareToSaved(undefined, read(text));
      expect(result.status).toBe('unreadable');
      expect(result.reason).toBe('blocked by a bot check');
    }
  });

  it('marks a change against an unreviewed baseline so the reader knows', () => {
    const result = compareToSaved(saved(body('a'), true), read(body('b')));
    expect(result.status).toBe('changed');
    expect(result.againstBaseline).toBe(true);
  });
});

describe('the dated review file', () => {
  const items = [
    { url: 'https://x/changed', status: 'changed' as const, added: ['new rule'], removed: ['old rule'] },
    { url: 'https://x/blocked', status: 'unreadable' as const, added: [], removed: [], reason: 'blocked by a bot check' },
  ];

  it('is dated, keeps failed pages apart as errors, and leaves every decision to a person', () => {
    const text = renderReview(items, '2027-01-08');
    expect(text).toContain('# Source review 2027-01-08');
    expect(text.indexOf('## Errors')).toBeLessThan(text.indexOf('## Changed'));
    expect(text).toContain('https://x/blocked : blocked by a bot check');
    expect(text).toContain('not evidence that the page changed');
    expect(text).toContain('- [ ] https://x/changed');
    expect(text).toContain('+ new rule');
    expect(text).toContain('Reviewer:');
  });

  it('separates a failed fetch from a change in the exit code', () => {
    expect(reviewExit(items)).toBe(2);
    expect(reviewExit([items[0]])).toBe(1);
    expect(reviewExit([{ url: 'https://x/ok', status: 'same', added: [], removed: [] }])).toBe(0);
  });
});

describe('renderReport', () => {
  it('shows changed pages with their lines first, then counts, and lists unreadable pages by name', () => {
    const text = renderReport([
      { url: 'https://x/ok', status: 'same', added: [], removed: [] },
      { url: 'https://x/changed', status: 'changed', added: ['new rule'], removed: ['old rule'], againstBaseline: false },
      { url: 'https://x/shell', status: 'unreadable', added: [], removed: [], reason: 'empty page' },
      { url: 'https://x/fresh', status: 'new', added: [], removed: [] },
    ]);
    expect(text.indexOf('https://x/changed')).toBeLessThan(text.indexOf('https://x/shell'));
    expect(text).toContain('+ new rule');
    expect(text).toContain('- old rule');
    expect(text).toContain('Could not read: 1');
    expect(text).toContain('https://x/shell (empty page)');
    expect(text).toMatch(/Unchanged: 1/);
    expect(text).toMatch(/New: 1/);
  });

  it('says plainly when nothing changed and every page was read', () => {
    expect(renderReport([{ url: 'https://x/ok', status: 'same', added: [], removed: [] }])).toContain('No page changed');
  });
});
