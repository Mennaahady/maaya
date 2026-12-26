import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { findGuide } from '@/knowledge/guides/guides';
import { GuidePage } from './guide-page';
import { GuideAccountNudge } from './guide-account-nudge';

const backendState = vi.hoisted(() => ({ backend: null as null | { getSession: () => Promise<unknown> } }));
vi.mock('@/infrastructure/backend', () => ({ getBackend: () => backendState.backend }));

const signedOut = () => { backendState.backend = { getSession: async () => null }; };
const signedIn = () => { backendState.backend = { getSession: async () => ({ user: { id: 'u1' } }) }; };

beforeEach(() => { backendState.backend = null; });

// Most visitors arrive on a guide from a search or a post and never open the app, so this is where a free account is offered.
describe('the free account offer at the end of a guide', () => {
  it('offers a free account to someone who is not signed in, and names what it gives', async () => {
    signedOut();
    render(<GuideAccountNudge lang="en" />);
    expect(await screen.findByRole('heading', { name: 'Want help with your own situation?' })).toBeInTheDocument();
    expect(screen.getByText(/more AI questions every day than without one/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Make a free account' })).toHaveAttribute('href', '/#account');
  });

  it('says the same in Arabic', async () => {
    signedOut();
    render(<GuideAccountNudge lang="ar" />);
    expect(await screen.findByRole('heading', { name: 'عايز مساعدة في وضعك إنت؟' })).toBeInTheDocument();
    expect(screen.getByText(/أسئلة ذكاء اصطناعي كل يوم أكتر من اللي من غير حساب/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'اعمل حساب مجاني' })).toHaveAttribute('href', '/#account');
  });

  it('says nothing to someone who is already signed in', async () => {
    signedIn();
    const { container } = render(<GuideAccountNudge lang="en" />);
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(container).toBeEmptyDOMElement();
  });

  it('says nothing where accounts are switched off', async () => {
    const { container } = render(<GuideAccountNudge lang="en" />);
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(container).toBeEmptyDOMElement();
  });

  it('shows at the end of a guide page, after the steps', async () => {
    signedOut();
    const guide = findGuide('egypt-e-visa')!;
    const { container } = render(<GuidePage procedure={guide} now={new Date('2026-12-09T10:00:00Z')} />);
    const offer = await screen.findByRole('link', { name: 'Make a free account' });
    const steps = container.querySelector('ol')!;
    expect(steps.compareDocumentPosition(offer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
});
