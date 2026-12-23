import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getBackend } from '@/infrastructure/backend';
import { agentCopy } from './agent-copy';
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

  it('keeps the box straight under the heading', () => {
    render(<HomeScreen />);
    const heading = screen.getByRole('heading', { level: 1 });
    const box = screen.getByLabelText('What do you need help with?');
    expect(heading.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('draws no explanation or free-and-limit note under the box, in English or Arabic', () => {
    const english = render(<HomeScreen />);
    expect(screen.queryByText(/From residency permits to everyday paperwork/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Guides are free and need no account/)).not.toBeInTheDocument();
    expect(english.container.querySelector('.hero-about')).toBeNull();
    english.unmount();
    window.localStorage.setItem('maaya.language.v1', 'ar');
    render(<HomeScreen />);
    expect(screen.queryByText(/من تصاريح الإقامة لحد الورق اليومي/)).not.toBeInTheDocument();
    expect(screen.queryByText(/الدليل مجاني ومن غير حساب/)).not.toBeInTheDocument();
  });

  it('asks who the visitor is in everyday Egyptian, with no slash-gendered words and no talk of a "tool"', () => {
    expect(copy.ar.audienceTitle).toBe('إنت مين؟');
    expect(copy.ar.audienceLabels).toEqual({ egyptian: 'مواطن مصري', expat: 'عايش في مصر', tourist: 'في زيارة لمصر' });
    expect(Object.values(copy.ar.audienceLabels).join(' ')).not.toMatch(/\/ة/);
    expect(copy.ar.audienceTitle).not.toMatch(/الأداة/);
  });

  it('points the AI panel at the new question and choice, not the old wording', () => {
    expect(agentCopy.ar.otherAudience).toContain('«إنت مين؟»');
    expect(agentCopy.ar.otherAudience).not.toContain('الأداة');
    expect(agentCopy.ar.changeAudience).not.toContain('الأداة');
  });

  it('has the same words in Arabic', () => {
    for (const key of ['title', 'ask'] as const) {
      expect(copy.ar[key]).toBeTruthy();
      expect(copy.ar[key]).not.toBe(copy.en[key]);
    }
  });
});
