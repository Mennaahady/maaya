import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import HomeScreen from './home-screen';
import { copy } from './home-copy';
import { LANGUAGE_KEY } from '@/lib/i18n/language-choice';

const tag = 'utm_source=maaya&utm_medium=referral&utm_campaign=weekend-plans';

describe('the weekend plans card on the home screen', () => {
  beforeEach(() => { window.localStorage.clear(); window.history.replaceState(null, '', '/'); });

  it('offers Morrow in English, below the starting points', () => {
    render(<HomeScreen />);
    const card = screen.getByRole('complementary', { name: copy.en.weekendTitle });
    const link = within(card).getByRole('link', { name: copy.en.weekendButton });

    expect(link).toHaveAttribute('href', `https://morrow-gallery.com/en?${tag}`);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link.getAttribute('rel')).toMatch(/noreferrer/);
    expect(within(card).getByText(copy.en.weekendLine)).toBeInTheDocument();
    expect(within(card).getByText(copy.en.weekendNote)).toBeInTheDocument();
    const starts = screen.getByRole('region', { name: copy.en.startsTitle });
    expect(starts.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('opens the Arabic site for an Arabic reader', async () => {
    window.localStorage.setItem(LANGUAGE_KEY, 'ar');
    render(<HomeScreen />);
    const card = await screen.findByRole('complementary', { name: copy.ar.weekendTitle });

    expect(within(card).getByRole('link', { name: copy.ar.weekendButton })).toHaveAttribute('href', `https://morrow-gallery.com/ar?${tag}`);
    expect(within(card).getByText(copy.ar.weekendNote)).toBeInTheDocument();
  });

  it('claims only what Morrow does, and says whose it is', () => {
    for (const language of ['en', 'ar'] as const) {
      const words = [copy[language].weekendLine, copy[language].weekendButton, copy[language].weekendNote].join(' ');
      expect(words, language).not.toMatch(/class|workshop|yoga|pottery|official|verified|approved/i);
      expect(copy[language].weekendNote, language).toContain('MJOAT');
    }
  });
});
