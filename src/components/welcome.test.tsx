import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getBackend } from '@/infrastructure/backend';
import { emptyDraft } from '@/features/share/draft';
import { fakeBackend } from '@/test/fake-backend';
import { CHROME_ANDROID, INSTAGRAM } from '@/test/user-agents';
import { accountCopy } from './account-copy';
import { copy } from './home-copy';
import HomeScreen from './home-screen';
import { ShareFlow } from './share-flow';
import { shareCopy } from './share-copy';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));
// The sign-up page comes first only inside the store apps. On the website a visitor goes straight to the guides.
const where = vi.hoisted(() => ({ native: false }));
vi.mock('@/infrastructure/native/platform', async importOriginal => ({ ...(await importOriginal<typeof import('@/infrastructure/native/platform')>()), isNative: () => where.native }));

afterEach(() => { where.native = false; window.localStorage.clear(); window.history.replaceState(null, '', '/'); vi.mocked(getBackend).mockReturnValue(null); vi.restoreAllMocks(); vi.unstubAllEnvs(); });

const browsing = (agent: string) => vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue(agent);

const t = accountCopy.en;
const signedOut = () => vi.mocked(getBackend).mockReturnValue(fakeBackend());
const signedIn = () => vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession: vi.fn().mockResolvedValue({ userId: 'u1', email: 'a@example.com', firstName: 'Nour' }) }));
const signUpHeading = () => screen.findByRole('heading', { name: t.joinTitle });

describe('a first visit on the website', () => {
  it('opens the guides straight away, with no sign-up page before or after the account check', async () => {
    signedOut();
    render(<HomeScreen />);
    expect(screen.getByRole('heading', { name: copy.en.title })).toBeInTheDocument();
    await screen.findByRole('button', { name: /^account$/i });
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(screen.queryByRole('heading', { name: t.joinTitle })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: copy.en.title })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: copy.en.navLabel })).toBeInTheDocument();
  });

  it('keeps sign-in one tap away, on the person icon', async () => {
    const user = userEvent.setup();
    signedOut();
    render(<HomeScreen />);
    await user.click(await screen.findByRole('button', { name: /^account$/i }));
    expect(await signUpHeading()).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: t.skip }));
    expect(screen.getByRole('heading', { name: copy.en.title })).toBeInTheDocument();
  });
});

describe('the sign-up page in the store apps', () => {
  beforeEach(() => { where.native = true; });

  it('is what a new visitor sees first, on its own with no app bars around it', async () => {
    signedOut();
    render(<HomeScreen />);
    expect(await signUpHeading()).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.skip })).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: copy.en.navLabel })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: copy.en.title })).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: copy.en.language })).toBeInTheDocument();
  });

  it('lets them look around first, and does not come back on the next visit', async () => {
    const user = userEvent.setup();
    signedOut();
    const first = render(<HomeScreen />);
    await user.click(await screen.findByRole('button', { name: t.skip }));
    expect(screen.getByRole('heading', { name: copy.en.title })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: copy.en.navLabel })).toBeInTheDocument();
    first.unmount();
    render(<HomeScreen />);
    await screen.findByRole('button', { name: /^account$/i });
    expect(screen.queryByRole('heading', { name: t.joinTitle })).not.toBeInTheDocument();
  });

  it('is also where the person icon leads while signed out', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem('maaya.welcome.v1', 'seen');
    signedOut();
    render(<HomeScreen />);
    await user.click(screen.getByRole('button', { name: /^account$/i }));
    expect(await signUpHeading()).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: copy.en.navLabel })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: t.skip }));
    expect(screen.getByRole('heading', { name: copy.en.title })).toBeInTheDocument();
  });

  it('never shows to someone already signed in, who is greeted by name', async () => {
    signedIn();
    render(<HomeScreen />);
    expect(await screen.findByText(t.hello.replace('{name}', 'Nour'))).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: t.joinTitle })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: copy.en.title })).toBeInTheDocument();
  });

  it('does not exist where there are no accounts', () => {
    render(<HomeScreen />);
    expect(screen.queryByRole('heading', { name: t.joinTitle })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: copy.en.title })).toBeInTheDocument();
  });

  it('still says the account was deleted once it has become the sign-up page', async () => {
    const user = userEvent.setup();
    let drop: (session: null) => void = () => {};
    vi.mocked(getBackend).mockReturnValue(fakeBackend({
      getSession: vi.fn().mockResolvedValue({ userId: 'u1', email: 'a@example.com' }),
      onSessionChange: vi.fn(listener => { drop = listener; return () => {}; }),
      deleteAccount: vi.fn(async () => { drop(null); return { ok: true as const, value: undefined }; }),
    }));
    render(<HomeScreen />);
    await user.click(screen.getByRole('button', { name: /^account$/i }));
    await user.click(await screen.findByRole('button', { name: t.deleteStart }));
    await user.click(screen.getByRole('button', { name: t.deleteConfirm }));
    expect(await signUpHeading()).toBeInTheDocument();
    expect(within(document.getElementById('content')!).getByText(t.deleted)).toBeInTheDocument();
  });

  it('has its words in both languages', () => {
    for (const language of ['en', 'ar'] as const) {
      for (const key of ['joinTitle', 'skip', 'hello', 'providerRetry'] as const) expect(accountCopy[language][key]).toBeTruthy();
      expect(accountCopy[language].hello).toContain('{name}');
    }
  });
});

describe('a visitor inside Facebook or Instagram', () => {
  it('lands in the app, with no sign-up page in the way', async () => {
    browsing(INSTAGRAM);
    signedOut();
    render(<HomeScreen />);
    expect(await screen.findByRole('button', { name: /^account$/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: copy.en.title })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: t.joinTitle })).not.toBeInTheDocument();
  });

  it('is told to use their email when they ask to sign in', async () => {
    const user = userEvent.setup();
    browsing(INSTAGRAM);
    signedOut();
    render(<HomeScreen />);
    await user.click(await screen.findByRole('button', { name: /^account$/i }));
    expect(await screen.findByText(t.useEmail)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: t.google })).not.toBeInTheDocument();
  });

  it('is told to open a real browser when email sign-in is not set up', async () => {
    vi.stubEnv('NEXT_PUBLIC_SIGN_IN_METHODS', 'google');
    const user = userEvent.setup();
    browsing(INSTAGRAM);
    signedOut();
    render(<HomeScreen />);
    await user.click(await screen.findByRole('button', { name: /^account$/i }));
    expect(await screen.findByText(t.openInBrowser)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: t.google })).not.toBeInTheDocument();
  });

  it('changes nothing for a visitor in Chrome', async () => {
    where.native = true;
    browsing(CHROME_ANDROID);
    signedOut();
    render(<HomeScreen />);
    expect(await signUpHeading()).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.google })).toBeInTheDocument();
    expect(screen.queryByText(t.openInBrowser)).not.toBeInTheDocument();
  });
});

describe('counting the screens people open', () => {
  const counted = () => ((window as Window & { vaq?: unknown[][] }).vaq ?? []).filter(call => call[0] === 'pageview').map(call => (call[1] as { path: string }).path);
  beforeEach(() => { const page = window as Window & { va?: unknown; vaq?: unknown[] }; delete page.va; delete page.vaq; });

  it('counts the sign-up page, getting past it, and each screen after', async () => {
    where.native = true;
    const user = userEvent.setup();
    signedOut();
    render(<HomeScreen />);
    await user.click(await screen.findByRole('button', { name: t.skip }));
    await user.click(screen.getByRole('button', { name: /^account$/i }));
    await signUpHeading();
    expect(counted()).toEqual(['/screen/welcome', '/screen/home', '/screen/account']);
  });
});

describe('the first name from the account', () => {
  function Review() {
    const [draft, setDraft] = useState(emptyDraft);
    return <ShareFlow language="en" t={copy.en} draft={draft} onDraft={setDraft} stage="review" onStage={() => {}} backend={fakeBackend()} signedIn accountName="Nour" />;
  }

  it('is filled in when someone chooses to sign a story with it, and not before', async () => {
    const user = userEvent.setup();
    render(<Review />);
    expect(screen.queryByDisplayValue('Nour')).not.toBeInTheDocument();
    await user.click(screen.getByRole('radio', { name: shareCopy.en.firstName }));
    expect(screen.getByDisplayValue('Nour')).toBeInTheDocument();
  });
});
