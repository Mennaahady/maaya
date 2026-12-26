'use client';

import { useCallback, useEffect, useState } from 'react';
import type { Backend, Session } from '@/infrastructure/backend/backend';
import type { Accounts, BannedAccount, HeldStory, OpenReport, PendingPlace, PlusOrders, PlusPerson, ReportedOfficeNote } from '@/infrastructure/backend/moderation';
import { OFFICES, type OfficeId, type PaperPattern } from '@/features/office-reports/offices';
import { switches } from '@/shared/switches';
import { findIssues } from '@/features/share/redaction';
import { ModeratorSignIn } from './moderator-sign-in';

type HeldOfficeNote = { id: string; officeId: OfficeId; visitDay: string; note: string };

type Gate = 'loading' | 'off' | 'signed-out' | 'not-moderator' | 'ready' | 'failed';

type Queue = { stories: HeldStory[]; places: PendingPlace[]; reports: OpenReport[]; reported: Record<string, HeldStory | null>; reportedNotes: Record<string, ReportedOfficeNote | null>; banned: BannedAccount[] };

const FLAG_TEXT: Record<string, string> = {
  person: 'May name a real person',
  allegation: 'May accuse someone of a crime or misconduct',
  insult: 'Has a rude word',
  id: 'Looks like an ID number',
  phone: 'Looks like a phone number',
  email: 'Looks like an email address',
  number: 'Contains a long number',
};

/** The moderator's page. Written in English: the moderator is a small team, and nothing here is shown to the public. */
export function ModerationPanel({ backend }: { backend: Backend | null }) {
  const [gate, setGate] = useState<Gate>(backend ? 'loading' : 'off');
  const [queue, setQueue] = useState<Queue>({ stories: [], places: [], reports: [], reported: {}, reportedNotes: {}, banned: [] });
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<string | null>(null);
  // Read apart from the queue: a missing list must not stop anyone moderating.
  const [people, setPeople] = useState<Accounts | 'failed' | null>(null);
  const [plus, setPlus] = useState<PlusOrders | 'failed' | null>(null);
  const [plusPeople, setPlusPeople] = useState<PlusPerson[] | 'failed' | null>(null);
  const [officeNotes, setOfficeNotes] = useState<HeldOfficeNote[] | 'failed' | null>(null);
  const [papers, setPapers] = useState<PaperPattern[] | 'failed' | null>(null);

  const load = useCallback(async () => {
    if (!backend) return;
    const [stories, places, reports, banned] = await Promise.all([backend.listHeldStories(), backend.listPendingPlaces(), backend.listOpenReports(), backend.listBanned()]);
    if (!stories.ok || !places.ok || !reports.ok || !banned.ok) { setGate('failed'); return; }
    const reported: Record<string, HeldStory | null> = {};
    await Promise.all(reports.value.filter(report => report.targetType === 'story').map(async report => {
      const story = await backend.getStory(report.targetId);
      reported[report.targetId] = story.ok ? story.value : null;
    }));
    const reportedNotes: Record<string, ReportedOfficeNote | null> = {};
    await Promise.all(reports.value.filter(report => report.targetType === 'office-note').map(async report => {
      const found = await backend.getOfficeNote(report.targetId);
      reportedNotes[report.targetId] = found.ok ? found.value : null;
    }));
    setQueue({ stories: stories.value, places: places.value, reports: reports.value, reported, reportedNotes, banned: banned.value });
    setGate('ready');
    const listed = await backend.listAccounts();
    setPeople(listed.ok ? listed.value : 'failed');
    const paid = await backend.listPlusOrders();
    setPlus(paid.ok ? paid.value : 'failed');
    const holders = await backend.listPlusPeople();
    setPlusPeople(holders.ok ? holders.value : 'failed');
    const held = await backend.listHeldOfficeNotes();
    setOfficeNotes(held.ok ? held.value : 'failed');
    if (!switches().recentReports) return;
    const patterns = await backend.listOfficePapers();
    setPapers(patterns.ok ? patterns.value : 'failed');
  }, [backend]);

  const check = useCallback(async (session: Session | null) => {
    if (!backend) return;
    if (!session) { setGate('signed-out'); return; }
    const moderator = await backend.isModerator();
    if (!moderator.ok) { setGate(moderator.reason === 'signed-out' ? 'signed-out' : 'failed'); return; }
    if (!moderator.value) { setGate('not-moderator'); return; }
    await load();
  }, [backend, load]);

  useEffect(() => {
    if (!backend) return;
    let alive = true;
    backend.getSession().then(session => { if (alive) void check(session); });
    const stop = backend.onSessionChange(session => { if (alive) void check(session); });
    return () => { alive = false; stop(); };
  }, [backend, check]);

  async function act(run: () => Promise<{ ok: boolean }>, done: string) {
    const result = await run();
    if (!result.ok) { setMessage('That did not work. Nothing changed. Try again.'); return; }
    setMessage(done);
    await load();
  }

  if (gate === 'off') return <p className="notice">Accounts are not switched on in this build, so there is nothing to moderate.</p>;
  if (gate === 'loading') return <p className="hint" role="status">Checking your account…</p>;
  if (gate === 'signed-out') return <ModeratorSignIn backend={backend!} />;
  const signOut = <button type="button" className="link-btn" onClick={() => { void backend!.signOut(); }}>Sign out</button>;
  if (gate === 'not-moderator') return <><p className="notice fix" role="alert">This account is not a moderator.</p>{signOut}</>;
  if (gate === 'failed') return <p className="notice fix" role="alert">Could not load the queue. Reload to try again.</p>;

  const dateOf = (iso: string) => iso.slice(0, 10);

  return (
    <div className="moderation">
      {signOut}
      {message && <p className="notice" role="status">{message}</p>}

      <section aria-labelledby="mod-stories">
        <h2 id="mod-stories">Stories waiting ({queue.stories.length})</h2>
        {queue.stories.length === 0 && <p className="hint">Nothing waiting.</p>}
        <ul>
          {queue.stories.map(story => {
            const flags = [...new Set(findIssues({ goal: story.goal, institution: story.institution, area: story.area, steps: story.steps, requirements: story.requirements, unexpected: story.unexpected, advice: story.advice, firstName: story.firstName ?? '' }).map(issue => issue.kind))];
            return (
              <li key={story.id} className="story-card">
                {flags.length > 0 && <p className="notice fix">{flags.map(kind => FLAG_TEXT[kind] ?? kind).join(' · ')}</p>}
                <p dir="auto"><b>{story.goal}</b></p>
                <p className="hint" dir="auto">{story.institution} · {story.area} · {story.month} · {story.displayChoice === 'first-name' ? `Shown as ${story.firstName ?? '(no name)'}` : 'Anonymous'} · sent {dateOf(story.createdAt)}</p>
                <p dir="auto">{story.steps}</p>
                {story.requirements && <p dir="auto" className="hint">Needed: {story.requirements}</p>}
                {story.unexpected && <p dir="auto" className="hint">Unexpected: {story.unexpected}</p>}
                {story.advice && <p dir="auto">Advice: {story.advice}</p>}
                <div className="field">
                  <label htmlFor={`note-${story.id}`}>Note to keep (optional)</label>
                  <input id={`note-${story.id}`} type="text" maxLength={500} value={notes[story.id] ?? ''} onChange={e => setNotes(current => ({ ...current, [story.id]: e.target.value }))} />
                </div>
                <div className="actions">
                  <button type="button" className="btn" onClick={() => act(() => backend!.reviewStory(story.id, 'published', notes[story.id]), 'Story published.')}>Publish</button>
                  <button type="button" className="btn ghost danger" onClick={() => act(() => backend!.reviewStory(story.id, 'rejected', notes[story.id]), 'Story rejected.')}>Reject</button>
                </div>
                <div className="actions">
                  <button type="button" className="link-btn" onClick={() => act(() => backend!.banAuthor('story', story.id, notes[story.id] ?? '', false), 'Author banned. Their other waiting stories and places were rejected.')}>Ban the author</button>
                  <button type="button" className="link-btn" onClick={() => act(() => backend!.banAuthor('story', story.id, notes[story.id] ?? '', true), 'Author banned and everything they wrote was removed.')}>Ban and remove everything they wrote</button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="mod-office-notes">
        <h2 id="mod-office-notes">Office notes{Array.isArray(officeNotes) ? ` (${officeNotes.length})` : ''}</h2>
        {officeNotes === 'failed' && <p className="hint">Could not read the office notes. Reload to try again.</p>}
        {Array.isArray(officeNotes) && officeNotes.length === 0 && <p className="hint">Nothing waiting.</p>}
        {Array.isArray(officeNotes) && (
          <ul>
            {officeNotes.map(item => (
              <li key={item.id} className="story-card">
                {findIssues({ note: item.note }).length > 0 && <p className="notice fix">{[...new Set(findIssues({ note: item.note }).map(issue => issue.kind))].map(kind => FLAG_TEXT[kind] ?? kind).join(' · ')}</p>}
                <p className="hint">{OFFICES.find(office => office.id === item.officeId)?.name.en ?? item.officeId} · {item.visitDay}</p>
                <p dir="auto">{item.note}</p>
                <div className="actions">
                  <button type="button" className="btn" onClick={() => act(() => backend!.reviewOfficeNote(item.id, 'published'), 'Note published.')}>Publish note</button>
                  <button type="button" className="btn ghost danger" onClick={() => act(() => backend!.reviewOfficeNote(item.id, 'rejected'), 'Note rejected.')}>Reject note</button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {papers && (
        <section aria-labelledby="mod-papers">
          <h2 id="mod-papers">Papers to check against the source{Array.isArray(papers) ? ` (${papers.length})` : ''}</h2>
          <p className="hint">Two or more visitors said the same thing. Change a guide only after the responsible authority says so. See docs/prelaunch/RUNBOOK.md.</p>
          {papers === 'failed' && <p className="hint">Could not load them. Reload to try again.</p>}
          {Array.isArray(papers) && <ul>{papers.map(item => <li key={`${item.officeId}-${item.serviceId}-${item.kind}`}>{OFFICES.find(office => office.id === item.officeId)?.name.en}: {item.kind}, {item.serviceId}, {item.people} people, {item.firstDay} to {item.lastDay}</li>)}</ul>}
        </section>
      )}

      <section aria-labelledby="mod-places">
        <h2 id="mod-places">Places waiting ({queue.places.length})</h2>
        {queue.places.length === 0 && <p className="hint">Nothing waiting.</p>}
        <ul>
          {queue.places.map(place => (
            <li key={place.id} className="story-card">
              <p dir="auto"><b>{place.name ?? '(no name)'}</b> · {place.kind}</p>
              <p className="hint">{place.lat.toFixed(5)}, {place.lng.toFixed(5)} · added {dateOf(place.createdAt)} · <a href={`https://www.openstreetmap.org/?mlat=${place.lat}&mlon=${place.lng}#map=18/${place.lat}/${place.lng}`} target="_blank" rel="noreferrer">See on the map</a></p>
              <div className="actions">
                <button type="button" className="btn" onClick={() => act(() => backend!.reviewPlace(place.id, 'visible'), 'Place approved.')}>Approve</button>
                <button type="button" className="btn ghost danger" onClick={() => act(() => backend!.reviewPlace(place.id, 'rejected'), 'Place rejected.')}>Reject</button>
              </div>
              <div className="actions">
                <button type="button" className="link-btn" onClick={() => act(() => backend!.banAuthor('place', place.id, '', true), 'Author banned and everything they wrote was removed.')}>Ban the author and remove everything they wrote</button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="mod-reports">
        <h2 id="mod-reports">Reports ({queue.reports.length})</h2>
        {queue.reports.length === 0 && <p className="hint">No open reports.</p>}
        <ul>
          {queue.reports.map(report => {
            const story = report.targetType === 'story' ? queue.reported[report.targetId] : null;
            const officeNote = report.targetType === 'office-note' ? queue.reportedNotes[report.targetId] : null;
            return (
              <li key={report.id} className="story-card">
                <p><b>{report.targetType}</b> · {report.reason} · {dateOf(report.createdAt)}</p>
                {report.detail && <p dir="auto">“{report.detail}”</p>}
                {report.targetType === 'story' && (story
                  ? <p className="hint" dir="auto">Story ({story.status}): {story.goal}. {story.steps.slice(0, 200)}</p>
                  : <p className="hint">The story no longer exists.</p>)}
                {report.targetType === 'office-note' && (officeNote
                  ? <p className="hint" dir="auto">Office note ({officeNote.status ?? 'no status'}) · {OFFICES.find(office => office.id === officeNote.officeId)?.name.en ?? officeNote.officeId} · {officeNote.visitDay}: {officeNote.note}</p>
                  : <p className="hint">The note no longer exists.</p>)}
                {report.targetType === 'ai-answer' && <p className="hint" dir="auto">AI answer: {report.targetId}</p>}
                {report.targetType === 'listing' && (report.targetId.startsWith('dir-')
                  ? <p className="hint">Directory listing. To take it out, add <code>{report.targetId.slice(4)}</code> to scripts/places-removed.txt, rebuild the directory and deploy, then resolve this report.</p>
                  : <p className="hint">OpenStreetMap listing {report.targetId}. It is not ours to delete: correct it on openstreetmap.org, then resolve this report.</p>)}
                <div className="actions">
                  {report.targetType === 'story' && story && story.status !== 'rejected' && (
                    <button type="button" className="btn ghost danger" onClick={() => act(async () => { const r = await backend!.reviewStory(report.targetId, 'rejected', `Taken down after a report: ${report.reason}`); if (!r.ok) return r; return backend!.resolveReport(report.id); }, 'Story taken down and report resolved.')}>Take the story down</button>
                  )}
                  {report.targetType === 'office-note' && officeNote && officeNote.status !== 'rejected' && (
                    <button type="button" className="btn ghost danger" onClick={() => act(async () => { const r = await backend!.reviewOfficeNote(report.targetId, 'rejected'); if (!r.ok) return r; return backend!.resolveReport(report.id); }, 'Note taken down and report resolved.')}>Take the note down</button>
                  )}
                  {report.targetType === 'place' && (
                    <button type="button" className="btn ghost danger" onClick={() => act(async () => { const r = await backend!.reviewPlace(report.targetId, 'rejected'); if (!r.ok) return r; return backend!.resolveReport(report.id); }, 'Place rejected and report resolved.')}>Reject the place</button>
                  )}
                  {(report.targetType === 'story' || report.targetType === 'place') && (
                    <button type="button" className="btn ghost danger" onClick={() => act(async () => { const r = await backend!.banAuthor(report.targetType as 'story' | 'place', report.targetId, `Banned after a report: ${report.reason}`, true); if (!r.ok) return r; return backend!.resolveReport(report.id); }, 'Author banned, their content removed, report resolved.')}>Ban the author</button>
                  )}
                  <button type="button" className="btn ghost" onClick={() => act(() => backend!.resolveReport(report.id), 'Report resolved.')}>Resolve, no action</button>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="mod-people">
        <h2 id="mod-people">People signed up{people && people !== 'failed' ? ` (${people.total})` : ''}</h2>
        {people === 'failed' && <p className="hint">Could not read the list of people. Reload to try again.</p>}
        {people && people !== 'failed' && (people.accounts.length === 0
          ? <p className="hint">No one yet.</p>
          : (
            <ul>
              {people.accounts.map(account => (
                <li key={account.id} className="story-card">
                  <p dir="auto"><b>{account.name ?? '(no name)'}</b></p>
                  <p className="hint">{account.email ?? 'no email'} · joined {dateOf(account.joinedAt)}</p>
                </li>
              ))}
            </ul>
          ))}
      </section>

      <section aria-labelledby="mod-plus">
        <h2 id="mod-plus">Plus subscriptions{plus && plus !== 'failed' ? ` (${plus.activeNow} active)` : ''}</h2>
        {plus === 'failed' && <p className="hint">Could not read the Plus list. Reload to try again.</p>}
        <h3>Who has Plus now</h3>
        {plusPeople === 'failed' && <p className="hint">Could not read this list. If it never loads, run supabase/migrations/20261216000000_list_plus_people.sql in the Supabase SQL editor.</p>}
        {Array.isArray(plusPeople) && (plusPeople.length === 0 ? <p className="hint">No one has Plus now.</p> : (
          <ul>
            {plusPeople.map(person => (
              <li key={person.accountId} className="story-card">
                <p dir="auto"><b>{person.name ?? person.email ?? `Account ${person.accountId.slice(0, 8)}…`}</b></p>
                <p className="hint">{[person.paid ? 'Paid' : '', person.code ? `${person.paid ? 'also used code' : 'Code'} ${person.code}` : ''].filter(Boolean).join(', ') || 'Not paid, no code'} · ends {dateOf(person.endsAt)}</p>
              </li>
            ))}
          </ul>
        ))}
        <h3>Payments</h3>
        {plus && plus !== 'failed' && (plus.orders.length === 0
          ? <p className="hint">No one has bought Plus yet.</p>
          : (
            <>
              <p className="hint">Taken so far: {(plus.revenueMinor / 100).toLocaleString('en')} EGP, before Kashier’s fee. Refunded passes are listed but not counted.</p>
              <ul>
                {plus.orders.map(order => (
                  <li key={order.id} className="story-card">
                    <p dir="auto"><b>{order.name ?? order.email ?? '(account deleted)'}</b></p>
                    <p className="hint">{order.pass === 'year' ? '12 months' : '1 month'} · {(order.amountMinor / 100).toLocaleString('en')} EGP · {order.status === 'paid' ? `paid ${dateOf(order.paidAt ?? '')}` : order.status === 'review' ? 'amount did not match: check with Kashier' : 'refunded'}{order.status === 'paid' && order.endsAt ? ` · ends ${dateOf(order.endsAt)}` : ''}</p>
                  </li>
                ))}
              </ul>
            </>
          ))}
      </section>

      <section aria-labelledby="mod-banned">
        <h2 id="mod-banned">Banned accounts ({queue.banned.length})</h2>
        {queue.banned.length === 0 && <p className="hint">No one is banned.</p>}
        <ul>
          {queue.banned.map(entry => (
            <li key={entry.accountId} className="story-card">
              <p className="hint">Banned {dateOf(entry.bannedAt)}{entry.reason ? `: ${entry.reason}` : ''}</p>
              <p className="hint">Account {entry.accountId.slice(0, 8)}…</p>
              <button type="button" className="btn ghost" onClick={() => act(() => backend!.unban(entry.accountId), 'Account unbanned.')}>Unban</button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
