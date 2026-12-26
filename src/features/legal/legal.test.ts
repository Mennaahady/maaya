// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { accountCopy } from '@/components/account-copy';
import { agentCopy } from '@/components/agent-copy';
import { peopleCopy } from '@/components/people-copy';
import { placesCopy } from '@/components/places-copy';
import { OVERPASS_URLS } from '@/features/places/overpass';
import { parseLegalConfig } from './config';
import { deleteAccount, fillText, LEGAL_DOCUMENTS, privacy, support, terms, type LegalDocument } from './content';

const root = process.cwd();
const read = (path: string) => readFileSync(join(root, path), 'utf8');
const textOf = (doc: LegalDocument, language: 'en' | 'ar') =>
  [doc.title[language], doc.intro[language], ...doc.sections.flatMap(section => [section.heading[language], ...(section.paragraphs ?? []).map(p => p[language]), ...(section.items ?? []).map(i => i[language])])].join('\n');
const config = { operator: 'Test Operator', supportEmail: 'help@example.com' };

describe('legal texts are complete', () => {
  it('has English and Arabic for every string, and only the two known placeholders', () => {
    for (const doc of LEGAL_DOCUMENTS) {
      for (const language of ['en', 'ar'] as const) {
        const text = textOf(doc, language);
        expect(text.length).toBeGreaterThan(200);
        const placeholders = [...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]);
        for (const name of placeholders) expect(['operator', 'email']).toContain(name);
      }
      for (const section of doc.sections) {
        expect(section.heading.en && section.heading.ar).toBeTruthy();
        for (const entry of [...(section.paragraphs ?? []), ...(section.items ?? [])]) expect(entry.en && entry.ar).toBeTruthy();
      }
    }
  });

  it('has Arabic text that is Arabic, not left in English', () => {
    for (const doc of LEGAL_DOCUMENTS) {
      for (const section of doc.sections) {
        for (const entry of [...(section.paragraphs ?? []), ...(section.items ?? [])]) expect(entry.ar).toMatch(/[؀-ۿ]/);
      }
    }
  });

  it('fills the operator, and shows a plain note rather than an invented address when no email is set', () => {
    expect(fillText(privacy.intro, 'en', config)).toContain('Test Operator runs Ma’aya');
    expect(fillText(support.sections[0].paragraphs![0], 'en', config)).toContain('help@example.com');
    const unset = fillText(support.sections[0].paragraphs![0], 'en', { operator: 'x', supportEmail: null });
    expect(unset).toContain('not set yet');
    expect(unset).not.toMatch(/@/);
    expect(fillText(support.sections[0].paragraphs![0], 'ar', { operator: 'x', supportEmail: null })).toContain('لسه مش متحدد');
  });
});

describe('the privacy policy matches what the code does', () => {
  const en = textOf(privacy, 'en');
  const ar = textOf(privacy, 'ar');

  it('describes what the switched-on features keep and send', () => {
    for (const claim of ['several checklists', 'expiry date', 'no document number or photo', 'visit report', 'at least 2 different people', 'separate yes']) expect(en).toContain(claim);
    for (const claim of ['قايمة خطوات', 'تاريخ انتهاء', 'تقرير الزيارة', 'شخصين مختلفين', 'موافقة منفصلة']) expect(ar).toContain(claim);
  });

  it('is built with every feature it describes switched on, by a file that holds public switches only', () => {
    const lines = read('.env.production').split(/\r?\n/).filter(line => line && !line.startsWith('#'));
    expect(lines.sort()).toEqual(['ALERTS_ANDROID', 'ALERTS_IOS', 'COMPANION_MEMORY', 'EXPIRY_REMINDERS', 'RECENT_REPORTS', 'SHARE_INVITE', 'TAILORED_JOURNEYS'].map(name => `NEXT_PUBLIC_MAAYA_${name}=1`));
  });

  it('names every outside service the code talks to', () => {
    for (const url of OVERPASS_URLS) expect(en).toContain(new URL(url).hostname);
    expect(read('src/components/places-map.tsx')).toContain('tile.openstreetmap.org');
    expect(en).toContain('tile.openstreetmap.org');
    for (const name of ['Supabase', 'Vercel', 'Anthropic', 'Google', 'Apple', 'OpenStreetMap']) { expect(en).toContain(name); expect(ar).toContain(name); }
    const dependencies = Object.keys({ ...JSON.parse(read('package.json')).dependencies });
    expect(dependencies).toContain('@supabase/supabase-js');
    expect(dependencies).toContain('@anthropic-ai/sdk');
  });

  it('is true that there are no trackers or ad libraries', () => {
    const dependencies = Object.keys({ ...JSON.parse(read('package.json')).dependencies, ...JSON.parse(read('package.json')).devDependencies }).join(' ');
    expect(dependencies).not.toMatch(/analytics|gtag|mixpanel|segment|amplitude|hotjar|sentry|posthog|adsense|facebook|pixel/i);
    expect(en).toMatch(/no advertising networks or tracking tools that follow you/);
  });

  it('says that the website counts visits, and that the phone apps do not', () => {
    expect(read('src/app/layout.tsx')).toContain('VisitCounter');
    expect(en).toContain('counts visits');
    expect(en).toContain('not in the phone apps');
    expect(en).toContain('no cookies');
    expect(en).toContain('24 hours');
    expect(ar).toContain('الزيارات');
    expect(ar).toContain('مش في تطبيقات الموبايل');
  });

  it('quotes the button names exactly as the app shows them, in both languages', () => {
    const quoted = {
      en: [placesCopy.en.locate, placesCopy.en.search, agentCopy.en.ask, placesCopy.en.directions, accountCopy.en.deleteStart.replace('…', ''), peopleCopy.en.report, peopleCopy.en.reasons['private-info']],
      ar: [placesCopy.ar.locate, placesCopy.ar.search, agentCopy.ar.ask, placesCopy.ar.directions, accountCopy.ar.deleteStart.replace('…', ''), peopleCopy.ar.report, peopleCopy.ar.reasons['private-info']],
    };
    const all = { en: LEGAL_DOCUMENTS.map(doc => textOf(doc, 'en')).join('\n'), ar: LEGAL_DOCUMENTS.map(doc => textOf(doc, 'ar')).join('\n') };
    for (const label of quoted.en) expect(all.en).toContain(label);
    for (const label of quoted.ar) expect(all.ar).toContain(label);
    expect(textOf(deleteAccount, 'en')).toContain(accountCopy.en.deleteConfirm);
    expect(textOf(deleteAccount, 'ar')).toContain(accountCopy.ar.deleteConfirm);
  });

  it('states the same thresholds the code uses', () => {
    expect(en).toContain('at least 5 different people');
    expect(en).toContain('3 other people');
    expect(read('supabase/migrations/20261201000000_init.sql')).toContain('n >= 5');
    expect(read('supabase/migrations/20261201000000_init.sql')).toContain(">= 3");
  });

  it('describes deletion as removing everything, including published stories', () => {
    expect(en).toMatch(/including stories already published/);
    expect(read('supabase/migrations/20261201000000_init.sql')).toContain('on delete cascade');
    expect(read('supabase/migrations/20261201000000_init.sql')).toContain('create function public.delete_my_account');
  });

  it('says a report of an AI answer sends the question and answer, which the app does and tells the person', () => {
    expect(en).toMatch(/report of an AI answer sends your question and that answer/);
    expect(read('src/components/agent-panel.tsx')).toContain('attach=');
    expect(agentCopy.en.reportNote).toMatch(/question and this answer are sent with the report/);
  });

  it('says the question is not logged, which the AI route does not do', () => {
    expect(en).toMatch(/do not log or store your question/);
    const handler = read('src/ai/handler.ts');
    expect(handler).not.toMatch(/console\.(log|info|warn|error)/);
  });
});

describe('the terms and support pages', () => {
  it('say Ma’aya is independent and not official, and give a way to report', () => {
    const en = textOf(terms, 'en');
    expect(en).toMatch(/not run by, or connected to, any government body/);
    expect(en).toMatch(/never submits anything to a government body/);
    expect(en).toContain('Report');
    expect(textOf(support, 'en')).toMatch(/A person reads every report/);
  });
});

describe('story credits are disclosed', () => {
  const migration = read('supabase/migrations/20261210000000_story_credits.sql');
  const bothLanguages = ['en', 'ar'] as const;

  it('says in the privacy text what is kept, that no story text is in it, and when it goes', () => {
    const en = textOf(privacy, 'en');
    expect(en).toMatch(/extra AI questions you have earned/i);
    expect(en).toMatch(/which story paid out and when, without what it says/i);
    expect(en).toMatch(/balance is deleted with your account/i);
    expect(en).toMatch(/removed if your account is banned/i);
    expect(textOf(privacy, 'ar')).toMatch(/أسئلة/);
  });

  it('keeps that disclosure true to the migration: a count, and a payout record with no story text', () => {
    expect(migration).toMatch(/create table public\.ai_credits[\s\S]*balance integer/);
    const payout = /create table public\.story_rewards \(([\s\S]*?)\n\);/.exec(migration)?.[1] ?? '';
    expect(payout).toMatch(/story_id/);
    expect(payout).not.toMatch(/goal|steps|advice|institution|note|text/i);
    expect(migration).toMatch(/create trigger banned_clears_credits/);
    expect(migration).toMatch(/account_id uuid primary key references auth\.users \(id\) on delete cascade/);
  });

  it('says in the terms who decides, that credit has no cash value, cannot be moved, and may be removed', () => {
    const en = textOf(terms, 'en');
    expect(en).toMatch(/a person at Ma’aya decides which stories are published/i);
    expect(en).toMatch(/no cash value/i);
    expect(en).toMatch(/cannot be moved to another account or sold/i);
    expect(en).toMatch(/removed .* abuse/i);
    // Steps are behind Plus on the website now, so the promise that is left is the emergency one.
    expect(en).toMatch(/Emergency numbers, violence at home and harassment help are free everywhere/);
  });

  it('lists the balance among what is deleted with the account, and never says verified', () => {
    expect(textOf(deleteAccount, 'en')).toMatch(/extra AI questions/i);
    for (const language of bothLanguages) {
      for (const doc of [privacy, terms, deleteAccount]) expect(textOf(doc, language)).not.toMatch(/verified|موثّق/i);
    }
  });
});

describe('parseLegalConfig', () => {
  it('accepts a real email and operator, and falls back visibly otherwise', () => {
    expect(parseLegalConfig(' Menna Co ', ' help@example.com ')).toEqual({ operator: 'Menna Co', supportEmail: 'help@example.com' });
    expect(parseLegalConfig(undefined, 'not-an-email')).toEqual({ operator: expect.stringContaining('to be set'), supportEmail: null });
    expect(parseLegalConfig('', '')).toMatchObject({ supportEmail: null });
  });
});
