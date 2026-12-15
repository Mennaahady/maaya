import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import HomeScreen from './home-screen';
import { copy } from './home-copy';
import { WEEKEND_PLANS } from '@/lib/weekend/plans';
import { LANGUAGE_KEY } from '@/lib/i18n/language-choice';

const tag = 'utm_source=maaya&utm_medium=referral&utm_campaign=weekend-plans';

describe('weekend plans', () => {
  beforeEach(() => { window.localStorage.clear(); window.history.replaceState(null, '', '/'); });

  it('the home hero has one weekend plans button, and Morrow is not on home itself', () => {
    render(<HomeScreen />);
    const hero = document.querySelector('.hero') as HTMLElement;
    expect(within(hero).getByRole('button', { name: copy.en.weekendTitle })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /See the art/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('complementary', { name: copy.en.weekendTitle })).not.toBeInTheDocument();
  });

  it('the button opens the page, which lists Morrow with its own link', () => {
    render(<HomeScreen />);
    fireEvent.click(within(document.querySelector('.hero') as HTMLElement).getByRole('button', { name: copy.en.weekendTitle }));

    expect(screen.getByRole('heading', { level: 1, name: copy.en.weekendTitle })).toBeInTheDocument();
    expect(window.location.hash).toBe('#weekend');
    const morrow = screen.getByRole('article', { name: 'Morrow' });
    const link = within(morrow).getByRole('link', { name: /See the art/ });
    expect(link).toHaveAttribute('href', `https://morrow-gallery.com/en?${tag}`);
    expect(link).toHaveAttribute('target', '_blank');
    expect(link.getAttribute('rel')).toMatch(/noreferrer/);
    expect(within(morrow).getByText('From Morrow, a product of MJOAT')).toBeInTheDocument();
  });

  it('opens straight from the address, in Arabic, with the Arabic site', async () => {
    window.localStorage.setItem(LANGUAGE_KEY, 'ar');
    window.history.replaceState(null, '', '/#weekend');
    render(<HomeScreen />);
    await screen.findByRole('heading', { level: 1, name: copy.ar.weekendTitle });
    const morrow = screen.getByRole('article', { name: 'Morrow' });
    expect(within(morrow).getByRole('link', { name: /شوف الأعمال/ })).toHaveAttribute('href', `https://morrow-gallery.com/ar?${tag}`);
  });

  it('claims only what each place does, never paid or partner, and Morrow says whose it is', () => {
    for (const plan of WEEKEND_PLANS) {
      for (const language of ['en', 'ar'] as const) {
        const words = [plan.line[language], plan.button[language], plan.note[language]].join(' ');
        expect(words, `${plan.id} ${language}`).not.toMatch(/official|verified|approved|partner|paid|شريك|مدفوع/i);
      }
    }
    const morrow = WEEKEND_PLANS.find(plan => plan.id === 'morrow')!;
    expect(WEEKEND_PLANS[0]).toBe(morrow);
    for (const language of ['en', 'ar'] as const) {
      expect([morrow.line[language], morrow.button[language]].join(' ')).not.toMatch(/class|workshop|yoga|pottery|ورش|كورس/i);
      expect(morrow.note[language]).toContain('MJOAT');
    }
  });
});
