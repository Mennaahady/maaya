import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FEEDBACK_EMAIL } from '@/features/feedback/draft';
import { Feedback, FeedbackInvite } from './feedback';
import { feedbackCopy } from './feedback-copy';

const where = vi.hoisted(() => ({ native: false }));
vi.mock('@/infrastructure/native/platform', async importOriginal => ({ ...(await importOriginal<typeof import('@/infrastructure/native/platform')>()), isNative: () => where.native }));

const t = feedbackCopy.en;
afterEach(() => { where.native = false; window.localStorage.clear(); vi.restoreAllMocks(); vi.useRealTimers(); });

async function fill(user: ReturnType<typeof userEvent.setup>, open = true) {
  if (open) await user.click(screen.getByRole('button', { name: t.open }));
  await user.type(screen.getByLabelText(t.goal), 'Renew my residence');
  await user.click(screen.getByRole('radio', { name: t.found.partly }));
}

describe('the feedback form', () => {
  it('opens from a button, with the three questions, a warning about private details and the address to write to', async () => {
    const user = userEvent.setup();
    render(<Feedback language="en" />);
    expect(screen.queryByLabelText(t.goal)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: t.open }));
    expect(screen.getByLabelText(t.goal)).toBeInTheDocument();
    const group = screen.getByRole('group', { name: t.foundQuestion });
    expect(within(group).getAllByRole('radio').map(radio => (radio as HTMLInputElement).labels?.[0]?.textContent)).toEqual([t.found.yes, t.found.partly, t.found.no]);
    expect(screen.getByLabelText(new RegExp(t.missing))).toBeInTheDocument();
    expect(screen.getByText(t.privacy)).toBeInTheDocument();
    expect(screen.getByText(FEEDBACK_EMAIL)).toBeInTheDocument();
  });

  it('asks for the two required answers instead of opening an empty draft, and sets focus on the first one missing', async () => {
    const user = userEvent.setup();
    const open = vi.fn();
    render(<Feedback language="en" open={open} />);
    await user.click(screen.getByRole('button', { name: t.open }));
    await user.click(screen.getByRole('button', { name: t.send }));
    expect(open).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(t.needGoal);
    expect(screen.getByRole('alert')).toHaveTextContent(t.needFound);
    expect(screen.getByLabelText(t.goal)).toHaveFocus();
  });

  it('opens the person’s own email draft with their answers, and never says it was sent', async () => {
    const user = userEvent.setup();
    const open = vi.fn();
    render(<Feedback language="en" open={open} />);
    await fill(user);
    await user.click(screen.getByRole('button', { name: t.send }));
    expect(open).toHaveBeenCalledTimes(1);
    const href = open.mock.calls[0][0] as string;
    expect(href.startsWith(`mailto:${FEEDBACK_EMAIL}?`)).toBe(true);
    expect(decodeURIComponent(href)).toContain('Renew my residence');
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent(t.drafted);
    expect(status.textContent).not.toMatch(/thank|sent to|we received/i);
  });

  it('ignores a second tap that comes straight after the first, and allows another a moment later', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const open = vi.fn();
    render(<Feedback language="en" open={open} />);
    await fill(user);
    await user.dblClick(screen.getByRole('button', { name: t.send }));
    expect(open).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(3000);
    await user.click(screen.getByRole('button', { name: t.sendAgain }));
    expect(open).toHaveBeenCalledTimes(2);
  });

  it('copies the address, and says what to do when the browser will not let it', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(window.navigator, 'clipboard', { value: { writeText }, configurable: true });
    render(<Feedback language="en" />);
    await user.click(screen.getByRole('button', { name: t.open }));
    await user.click(screen.getByRole('button', { name: t.copy }));
    expect(writeText).toHaveBeenCalledWith(FEEDBACK_EMAIL);
    expect(await screen.findByText(t.copied)).toBeInTheDocument();
    writeText.mockRejectedValueOnce(new Error('denied'));
    await user.click(screen.getByRole('button', { name: t.copy }));
    expect(await screen.findByText(t.copyFailed)).toBeInTheDocument();
  });

  it('is in Egyptian Arabic, right to left, with its own words for the same things', async () => {
    const user = userEvent.setup();
    const open = vi.fn();
    render(<Feedback language="ar" open={open} />);
    const ar = feedbackCopy.ar;
    await user.click(screen.getByRole('button', { name: ar.open }));
    await user.type(screen.getByLabelText(ar.goal), 'أجدد الإقامة');
    await user.click(screen.getByRole('radio', { name: ar.found.no }));
    await user.click(screen.getByRole('button', { name: ar.send }));
    expect(decodeURIComponent(open.mock.calls[0][0] as string)).toContain('أجدد الإقامة');
    expect(screen.getByRole('status')).toHaveTextContent(ar.drafted);
    for (const key of Object.keys(t) as (keyof typeof t)[]) expect(ar[key]).toBeTruthy();
  });

  it('is not drawn inside the store apps', () => {
    where.native = true;
    const { container } = render(<><Feedback language="en" /><FeedbackInvite language="en" /></>);
    expect(container).toBeEmptyDOMElement();
  });
});

describe('the invitation on the home screen', () => {
  beforeEach(() => window.localStorage.clear());

  it('offers the form without interrupting, and goes away for good when dismissed', async () => {
    const user = userEvent.setup();
    const first = render(<FeedbackInvite language="en" />);
    const card = screen.getByRole('region', { name: t.inviteTitle });
    expect(within(card).getByText(t.inviteBody)).toBeInTheDocument();
    const open = within(card).getByRole('button', { name: t.open });
    const dismiss = within(card).getByRole('button', { name: t.dismiss });
    expect(open.parentElement).toBe(dismiss.parentElement);
    expect(open.parentElement).toHaveClass('feedback-invite-actions');
    await user.click(within(card).getByRole('button', { name: t.open }));
    expect(screen.getByLabelText(t.goal)).toBeInTheDocument();
    await user.click(within(card).getByRole('button', { name: t.dismiss }));
    expect(screen.queryByRole('region', { name: t.inviteTitle })).not.toBeInTheDocument();
    first.unmount();
    render(<FeedbackInvite language="en" />);
    expect(screen.queryByRole('region', { name: t.inviteTitle })).not.toBeInTheDocument();
  });
});
