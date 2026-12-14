// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { copy } from '@/components/home-copy';
import { catalog } from './catalog';
import { matchProcedures } from './evaluate';
import { FREE_SERVICE_IDS, previewProcedure } from './preview';

const preview = catalog.map(previewProcedure);
const languages = ['en', 'ar'] as const;
const queries = languages.flatMap(language => [
  ...catalog.flatMap(procedure => [procedure.title[language], ...procedure.keywords[language]]),
  ...Object.values(copy[language].starts).flat(),
].map(query => ({ query, language })));

describe('the preview catalog a website visitor gets', () => {
  it('keeps every service and step id, and the text of the first step only', () => {
    for (const [index, full] of catalog.entries()) {
      const open = preview[index];
      expect(open.steps.map(step => step.id)).toEqual(full.steps.map(step => step.id));
      if (FREE_SERVICE_IDS.includes(full.id)) { expect(open).toBe(full); continue; }
      expect(open.locked).toBe(true);
      expect(open.steps[0]).toEqual(full.steps[0]);
      for (const step of open.steps.slice(1)) expect(step).toMatchObject({ locked: true, text: { en: '', ar: '' } });
      expect(open.fees).toEqual([]);
      expect(open.notEstablished).toEqual([]);
      for (const source of open.sources) expect(source.scope).toEqual({ en: '', ar: '' });
    }
  });

  it('leaves a preview as it is when asked again', () => {
    const locked = preview.find(procedure => procedure.locked)!;
    expect(previewProcedure(locked)).toBe(locked);
  });

  it('keeps the help services that are free', () => {
    expect(catalog.filter(procedure => FREE_SERVICE_IDS.includes(procedure.id))).toHaveLength(FREE_SERVICE_IDS.length);
  });

  it('finds the same services, in the same order, as the full catalog', () => {
    for (const { query, language } of queries) {
      expect(matchProcedures(preview, query, language).map(p => p.id), query).toEqual(matchProcedures(catalog, query, language).map(p => p.id));
    }
  }, 60000);

  it('matches the committed preview file', async () => {
    await expect(JSON.stringify(preview, null, 1)).toMatchFileSnapshot('./preview-catalog.generated.json');
  });
});

describe('what a preview says about fees', () => {
  it('notes that there are fees without saying what they are, and nothing when there are none', () => {
    const paid = catalog.find(item => !FREE_SERVICE_IDS.includes(item.id) && item.fees.length > 0)!;
    const unpaid = catalog.find(item => !FREE_SERVICE_IDS.includes(item.id) && item.fees.length === 0)!;
    expect(previewProcedure(paid)).toMatchObject({ hasFees: true, fees: [] });
    expect(previewProcedure(unpaid).hasFees).toBeUndefined();
  });
});
