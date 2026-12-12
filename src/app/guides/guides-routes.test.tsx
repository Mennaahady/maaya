import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import IndexPage, { metadata as indexMetadata } from './page.web';
import GuideRoute, { generateMetadata } from './[id]/page.web';

afterEach(() => vi.unstubAllEnvs());

describe('the guide routes', () => {
  it('shows a guide for its id', async () => {
    render(await GuideRoute({ params: Promise.resolve({ id: 'egypt-e-visa' }) }));
    expect(screen.getByRole('heading', { level: 1, name: 'Egypt e-Visa application' })).toBeInTheDocument();
  });

  it('says not found for an id that is not a guide for visitors or residents', async () => {
    await expect(GuideRoute({ params: Promise.resolve({ id: 'ration-card-replacement' }) })).rejects.toThrow();
    await expect(generateMetadata({ params: Promise.resolve({ id: 'nope' }) })).resolves.toEqual({});
  });

  it('gives each guide a title, a plain description that makes no claim of its own, and its own address as canonical', async () => {
    vi.stubEnv('SITE_URL', 'https://maaya.example');
    const metadata = await generateMetadata({ params: Promise.resolve({ id: 'egypt-e-visa' }) });
    expect(metadata.title).toBe('Egypt e-Visa: how to apply online · Ma’aya');
    expect(String(metadata.description)).toContain('not a government service');
    expect(String(metadata.description)).not.toMatch(/verified/i);
    expect(metadata.alternates?.canonical).toBe('https://maaya.example/guides/egypt-e-visa');
  });

  it('shows the index', () => {
    render(<IndexPage />);
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
    expect(String(indexMetadata.title)).toContain('Ma’aya');
  });
});
