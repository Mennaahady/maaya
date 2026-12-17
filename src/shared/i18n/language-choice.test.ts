import { describe, expect, it } from 'vitest';
import { LANGUAGE_KEY, loadLanguage, phoneLanguage, saveLanguage } from './language-choice';

const store = (entries: Record<string, string> = {}) => {
  const data = new Map(Object.entries(entries));
  return { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k), data };
};

describe('phoneLanguage', () => {
  it('is Arabic when the phone lists Arabic first', () => {
    expect(phoneLanguage(['ar-EG', 'en-US'])).toBe('ar');
    expect(phoneLanguage(['ar'])).toBe('ar');
  });

  it('is English when the phone lists English or anything else first', () => {
    expect(phoneLanguage(['en-US', 'ar-EG'])).toBe('en');
    expect(phoneLanguage(['fr-FR'])).toBe('en');
    expect(phoneLanguage([])).toBe('en');
  });
});

describe('loadLanguage', () => {
  it('keeps the language the person chose, whatever the phone says', () => {
    expect(loadLanguage(store({ [LANGUAGE_KEY]: 'en' }), ['ar-EG'])).toBe('en');
    expect(loadLanguage(store({ [LANGUAGE_KEY]: 'ar' }), ['en-US'])).toBe('ar');
  });

  it('follows the phone when nothing was chosen, or the saved value is not a language', () => {
    expect(loadLanguage(store(), ['ar-EG'])).toBe('ar');
    expect(loadLanguage(store({ [LANGUAGE_KEY]: 'de' }), ['ar-EG'])).toBe('ar');
    expect(loadLanguage(undefined, ['ar-EG'])).toBe('ar');
  });
});

describe('saveLanguage', () => {
  it('remembers the choice on this device', () => {
    const s = store();
    saveLanguage(s, 'ar');
    expect(s.data.get(LANGUAGE_KEY)).toBe('ar');
  });

  it('does nothing where storage is blocked', () => {
    expect(() => saveLanguage(undefined, 'ar')).not.toThrow();
    const broken = { getItem: () => null, setItem: () => { throw new Error('quota'); }, removeItem: () => {} };
    expect(() => saveLanguage(broken, 'ar')).not.toThrow();
  });
});
