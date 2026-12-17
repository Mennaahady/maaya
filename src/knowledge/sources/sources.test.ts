import { describe, expect, it } from 'vitest';
import { catalog, remoteGeneralPoaCases as poa } from '@/knowledge/procedures/catalog';
import type { Procedure } from '@/knowledge/procedures/types';
import { htmlToText, isTrustedUrl } from './allowlist';
import { buildKnowledge } from './knowledge';
import { normalize, retrieve, tokens } from './retrieve';

const FRESH = new Date('2026-11-25T10:00:00Z');

describe('isTrustedUrl', () => {
  it('trusts https pages on a listed host and its subdomains only', () => {
    expect(isTrustedUrl('https://mcit.gov.eg/ar/Media_Center/Latest_News/News/121620')).toBe(true);
    expect(isTrustedUrl('https://www.digital.gov.eg/services')).toBe(true);
    expect(isTrustedUrl('http://mcit.gov.eg/page')).toBe(false);
    expect(isTrustedUrl('https://mcit.gov.eg.evil.example/page')).toBe(false);
    expect(isTrustedUrl('https://notmcit.gov.eg/page')).toBe(false);
    expect(isTrustedUrl('https://example.com/mcit.gov.eg')).toBe(false);
    expect(isTrustedUrl('not a url')).toBe(false);
  });
});

describe('htmlToText', () => {
  it('drops scripts, styles and tags, keeps the words, and decodes the common entities', () => {
    const text = htmlToText('<html><style>p{}</style><script>alert(1)</script><h1>Fees &amp; steps</h1><p>Sign&nbsp;in</p><!-- note --><ul><li>One</li><li>Two</li></ul></html>');
    expect(text).not.toMatch(/alert|p\{\}|note|<|>/);
    expect(text).toContain('Fees & steps');
    expect(text.split('\n')).toEqual(expect.arrayContaining(['One', 'Two']));
  });
});

describe('buildKnowledge', () => {
  it('turns steps and the not-established list into passages that each name a source', () => {
    const knowledge = buildKnowledge(catalog, FRESH);
    expect(knowledge.passages.filter(p => p.kind === 'step')).toHaveLength(catalog.reduce((sum, procedure) => sum + procedure.steps.length, 0));
    expect(knowledge.passages.some(p => p.kind === 'not-established')).toBe(true);
    for (const passage of knowledge.passages) expect(knowledge.sources[passage.sourceId]).toBeDefined();
    expect(knowledge.skipped).toEqual([]);
  });

  it('adds no fee passage when the sources state no fee', () => {
    const feeless = catalog.filter(procedure => procedure.fees.length === 0);
    expect(buildKnowledge(feeless, FRESH).passages.some(p => p.kind === 'fee')).toBe(false);
  });

  it('includes a stated fee, formatted in the reader’s language', () => {
    const withFee: Procedure = { ...poa, fees: [{ id: 'f1', label: { en: 'Service fee', ar: 'رسوم الخدمة' }, amountEgp: 50, sourceId: poa.sources[0].id }] };
    const fee = buildKnowledge([withFee], FRESH, (amount, language) => (language === 'en' ? `EGP ${amount}` : `${amount} جنيه`)).passages.find(p => p.kind === 'fee');
    expect(fee?.text.en).toBe('Service fee: EGP 50');
    expect(fee?.text.ar).toBe('رسوم الخدمة: 50 جنيه');
  });

  it('leaves out a stale source, and one on a host that is not trusted', () => {
    const stale = buildKnowledge(catalog, new Date('2027-04-01T10:00:00Z'));
    expect(stale.passages).toEqual([]);
    expect(stale.skipped).toEqual(catalog.flatMap(procedure => procedure.sources).map(source => ({ sourceId: source.id, reason: 'stale' })));

    const untrusted: Procedure = { ...poa, sources: [{ ...poa.sources[0], url: 'https://blog.example.com/poa' }] };
    const result = buildKnowledge([untrusted], FRESH);
    expect(result.passages).toEqual([]);
    expect(result.skipped[0].reason).toBe('untrusted-host');
  });
});

describe('normalize and tokens', () => {
  it('makes Arabic spellings comparable', () => {
    expect(normalize('التَّوكيل')).toBe(normalize('التوكيل'));
    expect(normalize('أحمد')).toBe(normalize('احمد'));
    expect(normalize('مدرسة')).toBe(normalize('مدرسه'));
  });

  it('drops stop words and short tokens', () => {
    expect(tokens('How do I get a power of attorney', 'en')).toEqual(['power', 'attorney']);
  });
});

describe('retrieve', () => {
  const knowledge = buildKnowledge(catalog, FRESH);

  it('finds the power of attorney passages for an English question', () => {
    const result = retrieve(knowledge, catalog, 'How do I do a remote power of attorney for cases?', 'en', 'egyptian');
    expect(result.status).toBe('ok');
    if (result.status === 'ok') expect(result.passages.some(p => p.kind === 'step')).toBe(true);
  });

  it('finds them for an Arabic question', () => {
    expect(retrieve(knowledge, catalog, 'عايز أعمل توكيل عن بعد', 'ar', 'egyptian').status).toBe('ok');
  });

  it('returns none for a question the sources do not touch, rather than the nearest thing', () => {
    expect(retrieve(knowledge, catalog, 'Where can I find a good plumber?', 'en', 'egyptian').status).toBe('none');
    expect(retrieve(knowledge, catalog, '???', 'en', null).status).toBe('none');
  });

  it('returns other-audience when the only matches are meant for someone else', () => {
    expect(retrieve(knowledge, catalog, 'remote power of attorney', 'en', 'tourist').status).toBe('other-audience');
    expect(retrieve(knowledge, catalog, 'remote power of attorney', 'en', null).status).toBe('ok');
  });

  it('finds the e-Visa passages for a tourist, in English and Arabic, and keeps them from an Egyptian', () => {
    expect(retrieve(knowledge, catalog, 'Get an e-Visa for Egypt', 'en', 'tourist').status).toBe('ok');
    expect(retrieve(knowledge, catalog, 'أطلع تأشيرة إلكترونية لمصر', 'ar', 'tourist').status).toBe('ok');
    expect(retrieve(knowledge, catalog, 'Get an e-Visa for Egypt', 'en', 'egyptian').status).toBe('other-audience');
  });

  it('keeps each audience to its own procedure', () => {
    const result = retrieve(knowledge, catalog, 'Get an e-Visa for Egypt', 'en', 'tourist');
    if (result.status === 'ok') expect(result.passages.every(p => p.procedureId === 'egypt-e-visa')).toBe(true);
  });

  it('finds the emergency numbers for every audience, in English and Arabic', () => {
    for (const audience of ['egyptian', 'tourist', 'expat'] as const) {
      expect(retrieve(knowledge, catalog, 'What is the emergency number for the police?', 'en', audience).status).toBe('ok');
    }
    expect(retrieve(knowledge, catalog, 'رقم الاسعاف والنجدة', 'ar', 'tourist').status).toBe('ok');
  });

  it('finds the ration card procedures for an Egyptian and keeps them from a tourist', () => {
    const egyptian = retrieve(knowledge, catalog, 'How do I replace a lost ration card?', 'en', 'egyptian');
    expect(egyptian.status).toBe('ok');
    if (egyptian.status === 'ok') expect(egyptian.passages.some(p => p.procedureId === 'ration-card-replacement')).toBe(true);
    expect(retrieve(knowledge, catalog, 'How do I replace a lost ration card?', 'en', 'tourist').status).toBe('other-audience');
  });

  it('finds the customs passages for each audience, and keeps the visitor allowance from a resident', () => {
    const tourist = retrieve(knowledge, catalog, 'What can I bring into Egypt through customs, duty free?', 'en', 'tourist');
    expect(tourist.status).toBe('ok');
    if (tourist.status === 'ok') expect(tourist.passages.every(p => p.procedureId.startsWith('customs-'))).toBe(true);
    const resident = retrieve(knowledge, catalog, 'What can I bring back through customs duty free?', 'en', 'expat');
    expect(resident.status).toBe('ok');
    if (resident.status === 'ok') expect(resident.passages.some(p => p.procedureId === 'customs-visitor-allowance')).toBe(false);
    expect(retrieve(knowledge, catalog, 'ايه الجمارك على الأمتعة', 'ar', 'egyptian').status).toBe('ok');
  });

  it('never returns more than the passage limit', () => {
    const result = retrieve(knowledge, catalog, 'power of attorney', 'en', null);
    if (result.status === 'ok') expect(result.passages.length).toBeLessThanOrEqual(12);
  });
});
