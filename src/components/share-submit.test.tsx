/** A story is sent only by the person's own Submit at the review step, once, and success shows only after the server accepted it. */
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { emptyDraft, type ShareDraft } from '@/features/share/draft';
import type { Backend } from '@/infrastructure/backend/backend';
import { fakeBackend } from '@/test/fake-backend';
import { copy } from './home-copy';
import { shareCopy } from './share-copy';
import { ShareFlow, type ShareStage } from './share-flow';

type Queue = Window & { vaq?: unknown[][]; va?: unknown };
const counted = () => ((window as Queue).vaq ?? []).filter(call => call[0] === 'pageview').map(call => (call[1] as { path: string }).path).filter(path => path.startsWith('/event/'));
afterEach(() => { delete (window as Queue).vaq; delete (window as Queue).va; });

const ready: ShareDraft = { ...emptyDraft, goal: 'Renew my ID card', institution: 'Civil registry', area: 'Nasr City', month: '2026-11', steps: 'Brought the old card and two photos. Paid at the window.', outcome: 'done' };
const s = shareCopy.en;

function Review({ backend, signedIn, onSignIn }: { backend: Backend; signedIn: boolean; onSignIn?: () => void }) {
  const [draft, setDraft] = useState(ready);
  const [stage, setStage] = useState<ShareStage>('review');
  return <ShareFlow language="en" t={copy.en} draft={draft} onDraft={setDraft} stage={stage} onStage={setStage} backend={backend} signedIn={signedIn} onSignIn={onSignIn} />;
}

describe('sending a story', () => {
  it('goes to the server once, however many times Submit is tapped, then says it was sent and counts it', async () => {
    let finish: (value: { ok: true; value: undefined }) => void = () => {};
    const submitStory = vi.fn(() => new Promise<{ ok: true; value: undefined }>(resolve => { finish = resolve; }));
    const user = userEvent.setup();
    render(<Review backend={fakeBackend({ submitStory })} signedIn />);
    await user.click(screen.getByRole('checkbox'));
    const send = screen.getByRole('button', { name: s.submit });
    await user.click(send);
    await user.click(send);
    expect(submitStory).toHaveBeenCalledTimes(1);
    // Nothing says "sent" while the server has not answered.
    expect(screen.queryByText(s.sentTitle)).not.toBeInTheDocument();
    expect(counted()).toEqual([]);
    finish({ ok: true, value: undefined });
    expect(await screen.findByText(s.sentTitle)).toBeInTheDocument();
    expect(counted()).toEqual(['/event/story-sent']);
  });

  it('shows no success and counts nothing when the server says no', async () => {
    const submitStory = vi.fn().mockResolvedValue({ ok: false, reason: 'failed' });
    const user = userEvent.setup();
    render(<Review backend={fakeBackend({ submitStory })} signedIn />);
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: s.submit }));
    expect(await screen.findByText(s.sendFailed)).toBeInTheDocument();
    expect(screen.queryByText(s.sentTitle)).not.toBeInTheDocument();
    expect(counted()).toEqual([]);
    await waitFor(() => expect(screen.getByRole('button', { name: s.submit })).toBeEnabled());
  });

  it('asks a guest to sign in at Submit, sends nothing, and keeps the draft', async () => {
    const backend = fakeBackend();
    const onSignIn = vi.fn();
    const user = userEvent.setup();
    render(<Review backend={backend} signedIn={false} onSignIn={onSignIn} />);
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: s.submit }));
    expect(backend.submitStory).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: s.sendSignInButton }));
    expect(onSignIn).toHaveBeenCalledTimes(1);
    expect(screen.getByText(ready.goal)).toBeInTheDocument();
  });
});
