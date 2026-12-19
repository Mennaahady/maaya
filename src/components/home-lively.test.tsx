import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import HomeScreen from './home-screen';
import { copy } from './home-copy';
import { findProcedure } from '@/knowledge/procedures/catalog';

afterEach(() => { window.localStorage.clear(); window.history.replaceState(null, '', '/'); });

const ideas = () => screen.queryByRole('group', { name: copy.en.ideas });

describe('the moving road on the home screen', () => {
  it('can be stopped and started again', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    const road = screen.getByRole('button', { name: copy.en.pauseRoad });
    expect(road).toHaveAttribute('aria-pressed', 'false');
    await user.click(road);
    expect(road).toHaveAttribute('aria-pressed', 'true');
    await user.click(road);
    expect(road).toHaveAttribute('aria-pressed', 'false');
  });

  it('brings the headline in word by word and still reads as one line', () => {
    render(<HomeScreen />);
    const heading = screen.getByRole('heading', { level: 1, name: copy.en.title });
    expect(heading.querySelectorAll('.pop')).toHaveLength(copy.en.title.split(' ').length);
  });

  it('moves nothing for someone who asked for less motion', () => {
    const css = readFileSync('src/app/globals.css', 'utf8');
    const start = css.indexOf('/* The home road.');
    const end = css.indexOf('/* End of the home road. */');
    expect(start).toBeGreaterThan(-1);
    const block = css.slice(start, end);
    const [still, moving] = block.split('@media (prefers-reduced-motion: no-preference)');
    expect(still).not.toMatch(/animation:/);
    expect(moving).toMatch(/animation:/);
  });
});

describe('the ask tab', () => {
  it('says what it does and does not repeat the app name beside the logo', () => {
    render(<HomeScreen />);
    const bar = screen.getByRole('navigation', { name: copy.en.navLabel });
    expect(within(bar).getByRole('button', { name: new RegExp(`^${copy.en.navAsk}`) })).toHaveTextContent(copy.en.navAsk);
    expect(bar).not.toHaveTextContent(copy.en.assistant);
    expect(copy.ar.navAsk).toBeTruthy();
    expect(copy.ar.navAsk).not.toBe(copy.ar.assistant);
  });
});

describe('suggestions under the ask box', () => {
  it('offers some before anything is typed, none of them already listed below', () => {
    render(<HomeScreen />);
    const offered = within(ideas()!).getAllByRole('button').map(button => button.textContent);
    expect(offered.length).toBeGreaterThanOrEqual(2);
    for (const text of offered) expect(screen.getAllByRole('button', { name: text! })).toHaveLength(1);
  });

  it('follows what is typed and opens that answer in one tap', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.type(screen.getByLabelText(copy.en.ask), 'passport');
    const title = findProcedure('passport-new')!.title.en;
    await user.click(within(ideas()!).getByRole('button', { name: title }));
    expect(screen.getByRole('heading', { name: copy.en.resultTitle })).toBeInTheDocument();
    expect(screen.getAllByText(title).length).toBeGreaterThan(0);
  });

  it('offers nothing when nothing fits what was typed', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.type(screen.getByLabelText(copy.en.ask), 'zzzz qqqq');
    expect(ideas()).not.toBeInTheDocument();
  });

  it('has the words in both languages', () => {
    for (const language of ['en', 'ar'] as const) {
      expect(copy[language].ideas).toBeTruthy();
      expect(copy[language].pauseRoad).toBeTruthy();
    }
  });
});

describe('the ask card on the home screen', () => {
  it('has no dot or name of its own, and still says it is not an official source', () => {
    render(<HomeScreen />);
    const card = screen.getByLabelText(copy.en.ask).closest('form')!;
    expect(card.querySelector('.ai-dot')).toBeNull();
    expect(card.querySelector('b')).toBeNull();
    expect(card).toHaveTextContent(copy.en.aiTag);
  });
});
