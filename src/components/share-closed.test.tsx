import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HomeScreen from './home-screen';
import { copy } from './home-copy';
import { shareCopy } from './share-copy';
import { agentCopy } from './agent-copy';
import { giveAiConsent } from '@/lib/consent/ai-consent';

vi.mock('@/lib/backend', () => ({ getBackend: vi.fn(() => null) }));

afterEach(() => { window.localStorage.clear(); window.history.replaceState(null, '', '/'); });

describe('sharing while there are no accounts', () => {
  it('says it is not open yet, with no form that leads nowhere', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getByRole('button', { name: copy.en.share }));

    expect(screen.getByText(copy.en.shareClosed)).toBeInTheDocument();
    expect(screen.queryByLabelText(shareCopy.en.goal.label)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: copy.en.review })).not.toBeInTheDocument();
    expect(screen.queryByText(copy.en.sharePrompt)).not.toBeInTheDocument();
  });

  it('says so in Arabic', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.selectOptions(screen.getByRole('combobox', { name: /language/i }), 'ar');
    await user.click(screen.getByRole('button', { name: copy.ar.share }));

    expect(screen.getByText(copy.ar.shareClosed)).toBeInTheDocument();
  });

  it('does not ask for a story where nothing is known', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
    await user.click(screen.getByRole('radio', { name: /something else/i }));
    await user.click(screen.getByRole('button', { name: copy.en.continue }));

    // Only the tab is left.
    expect(screen.getAllByRole('button', { name: copy.en.share })).toHaveLength(1);
  });

  it('does not ask for a story when the assistant has nothing checked', async () => {
    giveAiConsent(window.localStorage);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ kind: 'not-covered' }) }));
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.type(screen.getByLabelText(copy.en.ask), 'Transfer the electricity meter to my name');
    await user.click(screen.getByRole('button', { name: copy.en.go }));

    expect(await screen.findByText(agentCopy.en.notCovered)).toBeInTheDocument();
    expect(agentCopy.en.notCovered).not.toMatch(/share/i);
    expect(agentCopy.ar.notCovered).not.toContain('تحكي');
    vi.unstubAllGlobals();
  });

  it('never calls the app a demo or a prototype on the sharing screens', () => {
    for (const language of ['en', 'ar'] as const) {
      const words = [copy[language].shareClosed, shareCopy[language].previewIntro, shareCopy[language].sentTitle].join(' ');
      expect(words).not.toMatch(/demo|prototype|تجريب/i);
      expect(copy[language]).not.toHaveProperty('pending');
    }
  });
});
