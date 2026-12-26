/** The answer box on the website with the lock on. */
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AgentAnswer } from '@/ai/answer';
import { fakeBackend } from '@/test/fake-backend';
import { AgentPanel } from './agent-panel';

vi.mock('@/knowledge/procedures/app-catalog', () => import('@/knowledge/procedures/app-catalog.preview'));
// These tests are about the lock, so the switch is on here. monetization.test.ts covers it off.
vi.mock('@/features/plus/monetization', () => ({ MONETIZATION: true }));
afterEach(() => { vi.unstubAllGlobals(); window.localStorage.clear(); });

const passage = { id: 'residence-apply:one', procedureId: 'residence-apply', sourceId: 's', kind: 'step' as const, text: { en: 'The first step.', ar: 'أول خطوة.' }, audiences: ['expat' as const] };

async function answerWith(reason: 'plus-needed' | 'plus-unchecked' | 'as-written', signedIn = false, procedureId = 'residence-apply') {
  const body: AgentAnswer = { kind: 'sources-only', reason, citations: [], passages: [{ ...passage, procedureId }] };
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => body }));
  const onSignIn = vi.fn();
  const user = userEvent.setup();
  render(<AgentPanel language="en" audience={null} initialQuestion="" backend={fakeBackend()} signedIn={signedIn} onSignIn={onSignIn} />);
  await user.type(screen.getByLabelText(/your question/i), 'residence permit');
  await user.click(screen.getByRole('checkbox', { name: /i agree that my question is sent/i }));
  await user.click(screen.getByRole('button', { name: /^ask$/i }));
  await screen.findByText('The first step.');
  return { user, onSignIn };
}

describe('AgentPanel on the locked website', () => {
  it('says the rest comes with Plus and offers the way to it', async () => {
    const { user, onSignIn } = await answerWith('plus-needed', false, 'metro-tickets');
    expect(screen.getByText('The other steps and the fees come with Plus: EGP 60 a month.')).toBeInTheDocument();
    expect(screen.queryByText(/make a free account to ask/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Sign in to get Plus' }));
    expect(onSignIn).toHaveBeenCalled();
  });

  it('does not promise fees for a service that has none', async () => {
    await answerWith('plus-needed');
    expect(screen.getByText('The other steps come with Plus: EGP 60 a month.')).toBeInTheDocument();
  });

  it('offers Plus to someone signed in', async () => {
    await answerWith('plus-needed', true);
    expect(screen.getByRole('button', { name: 'Get Plus and send my question' })).toBeInTheDocument();
    // What was asked is kept in view, ready to send once Plus starts.
    expect(screen.getByText('Your question is ready to send')).toBeInTheDocument();
  });

  it('keeps the free full answer on screen and offers Plus for the follow-up, keeping what was typed', async () => {
    const body: AgentAnswer = { kind: 'sources-only', reason: 'model-error', citations: [], passages: [passage], nextNeedsPlus: true };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => body }));
    const onSignIn = vi.fn();
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" backend={fakeBackend()} onSignIn={onSignIn} />);
    await user.type(screen.getByLabelText(/your question/i), 'residence permit');
    await user.click(screen.getByRole('checkbox', { name: /i agree that my question is sent/i }));
    await user.click(screen.getByRole('button', { name: /^ask$/i }));
    await user.type(await screen.findByLabelText('Ask a follow-up'), 'I overstayed, now what?');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(screen.getByText('The first step.')).toBeInTheDocument();
    expect(screen.getByText('I overstayed, now what?')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: /12 months/i })).toBeChecked();
    expect(screen.getByText('2 months free')).toBeInTheDocument();
    expect(vi.mocked(fetch)).toHaveBeenCalledTimes(1);
    await user.click(screen.getByRole('button', { name: 'Sign in to get Plus' }));
    expect(onSignIn).toHaveBeenCalled();
    expect(window.localStorage.getItem('maaya.follow-up.v1')).toContain('I overstayed, now what?');
    await user.click(screen.getByRole('button', { name: 'Not now' }));
    expect(screen.getByLabelText('Ask a follow-up')).toBeInTheDocument();
  });

  it('says it could not check Plus, and does not sell it', async () => {
    await answerWith('plus-unchecked', true);
    expect(screen.getByText('Could not check your Plus. Try again.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /plus/i })).not.toBeInTheDocument();
  });

  it('promises a free account nothing more, and does not say no AI is connected', async () => {
    await answerWith('as-written');
    expect(screen.getByText('This is the checked information as written.')).toBeInTheDocument();
    expect(screen.queryByText(/no ai is connected/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/make a free account to ask/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ask a follow-up/i })).toBeInTheDocument();
  });
});
