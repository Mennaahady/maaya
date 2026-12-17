import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { HeldStory, OpenReport, PendingPlace } from '@/infrastructure/backend/moderation';
import { fakeBackend, signedInSession } from '@/test/fake-backend';
import { ModerationPanel } from './moderation-panel';

const story = (over: Partial<HeldStory> = {}): HeldStory => ({ id: 's1', procedureId: 'poa', goal: 'Renew my residence card', institution: 'Passports office', area: 'Abbasiya', month: '2026-11', steps: 'Went early and waited two hours.', requirements: '', unexpected: '', outcome: 'done', advice: '', cost: null, firstName: null, createdAt: '2026-11-30T10:00:00Z', status: 'held', displayChoice: 'anonymous', ...over });
const place: PendingPlace = { id: 'p1', kind: 'fawry', name: 'Hassan kiosk', lat: 30.04, lng: 31.23, createdAt: '2026-11-30T10:00:00Z' };
const report = (over: Partial<OpenReport> = {}): OpenReport => ({ id: 'r1', targetType: 'story', targetId: 's9', reason: 'private-info', detail: 'It names a clerk', createdAt: '2026-11-30T10:00:00Z', ...over });

const moderator = (over: Parameters<typeof fakeBackend>[0] = {}) => fakeBackend({ getSession: vi.fn().mockResolvedValue(signedInSession), isModerator: vi.fn().mockResolvedValue({ ok: true, value: true }), ...over });

describe('ModerationPanel gates', () => {
  it('says nothing can be moderated while the backend is off', () => {
    render(<ModerationPanel backend={null} />);
    expect(screen.getByText(/accounts are not switched on/i)).toBeInTheDocument();
  });

  it('asks a visitor to sign in first', async () => {
    render(<ModerationPanel backend={fakeBackend()} />);
    expect(await screen.findByRole('heading', { name: /sign in to moderate/i })).toBeInTheDocument();
  });

  it('turns away a signed-in account that is not a moderator, and never loads the queue', async () => {
    const backend = fakeBackend({ getSession: vi.fn().mockResolvedValue(signedInSession) });
    render(<ModerationPanel backend={backend} />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/not a moderator/i);
    expect(backend.listHeldStories).not.toHaveBeenCalled();
  });

  it('says so when the queue could not load', async () => {
    render(<ModerationPanel backend={moderator({ listHeldStories: vi.fn().mockResolvedValue({ ok: false, reason: 'failed' }) })} />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not load the queue/i);
  });
});

describe('ModerationPanel queue', () => {
  it('shows each waiting story with warnings for a possible named person or an accusation', async () => {
    const flagged = story({ id: 's2', goal: 'The clerk Mr. Ahmed Hassan stole from me', steps: 'He is a thief and took a bribe.' });
    render(<ModerationPanel backend={moderator({ listHeldStories: vi.fn().mockResolvedValue({ ok: true, value: [story(), flagged] }) })} />);
    expect(await screen.findByText(/stories waiting \(2\)/i)).toBeInTheDocument();
    expect(screen.getByText('Renew my residence card')).toBeInTheDocument();
    expect(screen.getAllByText(/may name a real person|may accuse someone/i).length).toBeGreaterThan(0);
  });

  it('marks a story that has a rude word, so it is read with care', async () => {
    const rude = story({ id: 's3', steps: 'The man at the window was an idiot.' });
    render(<ModerationPanel backend={moderator({ listHeldStories: vi.fn().mockResolvedValue({ ok: true, value: [rude] }) })} />);
    expect(await screen.findByText(/has a rude word/i)).toBeInTheDocument();
  });

  it('publishes with a note, then reloads the queue', async () => {
    const reviewStory = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    const listHeldStories = vi.fn().mockResolvedValueOnce({ ok: true, value: [story()] }).mockResolvedValue({ ok: true, value: [] });
    const user = userEvent.setup();
    render(<ModerationPanel backend={moderator({ reviewStory, listHeldStories })} />);
    await user.type(await screen.findByLabelText(/note to keep/i), 'Checked, no names');
    await user.click(screen.getByRole('button', { name: /^publish$/i }));
    expect(reviewStory).toHaveBeenCalledWith('s1', 'published', 'Checked, no names');
    expect(await screen.findByText(/story published/i)).toBeInTheDocument();
    expect(await screen.findByText(/stories waiting \(0\)/i)).toBeInTheDocument();
  });

  it('rejects a story', async () => {
    const reviewStory = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    const user = userEvent.setup();
    render(<ModerationPanel backend={moderator({ reviewStory, listHeldStories: vi.fn().mockResolvedValue({ ok: true, value: [story()] }) })} />);
    await user.click(await screen.findByRole('button', { name: /^reject$/i }));
    expect(reviewStory).toHaveBeenCalledWith('s1', 'rejected', undefined);
  });

  it('says nothing changed when an action fails', async () => {
    const user = userEvent.setup();
    render(<ModerationPanel backend={moderator({ reviewStory: vi.fn().mockResolvedValue({ ok: false, reason: 'failed' }), listHeldStories: vi.fn().mockResolvedValue({ ok: true, value: [story()] }) })} />);
    await user.click(await screen.findByRole('button', { name: /^publish$/i }));
    expect(await screen.findByText(/nothing changed/i)).toBeInTheDocument();
  });

  it('approves or rejects a waiting place, with a map link', async () => {
    const reviewPlace = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    const user = userEvent.setup();
    render(<ModerationPanel backend={moderator({ reviewPlace, listPendingPlaces: vi.fn().mockResolvedValue({ ok: true, value: [place] }) })} />);
    expect(await screen.findByRole('link', { name: /see on the map/i })).toHaveAttribute('href', expect.stringContaining('openstreetmap.org'));
    await user.click(screen.getByRole('button', { name: /^approve$/i }));
    expect(reviewPlace).toHaveBeenCalledWith('p1', 'visible');
  });

  it('takes a reported story down and resolves the report in one step', async () => {
    const reviewStory = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    const resolveReport = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    const user = userEvent.setup();
    render(<ModerationPanel backend={moderator({
      reviewStory, resolveReport,
      listOpenReports: vi.fn().mockResolvedValue({ ok: true, value: [report()] }),
      getStory: vi.fn().mockResolvedValue({ ok: true, value: story({ id: 's9', status: 'published', goal: 'The reported story' }) }),
    })} />);
    expect(await screen.findByText(/the reported story/i)).toBeInTheDocument();
    expect(screen.getByText(/it names a clerk/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /take the story down/i }));
    expect(reviewStory).toHaveBeenCalledWith('s9', 'rejected', 'Taken down after a report: private-info');
    expect(resolveReport).toHaveBeenCalledWith('r1');
  });

  it('rejects a reported place, or resolves a report with no action', async () => {
    const reviewPlace = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    const resolveReport = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    const user = userEvent.setup();
    render(<ModerationPanel backend={moderator({ reviewPlace, resolveReport, listOpenReports: vi.fn().mockResolvedValue({ ok: true, value: [report({ id: 'r2', targetType: 'place', targetId: 'p7', reason: 'spam', detail: '' })] }) })} />);
    await user.click(await screen.findByRole('button', { name: /reject the place/i }));
    expect(reviewPlace).toHaveBeenCalledWith('p7', 'rejected');
    expect(resolveReport).toHaveBeenCalledWith('r2');
    await user.click(screen.getByRole('button', { name: /resolve, no action/i }));
    expect(resolveReport).toHaveBeenCalledTimes(2);
  });

  it('does not offer to take down a story that no longer exists', async () => {
    render(<ModerationPanel backend={moderator({ listOpenReports: vi.fn().mockResolvedValue({ ok: true, value: [report()] }) })} />);
    expect(await screen.findByText(/story no longer exists/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /take the story down/i })).not.toBeInTheDocument();
  });
});

describe('ModerationPanel banning', () => {
  it('bans the author of a waiting story, either keeping or removing what they already wrote', async () => {
    const banAuthor = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    const user = userEvent.setup();
    render(<ModerationPanel backend={moderator({ banAuthor, listHeldStories: vi.fn().mockResolvedValue({ ok: true, value: [story()] }) })} />);
    await user.type(await screen.findByLabelText(/note to keep/i), 'Spam links');
    await user.click(screen.getByRole('button', { name: /^ban the author$/i }));
    expect(banAuthor).toHaveBeenCalledWith('story', 's1', 'Spam links', false);
    await user.click(screen.getByRole('button', { name: /ban and remove everything they wrote/i }));
    expect(banAuthor).toHaveBeenLastCalledWith('story', 's1', 'Spam links', true);
  });

  it('bans the author of a waiting place and removes what they wrote', async () => {
    const banAuthor = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    const user = userEvent.setup();
    render(<ModerationPanel backend={moderator({ banAuthor, listPendingPlaces: vi.fn().mockResolvedValue({ ok: true, value: [place] }) })} />);
    await user.click(await screen.findByRole('button', { name: /ban the author and remove everything they wrote/i }));
    expect(banAuthor).toHaveBeenCalledWith('place', 'p1', '', true);
  });

  it('bans from a report in one step: ban, remove, resolve', async () => {
    const banAuthor = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    const resolveReport = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    const user = userEvent.setup();
    render(<ModerationPanel backend={moderator({ banAuthor, resolveReport, listOpenReports: vi.fn().mockResolvedValue({ ok: true, value: [report()] }), getStory: vi.fn().mockResolvedValue({ ok: true, value: story({ id: 's9', status: 'published' }) }) })} />);
    await user.click(await screen.findByRole('button', { name: /^ban the author$/i }));
    expect(banAuthor).toHaveBeenCalledWith('story', 's9', 'Banned after a report: private-info', true);
    expect(resolveReport).toHaveBeenCalledWith('r1');
  });

  it('does not offer to ban from an AI-answer report', async () => {
    render(<ModerationPanel backend={moderator({ listOpenReports: vi.fn().mockResolvedValue({ ok: true, value: [report({ targetType: 'ai-answer', targetId: 'ai-1' })] }) })} />);
    await screen.findByText(/ai answer: ai-1/i);
    expect(screen.queryByRole('button', { name: /^ban the author$/i })).not.toBeInTheDocument();
  });

  it('lists banned accounts with the reason and lets the moderator unban', async () => {
    const unban = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    const user = userEvent.setup();
    render(<ModerationPanel backend={moderator({ unban, listBanned: vi.fn().mockResolvedValue({ ok: true, value: [{ accountId: 'abcdef12-0000-4000-8000-000000000001', reason: 'spam', bannedAt: '2026-12-02T10:00:00Z' }] }) })} />);
    expect(await screen.findByText(/banned accounts \(1\)/i)).toBeInTheDocument();
    expect(screen.getByText(/banned 2026-12-02: spam/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^unban$/i }));
    expect(unban).toHaveBeenCalledWith('abcdef12-0000-4000-8000-000000000001');
  });

  it('says nothing changed when a ban is refused', async () => {
    const user = userEvent.setup();
    render(<ModerationPanel backend={moderator({ banAuthor: vi.fn().mockResolvedValue({ ok: false, reason: 'failed' }), listHeldStories: vi.fn().mockResolvedValue({ ok: true, value: [story()] }) })} />);
    await user.click(await screen.findByRole('button', { name: /^ban the author$/i }));
    expect(await screen.findByText(/nothing changed/i)).toBeInTheDocument();
  });
});

describe('reports of listings nobody here wrote', () => {
  it('tells the moderator how to take a directory listing out, and never offers to ban anyone', async () => {
    render(<ModerationPanel backend={moderator({ listOpenReports: vi.fn().mockResolvedValue({ ok: true, value: [report({ targetType: 'listing', targetId: 'dir-3407072978624018', detail: 'Seif Pharmacy | Pharmacies | +201001234567' })] }) })} />);
    expect(await screen.findByText('3407072978624018')).toBeInTheDocument();
    expect(screen.getByText(/places-removed\.txt/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /resolve, no action/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /ban the author/i })).not.toBeInTheDocument();
  });

  it('sends an OpenStreetMap listing to openstreetmap.org to be corrected', async () => {
    render(<ModerationPanel backend={moderator({ listOpenReports: vi.fn().mockResolvedValue({ ok: true, value: [report({ targetType: 'listing', targetId: 'osm-node-7' })] }) })} />);
    expect(await screen.findByText(/correct it on openstreetmap\.org/i)).toBeInTheDocument();
  });
});

describe('ModerationPanel: Plus subscriptions', () => {
  it('shows who paid, how many are active and the total taken', async () => {
    const listPlusOrders = vi.fn().mockResolvedValue({ ok: true, value: { total: 2, activeNow: 1, revenueMinor: 195000, orders: [
      { id: 'o1', name: 'Nour Hassan', email: 'nour@example.com', pass: 'year', amountMinor: 195000, status: 'paid', paidAt: '2026-12-09T10:00:00Z', endsAt: '2027-12-09T10:00:00Z' },
      { id: 'o2', name: null, email: 'sam@example.com', pass: 'month', amountMinor: 25000, status: 'refunded', paidAt: '2026-12-01T10:00:00Z', endsAt: null },
    ] } });
    render(<ModerationPanel backend={moderator({ listPlusOrders })} />);
    expect(await screen.findByRole('heading', { name: 'Plus subscriptions (1 active)' })).toBeInTheDocument();
    expect(screen.getByText(/Taken so far: 1,950 EGP/)).toBeInTheDocument();
    expect(screen.getByText(/12 months · 1,950 EGP · paid/)).toBeInTheDocument();
    expect(screen.getByText(/1 month · 250 EGP · refunded/)).toBeInTheDocument();
  });

  it('lists everyone with Plus now, and whether they paid or used a code', async () => {
    const listPlusPeople = vi.fn().mockResolvedValue({ ok: true, value: [
      { accountId: 'a1', name: 'Nour Hassan', email: 'nour@example.com', endsAt: '2027-01-13T10:00:00Z', paid: true, code: null },
      { accountId: 'a2', name: null, email: 'guest@example.com', endsAt: '2026-12-21T10:00:00Z', paid: false, code: 'ASK15' },
      { accountId: 'a3', name: null, email: 'hand@example.com', endsAt: '2026-12-30T10:00:00Z', paid: false, code: null },
    ] });
    render(<ModerationPanel backend={moderator({ listPlusPeople })} />);
    expect(await screen.findByText(/^Paid · ends/)).toBeInTheDocument();
    expect(screen.getByText('guest@example.com')).toBeInTheDocument();
    expect(screen.getByText(/^Code ASK15 · ends/)).toBeInTheDocument();
    expect(screen.getByText(/^Not paid, no code · ends/)).toBeInTheDocument();
  });

  it('says what to run when the list of people cannot be read yet', async () => {
    render(<ModerationPanel backend={moderator({ listPlusPeople: vi.fn().mockResolvedValue({ ok: false, reason: 'failed' }) })} />);
    expect(await screen.findByText(/20261216000000_list_plus_people\.sql/)).toBeInTheDocument();
  });

  it('keeps the page working when the Plus list cannot be read', async () => {
    render(<ModerationPanel backend={moderator({ listPlusOrders: vi.fn().mockResolvedValue({ ok: false, reason: 'failed' }) })} />);
    expect(await screen.findByRole('heading', { name: /stories waiting/i })).toBeInTheDocument();
    expect(screen.getByText(/could not read the plus list/i)).toBeInTheDocument();
  });
});

describe('ModerationPanel: people who signed up', () => {
  it('lists them with the full count', async () => {
    const listAccounts = vi.fn().mockResolvedValue({ ok: true, value: { total: 37, accounts: [{ id: 'a1', name: 'Nour Hassan', email: 'nour@example.com', joinedAt: '2026-12-08T10:00:00Z' }] } });
    render(<ModerationPanel backend={moderator({ listAccounts })} />);
    expect(await screen.findByRole('heading', { name: 'People signed up (37)' })).toBeInTheDocument();
    expect(screen.getByText('Nour Hassan')).toBeInTheDocument();
    expect(screen.getByText(/nour@example\.com/)).toBeInTheDocument();
  });

  it('keeps the rest of the page working when the list cannot be read', async () => {
    render(<ModerationPanel backend={moderator({ listAccounts: vi.fn().mockResolvedValue({ ok: false, reason: 'failed' }) })} />);
    expect(await screen.findByRole('heading', { name: /stories waiting/i })).toBeInTheDocument();
    expect(screen.getByText(/could not read the list of people/i)).toBeInTheDocument();
  });
});

describe('ModerationPanel: office notes', () => {
  it('lists held office notes and publishes or rejects one', async () => {
    const reviewOfficeNote = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    const listHeldOfficeNotes = vi.fn().mockResolvedValueOnce({ ok: true, value: [
      { id: 'n1', officeId: 'abbasiya', visitDay: '2026-12-14', note: 'Go before nine' },
      { id: 'n2', officeId: 'heliopolis', visitDay: '2026-12-13', note: 'Bring copies' },
    ] }).mockResolvedValueOnce({ ok: true, value: [
      { id: 'n2', officeId: 'heliopolis', visitDay: '2026-12-13', note: 'Bring copies' },
    ] }).mockResolvedValue({ ok: true, value: [] });
    const user = userEvent.setup();
    render(<ModerationPanel backend={moderator({ reviewOfficeNote, listHeldOfficeNotes })} />);
    expect(await screen.findByRole('heading', { name: 'Office notes (2)' })).toBeInTheDocument();
    expect(screen.getByText(/Abbasiya · 2026-12-14/)).toBeInTheDocument();
    expect(screen.getByText('Go before nine')).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: /^publish note$/i })[0]);
    expect(reviewOfficeNote).toHaveBeenCalledWith('n1', 'published');
    expect(await screen.findByRole('heading', { name: 'Office notes (1)' })).toBeInTheDocument();
    expect(screen.queryByText('Go before nine')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^reject note$/i }));
    expect(reviewOfficeNote).toHaveBeenLastCalledWith('n2', 'rejected');
    expect(await screen.findByRole('heading', { name: 'Office notes (0)' })).toBeInTheDocument();
  });

  it('flags a held note that has a phone number or a name', async () => {
    const held = { id: 'n1', officeId: 'abbasiya', visitDay: '2026-12-14', note: 'Ask for Mr. Ahmed Hassan or call 01012345678' };
    render(<ModerationPanel backend={moderator({ listHeldOfficeNotes: vi.fn().mockResolvedValue({ ok: true, value: [held] }) })} />);
    expect(await screen.findByText(/looks like a phone number/i)).toBeInTheDocument();
  });

  it('shows the note a report is about and takes it down, then resolves the report', async () => {
    const reviewOfficeNote = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    const resolveReport = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    const user = userEvent.setup();
    render(<ModerationPanel backend={moderator({
      reviewOfficeNote, resolveReport,
      listOpenReports: vi.fn().mockResolvedValue({ ok: true, value: [report({ id: 'r5', targetType: 'office-note', targetId: 'n7', reason: 'abuse', detail: '' })] }),
      getOfficeNote: vi.fn().mockResolvedValue({ ok: true, value: { id: 'n7', officeId: 'abbasiya', visitDay: '2026-12-14', note: 'Rude clerk at window 3', status: 'published' } }),
    })} />);
    expect(await screen.findByText(/Rude clerk at window 3/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /take the note down/i }));
    expect(reviewOfficeNote).toHaveBeenCalledWith('n7', 'rejected');
    expect(resolveReport).toHaveBeenCalledWith('r5');
    expect(await screen.findByText(/note taken down and report resolved/i)).toBeInTheDocument();
  });

  it('keeps the page working when the notes cannot be read', async () => {
    render(<ModerationPanel backend={moderator({ listHeldOfficeNotes: vi.fn().mockResolvedValue({ ok: false, reason: 'failed' }) })} />);
    expect(await screen.findByRole('heading', { name: /stories waiting/i })).toBeInTheDocument();
    expect(screen.getByText(/could not read the office notes/i)).toBeInTheDocument();
  });
});
