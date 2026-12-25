import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { INVITE_DISMISSED_KEY, resetInviteMemory } from '@/features/invite/share-invite';
import { inviteCopy } from './invite-copy';
import { ShareInvite } from './share-invite';

type Queue = Window & { vaq?: unknown[][] };
const counted = () => ((window as Queue).vaq ?? []).filter(call => call[0] === 'pageview').map(call => (call[1] as { path: string }).path).filter(path => path.startsWith('/event/'));

beforeEach(() => { window.localStorage.clear(); window.sessionStorage.clear(); resetInviteMemory(); delete (window as Queue).vaq; delete (window as Window & { va?: unknown }).va; });
afterEach(() => { vi.restoreAllMocks(); });

describe('the invitation to share an experience', () => {
  const t = inviteCopy.en;

  it('stays out of sight until a guest has ticked a step', () => {
    const { rerender } = render(<ShareInvite language="en" ready={false} onSignIn={() => {}} />);
    expect(screen.queryByText(t.title)).not.toBeInTheDocument();
    expect(counted()).toEqual([]);
    rerender(<ShareInvite language="en" ready onSignIn={() => {}} />);
    expect(screen.getByRole('region', { name: t.title })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.accept })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.later })).toBeInTheDocument();
  });

  it('does not take focus or announce itself', () => {
    const before = document.activeElement;
    render(<ShareInvite language="en" ready onSignIn={() => {}} />);
    expect(document.activeElement).toBe(before);
    expect(screen.getByRole('region', { name: t.title }).closest('[aria-live]')).toBeNull();
  });

  it('is counted as shown once, however many times it is drawn again', () => {
    const { rerender, unmount } = render(<ShareInvite language="en" ready onSignIn={() => {}} />);
    rerender(<ShareInvite language="en" ready onSignIn={() => {}} />);
    rerender(<ShareInvite language="en" ready onSignIn={() => {}} />);
    expect(counted()).toEqual(['/event/invite-shown']);
    unmount();
    // The same browser session: it does not come back, and is not counted again.
    render(<ShareInvite language="en" ready onSignIn={() => {}} />);
    expect(screen.queryByText(t.title)).not.toBeInTheDocument();
    expect(counted()).toEqual(['/event/invite-shown']);
  });

  it('draws and counts once under React’s double run in development', async () => {
    const { StrictMode } = await import('react');
    render(<StrictMode><ShareInvite language="en" ready onSignIn={() => {}} /></StrictMode>);
    expect(screen.getAllByText(t.title)).toHaveLength(1);
    expect(counted()).toEqual(['/event/invite-shown']);
  });

  it('"Maybe later" hides it, is counted, and keeps it away for seven days', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<ShareInvite language="en" ready onSignIn={() => {}} />);
    await user.click(screen.getByRole('button', { name: t.later }));
    expect(screen.queryByText(t.title)).not.toBeInTheDocument();
    expect(counted()).toEqual(['/event/invite-shown', '/event/invite-dismissed']);
    const until = JSON.parse(window.localStorage.getItem(INVITE_DISMISSED_KEY)!).until as number;
    expect(until - Date.now()).toBeGreaterThan(6.9 * 24 * 60 * 60 * 1000);
    unmount();
    // Even in a new browser session (session storage gone), a reload still sees it dismissed.
    window.sessionStorage.clear(); resetInviteMemory();
    window.localStorage.setItem(INVITE_DISMISSED_KEY, JSON.stringify({ until }));
    render(<ShareInvite language="en" ready onSignIn={() => {}} />);
    expect(screen.queryByText(t.title)).not.toBeInTheDocument();
  });

  it('shows again after the seven days are over', () => {
    window.localStorage.setItem(INVITE_DISMISSED_KEY, JSON.stringify({ until: Date.now() - 1000 }));
    render(<ShareInvite language="en" ready onSignIn={() => {}} />);
    expect(screen.getByText(t.title)).toBeInTheDocument();
  });

  it('explains what comes next first, and starts nothing until the person taps to sign in', async () => {
    const user = userEvent.setup();
    const onSignIn = vi.fn();
    render(<ShareInvite language="en" ready onSignIn={onSignIn} />);
    await user.click(screen.getByRole('button', { name: t.accept }));
    expect(onSignIn).not.toHaveBeenCalled();
    expect(screen.getByRole('heading', { name: t.explainTitle })).toBeInTheDocument();
    expect(screen.getByText(t.explainSteps)).toBeInTheDocument();
    expect(counted()).toEqual(['/event/invite-shown', '/event/invite-opened']);
    await user.click(screen.getByRole('button', { name: t.explainSignIn }));
    expect(onSignIn).toHaveBeenCalledTimes(1);
  });

  it('"Back to guide" returns to the card without dismissing it or counting a dismissal', async () => {
    const user = userEvent.setup();
    render(<ShareInvite language="en" ready onSignIn={() => {}} />);
    await user.click(screen.getByRole('button', { name: t.accept }));
    await user.click(screen.getByRole('button', { name: t.backToGuide }));
    expect(screen.getByText(t.title)).toBeInTheDocument();
    expect(window.localStorage.getItem(INVITE_DISMISSED_KEY)).toBeNull();
    expect(counted()).not.toContain('/event/invite-dismissed');
  });

  it('still shows once and respects "Maybe later" when storage is blocked', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    const user = userEvent.setup();
    const { unmount } = render(<ShareInvite language="en" ready onSignIn={() => {}} />);
    expect(screen.getByText(t.title)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: t.later }));
    unmount();
    render(<ShareInvite language="en" ready onSignIn={() => {}} />);
    expect(screen.queryByText(t.title)).not.toBeInTheDocument();
  });

  it('says it in Egyptian Arabic, with the exact wording of the brief', () => {
    render(<ShareInvite language="ar" ready onSignIn={() => {}} />);
    expect(screen.getByText('جرّبت تخلّص الورق ده قبل كده؟')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'احكي تجربتي' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'مش دلوقتي' })).toBeInTheDocument();
  });

  it('keeps both buttons at least 44 pixels tall by using the shared button and link styles only', () => {
    render(<ShareInvite language="en" ready onSignIn={() => {}} />);
    expect(screen.getByRole('button', { name: t.accept }).className).toBe('btn');
    expect(screen.getByRole('button', { name: t.later }).className).toBe('link-btn');
  });
});
