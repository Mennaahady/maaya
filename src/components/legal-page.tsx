import Link from 'next/link';
import { LEGAL_IS_DRAFT, LEGAL_UPDATED, type LegalConfig } from '@/features/legal/config';
import { fillText, LEGAL_DOCUMENTS, type LegalDocument } from '@/features/legal/content';

const DRAFT = {
  en: 'Draft: a lawyer is still reviewing this text, so it may change before launch.',
  ar: 'مسودة: محامي لسه بيراجع النص ده، فممكن يتغيّر قبل الإطلاق.',
};
const UPDATED = { en: 'Last written', ar: 'آخر كتابة' };
const HOME = { en: 'Back to Ma’aya', ar: 'ارجع لمعايا' };

function Version({ doc, language, config }: { doc: LegalDocument; language: 'en' | 'ar'; config: LegalConfig }) {
  const dir = language === 'ar' ? 'rtl' : 'ltr';
  return (
    <article lang={language} dir={dir} className="legal-version" aria-labelledby={`${doc.id}-${language}-title`}>
      <h2 id={`${doc.id}-${language}-title`}>{doc.title[language]}</h2>
      <p className="lede dark">{fillText(doc.intro, language, config)}</p>
      {doc.sections.map(section => (
        <section key={section.id} aria-labelledby={`${doc.id}-${language}-${section.id}`}>
          <h3 id={`${doc.id}-${language}-${section.id}`}>{section.heading[language]}</h3>
          {section.paragraphs?.map(paragraph => <p key={paragraph.en}>{fillText(paragraph, language, config)}</p>)}
          {section.items && <ul>{section.items.map(item => <li key={item.en}>{fillText(item, language, config)}</li>)}</ul>}
        </section>
      ))}
      <p className="hint">{UPDATED[language]}: {LEGAL_UPDATED}</p>
    </article>
  );
}

/** One legal document, in English and Arabic on the same page so a reader or a store reviewer can find either. */
export function LegalPage({ doc, config }: { doc: LegalDocument; config: LegalConfig }) {
  return (
    <main className="legal-page">
      <p className="back"><Link href="/">{HOME.en} · {HOME.ar}</Link></p>
      {LEGAL_IS_DRAFT && <div className="notice fix" role="note"><p lang="en">{DRAFT.en}</p><p lang="ar" dir="rtl">{DRAFT.ar}</p></div>}
      <nav className="legal-links" aria-label="Legal pages">
        {LEGAL_DOCUMENTS.map(other => (
          <Link key={other.id} href={`/${other.id}`} aria-current={other.id === doc.id ? 'page' : undefined}>{other.title.en} · {other.title.ar}</Link>
        ))}
      </nav>
      <Version doc={doc} language="en" config={config} />
      <Version doc={doc} language="ar" config={config} />
    </main>
  );
}
