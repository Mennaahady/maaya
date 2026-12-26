import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AgentAnswer } from '@/ai/answer';
import { catalog } from '@/knowledge/procedures/catalog';
import { giveAiConsent } from '@/features/consent/ai-consent';
import { AgentPanel } from './agent-panel';
import HomeScreen from './home-screen';

const procedure = catalog.find(item => item.id === 'tourist-stay-extension')!;
const source = procedure.sources[0];
const citation = { id: source.id, title: source.title, publisher: source.publisher, url: source.url, checkedAt: source.checkedAt };
const passage = { id: 'p', kind: 'step' as const, procedureId: procedure.id, sourceId: source.id, audiences: procedure.audiences, text: procedure.steps[0].text };
const answers = (...bodies: AgentAnswer[]) => {
  const fetchMock = vi.fn();
  for (const body of bodies) fetchMock.mockResolvedValueOnce({ ok: true, status: 200, json: async () => body });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
};
const panel = () => {
  giveAiConsent(window.localStorage);
  render(<AgentPanel language="en" audience={null} initialQuestion="" />);
  return userEvent.setup();
};
const ask = async (user: ReturnType<typeof userEvent.setup>, text: string) => {
  const box = screen.getByLabelText(/your question/i);
  await user.clear(box);
  await user.type(box, text);
  await user.click(screen.getByRole('button', { name: /^ask$/i }));
};

afterEach(() => { vi.unstubAllGlobals(); window.localStorage.clear(); });

describe('AgentPanel for someone in trouble or new to typing', () => {
  it('shows the ambulance and police numbers as soon as the words are typed, before any AI', async () => {
    const fetchMock = answers();
    const user = panel();
    await user.type(screen.getByLabelText(/your question/i), 'i had car accident');
    expect(screen.getByRole('link', { name: /ambulance 123/i })).toHaveAttribute('href', 'tel:123');
    expect(screen.getByRole('link', { name: /police 122/i })).toHaveAttribute('href', 'tel:122');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends a follow-up with the service the last answer came from', async () => {
    const fetchMock = answers(
      { kind: 'answer', text: `Go in person [${source.id}].`, citations: [citation], passages: [passage] },
      { kind: 'sources-only', reason: 'as-written', citations: [citation], passages: [passage] },
      { kind: 'not-covered' },
    );
    const user = panel();
    await ask(user, 'my visa finish soon');
    await screen.findByText(/go in person/i);
    await ask(user, 'what i pay?');
    await screen.findByText(/as written/i);
    await ask(user, 'tell me easy');
    const sent = JSON.parse(fetchMock.mock.calls[2][1].body);
    expect(sent).toMatchObject({ previous: 'what i pay?', about: ['tourist-stay-extension'] });
  });

  it('shows one sentence to a line', async () => {
    answers({ kind: 'answer', text: `Go in person [${source.id}]. Take your passport [${source.id}].`, citations: [citation], passages: [] });
    const user = panel();
    await ask(user, 'visa');
    expect((await screen.findByText(/go in person/i)).textContent).not.toMatch(/passport/);
  });

  it('reads Arabic lines from the right', async () => {
    const user = panel();
    await user.type(screen.getByLabelText(/your question/i), 'عملت حادثة');
    expect(screen.getByRole('alert')).toHaveAttribute('dir', 'auto');
  });

  it('brings the setting itself into view, not just the Home screen', async () => {
    // The screen fetches other things too, so every call gets this answer.
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ kind: 'other-audience' }) }));
    giveAiConsent(window.localStorage);
    window.localStorage.setItem('maaya.welcome.v1', 'seen');
    window.history.pushState({}, '', '/#help');
    const scrolled: string[] = [];
    Element.prototype.scrollIntoView = function scrollIntoView() { scrolled.push(this.id); };
    render(<HomeScreen />);
    const user = userEvent.setup();
    await ask(user, 'visa');
    await user.click(await screen.findByRole('link', { name: /change who this is for/i }));
    await waitFor(() => expect(scrolled).toContain('who-for'));
    window.history.pushState({}, '', '/');
  });

  it('says where to change who the answer is for, and takes you there', async () => {
    answers({ kind: 'other-audience' });
    const user = panel();
    await ask(user, 'visa');
    expect(await screen.findByText(/who is this for/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /change/i })).toHaveAttribute('href', '#home');
  });
});
