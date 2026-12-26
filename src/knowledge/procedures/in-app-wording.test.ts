// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildKnowledge } from '@/knowledge/sources/knowledge';
import { catalog } from './catalog';

/**
 * The app shows what was read, and links to no page. So nothing a person reads may send them to one:
 * a line such as “the page lists them” would be a dead end.
 */
const ENGLISH = /\b(the|this|that|that of the|service|passengers|Customs Authority’s \w+) pages?\b|\bpages? (states?|lists?|says?|does|shows?|gives?|allows?|sets|advises|did)\b|\bpage’s\b|\b(the|a) source\b/i;
const ARABIC = /(الصفحة(?! الأولى)|صفحة (الخدمة|الركاب|الأمتعة|المصدر)|صفحات|المصدر)/;

/**
 * With no links in the app, the store description is where a person can see what was read. Google Play asks
 * for that of apps that pass on government information, so every site in the catalog has to be named there.
 */
describe('the store description names every site that was read', () => {
  const [english, arabic] = readFileSync(join(process.cwd(), 'docs/STORE_LISTING.md'), 'utf8').split('## العربية');
  const hosts = [...new Set(catalog.flatMap(procedure => procedure.sources.filter(source => source.url.startsWith('https://')).map(source => new URL(source.url).hostname.replace(/^www\./, ''))))];

  for (const host of hosts) {
    it(host, () => {
      expect(english).toContain(host);
      expect(arabic.split('## Other fields')[0]).toContain(host);
    });
  }
});

describe('wording a person reads', () => {
  const passages = buildKnowledge(catalog, new Date('2026-12-03T10:00:00Z')).passages;

  for (const procedure of catalog) {
    it(`${procedure.id} points to no page`, () => {
      const shown = [
        procedure.title,
        ...procedure.steps.map(step => step.text),
        ...procedure.sources.map(source => source.scope),
        ...procedure.questions.map(question => question.label),
        ...procedure.fees.flatMap(fee => (fee.unit ? [fee.label, fee.unit] : [fee.label])),
        ...procedure.notEstablished,
        ...passages.filter(passage => passage.procedureId === procedure.id).map(passage => passage.text),
      ];
      expect(shown.map(text => text.en).filter(text => ENGLISH.test(text))).toEqual([]);
      expect(shown.map(text => text.ar).filter(text => ARABIC.test(text))).toEqual([]);
    });
  }
});
