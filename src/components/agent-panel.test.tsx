import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AgentAnswer } from '@/lib/agent/answer';
import { catalog } from '@/lib/procedures/catalog';
import { AgentPanel } from './agent-panel';

const source = catalog[0].sources[0];
const citation = { id: source.id, title: source.title, publisher: source.publisher, url: source.url, checkedAt: source.checkedAt };
const reply = (body: AgentAnswer, status = 200) => ({ ok: status === 200, status, json: async () => body });

afterEach(() => { vi.unstubAllGlobals(); });

async function submit(user: ReturnType<typeof userEvent.setup>, text = 'remote power of attorney') {
  const box = screen.getByLabelText(/your question/i);
  await user.clear(box);
  await user.type(box, text);
  await user.click(screen.getByRole('button', { name: /summarise from the sources/i }));
}

describe('AgentPanel', () => {
  it('labels itself as not official and says what pressing the button sends', () => {
    render(<AgentPanel language="en" audience={null} initialQuestion="" />);
    expect(screen.getByText(/not an official source/i)).toBeInTheDocument();
    expect(screen.getByText(/sends your question to our server and to the ai provider/i)).toBeInTheDocument();
  });

  it('sends nothing until the button is pressed, and not at all for an empty question', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" />);
    expect(fetchMock).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /summarise from the sources/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/type a question first/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('posts the question, language and audience, then shows the answer with numbered sources', async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply({ kind: 'answer', text: `Sign in first [${source.id}].`, citations: [citation], passages: [] }));
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience="egyptian" initialQuestion="" />);
    await submit(user);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ question: 'remote power of attorney', language: 'en', audience: 'egyptian' });
    expect(await screen.findByText(/sign in first/i)).toBeInTheDocument();
    expect(screen.queryByText(`[${source.id}]`, { exact: false })).not.toBeInTheDocument();
    const list = screen.getByRole('list');
    expect(within(list).getByRole('link', { name: /open source/i })).toHaveAttribute('href', source.url);
  });

  it('shows the source passages as written when no model is configured', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply({ kind: 'sources-only', reason: 'no-model', citations: [citation], passages: [{ id: 'p', procedureId: 'x', sourceId: source.id, kind: 'step', text: { en: 'Pay the fee shown on the service.', ar: 'ادفع الرسوم.' }, audiences: ['egyptian'] }] })));
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" />);
    await submit(user);
    expect(await screen.findByText(/summary is not switched on/i)).toBeInTheDocument();
    expect(screen.getByText('Pay the fee shown on the service.')).toBeInTheDocument();
  });

  it.each([
    [{ kind: 'not-covered' }, /do not cover this yet/i],
    [{ kind: 'other-audience' }, /cover other people/i],
    [{ kind: 'rejected', reason: 'personal-details' }, /looks like an id/i],
    [{ kind: 'rejected', reason: 'bad-answer' }, /thrown away/i],
    [{ kind: 'rejected', reason: 'refused' }, /declined/i],
  ] as [AgentAnswer, RegExp][])('says plainly when the answer is %j', async (body, pattern) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(body)));
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" />);
    await submit(user);
    expect(await screen.findByText(pattern)).toBeInTheDocument();
  });

  it('explains a rate limit and a failed request', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(reply({ kind: 'not-covered' }, 429)).mockRejectedValueOnce(new Error('offline'));
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" />);
    await submit(user);
    expect(await screen.findByText(/too many questions/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /summarise from the sources/i }));
    expect(await screen.findByText(/something went wrong/i)).toBeInTheDocument();
  });

  it('renders in Arabic', () => {
    render(<AgentPanel language="ar" audience={null} initialQuestion="توكيل" />);
    expect(screen.getByText('مش مصدر رسمي')).toBeInTheDocument();
    expect(screen.getByLabelText('سؤالك')).toHaveValue('توكيل');
  });
});
