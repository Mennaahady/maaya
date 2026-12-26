'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getBackend } from '@/infrastructure/backend';
import type { GuideLang } from '@/knowledge/guides/metadata';

const COPY = {
  en: {
    title: 'Want help with your own situation?',
    body: 'Make a free account to ask Ma’aya about your own case. You get more AI questions every day than without one.',
    cta: 'Make a free account',
  },
  ar: {
    title: 'عايز مساعدة في وضعك إنت؟',
    body: 'اعمل حساب مجاني واسأل معايا عن حالتك. هتاخد أسئلة ذكاء اصطناعي كل يوم أكتر من اللي من غير حساب.',
    cta: 'اعمل حساب مجاني',
  },
} as const;

/**
 * The end of a guide is where most visitors stop, so this is where a free account is offered, and what it gives.
 * The page is public and drawn on the server, so it cannot know who is signed in: the offer appears once the browser
 * has checked, and not at all for someone signed in or where accounts are switched off.
 */
export function GuideAccountNudge({ lang }: { lang: GuideLang }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    let live = true;
    const backend = getBackend();
    if (!backend) return;
    void backend.getSession().then(session => { if (live && !session) setShow(true); }, () => {});
    return () => { live = false; };
  }, []);
  if (!show) return null;
  const t = COPY[lang];
  return (
    <section className="notice guide-account" aria-labelledby="guide-account-title">
      <h2 id="guide-account-title">{t.title}</h2>
      <p>{t.body}</p>
      <p><Link className="btn" href="/#account">{t.cta}</Link></p>
    </section>
  );
}
