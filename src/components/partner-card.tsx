import type { Partner } from '@/lib/partners/partners';

type Language = 'en' | 'ar';
const words = { en: { flag: 'Partner', call: 'Call' }, ar: { flag: 'شريك', call: 'اتصل' } };

/** A partner’s own surface: dashed and flagged, so it cannot be mistaken for guidance. A call is the only way on. */
export function PartnerCard({ partner, language }: { partner: Partner; language: Language }) {
  const titleId = `partner-${partner.id}`;
  return (
    <aside className="finds partner" aria-labelledby={titleId}>
      <p><span className="paid-flag">{words[language].flag}</span></p>
      <h2 id={titleId} dir="ltr">{partner.name}</h2>
      <p>{partner.offer[language]}</p>
      <p>{partner.disclosure[language]}</p>
      <a className="btn ghost" href={`tel:${partner.phone.replace(/[^+\d]/g, '')}`}>{words[language].call} <span dir="ltr">{partner.phone}</span></a>
    </aside>
  );
}
