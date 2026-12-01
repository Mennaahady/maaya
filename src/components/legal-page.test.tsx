import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { deleteAccount, LEGAL_DOCUMENTS, privacy, support } from '@/lib/legal/content';
import { LegalPage } from './legal-page';

const config = { operator: 'Test Operator', supportEmail: 'help@example.com' };

describe('LegalPage', () => {
  it('shows the draft notice in both languages while the texts are drafts', () => {
    render(<LegalPage doc={privacy} config={config} />);
    expect(screen.getByRole('note')).toHaveTextContent(/a lawyer is still reviewing this text/i);
    expect(screen.getByRole('note')).toHaveTextContent('مسودة');
  });

  it('shows the document in English left to right and in Arabic right to left on one page', () => {
    render(<LegalPage doc={privacy} config={config} />);
    const english = screen.getByRole('article', { name: 'Privacy policy' });
    const arabic = screen.getByRole('article', { name: 'سياسة الخصوصية' });
    expect(english).toHaveAttribute('lang', 'en');
    expect(english).toHaveAttribute('dir', 'ltr');
    expect(arabic).toHaveAttribute('lang', 'ar');
    expect(arabic).toHaveAttribute('dir', 'rtl');
    expect(within(english).getByText(/Test Operator runs Ma’aya/)).toBeInTheDocument();
    expect(within(arabic).getByText(/Test Operator/)).toBeInTheDocument();
  });

  it('shows every section as a heading, so a reader or reviewer can find what they need', () => {
    render(<LegalPage doc={privacy} config={config} />);
    for (const section of privacy.sections) expect(screen.getByRole('heading', { name: section.heading.en })).toBeInTheDocument();
  });

  it('links the four legal pages and marks the current one', () => {
    render(<LegalPage doc={support} config={config} />);
    const nav = screen.getByRole('navigation', { name: /legal pages/i });
    expect(within(nav).getAllByRole('link')).toHaveLength(LEGAL_DOCUMENTS.length);
    expect(within(nav).getByRole('link', { name: /^Support/ })).toHaveAttribute('aria-current', 'page');
    expect(within(nav).getByRole('link', { name: /^Privacy policy/ })).toHaveAttribute('href', '/privacy');
    expect(within(nav).getByRole('link', { name: /^Delete your Ma’aya account/ })).toHaveAttribute('href', '/delete-account');
  });

  it('says the support address is not set rather than inventing one', () => {
    render(<LegalPage doc={support} config={{ operator: 'x', supportEmail: null }} />);
    expect(screen.getAllByText(/support address \(not set yet\)/i).length).toBeGreaterThan(0);
    expect(document.body.textContent).not.toMatch(/\S+@\S+\.\S+/);
  });

  it('shows the real address once one is configured', () => {
    render(<LegalPage doc={support} config={config} />);
    expect(screen.getAllByText(/help@example\.com/).length).toBeGreaterThan(0);
  });

  it('gives the delete-account steps a store reviewer can follow', () => {
    render(<LegalPage doc={deleteAccount} config={config} />);
    const english = screen.getByRole('article', { name: 'Delete your Ma’aya account' });
    expect(within(english).getByText(/person icon at the top/)).toBeInTheDocument();
    expect(within(english).getByText(/your account is deleted straight away/i)).toBeInTheDocument();
    expect(within(english).getByText(/including stories already published/i)).toBeInTheDocument();
  });
});
