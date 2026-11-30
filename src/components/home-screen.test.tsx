import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import userEvent from '@testing-library/user-event';
import HomeScreen from './home-screen';

type User = ReturnType<typeof userEvent.setup>;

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

afterEach(() => { vi.useRealTimers(); });

async function openJourney(user: User) {
  await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
  await user.click(screen.getByRole('checkbox', { name: /egyptian citizen/i }));
  await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
  await user.click(screen.getByRole('button', { name: /my journeys \+/i }));
  await user.click(screen.getAllByRole('button', { name: /my journeys/i })[0]);
}

describe('Meshwarmate core experience', () => {
  it('introduces the product and offers the four core actions', () => {
    render(<HomeScreen />);
    expect(screen.getByRole('heading', { name: /what do you need to get done today/i })).toBeInTheDocument();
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
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openShare(user);
    await user.click(screen.getByRole('button', { name: /review my story/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/missing or need fixing/i);
    expect(screen.getByLabelText(/what were you trying to get done/i)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/what were you trying to get done/i)).toHaveFocus();
  });

  it('previews the story, then marks submission as a non-published prototype', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openShare(user);
    await fillStory(user);
    await user.click(screen.getByRole('button', { name: /review my story/i }));
    expect(screen.getByRole('heading', { name: /check your story before it goes anywhere/i })).toBeInTheDocument();
    expect(screen.getByText(/one more copy/i)).toBeInTheDocument();
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /submit for moderation/i }));
    expect(screen.getByRole('status')).toHaveTextContent(/not sent or published/i);
  });

  it('blocks submission while the story contains a phone number', async () => {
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
    const user = userEvent.setup();
    render(<HomeScreen />);
    await openShare(user);
    await fillStory(user, 'They hinted that a bribe would speed things up.');
    await user.click(screen.getByRole('button', { name: /review my story/i }));
    expect(screen.getByText(/a moderator will read these first/i)).toBeInTheDocument();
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
    expect(screen.getByText(/progress stays in this page/i)).toBeInTheDocument();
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

  it('abstains for something we have no checked source for, and invites a story instead', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
    await user.click(screen.getByRole('radio', { name: /something else/i }));
    await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
    expect(screen.getByText(/don.t have a checked source for this yet/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /open source/i })).toBeNull();
    expect(screen.getAllByRole('button', { name: /share my experience/i }).length).toBeGreaterThan(1);
  });

  it('routes a typed question: a match preselects the procedure, no match says so and picks something else', async () => {
    const user = userEvent.setup();
    const { unmount } = render(<HomeScreen />);
    await user.type(screen.getByRole('textbox', { name: /start with what.s on your mind/i }), 'I need a power of attorney');
    await user.click(screen.getByRole('button', { name: /find my next step/i }));
    expect(screen.getByRole('radio', { name: /remote general power of attorney/i })).toBeChecked();
    expect(screen.queryByText(/nothing we have checked matches/i)).toBeNull();
    unmount();

    render(<HomeScreen />);
    await user.click(screen.getByRole('button', { name: /get electricity and water in my name/i }));
    await user.click(screen.getByRole('button', { name: /find my next step/i }));
    expect(screen.getByRole('radio', { name: /something else/i })).toBeChecked();
    expect(screen.getByText(/nothing we have checked matches/i)).toBeInTheDocument();
  });

  it('withholds the steps and says why once the source is overdue for review', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2027-01-05T10:00:00Z'));
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getAllByRole('button', { name: /get help/i })[0]);
    await user.click(screen.getByRole('checkbox', { name: /egyptian citizen/i }));
    await user.click(screen.getByRole('button', { name: /show me what.s known/i }));
    expect(screen.getByText(/overdue for review/i)).toHaveTextContent(/22 November 2026/);
    expect(screen.queryByText(/sign in to egypt digital/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /my journeys \+/i })).toBeNull();
    expect(screen.getByRole('link', { name: /open source/i })).toBeInTheDocument();
  });

  it('switches the visible experience to Arabic and RTL', () => {
    render(<HomeScreen />);
    fireEvent.change(screen.getByRole('combobox', { name: /language/i }), { target: { value: 'ar' } });
    expect(screen.getByRole('main')).toHaveAttribute('dir', 'rtl');
    expect(screen.getByRole('heading', { name: /محتاج تخلّص إيه/i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /محتاج مساعدة/i }).length).toBeGreaterThan(0);
  });

  it('shows the share form in Arabic and keeps what was typed when the language changes', async () => {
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
    expect(screen.getByText(/saved in this page only/i)).toBeInTheDocument();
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
});
