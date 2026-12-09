import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { findGuide } from '@/lib/guides/guides';
import { GuideIndex, GuidePage } from './guide-page';

const visa = findGuide('egypt-e-visa')!;
const fresh = new Date('2026-12-09T10:00:00Z');
const overdue = new Date('2027-01-05T10:00:00Z');

describe('a guide page', () => {
  it('shows the steps with who they cover, what is not known, the date they were read, and that this is not the government', () => {
    const { container } = render(<GuidePage procedure={visa} now={fresh} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Egypt e-Visa application' })).toBeInTheDocument();
    expect(screen.getByText('I’m visiting Egypt and I’m not an Egyptian citizen')).toBeInTheDocument();
    expect(container.querySelectorAll('ol li')).toHaveLength(visa.steps.length);
    expect(screen.getByText('The fee amount')).toBeInTheDocument();
    expect(container).toHaveTextContent('1 December 2026');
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
    expect(container).toHaveTextContent('1 December 2026');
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
