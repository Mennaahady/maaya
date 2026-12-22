import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeBackend } from '@/test/fake-backend';
import { copy } from './home-copy';
import { creditsCopy } from './credits-copy';
import { CreditsPanel } from './credits-panel';
import { shareCopy } from './share-copy';
import { ShareFlow } from './share-flow';

const sale = vi.hoisted(() => ({ on: false }));
vi.mock('@/features/plus/monetization', () => ({ get MONETIZATION() { return sale.on; } }));
afterEach(() => { sale.on = false; });

const withCredits = (value: number) => fakeBackend({ aiCredits: vi.fn().mockResolvedValue({ ok: true, value }) });

describe('CreditsPanel', () => {
  it('shows the balance and how to earn more, in English', async () => {
    render(<CreditsPanel language="en" backend={withCredits(10)} />);
    expect(screen.getByRole('region', { name: 'Extra AI questions' })).toBeInTheDocument();
    expect(await screen.findByText('You have 10 extra AI questions banked.')).toBeInTheDocument();
    expect(screen.getByText(creditsCopy.en.earn)).toBeInTheDocument();
  });

  it('says one question in the singular', async () => {
    render(<CreditsPanel language="en" backend={withCredits(1)} />);
    expect(await screen.findByText('You have 1 extra AI question banked.')).toBeInTheDocument();
  });

  it('shows the balance in Egyptian Arabic with Arabic digits and the right plural', async () => {
    const { unmount } = render(<CreditsPanel language="ar" backend={withCredits(10)} />);
    expect(screen.getByRole('region', { name: creditsCopy.ar.title })).toBeInTheDocument();
    expect(await screen.findByText(/معاك ١٠ أسئلة/)).toBeInTheDocument();
    unmount();
    render(<CreditsPanel language="ar" backend={withCredits(2)} />);
    expect(await screen.findByText(/معاك سؤالين/)).toBeInTheDocument();
  });

  it('shows only the invitation when there is nothing banked, while loading, and when the check fails', async () => {
    const failing = fakeBackend({ aiCredits: vi.fn().mockResolvedValue({ ok: false, reason: 'failed' }) });
    for (const backend of [withCredits(0), failing]) {
      const { unmount } = render(<CreditsPanel language="en" backend={backend} />);
      expect(screen.getByText(creditsCopy.en.earn)).toBeInTheDocument();
      await Promise.resolve();
      expect(screen.queryByText(/banked/)).not.toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      unmount();
    }
  });

  it('quotes no number except the most a story can pay, on the share form, and never says verified', () => {
    expect(shareCopy.en.creditsNote).toMatch(/up to 10 /);
    expect(shareCopy.ar.creditsNote).toMatch(/لحد ١٠ /);
    for (const language of ['en', 'ar'] as const) {
      const text = [creditsCopy[language].title, creditsCopy[language].earn].join(' ');
      expect(text).not.toMatch(/\d|[٠-٩]/);
      expect(`${text} ${shareCopy[language].creditsNote}`).not.toMatch(/verified|موثّق|موثق/i);
    }
  });
});

describe('the note on the share form', () => {
  const form = (language: 'en' | 'ar') => <ShareFlow language={language} t={copy[language]} draft={{ goal: '', institution: '', area: '', month: '', steps: '', requirements: '', unexpected: '', outcome: '', advice: '', cost: '', display: 'anonymous', firstName: '' }} onDraft={() => {}} stage="write" onStage={() => {}} backend={fakeBackend()} signedIn onSignIn={() => {}} />;

  it('says nothing about extra free AI questions while nothing is sold', () => {
    for (const language of ['en', 'ar'] as const) {
      const { unmount } = render(form(language));
      expect(screen.queryByText(shareCopy[language].creditsNote)).not.toBeInTheDocument();
      unmount();
    }
  });

  it('tells the writer, once, that a published story earns extra free AI questions, when the switch is on', () => {
    sale.on = true;
    for (const language of ['en', 'ar'] as const) {
      const { unmount } = render(form(language));
      expect(screen.getAllByText(shareCopy[language].creditsNote)).toHaveLength(1);
      unmount();
    }
    expect(shareCopy.en.creditsNote).toMatch(/if .*publish/i);
  });
});
