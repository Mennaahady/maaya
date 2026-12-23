import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { PublicStory } from '@/infrastructure/backend/people';
import { remoteGeneralPoaCases as poa } from '@/knowledge/procedures/catalog';
import { fakeBackend, signedInSession } from '@/test/fake-backend';
import { PeoplePanel } from './people-panel';
import { ReportButton } from './report-button';

const legacy = { title: 'What people say', empty: 'No community stories here yet.' };
const recent = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

const stepWithFive = {
  observations: ['a', 'b', 'c', 'd', 'e'].map((id, index) => ({ accountId: id, stance: index < 4 ? ('same' as const) : ('different' as const), at: recent(5), institution: 'unspecified', area: 'unspecified' })),
  costs: ['a', 'b', 'c', 'd', 'e'].map((id, index) => ({ accountId: id, amountEgp: 40 + index * 10, at: recent(5), institution: 'unspecified', area: 'unspecified' })),
};
const story: PublicStory = { id: 's1', procedureId: 'remote-general-poa-cases', goal: 'Do a remote power of attorney', institution: 'Egypt Digital', area: 'Maadi', month: '2026-11', steps: 'Signed in and waited two days.', requirements: '', unexpected: 'The app asked me to update.', outcome: 'done', advice: 'Update the app first.', cost: 50, firstName: null, createdAt: recent(3) };

describe('PeoplePanel', () => {
  it('shows one honest empty line while there is no backend, and no cost line that says nothing', () => {
    render(<PeoplePanel language="en" procedure={poa} backend={null} signedIn={false} legacy={legacy} />);
    expect(screen.getByText('No community stories here yet.')).toBeInTheDocument();
    expect(screen.queryByText(/cost/i)).not.toBeInTheDocument();
  });

  it('shows agreement and the cost range only for a step 5 different people checked, and leaves the other steps out', async () => {
    const backend = fakeBackend({ listPublicCheckIns: vi.fn().mockResolvedValue({ ok: true, value: { [poa.steps[0].id]: stepWithFive } }) });
    render(<PeoplePanel language="en" procedure={poa} backend={backend} signedIn={false} legacy={legacy} />);
    expect(await screen.findByText('Most people say this went as listed')).toBeInTheDocument();
    expect(screen.getByText(/4 said as listed, 1 said different \(of 5 people/i)).toBeInTheDocument();
    expect(screen.getByText(/people paid EGP 50 to EGP 70 for this step, typically EGP 60 \(from 5 people\)/i)).toBeInTheDocument();
    expect(document.querySelectorAll('.people-steps li')).toHaveLength(1);
    expect(screen.queryByText('Not enough people yet')).not.toBeInTheDocument();
    expect(screen.queryByText(/needs at least/i)).not.toBeInTheDocument();
    expect(screen.queryByText('No cost range yet.')).not.toBeInTheDocument();
    expect(screen.queryByText(/verified/i)).not.toBeInTheDocument();
  });

  it('lists checked stories, with a name only when the person chose one, and the label that these are accounts, not rules', async () => {
    const backend = fakeBackend({ listStories: vi.fn().mockResolvedValue({ ok: true, value: [story, { ...story, id: 's2', goal: 'Second', firstName: 'Sara' }] }) });
    render(<PeoplePanel language="en" procedure={poa} backend={backend} signedIn={false} legacy={legacy} />);
    expect(await screen.findByText('Do a remote power of attorney')).toBeInTheDocument();
    expect(screen.getByText(/maadi · 2026-11 · anonymous/i)).toBeInTheDocument();
    expect(screen.getByText(/maadi · 2026-11 · sara/i)).toBeInTheDocument();
    expect(screen.getAllByText(/it got done · paid EGP 50/i)).toHaveLength(2);
    expect(screen.getByText(/personal accounts, not official rules/i)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^report$/i })).toHaveLength(2);
  });

  it('says once that there are no stories yet, with no empty headings, step lines or cost lines, when nobody has contributed', async () => {
    render(<PeoplePanel language="en" procedure={poa} backend={fakeBackend()} signedIn={false} legacy={legacy} />);
    expect(await screen.findAllByText(/no stories yet/i)).toHaveLength(1);
    expect(screen.queryByText('Not enough people yet')).not.toBeInTheDocument();
    expect(screen.queryByText(/needs at least/i)).not.toBeInTheDocument();
    expect(screen.queryByText('No cost range yet.')).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Step by step, from people who did it' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Stories from people' })).not.toBeInTheDocument();
    expect(screen.queryByText('Personal accounts, not official rules.')).not.toBeInTheDocument();
  });

  it('shows a cost range on a step with enough cost reports even when too few people rated it, and says nothing about the rating', async () => {
    const costsOnly = { observations: [], costs: stepWithFive.costs };
    const backend = fakeBackend({ listPublicCheckIns: vi.fn().mockResolvedValue({ ok: true, value: { [poa.steps[1].id]: costsOnly } }) });
    render(<PeoplePanel language="en" procedure={poa} backend={backend} signedIn={false} legacy={legacy} />);
    expect(await screen.findByText(/people paid EGP 50 to EGP 70 for this step/i)).toBeInTheDocument();
    expect(document.querySelectorAll('.people-steps li')).toHaveLength(1);
    expect(screen.queryByText('Not enough people yet')).not.toBeInTheDocument();
    expect(screen.queryByText(/needs at least/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/no stories yet/i)).not.toBeInTheDocument();
  });

  it('shows stories on their own, without an empty list of steps and without the no-stories line', async () => {
    const backend = fakeBackend({ listStories: vi.fn().mockResolvedValue({ ok: true, value: [story] }) });
    render(<PeoplePanel language="en" procedure={poa} backend={backend} signedIn={false} legacy={legacy} />);
    expect(await screen.findByText('Do a remote power of attorney')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Stories from people' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Step by step, from people who did it' })).not.toBeInTheDocument();
    expect(screen.queryByText(/no stories yet/i)).not.toBeInTheDocument();
    expect(screen.getByText('Personal accounts, not official rules.')).toBeInTheDocument();
  });

  it('asks the server for the procedure’s check-ins and stories, and for all stories without a procedure', async () => {
    const backend = fakeBackend();
    render(<PeoplePanel language="en" procedure={poa} backend={backend} signedIn={false} legacy={legacy} />);
    await screen.findByText(/no stories yet/i);
    expect(backend.listPublicCheckIns).toHaveBeenCalledWith(poa.id);
    expect(backend.listStories).toHaveBeenCalledWith(poa.id);
    const all = fakeBackend();
    render(<PeoplePanel language="en" backend={all} signedIn={false} legacy={legacy} />);
    await vi.waitFor(() => expect(all.listStories).toHaveBeenCalledWith(null));
    expect(all.listPublicCheckIns).not.toHaveBeenCalled();
  });

  it('says so when it could not load', async () => {
    render(<PeoplePanel language="en" procedure={poa} backend={fakeBackend({ listStories: vi.fn().mockResolvedValue({ ok: false, reason: 'failed' }) })} signedIn={false} legacy={legacy} />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not load/i);
  });

  it('renders in Arabic', async () => {
    render(<PeoplePanel language="ar" procedure={poa} backend={fakeBackend()} signedIn={false} legacy={{ ...legacy, title: 'اللي الناس بتقوله' }} />);
    expect(await screen.findAllByText(/مفيش حكايات لسه/)).toHaveLength(1);
    expect(screen.queryByText('مفيش ناس كفاية لسه')).not.toBeInTheDocument();
  });
});

describe('ReportButton', () => {
  const base = { language: 'en' as const, targetType: 'story' as const, targetId: 's1' };

  it('shows nothing while there is no backend', () => {
    const { container } = render(<ReportButton {...base} backend={null} signedIn={false} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('asks a visitor to sign in instead of sending', async () => {
    const backend = fakeBackend();
    const onSignIn = vi.fn();
    const user = userEvent.setup();
    render(<ReportButton {...base} backend={backend} signedIn={false} onSignIn={onSignIn} />);
    await user.click(screen.getByRole('button', { name: /^report$/i }));
    expect(screen.getByText(/sign in to report/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /go to sign in/i }));
    expect(onSignIn).toHaveBeenCalledOnce();
    expect(backend.report).not.toHaveBeenCalled();
  });

  it('sends the reason and detail for a signed-in person and thanks them', async () => {
    const backend = fakeBackend();
    const user = userEvent.setup();
    render(<ReportButton {...base} backend={backend} signedIn />);
    await user.click(screen.getByRole('button', { name: /^report$/i }));
    await user.selectOptions(screen.getByLabelText(/what is wrong/i), 'private-info');
    await user.type(screen.getByLabelText(/anything we should know/i), 'It names a clerk');
    await user.click(screen.getByRole('button', { name: /send report/i }));
    expect(backend.report).toHaveBeenCalledWith({ targetType: 'story', targetId: 's1', reason: 'private-info', detail: 'It names a clerk' });
    expect(await screen.findByRole('status')).toHaveTextContent(/a person will look at it/i);
  });

  it('says so when the report did not send, and lets them cancel', async () => {
    const user = userEvent.setup();
    render(<ReportButton {...base} backend={fakeBackend({ report: vi.fn().mockResolvedValue({ ok: false, reason: 'failed' }) })} signedIn />);
    await user.click(screen.getByRole('button', { name: /^report$/i }));
    await user.click(screen.getByRole('button', { name: /send report/i }));
    const alert = await screen.findByRole('alert');
    expect(within(alert.parentElement as HTMLElement).getByRole('button', { name: /cancel/i })).toBeInTheDocument();
    expect(alert).toHaveTextContent(/did not send/i);
    expect(signedInSession.userId).toBe('u1');
  });
});

describe('blocking from a story', () => {
  const twice = () => vi.fn().mockResolvedValueOnce({ ok: true, value: [story] }).mockResolvedValue({ ok: true, value: [] });

  it('says what will be hidden, blocks only after a second press, and reloads without it', async () => {
    const backend = fakeBackend({ listStories: twice() });
    const user = userEvent.setup();
    render(<PeoplePanel language="en" backend={backend} signedIn legacy={legacy} />);
    await user.click(await screen.findByRole('button', { name: /block this person/i }));
    expect(screen.getByText(/anonymous stories or the places they added.*they are not told/i)).toBeInTheDocument();
    expect(backend.blockAuthor).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /^block$/i }));
    expect(backend.blockAuthor).toHaveBeenCalledWith('story', 's1');
    expect(await screen.findByText(/no stories yet/i)).toBeInTheDocument();
    expect(screen.getByText(/blocked\. you can undo this in your account/i)).toBeInTheDocument();
  });

  it('promises only the signed stories when the story carries a first name', async () => {
    const backend = fakeBackend({ listStories: vi.fn().mockResolvedValue({ ok: true, value: [{ ...story, firstName: 'Sara' }] }) });
    const user = userEvent.setup();
    render(<PeoplePanel language="en" backend={backend} signedIn legacy={legacy} />);
    await user.click(await screen.findByRole('button', { name: /block this person/i }));
    expect(screen.getByText(/stories this person signed with their first name/i)).toBeInTheDocument();
    expect(screen.queryByText(/anonymous stories/i)).not.toBeInTheDocument();
  });

  it('keeps the story and says so when blocking fails', async () => {
    const backend = fakeBackend({ listStories: vi.fn().mockResolvedValue({ ok: true, value: [story] }), blockAuthor: vi.fn().mockResolvedValue({ ok: false, reason: 'failed' }) });
    const user = userEvent.setup();
    render(<PeoplePanel language="en" backend={backend} signedIn legacy={legacy} />);
    await user.click(await screen.findByRole('button', { name: /block this person/i }));
    await user.click(screen.getByRole('button', { name: /^block$/i }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not block/i);
    expect(screen.getByText(story.goal)).toBeInTheDocument();
  });

  it('asks a visitor to sign in first', async () => {
    const backend = fakeBackend({ listStories: vi.fn().mockResolvedValue({ ok: true, value: [story] }) });
    const onSignIn = vi.fn();
    const user = userEvent.setup();
    render(<PeoplePanel language="en" backend={backend} signedIn={false} onSignIn={onSignIn} legacy={legacy} />);
    await user.click(await screen.findByRole('button', { name: /block this person/i }));
    expect(screen.getByText(/sign in to block someone/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /go to sign in/i }));
    expect(onSignIn).toHaveBeenCalledOnce();
    expect(backend.blockAuthor).not.toHaveBeenCalled();
  });
});
