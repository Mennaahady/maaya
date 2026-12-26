import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { generateMetadata as englishMetadata } from '../../guides/[id]/page.web';
import IndexPage, { metadata as indexMetadata } from './page.web';
import GuideRoute, { generateMetadata } from './[id]/page.web';

afterEach(() => vi.unstubAllEnvs());

const params = (id: string) => ({ params: Promise.resolve({ id }) });

describe('the Arabic guide routes', () => {
  it('shows a guide in Arabic, right to left', async () => {
    render(await GuideRoute(params('egypt-e-visa')));
    const heading = screen.getByRole('heading', { level: 1, name: 'التقديم على التأشيرة الإلكترونية لمصر' });
    expect(heading.closest('article')).toHaveAttribute('lang', 'ar');
    expect(heading.closest('article')).toHaveAttribute('dir', 'rtl');
    expect(screen.getByRole('link', { name: 'English' })).toHaveAttribute('href', '/guides/egypt-e-visa');
  });

  it('leaves out the “for you if” heading when a guide asks nothing', async () => {
    render(await GuideRoute(params('residence-apply')));
    expect(screen.queryByRole('heading', { name: 'الخطوات دي ليك لو' })).not.toBeInTheDocument();
  });

  it('says not found for an id that is not a public guide', async () => {
    await expect(GuideRoute(params('ration-card-replacement'))).rejects.toThrow();
    await expect(generateMetadata(params('nope'))).resolves.toEqual({});
  });

  it('gives the page an Arabic title and ties it to its English twin, both ways', async () => {
    vi.stubEnv('SITE_URL', 'https://maaya.example');
    const arabic = await generateMetadata(params('egypt-e-visa'));
    const english = await englishMetadata(params('egypt-e-visa'));
    expect(String(arabic.title)).toContain('تأشيرة مصر الإلكترونية');
    expect(String(arabic.description)).toContain('مش جهة حكومية');
    expect(arabic.alternates?.canonical).toBe('https://maaya.example/ar/guides/egypt-e-visa');
    const languages = { en: 'https://maaya.example/guides/egypt-e-visa', ar: 'https://maaya.example/ar/guides/egypt-e-visa' };
    expect(arabic.alternates?.languages).toEqual(languages);
    expect(english.alternates?.languages).toEqual(languages);
  });

  it('lists the guides in Arabic, linking to the Arabic pages', () => {
    render(<IndexPage />);
    expect(screen.getByRole('link', { name: 'التقديم على التأشيرة الإلكترونية لمصر' })).toHaveAttribute('href', '/ar/guides/egypt-e-visa');
    expect(String(indexMetadata.title)).toContain('معايا');
  });
});
