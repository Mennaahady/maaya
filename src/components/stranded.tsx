import type { ReactNode } from 'react';

type Words = { title: string; body: string };

/**
 * What people see when a page is missing or something broke. Both languages are shown, because the person's
 * choice cannot be known here. Styled by class only: the Content-Security-Policy forbids inline styles, which
 * Next.js's own default pages use.
 */
export function Stranded({ en, ar, children }: { en: Words; ar: Words; children: ReactNode }) {
  return (
    <main className="stranded">
      <p className="stranded-brand" aria-hidden="true">ma’aya<i>.</i> <span lang="ar">معايا</span></p>
      <section lang="en" dir="ltr">
        <h1>{en.title}</h1>
        <p>{en.body}</p>
      </section>
      <section lang="ar" dir="rtl">
        <h2>{ar.title}</h2>
        <p>{ar.body}</p>
      </section>
      <div className="actions">{children}</div>
    </main>
  );
}
