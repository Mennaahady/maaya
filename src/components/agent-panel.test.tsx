import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AgentAnswer } from '@/ai/answer';
import { catalog } from '@/knowledge/procedures/catalog';
import { AgentPanel } from './agent-panel';
import { fakeBackend } from '@/test/fake-backend';
import { giveAiConsent } from '@/features/consent/ai-consent';

// The switch for everything that asks for money, off in the app for now. A test that needs it on says so.
const sale = vi.hoisted(() => ({ on: false }));
vi.mock('@/features/plus/monetization', () => ({ get MONETIZATION() { return sale.on; } }));

const source = catalog[0].sources[0];
const citation = { id: source.id, title: source.title, publisher: source.publisher, url: source.url, checkedAt: source.checkedAt };
const reply = (body: AgentAnswer, status = 200) => ({ ok: status === 200, status, json: async () => body });

afterEach(() => { vi.unstubAllGlobals(); window.localStorage.clear(); sale.on = false; });

async function submit(user: ReturnType<typeof userEvent.setup>, text = 'remote power of attorney') {
  const box = screen.getByLabelText(/your question/i);
  await user.clear(box);
  await user.type(box, text);
  const agree = screen.queryByRole('checkbox', { name: /i agree that my question is sent/i });
  if (agree && !(agree as HTMLInputElement).checked) await user.click(agree);
  await user.click(screen.getByRole('button', { name: /^ask$/i }));
}

describe('AgentPanel', () => {
  it('labels itself as not official and says where the question goes before the person agrees', () => {
    render(<AgentPanel language="en" audience={null} initialQuestion="" />);
    expect(screen.getByText(/not an official source/i)).toBeInTheDocument();
    expect(screen.getByText(/my question is sent to ma’aya’s server and to anthropic, the ai provider/i)).toBeInTheDocument();
  });

  it('sends nothing until the button is pressed, and not at all for an empty question', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" />);
    expect(fetchMock).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /^ask$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/type a question first/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('posts the question, language and audience, then shows the answer with no source list or link out', async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply({ kind: 'answer', text: `Sign in first [${source.id}].`, citations: [citation], passages: [] }));
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience="egyptian" initialQuestion="" />);
    await submit(user);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ question: 'remote power of attorney', language: 'en', audience: 'egyptian', requestId: expect.any(String) });
    expect(await screen.findByText('Sign in first.')).toBeInTheDocument();
    expect(screen.queryByText(`[${source.id}]`, { exact: false })).not.toBeInTheDocument();
    expect(document.querySelector('.agent-result a, .agent-result sup, .agent-sources')).toBeNull();
    expect(screen.queryByText(source.publisher.en, { exact: false })).not.toBeInTheDocument();
  });

  it('shows the source passages as written when no model is configured', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply({ kind: 'sources-only', reason: 'no-model', citations: [citation], passages: [{ id: 'p', procedureId: 'x', sourceId: source.id, kind: 'step', text: { en: 'Pay the fee shown on the service.', ar: 'ادفع الرسوم.' }, audiences: ['egyptian'] }] })));
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" />);
    await submit(user);
    expect(await screen.findByText(/no ai is connected here/i)).toBeInTheDocument();
    expect(screen.getByText('Pay the fee shown on the service.')).toBeInTheDocument();
  });

  it('sends the sign-in token with the question so the server counts the right person', async () => {
    const fetcher = vi.fn().mockResolvedValue(reply({ kind: 'not-covered' }));
    vi.stubGlobal('fetch', fetcher);
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" backend={fakeBackend({ accessToken: vi.fn().mockResolvedValue('tok') })} signedIn />);
    await submit(user);
    await screen.findByText(/no checked information on this yet/i);
    expect((fetcher.mock.calls[0][1] as RequestInit).headers).toMatchObject({ Authorization: 'Bearer tok' });
  });

  it('sends no token when signed out', async () => {
    const fetcher = vi.fn().mockResolvedValue(reply({ kind: 'not-covered' }));
    vi.stubGlobal('fetch', fetcher);
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" backend={fakeBackend()} />);
    await submit(user);
    await screen.findByText(/no checked information on this yet/i);
    expect((fetcher.mock.calls[0][1] as RequestInit).headers).not.toHaveProperty('Authorization');
  });

  it('when the free question without an account is used, keeps the checked information and offers a free account; with one, says to come back tomorrow, without Plus', async () => {
    const limited: AgentAnswer = { kind: 'sources-only', reason: 'free-limit', citations: [citation], passages: [{ id: 'p', procedureId: 'x', sourceId: source.id, kind: 'step', text: { en: 'Pay the fee shown on the service.', ar: 'ادفع الرسوم.' }, audiences: ['egyptian'] }], perDay: 3 };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(limited)));
    const onSignIn = vi.fn();
    const user = userEvent.setup();
    const { unmount } = render(<AgentPanel language="en" audience={null} initialQuestion="" backend={fakeBackend()} onSignIn={onSignIn} />);
    await submit(user);
    expect(await screen.findByText('That was your free question without an account. To keep the conversation going, make a free account: you get 3 AI questions every day.')).toBeInTheDocument();
    expect(screen.getByText('The checked information below stays free.')).toBeInTheDocument();
    expect(screen.getByText('Pay the fee shown on the service.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Make a free account' }));
    expect(onSignIn).toHaveBeenCalled();
    unmount();
    render(<AgentPanel language="en" audience={null} initialQuestion="" backend={fakeBackend()} signedIn onSignIn={onSignIn} />);
    await submit(user);
    expect(await screen.findByText('You have used today’s free AI questions. Come back tomorrow for more free questions.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Get Plus' })).not.toBeInTheDocument();
    expect(screen.queryByText(/plus|EGP/i)).not.toBeInTheDocument();
  });

  it('the same in Arabic: no word about Plus or a price', async () => {
    const limited: AgentAnswer = { kind: 'sources-only', reason: 'free-limit', citations: [citation], passages: [], perDay: 3 };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(limited)));
    const user = userEvent.setup();
    render(<AgentPanel language="ar" audience={null} initialQuestion="" backend={fakeBackend()} signedIn onSignIn={vi.fn()} />);
    const box = screen.getByRole('textbox');
    await user.type(box, 'توكيل');
    const agree = screen.queryByRole('checkbox');
    if (agree && !(agree as HTMLInputElement).checked) await user.click(agree);
    await user.click(screen.getByRole('button', { name: /اسأل/ }));
    expect(await screen.findByText(/ارجع بكرة/)).toBeInTheDocument();
    expect(screen.queryByText(/plus|جنيه|EGP/i)).not.toBeInTheDocument();
  });

  it('with Plus on, the same limit offers Plus to someone signed in', async () => {
    sale.on = true;
    const limited: AgentAnswer = { kind: 'sources-only', reason: 'free-limit', citations: [citation], passages: [{ id: 'p', procedureId: 'x', sourceId: source.id, kind: 'step', text: { en: 'Pay the fee shown on the service.', ar: 'ادفع الرسوم.' }, audiences: ['egyptian'] }], perDay: 3 };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(limited)));
    const onSignIn = vi.fn();
    const user = userEvent.setup();
    const { unmount } = render(<AgentPanel language="en" audience={null} initialQuestion="" backend={fakeBackend()} onSignIn={onSignIn} />);
    await submit(user);
    expect(await screen.findByText(/your free question without an account\. to keep the conversation going, make a free account: you get 3 ai questions every day\. need even more\? plus has no daily limit/i)).toBeInTheDocument();
    expect(screen.getByText('The checked information below stays free.')).toBeInTheDocument();
    expect(screen.getByText('Pay the fee shown on the service.')).toBeInTheDocument();
    expect(screen.queryByText(/want to keep going/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Make a free account' }));
    expect(onSignIn).toHaveBeenCalled();
    unmount();
    render(<AgentPanel language="en" audience={null} initialQuestion="" backend={fakeBackend()} signedIn onSignIn={onSignIn} />);
    await submit(user);
    expect(await screen.findByText(/with plus you can keep asking.*EGP\s?60 a month or EGP\s?600 a year/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Get Plus' })).toBeInTheDocument();
  });

  it('after the free answer without an account, invites a free account to keep going instead of another question', async () => {
    const answer: AgentAnswer = { kind: 'answer', text: `Book online [${source.id}].`, citations: [citation], passages: [] };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(answer)));
    const onSignIn = vi.fn();
    const user = userEvent.setup();
    const { unmount } = render(<AgentPanel language="en" audience={null} initialQuestion="" backend={fakeBackend()} onSignIn={onSignIn} />);
    await submit(user);
    expect(await screen.findByText(/want to keep going\? make a free account/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ask a follow-up' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Make a free account' }));
    expect(onSignIn).toHaveBeenCalled();
    unmount();
    render(<AgentPanel language="en" audience={null} initialQuestion="" backend={fakeBackend()} signedIn onSignIn={onSignIn} />);
    await submit(user);
    expect(await screen.findByRole('button', { name: 'Ask a follow-up' })).toBeInTheDocument();
    expect(screen.queryByText(/want to keep going/i)).not.toBeInTheDocument();
  });

  it.each([
    [{ kind: 'not-covered' }, /no checked information on this yet/i],
    [{ kind: 'other-audience' }, /covers other people/i],
    [{ kind: 'rejected', reason: 'personal-details' }, /looks like an id/i],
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
    await user.click(screen.getByRole('button', { name: /^ask$/i }));
    expect(await screen.findByText(/something went wrong/i)).toBeInTheDocument();
  });

  it('renders in Arabic', () => {
    render(<AgentPanel language="ar" audience={null} initialQuestion="توكيل" />);
    expect(screen.getByText('مش مصدر رسمي')).toBeInTheDocument();
    expect(screen.getByLabelText('سؤالك')).toHaveValue('توكيل');
  });
});

describe('AgentPanel permission', () => {
  const answer = { kind: 'answer' as const, text: `Sign in first [${source.id}].`, citations: [citation], passages: [] };

  it('sends nothing until the person agrees, and says to tick the box', async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(answer));
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="remote power of attorney" />);
    expect(screen.getByRole('checkbox', { name: /i agree that my question is sent to ma’aya’s server and to anthropic/i })).not.toBeChecked();
    expect(screen.getByRole('link', { name: /privacy policy/i })).toHaveAttribute('href', '/privacy');
    await user.click(screen.getByRole('button', { name: /^ask$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/tick the box/i);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('sends the question once they agree, remembers the agreement, and does not ask again', async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(answer));
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    const first = render(<AgentPanel language="en" audience={null} initialQuestion="remote power of attorney" />);
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /^ask$/i }));
    expect(await screen.findByText(/sign in first/i)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(window.localStorage.getItem('maaya.ai-consent.v1')).not.toBeNull();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    first.unmount();

    render(<AgentPanel language="en" audience={null} initialQuestion="remote power of attorney" />);
    await vi.waitFor(() => expect(screen.queryByRole('checkbox')).not.toBeInTheDocument());
    expect(screen.getByText(/you agreed to send questions to the ai provider/i)).toBeInTheDocument();
  });

  it('lets them take the agreement back, which switches the summary off and clears the answer', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(answer)));
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="remote power of attorney" />);
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /^ask$/i }));
    await screen.findByText(/sign in first/i);
    await user.click(screen.getByRole('button', { name: /take back my agreement/i }));
    expect(window.localStorage.getItem('maaya.ai-consent.v1')).toBeNull();
    expect(screen.getByText(/agreement taken back/i)).toBeInTheDocument();
    expect(screen.queryByText(/sign in first/i)).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox')).not.toBeChecked();
  });

  it('asks again if the stored agreement is for an older text', async () => {
    window.localStorage.setItem('maaya.ai-consent.v1', JSON.stringify({ version: 0, at: '2026-11-01T10:00:00Z' }));
    render(<AgentPanel language="en" audience={null} initialQuestion="x" />);
    expect(await screen.findByRole('checkbox')).toBeInTheDocument();
  });
});

describe('Reporting a bad AI answer', () => {
  const answer = { kind: 'answer' as const, text: `Sign in first [${source.id}].`, citations: [citation], passages: [] };

  it('offers a report only on an AI answer, with the question and answer sent along and the person told so', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(answer)));
    const backend = fakeBackend();
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" backend={backend} signedIn />);
    expect(screen.queryByRole('button', { name: /^report$/i })).not.toBeInTheDocument();
    await submit(user, 'remote power of attorney');
    await screen.findByText(/sign in first/i);
    await user.click(screen.getByRole('button', { name: /^report$/i }));
    expect(screen.getByText(/your question and this answer are sent with the report/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /send report/i }));
    const sent = vi.mocked(backend.report).mock.calls[0][0];
    expect(sent).toMatchObject({ targetType: 'ai-answer', reason: 'inaccurate' });
    expect(sent.targetId).toMatch(/^ai-/);
    expect(sent.detail).toContain('Q: remote power of attorney');
    expect(sent.detail).toContain('A: Sign in first');
    expect((sent.detail ?? '').length).toBeLessThanOrEqual(500);
  });

  it('offers no report on source passages shown without the AI', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply({ kind: 'sources-only', reason: 'no-model', citations: [citation], passages: [] })));
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" backend={fakeBackend()} signedIn />);
    await submit(user, 'remote power of attorney');
    await screen.findByText(/no ai is connected here/i);
    expect(screen.queryByRole('button', { name: /^report$/i })).not.toBeInTheDocument();
  });

  it('shows the Arabic permission text', () => {
    render(<AgentPanel language="ar" audience={null} initialQuestion="" />);
    expect(screen.getByRole('checkbox', { name: /أوافق إن سؤالي يتبعت/ })).toBeInTheDocument();
  });
});

describe('AgentPanel answers a question asked elsewhere on the page', () => {
  const passage = { id: 'p1', procedureId: catalog[0].id, sourceId: source.id, kind: 'step' as const, text: { en: 'Sign in to Digital Egypt.', ar: 'سجّل دخول.' }, audiences: ['egyptian' as const] };
  const answer: AgentAnswer = { kind: 'sources-only', reason: 'no-model', citations: [citation], passages: [passage] };

  it('answers at once, with no extra click, once the person has agreed to use the AI', async () => {
    giveAiConsent(window.localStorage);
    const fetchMock = vi.fn().mockResolvedValue(reply(answer));
    vi.stubGlobal('fetch', fetchMock);
    render(<AgentPanel language="en" audience="egyptian" initialQuestion="my ID card was stolen" askNow={1} />);
    await screen.findByText(/no ai is connected here/i);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ question: 'my ID card was stolen', language: 'en', audience: 'egyptian', requestId: expect.any(String) });
  });

  it('waits for the person to agree first, and says so, instead of sending anything', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    render(<AgentPanel language="en" audience={null} initialQuestion="my ID card was stolen" askNow={1} />);
    expect(await screen.findByText(/sends your question to an ai provider/i)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByLabelText(/your question/i)).toHaveValue('my ID card was stolen');
  });

  it('answers each new question from the top of the page, and does not repeat an old one', async () => {
    giveAiConsent(window.localStorage);
    const fetchMock = vi.fn().mockResolvedValue(reply(answer));
    vi.stubGlobal('fetch', fetchMock);
    const { rerender } = render(<AgentPanel language="en" audience={null} initialQuestion="first question" askNow={1} />);
    await screen.findByText(/no ai is connected here/i);
    rerender(<AgentPanel language="en" audience={null} initialQuestion="first question" askNow={1} />);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    rerender(<AgentPanel language="en" audience={null} initialQuestion="second question" askNow={2} />);
    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(JSON.parse(fetchMock.mock.calls[1][1].body).question).toBe('second question');
    expect(screen.getByLabelText(/your question/i)).toHaveValue('second question');
  });

  it('sends the question once, not twice, when the person agrees and presses Ask', async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(answer));
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="my ID card was stolen" askNow={1} />);
    await user.click(await screen.findByRole('checkbox', { name: /i agree that my question is sent/i }));
    await user.click(screen.getByRole('button', { name: /^ask$/i }));
    await screen.findByText(/no ai is connected here/i);
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('groups the passages under the service they belong to', async () => {
    giveAiConsent(window.localStorage);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(answer)));
    render(<AgentPanel language="en" audience={null} initialQuestion="power of attorney" askNow={1} />);
    expect(await screen.findByRole('heading', { name: catalog[0].title.en, level: 5 })).toBeInTheDocument();
    expect(screen.getByText('Sign in to Digital Egypt.')).toBeInTheDocument();
  });

  it('offers the steps of the service an answer came from', async () => {
    giveAiConsent(window.localStorage);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(answer)));
    const onOpenService = vi.fn();
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="power of attorney" askNow={1} onOpenService={onOpenService} />);
    await user.click(await screen.findByRole('button', { name: new RegExp(`review the steps for this service: ${catalog[0].title.en}`, 'i') }));
    expect(onOpenService).toHaveBeenCalledWith(catalog[0].id);
  });
});

describe('AgentPanel answers in the language of the question', () => {
  const limited: AgentAnswer = { kind: 'sources-only', reason: 'free-limit', citations: [citation], passages: [{ id: 'p', procedureId: catalog[0].id, sourceId: source.id, kind: 'step', text: { en: 'Pay the fee shown on the service.', ar: 'ادفع الرسوم.' }, audiences: ['egyptian'] }] };

  it('asks in Arabic and shows the Arabic words when the question is in Arabic, even with the app in English', async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(limited));
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" />);
    await submit(user, 'مواعيد الشهر العقاري ايه؟');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).language).toBe('ar');
    expect(await screen.findByText('ادفع الرسوم.')).toBeInTheDocument();
    expect(screen.queryByText('Pay the fee shown on the service.')).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: catalog[0].title.ar, level: 5 })).toBeInTheDocument();
    expect(screen.getByText(/ده كان سؤالك المجاني من غير حساب.*اعمل حساب مجاني/)).toBeInTheDocument();
  });

  it('answers an English question in English, even with the app in Arabic', async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(limited));
    vi.stubGlobal('fetch', fetchMock);
    giveAiConsent(window.localStorage);
    render(<AgentPanel language="ar" audience={null} initialQuestion="notary hours" askNow={1} />);
    await screen.findByText('Pay the fee shown on the service.');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).language).toBe('en');
  });

  it('asks in English for an English question in the English app', async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(limited));
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" />);
    await submit(user, 'notary hours');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).language).toBe('en');
    expect(await screen.findByText('Pay the fee shown on the service.')).toBeInTheDocument();
  });
});

describe('AgentPanel counts a signed-out device on its own', () => {
  it('sends the same random device code with each question when signed out, and none when signed in', async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply({ kind: 'not-covered' }));
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    const { unmount } = render(<AgentPanel language="en" audience={null} initialQuestion="" backend={fakeBackend()} />);
    await submit(user);
    await submit(user, 'another question');
    const first = (fetchMock.mock.calls[0][1] as RequestInit).headers as Record<string, string>;
    const second = (fetchMock.mock.calls[1][1] as RequestInit).headers as Record<string, string>;
    expect(first['X-Maaya-Device']).toMatch(/^[A-Za-z0-9-]{16,64}$/);
    expect(second['X-Maaya-Device']).toBe(first['X-Maaya-Device']);
    unmount();
    render(<AgentPanel language="en" audience={null} initialQuestion="" backend={fakeBackend({ accessToken: vi.fn().mockResolvedValue('tok') })} signedIn />);
    await submit(user);
    expect((fetchMock.mock.calls[2][1] as RequestInit).headers).not.toHaveProperty('X-Maaya-Device');
  });
});

describe('AgentPanel tells the page when an answer is showing', () => {
  it('says yes for steps, and no for an answer that has none', async () => {
    const onAnswered = vi.fn();
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(reply({ kind: 'sources-only', reason: 'no-model', citations: [citation], passages: [{ id: 'p', procedureId: 'x', sourceId: source.id, kind: 'step', text: { en: 'Pay the fee shown on the service.', ar: 'ادفع الرسوم.' }, audiences: ['egyptian'] }] }))
      .mockResolvedValueOnce(reply({ kind: 'not-covered' }));
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" onAnswered={onAnswered} />);
    await submit(user);
    await screen.findByText('Pay the fee shown on the service.');
    expect(onAnswered).toHaveBeenLastCalledWith(true);
    await submit(user, 'something else');
    await screen.findByText(/no checked information on this yet/i);
    expect(onAnswered).toHaveBeenLastCalledWith(false);
  });
});

describe('AgentPanel helps the person carry on', () => {
  const steps: AgentAnswer = { kind: 'sources-only', reason: 'no-model', citations: [citation], passages: [{ id: 'p', procedureId: catalog[0].id, sourceId: source.id, kind: 'step', text: { en: 'Pay the fee shown on the service.', ar: 'ادفع الرسوم.' }, audiences: ['egyptian'] }] };

  it('offers a follow-up after an answer, and sends the previous question with the next one', async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(steps));
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" onOpenService={vi.fn()} />);
    await submit(user, 'remote power of attorney');
    expect(await screen.findByText(/need something else, or is something not clear/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Ask a follow-up' }));
    expect(screen.getByLabelText(/your question/i)).toHaveValue('');
    expect(screen.getByLabelText(/your question/i)).toHaveFocus();
    await submit(user, 'and after that?');
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toMatchObject({ question: 'and after that?', previous: 'remote power of attorney' });
  });

  it('sends the steps the person ticked, and says the answer carries on from there', async () => {
    const fetchMock = vi.fn().mockResolvedValue(reply(steps));
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    const progress = { procedureId: catalog[0].id, done: [catalog[0].steps[0].id] };
    render(<AgentPanel language="en" audience={null} initialQuestion="" progress={progress} />);
    expect(screen.getByText(new RegExp(`you saved the steps of ${catalog[0].title.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} and ticked 1 of ${catalog[0].steps.length}`, 'i'))).toBeInTheDocument();
    await submit(user, 'what next?');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).progress).toEqual(progress);
  });

  it('offers the closest services from our own list when nothing checked answers the question', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply({ kind: 'not-covered' })));
    const onOpenService = vi.fn();
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" onOpenService={onOpenService} />);
    await submit(user, 'renew my passport');
    expect(await screen.findByText(/these may be close to what you need/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /passport/i }));
    expect(onOpenService).toHaveBeenCalled();
  });
});

describe('AgentPanel shows a matching partner under the answer', () => {
  const partner = { id: 'helper', name: 'Helper Co', offer: { en: 'We help with this.', ar: 'بنساعد في ده.' }, phone: '+20 10 00000000', website: 'https://helper.example/', logo: { src: '/partners/helper.svg', width: 100, height: 40 } };
  const steps: AgentAnswer = { kind: 'sources-only', reason: 'no-model', citations: [citation], passages: [{ id: 'p', procedureId: catalog[0].id, sourceId: source.id, kind: 'step', text: { en: 'Pay the fee shown on the service.', ar: 'ادفع الرسوم.' }, audiences: ['egyptian'] }] };

  it('flags it as paid, apart from the answer, when its topic is the service', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(steps)));
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" partners={[{ ...partner, topics: [catalog[0].id] }]} />);
    await submit(user);
    const card = await screen.findByRole('complementary', { name: 'Helper Co' });
    expect(card).toHaveTextContent('Paid partner');
    expect(card).toHaveTextContent('We help with this.');
  });

  it('shows none for a service on the same shelf only', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(steps)));
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" partners={[{ ...partner, topics: [catalog[0].category] }]} />);
    await submit(user);
    await screen.findByText('Pay the fee shown on the service.');
    expect(screen.queryByText('Paid partner')).not.toBeInTheDocument();
  });

  it('shows a tours partner for a question about a trip, even with nothing checked to answer it', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply({ kind: 'not-covered' })));
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" partners={[{ ...partner, topics: ['tours'] }]} />);
    await submit(user, 'can you recommend a tour of the pyramids');
    const card = await screen.findByRole('complementary', { name: 'Helper Co' });
    expect(card).toHaveTextContent('Paid partner');
  });

  it('still shows the tours partner when the free answers of the day are used up and no steps came with it', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply({ kind: 'sources-only', reason: 'free-limit', citations: [], passages: [] })));
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" partners={[{ ...partner, topics: ['tours'] }]} />);
    await submit(user, 'what can I do around Egypt as a tourist');
    expect(await screen.findByRole('complementary', { name: 'Helper Co' })).toHaveTextContent('Paid partner');
  });

  it('still shows the tours partner when the question is read as for another kind of reader', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply({ kind: 'other-audience' })));
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" partners={[{ ...partner, topics: ['tours'] }]} />);
    await submit(user, 'I want to visit Luxor and Aswan');
    expect(await screen.findByRole('complementary', { name: 'Helper Co' })).toHaveTextContent('Paid partner');
  });

  it('still shows the tours partner when the answer service is down, from the words of the question alone', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply({ kind: 'not-covered' }, 500)));
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" partners={[{ ...partner, topics: ['tours'] }]} />);
    await submit(user, 'trips around Egypt');
    expect(await screen.findByRole('complementary', { name: 'Helper Co' })).toHaveTextContent('Paid partner');
  });

  it('shows no partner under a refused or personal-details question', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply({ kind: 'rejected', reason: 'personal-details' })));
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" partners={[{ ...partner, topics: ['tours'] }]} />);
    await submit(user, 'tour of the pyramids, my passport number is A1234567');
    await screen.findByText(/looks like an id/i);
    expect(screen.queryByText('Paid partner')).not.toBeInTheDocument();
  });

  it('shows none when no partner fits', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(reply(steps)));
    const user = userEvent.setup();
    render(<AgentPanel language="en" audience={null} initialQuestion="" partners={[{ ...partner, topics: ['no-such-topic'] }, partner]} />);
    await submit(user);
    await screen.findByText('Pay the fee shown on the service.');
    expect(screen.queryByText('Paid partner')).not.toBeInTheDocument();
  });
});

describe('asking again after a failure', () => {
  it('sends the same id, so it is not paid for twice, and a new one for new words', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockRejectedValue(new Error('offline'));
    vi.stubGlobal('fetch', fetchMock);
    giveAiConsent(window.localStorage);
    render(<AgentPanel language="en" audience="egyptian" initialQuestion="remote power of attorney" />);
    const press = () => user.click(screen.getByRole('button', { name: /^Ask/ }));
    const ids = () => fetchMock.mock.calls.map(call => JSON.parse(call[1].body).requestId);
    await press();
    await screen.findByText(/Something went wrong/);
    await press();
    await screen.findByText(/Something went wrong/);
    expect(ids()).toHaveLength(2);
    expect(ids()[1]).toBe(ids()[0]);
    await user.type(screen.getByRole('textbox'), ' for cases');
    await press();
    await screen.findByText(/Something went wrong/);
    expect(ids()[2]).not.toBe(ids()[0]);
  });
});
