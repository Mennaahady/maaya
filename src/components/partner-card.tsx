import { logoSrc, type Partner } from '@/features/partners/partners';
import { sendTap } from '@/features/partners/send-tap';
import type { TapButton, TapPlace } from '@/features/partners/taps';

type Language = 'en' | 'ar';
const words = {
  en: { flag: 'Paid partner', pilot: 'Pilot partner', call: 'Call' },
  ar: { flag: 'شراكة مدفوعة', pilot: 'شريك تجريبي', call: 'اتصل' },
};

/** A partner’s own surface: dashed and flagged as paid, so it cannot be mistaken for guidance. Its logo, which spells its name, opens its website. */
// `place` says where the card is shown. A tap on its Call button or its logo is counted (see send-tap.ts), without holding the link up.
export function PartnerCard({ partner, language, place }: { partner: Partner; language: Language; place: TapPlace }) {
  const titleId = `partner-${partner.id}`;
  const tapped = (button: TapButton) => sendTap({ partner: partner.id, button, place });
  return (
    <aside className="finds partner" aria-labelledby={titleId}>
      <p><span className="paid-flag">{partner.pilot ? words[language].pilot : words[language].flag}</span></p>
      <h3 id={titleId}>
        <a href={partner.website} target="_blank" rel="noreferrer" onClick={() => tapped('website')} onAuxClick={event => { if (event.button === 1) tapped('website'); }}>
          {/* A plain image: next/image writes a style attribute, which the Content-Security-Policy forbids. This file is small and ours. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="partner-logo" src={logoSrc(partner)} alt={partner.name} width={partner.logo.width} height={partner.logo.height} />
        </a>
      </h3>
      <p>{partner.offer[language]}</p>
      <a className="btn ghost" href={`tel:${partner.phone.replace(/[^+\d]/g, '')}`} onClick={() => tapped('call')}>{words[language].call} <span dir="ltr">{partner.phone}</span></a>
    </aside>
  );
}
