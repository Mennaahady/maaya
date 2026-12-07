import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import HomeScreen from './home-screen';
import { copy } from './home-copy';

const starts = () => screen.getByRole('region', { name: copy.en.startsTitle });

describe('a home screen with only what is needed to start', () => {
  beforeEach(() => { window.localStorage.clear(); window.history.replaceState(null, '', '/'); });

  it('holds the ask box, who it is for and the starting points, and nothing else', () => {
    render(<HomeScreen />);

    expect(screen.getByLabelText(copy.en.ask)).toBeInTheDocument();
    expect(screen.getByRole('group', { name: copy.en.audienceTitle })).toBeInTheDocument();
    expect(starts()).toBeInTheDocument();
    for (const title of [copy.en.finds, copy.en.placesEntry, copy.en.roadTitle, copy.en.whatPeopleSay]) {
      expect(screen.queryByRole('heading', { name: title }), title).not.toBeInTheDocument();
    }
  });

  it('shows four starting points, and the rest when asked', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    const all = copy.en.starts.expat;
    const rows = () => within(starts()).getAllByRole('listitem').map(item => item.textContent);

    expect(rows()).toEqual(all.slice(0, 4));
    await user.click(within(starts()).getByRole('button', { name: copy.en.moreStarts }));
    expect(rows()).toEqual(all);
    await user.click(within(starts()).getByRole('button', { name: copy.en.fewerStarts }));
    expect(rows()).toEqual(all.slice(0, 4));
  });

  it('says nothing about a demo where the road is still shown', () => {
    expect(copy.en.roadEmpty).not.toMatch(/demo/i);
    expect(copy.ar.roadEmpty).not.toContain('تجريب');
  });

  it('keeps places near you on the Explore screen', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getByRole('button', { name: copy.en.explore }));

    expect(screen.getByRole('button', { name: copy.en.placesEntry })).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: copy.en.finds })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: copy.en.whatPeopleSay })).toBeInTheDocument();
  });
});
