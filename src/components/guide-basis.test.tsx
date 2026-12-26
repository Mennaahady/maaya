import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { findProcedure } from '@/knowledge/procedures/catalog';
import { GuidePage } from './guide-page';

const now = new Date('2026-12-20T10:00:00Z');
const get = (id: string) => {
  const found = findProcedure(id);
  if (!found) throw new Error(`missing ${id}`);
  return found;
};

describe('a guide that rests on news reports', () => {
  it('shows what it rests on above the steps, outside the numbered list', () => {
    const guide = get('gas-new-connection');
    const { container } = render(<GuidePage procedure={guide} now={now} />);
    expect(container).toHaveTextContent('This guide follows an April 2025 news report');
    expect(container.querySelectorAll('ol li')).toHaveLength(guide.steps.length);
    expect(container.querySelector('ol')).not.toHaveTextContent('news report');
  });

  it('says the same in Arabic', () => {
    const { container } = render(<GuidePage procedure={get('gas-new-connection')} lang="ar" now={now} />);
    expect(container).toHaveTextContent('الدليل ده مبني على تقرير صحفي من أبريل 2025');
  });

  it('shows nothing of the kind on a guide with an official source', () => {
    const { container } = render(<GuidePage procedure={get('egypt-e-visa')} now={now} />);
    expect(container).not.toHaveTextContent('This guide follows');
  });
});
