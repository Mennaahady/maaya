import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GetTheApp } from './get-app';
import HomeScreen from './home-screen';
import { copy } from './home-copy';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));
vi.mock('./places-map', () => ({ default: () => <div data-testid="map" /> }));

afterEach(() => { window.localStorage.clear(); window.history.replaceState(null, '', '/'); });

const footer = () => document.querySelector('.site-footer') as HTMLElement;

describe('Who makes Ma’aya', () => {
  it('says at the foot of every screen that it is a product of MJOAT', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    expect(footer()).toHaveTextContent('A product of MJOAT');
    for (const name of [copy.en.explore, copy.en.share, copy.en.journeys]) {
      await user.click(screen.getByRole('button', { name }));
      expect(footer()).toHaveTextContent('A product of MJOAT');
    }
  });

  it('gives that line a row of its own', () => {
    render(<HomeScreen />);
    expect(footer().querySelector('.maker')).toHaveTextContent('A product of MJOAT');
    expect(readFileSync(resolve(process.cwd(), 'src/app/globals.css'), 'utf8')).toContain('.site-footer .maker { flex-basis: 100%; }');
  });

  // The user asked for MJOAT to be pressable (9 December 2026). Only the name is the link, and it opens MJOAT’s own site.
  it('opens MJOAT’s own website from its name, outside the app, and nothing else on that line is a link', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    const link = within(footer().querySelector('.maker') as HTMLElement).getByRole('link', { name: 'MJOAT' });
    expect(link).toHaveAttribute('href', 'https://mjoatstudio.com');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noreferrer');
    expect(within(footer().querySelector('.maker') as HTMLElement).getAllByRole('link')).toHaveLength(1);
    await user.selectOptions(screen.getByRole('combobox', { name: /language/i }), 'ar');
    const arabic = within(footer().querySelector('.maker') as HTMLElement).getByRole('link', { name: 'MJOAT' });
    expect(arabic).toHaveAttribute('href', 'https://mjoatstudio.com');
    expect(footer().querySelector('.maker')).toHaveTextContent('منتج من MJOAT');
  });

  it('says it in Arabic too', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.selectOptions(screen.getByRole('combobox', { name: /language/i }), 'ar');
    expect(footer()).toHaveTextContent('منتج من MJOAT');
  });

  it('says it on the website’s page, in both languages, with the name opening MJOAT’s site each time', () => {
    const { container } = render(<GetTheApp googlePlay={null} appStore={null} />);
    const line = container.querySelector('.maker') as HTMLElement;
    expect(line).toHaveTextContent('A product of MJOAT · منتج من MJOAT');
    const links = within(line).getAllByRole('link', { name: 'MJOAT' });
    expect(links).toHaveLength(2);
    for (const link of links) expect(link).toHaveAttribute('href', 'https://mjoatstudio.com');
  });
});
