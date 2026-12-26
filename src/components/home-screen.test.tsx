import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import HomeScreen from './home-screen';
import { getBackend } from '@/infrastructure/backend';
import { fakeBackend } from '@/test/fake-backend';
import { catalog } from '@/knowledge/procedures/catalog';
import { dropdown, optionLabels, pickOption } from '@/test/dropdown';
import { giveAiConsent } from '@/features/consent/ai-consent';
import { CATEGORIES } from '@/knowledge/procedures/categories';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));
const sale = vi.hoisted(() => ({ on: false }));
vi.mock('@/features/plus/monetization', () => ({ get MONETIZATION() { return sale.on; } }));

type User = ReturnType<typeof userEvent.setup>;

// Stories can be written only where there are accounts to send them with.
const withAccounts = () => vi.mocked(getBackend).mockReturnValue(fakeBackend());

async function openShare(user: User) {
  await user.click(screen.getAllByRole('button', { name: /share my experience/i })[0]);
}

async function fillStory(user: User, steps = 'I went with the documents on the list and was asked for one more copy.') {
  await user.type(screen.getByLabelText(/what were you trying to get done/i), 'Put the electricity in my name');
  await user.type(screen.getByLabelText(/which office or provider/i), 'Electricity company branch');
  await user.type(screen.getByLabelText(/which area/i), 'Maadi');
  fireEvent.change(screen.getByLabelText(/which month/i), { target: { value: '2020-01' } });
  await user.type(screen.getByRole('textbox', { name: /what happened when you tried it/i }), steps);
  await user.selectOptions(screen.getByLabelText(/how did it end/i), 'done');
}

// These are about the app itself, so the visitor has already passed the sign-up page (welcome.test.tsx).
beforeEach(() => window.localStorage.setItem('maaya.welcome.v1', 'seen'));
afterEach(() => { sale.on = false; vi.useRealTimers(); window.localStorage.clear(); vi.mocked(getBackend).mockReturnValue(null); });

async function openJourney(user: User) {
  await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
  await user.click(screen.getByRole('checkbox', { name: /egyptian citizen/i }));
  await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
  await user.click(screen.getByRole('button', { name: /my journeys \+/i }));
  await user.click(screen.getAllByRole('button', { name: /my journeys/i })[0]);
}

describe('Ma’aya core experience', () => {
  it('introduces the product and offers the four core actions', () => {
    render(<HomeScreen />);
    expect(screen.getByRole('heading', { name: /life in egypt, made simpler/i })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /main navigation/i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /get help/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /share my experience/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /explore experiences/i }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole('button', { name: /my journeys/i }).length).toBeGreaterThan(0);
  });

  it('keeps experiences empty on the explore view', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getAllByRole('button', { name: /explore experiences/i })[0]);
    expect(screen.getByText(/no community stories here yet/i)).toBeInTheDocument();
    expect(document.querySelector('.community-block')).not.toBeNull();
  });

  it('asks for the six core answers before a story can be reviewed', async () => {
    withAccounts();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openShare(user);
    await user.click(screen.getByRole('button', { name: /review my story/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/missing or need fixing/i);
    expect(screen.getByLabelText(/what were you trying to get done/i)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/what were you trying to get done/i)).toHaveFocus();
  });

  it('previews the story before it is sent', async () => {
    withAccounts();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openShare(user);
    await fillStory(user);
    await user.click(screen.getByRole('button', { name: /review my story/i }));
    expect(screen.getByRole('heading', { name: /check your story before it goes anywhere/i })).toBeInTheDocument();
    expect(screen.getByText(/one more copy/i)).toBeInTheDocument();
  });

  it('blocks submission while the story contains a phone number', async () => {
    withAccounts();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openShare(user);
    await fillStory(user, 'Call me on 01012345678 if you need more.');
    await user.click(screen.getByRole('button', { name: /review my story/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/fix these before you continue/i);
    expect(screen.getByRole('button', { name: /submit for moderation/i })).toBeDisabled();
    await user.click(screen.getByRole('button', { name: /back to my answers/i }));
    expect(screen.getByRole('textbox', { name: /what happened when you tried it/i })).toHaveValue('Call me on 01012345678 if you need more.');
  });

  it('lets an allegation through but tells the user a moderator will read it first', async () => {
    withAccounts();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openShare(user);
    await fillStory(user, 'They hinted that a bribe would speed things up.');
    await user.click(screen.getByRole('button', { name: /review my story/i }));
    expect(screen.getByText(/a moderator will read these first/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /submit for moderation/i })).toBeEnabled();
  });

  it('asks gently to take a rude word out of a story, without blocking it', async () => {
    withAccounts();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openShare(user);
    await fillStory(user, 'The man at the window was an idiot to me.');
    expect(screen.getByText(/please take rude words out/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /review my story/i }));
    expect(screen.getByRole('button', { name: /submit for moderation/i })).toBeEnabled();
  });

  it('lets a user add the sourced steps to the prototype journey checklist', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
    await user.click(screen.getByRole('checkbox', { name: /egyptian citizen/i }));
    await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
    await user.click(screen.getByRole('button', { name: /my journeys \+/i }));
    await user.click(screen.getAllByRole('button', { name: /my journeys/i })[0]);
    expect(screen.getByText(/sign in to egypt digital/i)).toBeInTheDocument();
    // No line about where progress is kept: the privacy policy says it.
    expect(screen.queryByText(/progress is saved on this device/i)).toBeNull();
  });

  it('does not assume the user is a citizen: unconfirmed means no steps', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
    expect(screen.getByRole('checkbox', { name: /egyptian citizen/i })).not.toBeChecked();
    await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
    expect(screen.queryByText(/sign in to egypt digital/i)).toBeNull();
    expect(screen.getByText(/not confirmed:/i)).toHaveTextContent(/egyptian citizen/i);
    expect(screen.getByText(/does not establish fees/i)).toBeInTheDocument();
  });

  it('keeps the information in the app: no link out and no source block, only the day it was checked', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
    await user.click(screen.getByRole('checkbox', { name: /egyptian citizen/i }));
    await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
    const panel = document.querySelector('section.source') as HTMLElement;
    expect(panel).toHaveTextContent(/sign in to egypt digital/i);
    expect(panel.querySelector('a')).toBeNull();
    expect(panel).toHaveTextContent(/checked 17 December 2026/i);
    expect(panel).not.toHaveTextContent(/ministry of communications|from the sources|open source|published/i);
  });

  it('abstains for something we have not checked, and invites a story instead', async () => {
    withAccounts();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
    await user.click(screen.getByRole('radio', { name: /something else/i }));
    await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
    expect(screen.getByText(/don.t have checked information on this yet/i)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /share my experience/i }).length).toBeGreaterThan(1);
  });

  it('routes a typed question: a match preselects the procedure, no match says so and picks something else', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<HomeScreen />);
    await user.type(screen.getByRole('textbox', { name: /what do you need help with/i }), 'I need a power of attorney');
    await user.click(screen.getByRole('button', { name: /find my next step/i }));
    expect(screen.getByRole('radio', { name: /remote general power of attorney/i })).toBeChecked();
    expect(screen.queryByText(/nothing we have checked matches/i)).toBeNull();
    unmount();
    // The screen is kept in the address, so a fresh visit starts at home again.
    window.history.replaceState(null, '', '/');

    render(<HomeScreen />);
    await user.type(screen.getByRole('textbox', { name: /what do you need help with/i }), 'How do I get a mortgage?');
    await user.click(screen.getByRole('button', { name: /find my next step/i }));
    expect(screen.getByRole('radio', { name: /something else/i })).toBeChecked();
    expect(screen.getByText(/nothing we have checked matches/i)).toBeInTheDocument();
  });

  it('opens the service at once when the question matches exactly one', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.type(screen.getByRole('textbox', { name: /what do you need help with/i }), 'ayez a3mel ta2meen se7y');
    await user.click(screen.getByRole('button', { name: /find my next step/i }));
    // The service itself, not the list of topics to pick from, and nothing is sent to the AI.
    expect(screen.queryByText(/what kind of paperwork/i)).toBeNull();
    expect(screen.getByRole('button', { name: /ask something else/i })).toBeInTheDocument();
    expect(screen.getByText(/register your family for universal health insurance/i)).toBeInTheDocument();
  });

  it('opens the service a scanned code points to, past the sign-up page', async () => {
    withAccounts();
    window.localStorage.removeItem('maaya.welcome.v1');
    window.history.replaceState(null, '', '/?scan=1&open=national-id-renew');
    render(<HomeScreen />);
    expect(await screen.findByRole('button', { name: /ask something else/i })).toBeInTheDocument();
    expect(screen.queryByText(/join ma.aya/i)).toBeNull();
    // The code is used once: a reload does not jump back to it.
    expect(window.location.search).toBe('');
    window.history.replaceState(null, '', '/');
  });

  it('keeps the topic list when the question fits several services', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.type(screen.getByRole('textbox', { name: /what do you need help with/i }), 'ta2meen');
    await user.click(screen.getByRole('button', { name: /find my next step/i }));
    expect(screen.getByText(/what kind of paperwork/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /ask something else/i })).toBeNull();
  });

  it('withholds the steps and says why once the source is overdue for review', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2027-04-01T10:00:00Z'));
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
    await user.click(screen.getByRole('checkbox', { name: /egyptian citizen/i }));
    await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
    expect(screen.getByText(/overdue for review/i)).toHaveTextContent(/17 December 2026/);
    expect(screen.queryByText(/sign in to egypt digital/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /my journeys \+/i })).toBeNull();
    expect(document.querySelector('section.source a')).toBeNull();
  });

  it('switches the visible experience to Arabic and RTL', () => {
    render(<HomeScreen />);
    fireEvent.change(screen.getByRole('combobox', { name: /language/i }), { target: { value: 'ar' } });
    expect(screen.getByRole('main')).toHaveAttribute('dir', 'rtl');
    expect(screen.getByRole('heading', { name: /حياتك في مصر، أبسط/i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /محتاج مساعدة/i }).length).toBeGreaterThan(0);
  });

  it('shows the share form in Arabic and keeps what was typed when the language changes', async () => {
    withAccounts();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openShare(user);
    await user.type(screen.getByLabelText(/what were you trying to get done/i), 'Electricity');
    fireEvent.change(screen.getByRole('combobox', { name: /language/i }), { target: { value: 'ar' } });
    expect(screen.getByLabelText(/كنت بتحاول تخلّص إيه/)).toHaveValue('Electricity');
    expect(screen.getByRole('button', { name: /راجع حكايتي/ })).toBeInTheDocument();
  });
  it('offers a two-tap check-in only on a step the user has marked done', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openJourney(user);
    expect(screen.queryByText(/how did this step go/i)).toBeNull();
    await user.click(screen.getByRole('checkbox', { name: /sign in to egypt digital/i }));
    expect(screen.getByRole('group', { name: /how did this step go/i })).toBeInTheDocument();
    const same = screen.getByRole('button', { name: /went as listed/i });
    expect(same).toHaveAttribute('aria-pressed', 'false');
    await user.click(same);
    expect(same).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(/saved on this device only/i)).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: /what was different/i })).toBeNull();
  });

  it('asks what was different and warns about a phone number in the note', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openJourney(user);
    await user.click(screen.getByRole('checkbox', { name: /sign in to egypt digital/i }));
    await user.click(screen.getByRole('button', { name: /different from the list/i }));
    await user.type(screen.getByRole('textbox', { name: /what was different/i }), 'Call me on 01012345678');
    expect(screen.getByText(/looks like a phone number/i)).toBeInTheDocument();
  });

  it('keeps a check-in when the step is unticked and ticked again', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openJourney(user);
    const step = screen.getByRole('checkbox', { name: /sign in to egypt digital/i });
    await user.click(step);
    await user.click(screen.getByRole('button', { name: /went as listed/i }));
    await user.click(step);
    expect(screen.queryByText(/how did this step go/i)).toBeNull();
    await user.click(step);
    expect(screen.getByRole('button', { name: /went as listed/i })).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows the check-in in Arabic', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openJourney(user);
    await user.click(screen.getByRole('checkbox', { name: /sign in to egypt digital/i }));
    fireEvent.change(screen.getByRole('combobox', { name: /language/i }), { target: { value: 'ar' } });
    expect(screen.getByRole('group', { name: /الخطوة دي مشيت إزاي/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /زي المكتوب/ })).toBeInTheDocument();
  });
  it('shows a Fees line for a supported procedure and says honestly when the source states none', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
    await user.click(screen.getByRole('checkbox', { name: /egyptian citizen/i }));
    await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
    expect(screen.getByRole('heading', { name: /^fees$/i })).toBeInTheDocument();
    expect(screen.getByText(/don.t have a confirmed fee/i)).toBeInTheDocument();
    // No cost reports yet: nothing is said about it, and a missing cost is never shown as a number.
    expect(screen.queryByText(/no cost reports yet/i)).toBeNull();
    expect(screen.queryByText(/EGP\s?\d/)).toBeNull();
  });

  it('rejects an invalid cost in the share form and shows a valid one in the preview', async () => {
    withAccounts();
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openShare(user);
    await fillStory(user);
    await user.type(screen.getByLabelText(/what did it cost in total/i), 'a lot');
    await user.click(screen.getByRole('button', { name: /review my story/i }));
    expect(screen.getByText(/enter a number above 0/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/what did it cost in total/i)).toHaveAttribute('aria-invalid', 'true');
    const cost = screen.getByLabelText(/what did it cost in total/i);
    await user.clear(cost);
    await user.type(cost, '1,250');
    await user.click(screen.getByRole('button', { name: /review my story/i }));
    expect(screen.getByRole('heading', { name: /check your story before it goes anywhere/i })).toBeInTheDocument();
    expect(screen.getByText(/EGP\s?1,250/)).toBeInTheDocument();
  });

  it('lets a check-in carry an optional cost and flags an invalid one', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openJourney(user);
    await user.click(screen.getByRole('checkbox', { name: /sign in to egypt digital/i }));
    expect(screen.queryByLabelText(/what did this step cost/i)).toBeNull();
    await user.click(screen.getByRole('button', { name: /went as listed/i }));
    const cost = screen.getByLabelText(/what did this step cost/i);
    await user.type(cost, 'free');
    expect(screen.getByText(/enter a number above 0/i)).toBeInTheDocument();
    await user.clear(cost);
    await user.type(cost, '200');
    expect(screen.queryByText(/enter a number above 0/i)).toBeNull();
    await user.click(screen.getByRole('button', { name: /different from the list/i }));
    expect(screen.getByLabelText(/what did this step cost/i)).toHaveValue('200');
  });
});

describe('Places entry', () => {
  it('opens the places view from Explore and goes back', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getByRole('button', { name: /explore experiences/i }));
    await user.click(screen.getByRole('button', { name: /open map/i }));
    expect(screen.getByRole('heading', { name: /find a place nearby/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /back to explore/i }));
    expect(await screen.findByRole('button', { name: /open map/i })).toBeInTheDocument();
  });
});

describe('Journey on this device', () => {
  it('survives a reload and can be cleared', async () => {
    const user = userEvent.setup();
    const first = render(<HomeScreen />);
    await openJourney(user);
    await user.click(screen.getAllByRole('checkbox')[0]);
    first.unmount();

    render(<HomeScreen />);
    await user.click(screen.getAllByRole('button', { name: /my journeys/i })[0]);
    expect(await screen.findByText('1 / 4')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /clear my journey/i }));
    expect(screen.queryByText('1 / 4')).not.toBeInTheDocument();
    expect(window.localStorage.getItem('maaya.journey.v1')).toBeNull();
  });

  it('ignores a damaged saved journey', async () => {
    window.localStorage.setItem('maaya.journey.v1', '{broken');
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getAllByRole('button', { name: /my journeys/i })[0]);
    expect(screen.queryByRole('button', { name: /clear my journey/i })).not.toBeInTheDocument();
  });
});

describe('Audience choice', () => {
  it('offers the three audiences, none chosen at first, and changes the starting points', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    expect(screen.getByRole('group', { name: /who is this for/i })).toBeInTheDocument();
    expect(screen.getAllByRole('radio', { name: /i live here|i am visiting/i })).toHaveLength(3);
    expect(screen.getByRole('radio', { name: /i am visiting/i })).not.toBeChecked();
    await user.click(screen.getByRole('button', { name: /show more/i }));
    expect(screen.getByRole('button', { name: /sort out my residency papers/i })).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: /i am visiting/i }));
    expect(screen.getByRole('heading', { name: /visiting\? start here/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /where can i get cash/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /residency papers/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: /i live here, egyptian/i }));
    expect(screen.queryByRole('button', { name: /residency papers/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /find a plumber/i })).toBeInTheDocument();
  });

  it('tells a tourist the only source does not cover them, and shows no steps', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getByRole('radio', { name: /i am visiting/i }));
    await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
    await user.click(screen.getByRole('checkbox', { name: /egyptian citizen/i }));
    await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
    expect(screen.getByText(/nothing sourced for tourists/i)).toBeInTheDocument();
    expect(screen.queryByText(/sign in to egypt digital/i)).not.toBeInTheDocument();
  });

  it('still shows the sourced steps to an Egyptian resident', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getByRole('radio', { name: /i live here, egyptian/i }));
    await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
    await user.click(screen.getByRole('checkbox', { name: /egyptian citizen/i }));
    await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
    expect(screen.getByText(/sign in to egypt digital/i)).toBeInTheDocument();
  });

  it('remembers the choice on this device and ignores a damaged one', async () => {
    const user = userEvent.setup();
    const first = render(<HomeScreen />);
    await user.click(screen.getByRole('radio', { name: /i live here, not egyptian/i }));
    expect(window.localStorage.getItem('maaya.audience.v1')).toBe('expat');
    first.unmount();
    render(<HomeScreen />);
    expect(await screen.findByRole('radio', { name: /i live here, not egyptian/i })).toBeChecked();
  });

  it('ignores a damaged saved choice', async () => {
    window.localStorage.setItem('maaya.audience.v1', 'nonsense');
    render(<HomeScreen />);
    for (const radio of screen.getAllByRole('radio', { name: /i live here|i am visiting/i })) expect(radio).not.toBeChecked();
  });

  it('opens places with the kinds that suit a tourist', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getByRole('radio', { name: /i am visiting/i }));
    await user.click(screen.getByRole('button', { name: /explore experiences/i }));
    await user.click(screen.getByRole('button', { name: /open map/i }));
    expect(dropdown(/what are you looking for/i)).toHaveTextContent('Everyday essentials');
    expect(screen.getByText('Banks and ATMs, Supermarkets and groceries, Kiosks and corner shops, Pharmacies, Hospitals')).toBeInTheDocument();
  });
});

describe('Egypt e-Visa for a visitor', () => {
  it('shows the checked steps in the app with no link out, and says there is no confirmed fee', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getByRole('radio', { name: /i am visiting/i }));
    await user.click(screen.getByRole('button', { name: /get an e-visa for egypt/i }));
    await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
    await user.click(screen.getByRole('radio', { name: /egypt e-visa application/i }));
    await user.click(screen.getByRole('checkbox', { name: /visiting egypt and i.m not an egyptian citizen/i }));
    await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
    expect(screen.getByText(/sign up on the egypt e-visa portal/i)).toBeInTheDocument();
    const panel = document.querySelector('section.source') as HTMLElement;
    expect(panel.querySelector('a')).toBeNull();
    expect(panel).toHaveTextContent(/don.t have a confirmed fee/i);
  });

  it('tells an Egyptian resident the e-Visa source does not cover them', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getByRole('radio', { name: /i live here, egyptian/i }));
    await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
    await pickOption(user, /pick a topic/i, 'Visas and residence');
    await user.click(screen.getByRole('radio', { name: /egypt e-visa application/i }));
    await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
    expect(screen.getByText(/covers egyptian citizens only/i)).toBeInTheDocument();
    expect(screen.queryByText(/sign up on the egypt e-visa portal/i)).not.toBeInTheDocument();
  });
});

describe('Topics', () => {
  const procedureRadios = () => screen.getAllByRole('radio').filter(radio => (radio as HTMLInputElement).name === 'procedure');
  const openHelp = async (user: User) => { await user.click(screen.getAllByRole('button', { name: /get help/i })[0]); };

  it('groups the services under topics, and shows only the chosen topic’s services plus something else', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openHelp(user);
    const topics = await optionLabels(user, /pick a topic/i);
    expect(topics.length).toBeGreaterThan(4);
    expect(topics).toEqual(expect.arrayContaining(['ID and civil records', 'Ration card and insurance', 'Cars and driving', 'Customs and baggage']));
    const first = catalog[0].category;
    expect(procedureRadios()).toHaveLength(catalog.filter(procedure => procedure.category === first).length + 1);

    await pickOption(user, /pick a topic/i, 'Cars and driving');
    expect(dropdown(/pick a topic/i)).toHaveTextContent('Cars and driving');
    expect(screen.getByRole('radio', { name: /renew a vehicle licence/i })).toBeInTheDocument();
    expect(screen.queryByRole('radio', { name: /replace a lost national id card/i })).not.toBeInTheDocument();
    expect(procedureRadios()).toHaveLength(catalog.filter(procedure => procedure.category === 'driving').length + 1);
  });

  it('lists every service under exactly one topic', () => {
    for (const procedure of catalog) expect(CATEGORIES.map(topic => topic.id)).toContain(procedure.category);
    for (const topic of CATEGORIES) expect(catalog.some(procedure => procedure.category === topic.id)).toBe(true);
  });

  it('selects the first service of a topic when the topic is chosen, with no answers carried over', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openHelp(user);
    await pickOption(user, /pick a topic/i, 'Ration card and insurance');
    await user.click(screen.getByRole('radio', { name: /replace a lost or damaged ration card/i }));
    await user.click(screen.getByRole('checkbox', { name: /ration card holder/i }));
    await user.click(screen.getByRole('radio', { name: /move a ration card to another governorate/i }));
    expect(screen.getByRole('checkbox', { name: /ration card holder/i })).not.toBeChecked();
  });

  it('follows what the person typed to the matching service and its topic', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.type(screen.getByLabelText(/what do you need help with/i), 'I lost my national ID');
    await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
    expect(screen.getByRole('radio', { name: /replace a lost national id card/i })).toBeChecked();
    expect(dropdown(/pick a topic/i)).toHaveTextContent('ID and civil records');
  });

  it('puts the topics that have something for this person first, and names topics in Arabic', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getByRole('radio', { name: /i am visiting/i }));
    await openHelp(user);
    const names = await optionLabels(user, /pick a topic/i);
    expect(names.indexOf('Visas and residence')).toBeLessThan(names.indexOf('Military service'));
    expect(names.indexOf('Customs and baggage')).toBeLessThan(names.indexOf('Military service'));
    fireEvent.change(screen.getByRole('combobox', { name: /language/i }), { target: { value: 'ar' } });
    expect(await optionLabels(user, /اختار الموضوع/)).toContain('السيارات والقيادة');
  });
});

describe('Asking a question at the top', () => {
  it('answers it straight away, above the topic list, and opens the service it found', async () => {
    giveAiConsent(window.localStorage);
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => ({ kind: 'not-covered' }) });
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.type(screen.getByLabelText(/what do you need help with/i), 'I lost my national ID');
    await user.click(screen.getByRole('button', { name: /find my next step/i }));
    // The help screen also reads the partner list; only the question goes to the AI, once.
    const asked = () => fetchMock.mock.calls.filter(call => String(call[0]).includes('/api/agent'));
    await vi.waitFor(() => expect(asked()).toHaveLength(1));
    expect(JSON.parse(asked()[0][1].body)).toMatchObject({ question: 'I lost my national ID', language: 'en' });
    const asking = screen.getByText('Ask Ma’aya');
    const topics = dropdown(/pick a topic/i);
    expect(asking.compareDocumentPosition(topics) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole('radio', { name: /replace a lost national id card/i })).toBeChecked();
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });
});

describe('An answer with steps is the answer', () => {
  it('leaves out the topic list under an answer with steps, and brings it back to open a service', async () => {
    giveAiConsent(window.localStorage);
    const id = catalog.find(p => p.id === 'notary-appointment')!.id;
    const body = { kind: 'sources-only', reason: 'free-limit', citations: [], passages: [{ id: 'p', procedureId: id, sourceId: 's', kind: 'step', text: { en: 'Opening hours: notary offices work Saturday to Thursday.', ar: 'المواعيد: مكاتب الشهر العقاري بتشتغل من السبت للخميس.' }, audiences: ['egyptian'] }] };
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => body }));
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.type(screen.getByLabelText(/what do you need help with/i), 'مواعيد الشهر العقاري ايه؟');
    await user.click(screen.getByRole('button', { name: /find my next step/i }));
    expect(await screen.findByText('المواعيد: مكاتب الشهر العقاري بتشتغل من السبت للخميس.')).toBeInTheDocument();
    expect(screen.queryByText('What kind of paperwork?')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: name => name.includes(catalog.find(p => p.id === id)!.title.ar) }));
    expect(await screen.findByText('What kind of paperwork?')).toBeInTheDocument();
    vi.unstubAllGlobals();
    window.localStorage.clear();
  });
});

describe('Accounts', () => {
  it('shows no account button while the backend is off', () => {
    vi.mocked(getBackend).mockReturnValue(null);
    render(<HomeScreen />);
    expect(screen.queryByRole('button', { name: /^account$/i })).not.toBeInTheDocument();
  });

  it('opens the account view from the header when the backend is on, and goes back', async () => {
    vi.mocked(getBackend).mockReturnValue(fakeBackend());
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getByRole('button', { name: /^account$/i }));
    expect(screen.getByRole('heading', { name: /join ma’aya/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /continue as guest/i }));
    expect(screen.getByRole('heading', { name: /life in egypt, made simpler/i })).toBeInTheDocument();
  });

  it('shows no extra-answers chip while nothing is sold, and shows it again with the switch on', async () => {
    const getSession = vi.fn().mockResolvedValue({ userId: 'u1', email: 'a@example.com' });
    const aiCredits = vi.fn().mockResolvedValue({ ok: true, value: 3 });
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession, aiCredits }));
    const off = render(<HomeScreen />);
    await vi.waitFor(() => expect(getSession).toHaveBeenCalled());
    await new Promise(resolve => setTimeout(resolve, 20));
    expect(document.querySelector('.credits-chip')).toBeNull();
    expect(aiCredits).not.toHaveBeenCalled();
    off.unmount();

    sale.on = true;
    render(<HomeScreen />);
    await vi.waitFor(() => expect(document.querySelector('.credits-chip')).not.toBeNull());
  });

  it('saves the audience to the account when signed in, and adopts the saved one on a new device', async () => {
    const saveAudience = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession: vi.fn().mockResolvedValue({ userId: 'u1', email: 'a@example.com' }), saveAudience }));
    const user = userEvent.setup();
    const first = render(<HomeScreen />);
    await user.click(screen.getByRole('radio', { name: /i am visiting/i }));
    await vi.waitFor(() => expect(saveAudience).toHaveBeenCalledWith('tourist'));
    first.unmount();

    window.localStorage.clear();
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession: vi.fn().mockResolvedValue({ userId: 'u1', email: 'a@example.com' }), loadAudience: vi.fn().mockResolvedValue({ ok: true, value: 'expat' }) }));
    render(<HomeScreen />);
    await vi.waitFor(() => expect(screen.getByRole('radio', { name: /i live here, not egyptian/i })).toBeChecked());
  });

  it('clears the journey and audience from this device when the account is deleted', async () => {
    const deleteAccount = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession: vi.fn().mockResolvedValue({ userId: 'u1', email: 'a@example.com' }), deleteAccount }));
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getByRole('radio', { name: /i am visiting/i }));
    await user.click(screen.getByRole('button', { name: /^account$/i }));
    await user.click(await screen.findByRole('button', { name: /delete my account…/i }));
    await user.click(screen.getByRole('button', { name: /yes, delete everything/i }));
    await vi.waitFor(() => expect(deleteAccount).toHaveBeenCalled());
    await vi.waitFor(() => expect(window.localStorage.getItem('maaya.audience.v1')).toBeNull());
  });
});

describe('Sharing a story with a backend', () => {
  async function toReview(user: ReturnType<typeof userEvent.setup>) {
    await openShare(user);
    await fillStory(user);
    await user.click(screen.getByRole('button', { name: /review my story/i }));
    await user.click(screen.getByRole('checkbox'));
  }

  it('sends the story and says a person checks it first', async () => {
    const submitStory = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession: vi.fn().mockResolvedValue({ userId: 'u1', email: 'a@example.com' }), submitStory }));
    const user = userEvent.setup();
    render(<HomeScreen />);
    await toReview(user);
    await vi.waitFor(() => expect(screen.getByRole('button', { name: /submit for moderation/i })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: /submit for moderation/i }));
    expect(submitStory).toHaveBeenCalledOnce();
    expect(submitStory.mock.calls[0][0]).toMatchObject({ goal: 'Put the electricity in my name', area: 'Maadi' });
    expect(await screen.findByText(/a person checks every story before anyone else can see it/i)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /sent for review/i })).toBeInTheDocument();
  });

  it('files the story under the procedure the person picked, and under none by default', async () => {
    const submitStory = vi.fn().mockResolvedValue({ ok: true, value: undefined });
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession: vi.fn().mockResolvedValue({ userId: 'u1', email: 'a@example.com' }), submitStory }));
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openShare(user);
    await user.selectOptions(screen.getByLabelText(/is this about one of these/i), 'egypt-e-visa');
    await fillStory(user);
    await user.click(screen.getByRole('button', { name: /review my story/i }));
    await user.click(screen.getByRole('checkbox'));
    await vi.waitFor(() => expect(screen.getByRole('button', { name: /submit for moderation/i })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: /submit for moderation/i }));
    expect(submitStory).toHaveBeenCalledWith(expect.objectContaining({ goal: 'Put the electricity in my name' }), 'egypt-e-visa');
  });

  it('asks a visitor to sign in and keeps the draft', async () => {
    const submitStory = vi.fn();
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ submitStory }));
    const user = userEvent.setup();
    render(<HomeScreen />);
    await toReview(user);
    await user.click(screen.getByRole('button', { name: /submit for moderation/i }));
    expect(await screen.findByText(/sign in to send your story/i)).toBeInTheDocument();
    expect(submitStory).not.toHaveBeenCalled();
    expect(screen.getByText(/one more copy/i)).toBeInTheDocument();
  });

  it('says nothing was saved when the send fails, and stays on the review', async () => {
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession: vi.fn().mockResolvedValue({ userId: 'u1', email: 'a@example.com' }), submitStory: vi.fn().mockResolvedValue({ ok: false, reason: 'failed' }) }));
    const user = userEvent.setup();
    render(<HomeScreen />);
    await toReview(user);
    await vi.waitFor(() => expect(screen.getByRole('button', { name: /submit for moderation/i })).toBeEnabled());
    await user.click(screen.getByRole('button', { name: /submit for moderation/i }));
    expect(await screen.findByText(/nothing was saved/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /submit for moderation/i })).toBeInTheDocument();
  });
});

describe('Legal links and the AI agreement', () => {
  it('links the privacy policy, terms, support and delete-account page from the footer', () => {
    render(<HomeScreen />);
    const footer = document.querySelector('.site-footer') as HTMLElement;
    expect(footer.querySelector('a[href="/privacy"]')).not.toBeNull();
    expect(footer.querySelector('a[href="/terms"]')).not.toBeNull();
    expect(footer.querySelector('a[href="/support"]')).not.toBeNull();
    expect(footer.querySelector('a[href="/delete-account"]')).not.toBeNull();
  });

  it('forgets the AI agreement on this device when the account is deleted', async () => {
    window.localStorage.setItem('maaya.ai-consent.v1', JSON.stringify({ version: 1, at: '2026-12-01T10:00:00Z' }));
    vi.mocked(getBackend).mockReturnValue(fakeBackend({ getSession: vi.fn().mockResolvedValue({ userId: 'u1', email: 'a@example.com' }), deleteAccount: vi.fn().mockResolvedValue({ ok: true, value: undefined }) }));
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getByRole('button', { name: /^account$/i }));
    await user.click(await screen.findByRole('button', { name: /delete my account…/i }));
    await user.click(screen.getByRole('button', { name: /yes, delete everything/i }));
    await vi.waitFor(() => expect(window.localStorage.getItem('maaya.ai-consent.v1')).toBeNull());
  });
});
