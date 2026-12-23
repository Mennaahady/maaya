import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getBackend } from '@/infrastructure/backend';
import { findGuide } from '@/knowledge/guides/guides';
import { feedbackCopy } from './feedback-copy';
import { GuidePage } from './guide-page';
import HomeScreen from './home-screen';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));
const where = vi.hoisted(() => ({ native: false }));
vi.mock('@/infrastructure/native/platform', async importOriginal => ({ ...(await importOriginal<typeof import('@/infrastructure/native/platform')>()), isNative: () => where.native }));

afterEach(() => { where.native = false; window.localStorage.clear(); window.history.replaceState(null, '', '/'); vi.mocked(getBackend).mockReturnValue(null); });

const t = feedbackCopy.en;

describe('where feedback is offered', () => {
  it('invites it on the home screen below the guides, and keeps the footer link after the invitation is dismissed', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    const card = screen.getByRole('region', { name: t.inviteTitle });
    const start = screen.getByRole('heading', { name: /settling in\? start here/i });
    expect(start.compareDocumentPosition(card) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const footer = document.querySelector('footer.site-footer') as HTMLElement;
    expect(within(footer).getByRole('link', { name: t.open })).toHaveAttribute('href', '/feedback');
    await user.click(within(card).getByRole('button', { name: t.dismiss }));
    expect(screen.queryByRole('region', { name: t.inviteTitle })).not.toBeInTheDocument();
    expect(within(footer).getByRole('link', { name: t.open })).toBeInTheDocument();
  });

  it('puts nothing about feedback in the store apps, whose build has no feedback page', async () => {
    where.native = true;
    window.localStorage.setItem('maaya.welcome.v1', 'seen');
    render(<HomeScreen />);
    await screen.findByRole('heading', { level: 1 });
    expect(screen.queryByRole('region', { name: t.inviteTitle })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: t.open })).not.toBeInTheDocument();
  });

  it('offers it after the last step of a guide in the app, without hiding the steps', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
    await user.click(screen.getByRole('checkbox', { name: /egyptian citizen/i }));
    await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
    const steps = screen.getByRole('heading', { name: /^steps$/i }).closest('section') as HTMLElement;
    expect(within(steps).getByRole('button', { name: t.open })).toBeInTheDocument();
    expect(within(steps).getAllByRole('listitem').length).toBeGreaterThan(0);
  });

  it('offers it after the last step of a public guide page, in both languages', () => {
    const guide = findGuide('egypt-e-visa')!;
    const english = render(<GuidePage procedure={guide} />);
    expect(screen.getByRole('button', { name: feedbackCopy.en.open })).toBeInTheDocument();
    english.unmount();
    render(<GuidePage procedure={guide} lang="ar" />);
    expect(screen.getByRole('button', { name: feedbackCopy.ar.open })).toBeInTheDocument();
  });
});
