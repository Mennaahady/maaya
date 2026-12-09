import { logoSrc, type Partner } from '@/lib/partners/partners';

type Language = 'en' | 'ar';
const words = {
  en: { flag: 'Paid partner', pilot: 'Pilot partner', call: 'Call' },
  ar: { flag: 'شراكة مدفوعة', pilot: 'شريك تجريبي', call: 'اتصل' },
};

/** A partner’s own surface: dashed and flagged as paid, so it cannot be mistaken for guidance. Its logo, which spells its name, opens its website. */
export function PartnerCard({ partner, language }: { partner: Partner; language: Language }) {
  const titleId = `partner-${partner.id}`;
  return (
    <aside className="finds partner" aria-labelledby={titleId}>
      <p><span className="paid-flag">{partner.pilot ? words[language].pilot : words[language].flag}</span></p>
      <h3 id={titleId}>
        <a href={partner.website} target="_blank" rel="noreferrer">
          {/* A plain image: next/image writes a style attribute, which the Content-Security-Policy forbids. This file is small and ours. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="partner-logo" src={logoSrc(partner)} alt={partner.name} width={partner.logo.width} height={partner.logo.height} />
        </a>
      </h3>
      <p>{partner.offer[language]}</p>
      <a className="btn ghost" href={`tel:${partner.phone.replace(/[^+\d]/g, '')}`}>{words[language].call} <span dir="ltr">{partner.phone}</span></a>
    </aside>
  );
}
