// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Not every publisher is a government body (a phone company and a United Nations agency are on the list), so the
 * app never calls its sources "official". Saying that Ma’aya or the AI summary is *not* an official source stays.
 */
const FILES = ['src/components/home-copy.ts', 'src/components/agent-copy.ts', 'src/infrastructure/native/share.ts', 'src/features/legal/content.ts', 'src/ai/answer.ts', 'docs/STORE_LISTING.md'];

const ENGLISH = /(?<!not an )official (sources?|pages?|links?)/gi;
const ARABIC = /(?<!مش )(المصدر|مصدر|المصادر|الصفحة|الصفحات|صفحات|الرابط) (الرسمي|رسمي|الرسمية|رسمية)/g;
/** The store listing heads its list of government websites with these, and every site under them is one. */
const HEADINGS = /^(OFFICIAL SOURCES INCLUDE|من المصادر الرسمية)$/gm;

describe('wording about sources', () => {
  for (const file of FILES) {
    it(`${file} does not call the app’s sources official`, () => {
      const text = readFileSync(join(process.cwd(), file), 'utf8').replace(/\r\n/g, '\n').replace(HEADINGS, '');
      expect([...text.matchAll(ENGLISH), ...text.matchAll(ARABIC)].map(match => match[0])).toEqual([]);
    });
  }
});
