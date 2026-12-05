import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GetTheApp } from './get-app';
import HomeScreen from './home-screen';
import { copy } from './home-copy';

vi.mock('@/lib/backend', () => ({ getBackend: vi.fn(() => null) }));
vi.mock('./places-map', () => ({ default: () => <div data-testid="map" /> }));

afterEach(() => { window.localStorage.clear(); window.history.replaceState(null, '', '/'); });

const footer = () => document.querySelector('.site-footer') as HTMLElement;

describe('Who makes Ma’aya', () => {
  it('says at the foot of every screen that it is a product of MJOAT', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    expect(footer()).toHaveTextContent('A product of MJOAT');
    for (const name of [copy.en.partners, copy.en.share, copy.en.journeys]) {
      await user.click(screen.getByRole('button', { name }));
      expect(footer()).toHaveTextContent('A product of MJOAT');
    }
  });

  it('gives that line a row of its own', () => {
    render(<HomeScreen />);
    expect(screen.getByText('A product of MJOAT')).toHaveClass('maker');
    expect(readFileSync(resolve(process.cwd(), 'src/app/globals.css'), 'utf8')).toContain('.site-footer .maker { flex-basis: 100%; }');
  });

  it('says it in Arabic too', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.selectOptions(screen.getByRole('combobox', { name: /language/i }), 'ar');
    expect(footer()).toHaveTextContent('منتج من MJOAT');
  });

  it('says it on the website’s page, in both languages', () => {
    render(<GetTheApp googlePlay={null} appStore={null} />);
    expect(screen.getByText('A product of MJOAT · منتج من MJOAT')).toBeInTheDocument();
  });
});
