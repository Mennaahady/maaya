import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { findGuide } from '@/knowledge/guides/guides';
import { findProcedure } from '@/knowledge/procedures/catalog';
import { GuideIndex, GuidePage } from './guide-page';

// The locked-website tests below need the switch on. monetization.test.ts covers it off.
vi.mock('@/features/plus/monetization', () => ({ MONETIZATION: true }));

const visa = findGuide('egypt-e-visa')!;
const fresh = new Date('2026-12-09T10:00:00Z');
const overdue = new Date('2027-04-01T10:00:00Z');

describe('a guide page', () => {
  it('shows the steps with who they cover, what is not known, the date they were read, and that this is not the government', () => {
    const { container } = render(<GuidePage procedure={visa} now={fresh} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Egypt e-Visa application' })).toBeInTheDocument();
    expect(screen.getByText('I’m visiting Egypt and I’m not an Egyptian citizen')).toBeInTheDocument();
    expect(container.querySelectorAll('ol li')).toHaveLength(visa.steps.length);
    expect(screen.getByText('The fee amount')).toBeInTheDocument();
    expect(container).toHaveTextContent('17 December 2026');
    expect(container).toHaveTextContent('not a government service');
  });

  it('shows no fee it does not have', () => {
    render(<GuidePage procedure={visa} now={fresh} />);
    expect(screen.getByText(/not showing one/)).toBeInTheDocument();
  });

  it('shows an official fee, with its amount, when the sources state one', () => {
    const withFee = { ...visa, fees: [{ id: 'f', label: { en: 'Application fee', ar: 'رسوم' }, amountEgp: 100, sourceId: visa.sources[0].id }] };
    render(<GuidePage procedure={withFee} now={fresh} />);
    expect(screen.getByText(/Application fee/)).toBeInTheDocument();
    expect(screen.getByText(/100/)).toBeInTheDocument();
  });

  it('withholds the steps once a source is overdue, and says when it was last checked', () => {
    const { container } = render(<GuidePage procedure={visa} now={overdue} />);
    expect(container.querySelector('ol')).toBeNull();
    expect(container).toHaveTextContent('17 December 2026');
    expect(container).toHaveTextContent('overdue for review');
  });

  it('sends a reader to no other site and shows no address of a source', () => {
    const { container } = render(<GuidePage procedure={visa} now={fresh} />);
    expect([...container.querySelectorAll('a')].map(link => link.getAttribute('href')).filter(href => !href!.startsWith('/'))).toEqual([]);
    for (const source of visa.sources) expect(container.textContent).not.toContain(new URL(source.url).hostname);
  });

  it('has no style attributes, which the Content-Security-Policy forbids', () => {
    const { container } = render(<GuidePage procedure={visa} now={fresh} />);
    expect(container.innerHTML).not.toContain('style=');
  });
});

describe('the guide index', () => {
  it('links to every guide, and marks one whose steps are being rechecked', () => {
    const { rerender } = render(<GuideIndex now={fresh} />);
    const list = screen.getByRole('list');
    expect(within(list).getByRole('link', { name: /Egypt e-Visa application/ })).toHaveAttribute('href', '/guides/egypt-e-visa');
    expect(screen.queryByText(/being rechecked/)).toBeNull();
    rerender(<GuideIndex now={overdue} />);
    expect(screen.getAllByText(/being rechecked/).length).toBeGreaterThan(0);
  });
});

describe('a guide page on the locked website', () => {
  const residence = findGuide('residence-apply')!;
  const locked = () => vi.stubEnv('STEPS_NEED_PLUS', '1');
  afterEach(() => vi.unstubAllEnvs());

  it.each([
    ['en', `The other ${residence.steps.length - 1} steps come with Plus: EGP 60 a month.`, 'Get all steps in Ma’aya', 'Fees', 'What we could not confirm'],
    ['ar', 'باقي الخطوات', 'كل الخطوات في معايا', 'الرسوم', 'اللي ماقدرناش نتأكد منه'],
  ] as const)('shows the first step, the lock and the way in, with no fees or gaps (%s)', (lang, sentence, button, fees, unknown) => {
    locked();
    const { container } = render(<GuidePage procedure={residence} lang={lang} now={fresh} />);
    expect([...container.querySelectorAll('ol li')].map(item => item.textContent)).toEqual([residence.steps[0].text[lang]]);
    expect(container).toHaveTextContent(sentence);
    expect(screen.getByRole('link', { name: button })).toHaveAttribute('href', '/?scan=guide&open=residence-apply');
    expect(screen.queryByRole('heading', { name: fees })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: unknown })).not.toBeInTheDocument();
    expect(container).not.toHaveTextContent(lang === 'en' ? 'not showing one' : 'معندناش رسوم');
    for (const step of residence.steps.slice(1)) expect(container).not.toHaveTextContent(step.text[lang]);
  });

  it('does not promise fees for a service that has none', () => {
    locked();
    const { container } = render(<GuidePage procedure={visa} now={fresh} />);
    expect(container).toHaveTextContent(`The other ${visa.steps.length - 1} steps come with Plus: EGP 60 a month.`);
  });

  it('promises fees only where there are some', () => {
    locked();
    const metro = findProcedure('metro-tickets')!;
    const { container } = render(<GuidePage procedure={metro} now={fresh} />);
    expect(container).toHaveTextContent(`The other ${metro.steps.length - 1} steps and the fees come with Plus: EGP 60 a month.`);
  });

  it('leaves the emergency guides whole', () => {
    locked();
    const help = findGuide('help-numbers') ?? findProcedure('help-numbers')!;
    const { container } = render(<GuidePage procedure={help} now={fresh} />);
    expect(container.querySelectorAll('ol li')).toHaveLength(help.steps.length);
    expect(container).not.toHaveTextContent('come with Plus');
  });
});
