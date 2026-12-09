import { describe, expect, it } from 'vitest';
import { cleanText, compareToSaved, lineChanges, MIN_READABLE, renderReport, type PageResult, type Saved } from './snapshot';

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

  it('keeps each line once, in order', () => {
    expect(cleanText('a\nb\na')).toBe('a\nb');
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

  it('marks a change against an unreviewed baseline so the reader knows', () => {
    const result = compareToSaved(saved(body('a'), true), read(body('b')));
    expect(result.status).toBe('changed');
    expect(result.againstBaseline).toBe(true);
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
