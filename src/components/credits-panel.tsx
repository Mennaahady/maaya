'use client';

import { useEffect, useState } from 'react';
import type { Backend } from '@/infrastructure/backend/backend';
import type { Language } from '@/shared/i18n/direction';
import { creditsCopy } from './credits-copy';

type Props = { language: Language; backend: Backend };

/** Extra AI questions earned from published stories, on the account screen. The count shows only once it is known and above 0. */
export function CreditsPanel({ language, backend }: Props) {
  const t = creditsCopy[language];
  const [count, setCount] = useState(0);

  useEffect(() => {
    let alive = true;
    void backend.aiCredits().then(result => { if (alive && result.ok) setCount(result.value); });
    return () => { alive = false; };
  }, [backend]);

  return (
    <section className="account-credits" aria-labelledby="credits-title">
      <h2 id="credits-title">{t.title}</h2>
      {count > 0 && <p role="status">{t.balance(count)}</p>}
      <p className="hint">{t.earn}</p>
    </section>
  );
}
