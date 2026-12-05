import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HomeScreen from './home-screen';
import { copy } from './home-copy';
import { PARTNERS } from '@/lib/partners/partners';
import { privacy, terms } from '@/lib/legal/content';

vi.mock('@/lib/backend', () => ({ getBackend: vi.fn(() => null) }));
vi.mock('./places-map', () => ({ default: () => <div data-testid="map" /> }));

afterEach(() => { window.localStorage.clear(); });

const card = () => screen.queryByRole('complementary', { name: /ankhora/i });
const read = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf8');

describe('The partner listing', () => {
  it('is shown to visitors only', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    expect(card()).toBeNull();
    for (const label of [copy.en.audienceLabels.egyptian, copy.en.audienceLabels.expat]) {
      await user.click(screen.getByRole('radio', { name: label }));
      expect(card()).toBeNull();
    }
    await user.click(screen.getByRole('radio', { name: copy.en.audienceLabels.tourist }));
    expect(card()).toBeInTheDocument();
  });

  it('says it is a partner, who it is to us, and that we have not checked it', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getByRole('radio', { name: copy.en.audienceLabels.tourist }));
    const box = card()!;
    expect(within(box).getByText('Partner')).toHaveClass('paid-flag');
    expect(box).toHaveTextContent(/private tours/i);
    expect(box).toHaveTextContent(/Karim is a friend of ours/);
    expect(box).toHaveTextContent(/we have not checked/i);
    // Nothing the business has not shown us is claimed for it.
    expect(box).not.toHaveTextContent(/licen[sc]ed|verified|official|recommended|best/i);
  });

  it('offers a call and no way out to a website', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.click(screen.getByRole('radio', { name: copy.en.audienceLabels.tourist }));
    const links = within(card()!).getAllByRole('link');
    expect(links.map(link => link.getAttribute('href'))).toEqual(['tel:+201554461157']);
    expect(links[0]).toHaveTextContent('+20 15 54461157');
    expect(card()!).not.toHaveTextContent(/ankhoraegypt\.com|http/i);
  });

  it('reads in Arabic, with the number left to right', async () => {
    const user = userEvent.setup();
    render(<HomeScreen />);
    await user.selectOptions(screen.getByRole('combobox', { name: /language/i }), 'ar');
    await user.click(screen.getByRole('radio', { name: copy.ar.audienceLabels.tourist }));
    const box = card()!;
    expect(within(box).getByText('شريك')).toHaveClass('paid-flag');
    expect(box).toHaveTextContent('مافحصناش');
    expect(within(box).getByText('+20 15 54461157')).toHaveAttribute('dir', 'ltr');
  });

  it('no longer sits beside a line saying there are no partners', () => {
    expect(copy.en.findsHint).not.toMatch(/no partners/i);
    expect(copy.ar.findsHint).not.toContain('معندناش شركاء');
    expect(PARTNERS).toHaveLength(1);
  });

  it('is owned up to in the policies and the store notes', () => {
    const textOf = (doc: typeof privacy) => doc.sections.flatMap(section => [...(section.paragraphs ?? []), ...(section.items ?? [])]).map(text => text.en).join('\n');
    expect(textOf(privacy)).toMatch(/marked “Partner”/);
    expect(textOf(privacy)).toMatch(/no advertising networks or tracking tools/);
    expect(textOf(terms)).toMatch(/marked “Partner”[\s\S]*we have not checked/i);
    const listing = read('docs/STORE_LISTING.md');
    expect(listing).not.toContain('No adverts and no tracking');
    expect(listing).toMatch(/\| Contains ads \| Yes/);
  });
});
