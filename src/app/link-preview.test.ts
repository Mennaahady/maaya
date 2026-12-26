import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { guideIndexMetadata } from '@/knowledge/guides/metadata';
import { TAGLINE } from '@/shared/site';

const layout = readFileSync(resolve(process.cwd(), 'src/app/layout.tsx'), 'utf8');
/** Words that made the old sentence cover only visas and residency. */
const TOO_NARROW = /foreigner|residen|visa|new to cairo|الإقامة|التأشيرة|الأجانب/i;

describe('the sentence that shows next to a shared Ma’aya link', () => {
  it('is Egypt made simple, in both languages', () => {
    expect(TAGLINE).toEqual({ en: 'Egypt made simple', ar: 'مصر أبسط' });
  });

  it('is the home page title and description, and says nothing narrower', () => {
    expect(layout).toContain('TAGLINE.en');
    expect(layout).not.toMatch(TOO_NARROW);
  });

  it.each(['en', 'ar'] as const)('is the guides page title and description in %s, and says nothing narrower', lang => {
    const meta = guideIndexMetadata(lang);
    const title = String(meta.title);
    expect(title).toContain(TAGLINE[lang]);
    expect(String(meta.description)).toContain(TAGLINE[lang]);
    expect(title).not.toMatch(TOO_NARROW);
    expect(String(meta.description)).not.toMatch(TOO_NARROW);
  });
});
