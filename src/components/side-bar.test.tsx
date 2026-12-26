import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HomeScreen from './home-screen';
import { copy } from './home-copy';

vi.mock('@/infrastructure/backend', () => ({ getBackend: vi.fn(() => null) }));

afterEach(() => { window.localStorage.clear(); window.history.replaceState(null, '', '/'); });

const app = () => screen.getByRole('main');

describe('the side bar on wide screens', () => {
  it('collapses to its icons and opens again', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    expect(app()).not.toHaveClass('rail-closed');

    await user.click(screen.getByRole('button', { name: copy.en.collapseBar }));
    expect(app()).toHaveClass('rail-closed');
    // Each place is still named for a screen reader, and for a mouse resting on its icon.
    expect(screen.getByRole('button', { name: copy.en.explore })).toHaveAttribute('title', copy.en.explore);

    await user.click(screen.getByRole('button', { name: copy.en.expandBar }));
    expect(app()).not.toHaveClass('rail-closed');
  });

  it('stays the way it was left', async () => {
    const user = userEvent.setup();
    const first = render(<HomeScreen />);
    await user.click(screen.getByRole('button', { name: copy.en.collapseBar }));
    first.unmount();

    render(<HomeScreen />);
    expect(await screen.findByRole('button', { name: copy.en.expandBar })).toHaveAttribute('aria-expanded', 'false');
    expect(app()).toHaveClass('rail-closed');
  });

  it('is a wide-screen control only, and narrows the bar', () => {
    const styles = readFileSync(resolve(process.cwd(), 'src/app/globals.css'), 'utf8').replace(/\r\n/g, '\n');
    expect(styles).toContain('.rail-toggle { display: none; }');
    expect(styles).toMatch(/\.app\.rail-closed \{ grid-template-columns: 96px minmax\(0, 1fr\); \}/);
    expect(styles).toMatch(/\.rail-closed \.tab-label[^{]*\{ display: none; \}/);
  });
});
