import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { creditsCopy } from '@/components/credits-copy';
import { SEARCH_META } from '@/lib/guides/search-meta';
import { SEARCH_META_AR } from '@/lib/guides/search-meta-ar';
import { privacy, terms } from '@/lib/legal/content';
import { isNative } from '@/lib/native/platform';
import { LockNotice } from './lock-notice';

vi.mock('@/lib/native/platform', () => ({ isNative: vi.fn(() => false) }));
afterEach(() => vi.mocked(isNative).mockReturnValue(false));

const sentence = 'From 20 December, the full steps on this website need Plus. Emergency help stays free.';

describe('the notice before the lock', () => {
  it('shows on the last open day', () => {
    render(<LockNotice language="en" now={new Date('2026-12-19T20:00:00Z')} />);
    expect(screen.getByText(sentence)).toBeInTheDocument();
  });

  it('is gone from the day the lock starts', () => {
    render(<LockNotice language="en" now={new Date('2026-12-20T00:00:00Z')} />);
    expect(screen.queryByText(sentence)).not.toBeInTheDocument();
  });

  it('never shows in the phone apps, where the steps stay free', () => {
    vi.mocked(isNative).mockReturnValue(true);
    render(<LockNotice language="en" now={new Date('2026-12-19T20:00:00Z')} />);
    expect(screen.queryByText(sentence)).not.toBeInTheDocument();
  });
});

describe('what the words promise once the website is locked', () => {
  it('dates the change in the terms, and says an extra question still buys an answer', () => {
    const section = (id: string) => JSON.stringify(terms.sections.find(item => item.id === id));
    expect(section('plus')).toContain('From 20 December 2026');
    expect(section('plus')).not.toContain('Everyone gets the checked steps');
    expect(section('extra-questions')).toContain('an extra question gives you one full answer');
  });

  it('promises no price or fee in the search results of the guides that are locked', () => {
    for (const meta of [...Object.values(SEARCH_META), ...Object.values(SEARCH_META_AR)]) {
      expect(`${meta.title} ${meta.description}`).not.toMatch(/\bprices?\b|\bfees?\b|أسعار|رسوم/i);
    }
  });
});

describe('free AI questions on the website after the date', () => {
  it('are not promised in the privacy text, the terms or the story credit words', () => {
    const words = JSON.stringify([privacy, terms, creditsCopy.en.earn]);
    expect(words).not.toContain('Each day you get a few free AI questions');
    expect(words).not.toContain('They are used after your free question of the day');
    expect(JSON.stringify(privacy)).toContain('on maayaapp.com until 20 December 2026');
  });
});
