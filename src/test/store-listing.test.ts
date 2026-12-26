// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const doc = readFileSync(join(process.cwd(), 'docs/STORE_LISTING.md'), 'utf8').replace(/\r\n/g, '\n');

/** Every "### title (limit)" block, with the text that goes in the store field. */
const fields = [...doc.matchAll(/^### (.+?) \((\d+)\)\n\n```text\n([\s\S]*?)\n```/gm)].map(([, name, limit, text]) => ({ name, limit: Number(limit), text }));

describe('store listing text', () => {
  it('has every field in both languages', () => {
    expect(fields).toHaveLength(12);
  });

  it('fits the store limits, counted the way the stores count characters', () => {
    for (const field of fields) expect([...field.text].length, field.name).toBeLessThanOrEqual(field.limit);
  });

  it('never says verified or official app, and says it is not a government app in the descriptions', () => {
    for (const field of fields) expect(field.text, field.name).not.toMatch(/verified|official app|موثّق|موثق|التطبيق الرسمي/i);
    const full = fields.filter(field => field.limit === 4000);
    expect(full[0].text).toContain('not a government app');
    expect(full[1].text).toContain('مش تطبيق حكومي');
  });
});
