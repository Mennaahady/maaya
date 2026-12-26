import { describe, expect, it } from 'vitest';
import { creditsCopy } from '@/components/credits-copy';
import { lockCopy } from '@/components/lock-copy';
import { SEARCH_META } from '@/knowledge/guides/search-meta';
import { SEARCH_META_AR } from '@/knowledge/guides/search-meta-ar';
import { privacy, terms } from '@/features/legal/content';

const section = (id: string) => JSON.stringify(terms.sections.find(item => item.id === id));

describe('what the words promise now that the website is locked', () => {
  it('says in the terms since when, and that an extra question still buys an answer', () => {
    expect(section('plus')).toContain('Since 12 December 2026, on maayaapp.com the first step');
    expect(section('plus')).not.toContain('Everyone gets the checked steps');
    expect(section('extra-questions')).toContain('On maayaapp.com an extra question gives you one full answer');
  });

  it('no longer announces a later date anywhere', () => {
    const words = JSON.stringify([privacy, terms, lockCopy]);
    expect(words).not.toContain('20 December');
    expect(words).not.toContain('٢٠ ديسمبر');
  });

  it('promises free daily AI questions only in the phone apps', () => {
    const words = JSON.stringify([privacy, terms, creditsCopy.en.earn]);
    expect(words).not.toContain('Each day you get a few free AI questions');
    expect(words).not.toContain('They are used after your free question of the day');
    expect(JSON.stringify(privacy)).toContain('each day in the Android and iPhone apps. To count them');
  });

  it('promises no price or fee in the search results of the guides that are locked', () => {
    for (const meta of [...Object.values(SEARCH_META), ...Object.values(SEARCH_META_AR)]) {
      expect(`${meta.title} ${meta.description}`).not.toMatch(/\bprices?\b|\bfees?\b|أسعار|رسوم/i);
    }
  });
});
