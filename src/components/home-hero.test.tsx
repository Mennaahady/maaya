import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getBackend } from '@/infrastructure/backend';
import { copy } from './home-copy';
import HomeScreen from './home-screen';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));

afterEach(() => { window.localStorage.clear(); window.history.replaceState(null, '', '/'); vi.mocked(getBackend).mockReturnValue(null); });

describe('what a first-time visitor reads on the home screen', () => {
  it('says what Ma’aya is in a short heading, and asks the question as the label of the box', () => {
    render(<HomeScreen />);
    expect(screen.getByRole('heading', { level: 1, name: 'Life in Egypt, made simpler.' })).toBeInTheDocument();
    const box = screen.getByLabelText('What do you need help with?');
    expect(box.tagName).toBe('TEXTAREA');
    const label = document.querySelector('label[for="question"]');
    expect(label).not.toHaveClass('sr-only');
    expect(label).toBeVisible();
  });

  it('keeps the box straight under the heading, and explains the service below the box, not above it', () => {
    render(<HomeScreen />);
    const heading = screen.getByRole('heading', { level: 1 });
    const box = screen.getByLabelText('What do you need help with?');
    const about = screen.getByText(copy.en.about);
    expect(heading.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(box.compareDocumentPosition(about) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('tells the visitor, before they use it, that the guides are free with no account and the AI has a daily limit', () => {
    render(<HomeScreen />);
    expect(screen.getByText(copy.en.freeNote)).toBeInTheDocument();
    expect(copy.en.freeNote).toMatch(/free/i);
    expect(copy.en.freeNote).toMatch(/no account/i);
    expect(copy.en.freeNote).toMatch(/limit/i);
    expect(copy.ar.freeNote).toMatch(/مجان/);
    expect(copy.ar.freeNote).toMatch(/حساب/);
  });

  it('has the same words in Arabic, and none of them promises more than the app does', () => {
    for (const key of ['title', 'ask', 'about', 'freeNote'] as const) {
      expect(copy.ar[key]).toBeTruthy();
      expect(copy.ar[key]).not.toBe(copy.en[key]);
    }
    for (const language of ['en', 'ar'] as const) {
      expect(`${copy[language].about} ${copy[language].freeNote}`).not.toMatch(/unlimited|بلا حدود|official|رسمي|verified/i);
    }
  });
});
