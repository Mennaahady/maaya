import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { feedbackCopy } from '@/components/feedback-copy';
import EnglishPage, { metadata as englishMetadata } from './page.web';
import ArabicPage, { metadata as arabicMetadata } from '../ar/feedback/page.web';

describe('the feedback pages', () => {
  it('open the form straight away, in English and in Arabic, with a way back and to the other language', () => {
    for (const [lang, Page] of [['en', EnglishPage], ['ar', ArabicPage]] as const) {
      const { unmount } = render(<Page />);
      const t = feedbackCopy[lang];
      expect(screen.getByRole('heading', { level: 1, name: t.pageTitle })).toBeInTheDocument();
      expect(screen.getByLabelText(t.goal)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: t.back })).toHaveAttribute('href', '/');
      expect(screen.getByRole('link', { name: lang === 'en' ? 'العربية' : 'English' })).toHaveAttribute('href', lang === 'en' ? '/ar/feedback' : '/feedback');
      expect(document.querySelector('main')).toHaveAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
      // The page is only the form, so there is nothing to close it back to.
      expect(screen.queryByRole('button', { name: t.close })).not.toBeInTheDocument();
      unmount();
    }
  });

  it('are kept out of search results', () => {
    expect(englishMetadata.robots).toEqual({ index: false });
    expect(arabicMetadata.robots).toEqual({ index: false });
  });
});
