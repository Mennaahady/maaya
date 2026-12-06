import { describe, expect, it } from 'vitest';
import { copy } from './home-copy';

// These lines show in the store apps on every phone, so none may call the app a demo, a prototype or a browser page.
const NOT_A_STORE_APP = /demo|prototype|concept|preview|browser|تجريب|المتصفح/i;
const SHOWN_ON_EVERY_PHONE = ['savedHere', 'saved'] as const;

describe('home copy in the store apps', () => {
  for (const language of ['en', 'ar'] as const) {
    for (const key of SHOWN_ON_EVERY_PHONE) {
      it(`${language}.${key} does not call the app a demo or a browser page`, () => {
        expect(copy[language][key]).not.toMatch(NOT_A_STORE_APP);
      });
    }

    it(`${language} has no concept-preview line or "stays in this demo" footer line`, () => {
      expect(copy[language]).not.toHaveProperty('concept');
      expect(copy[language]).not.toHaveProperty('privacyLabel');
    });
  }
});
