import Link from 'next/link';
import { guideProcedures, guideState } from '@/lib/guides/guides';
import { SEARCH_META } from '@/lib/guides/search-meta';
import { categoryLabel } from '@/lib/procedures/categories';
import type { Procedure } from '@/lib/procedures/types';
import { copy } from './home-copy';

const t = copy.en;
const formatDate = (value: string) => {
  const parsed = new Date(`${value}T12:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? value : new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(parsed);
};
const money = new Intl.NumberFormat('en', { style: 'currency', currency: 'EGP', maximumFractionDigits: 2 });

const NOT_GOVERNMENT = 'Ma’aya is not a government service. It tells you what was read from the official service, so check there before you pay or hand anything over.';

/** One guide for someone who is new to Egypt. English only: the app has the Arabic. */
export function GuidePage({ procedure, now = new Date() }: { procedure: Procedure; now?: Date }) {
  const state = guideState(procedure, now);
  const checkedAt = state.kind === 'stale' ? state.checkedAt : procedure.sources.map(source => source.checkedAt).sort()[0];
  const covers = procedure.audiences.map(audience => t.audienceNames[audience]).join(', ');
  return (
    <main className="legal-page">
      <p className="back"><Link href="/guides">All guides for visitors and residents</Link></p>
      <article lang="en" dir="ltr" className="legal-version" aria-labelledby="guide-title">
        <h1 id="guide-title">{procedure.title.en}</h1>
        {SEARCH_META[procedure.id] && <p>{SEARCH_META[procedure.id].description}</p>}
        <p className="lede dark">{categoryLabel(procedure.category).en}. Covers: {covers}. {NOT_GOVERNMENT}</p>
        {state.kind === 'steps' ? (
          <>
            <section aria-labelledby="guide-covers">
              <h2 id="guide-covers">These steps are for you if</h2>
              <ul>{procedure.questions.map(question => <li key={question.id}>{question.label.en}</li>)}</ul>
            </section>
            <section aria-labelledby="guide-steps">
              <h2 id="guide-steps">{t.official}</h2>
              <ol>{state.steps.map(step => <li key={step.id}>{step.text.en}</li>)}</ol>
            </section>
            <section aria-labelledby="guide-fees">
              <h2 id="guide-fees">{t.feesTitle}</h2>
              {procedure.fees.length > 0
                ? <ul>{procedure.fees.map(fee => <li key={fee.id}><b>{money.format(fee.amountEgp)}</b> {fee.label.en}{fee.unit ? ` · ${fee.unit.en}` : ''}</li>)}</ul>
                : <p>{t.feeNone}</p>}
            </section>
            {procedure.notEstablished.length > 0 && (
              <section aria-labelledby="guide-unknown">
                <h2 id="guide-unknown">What we could not confirm</h2>
                <ul>{procedure.notEstablished.map(item => <li key={item.en}>{item.en}</li>)}</ul>
              </section>
            )}
          </>
        ) : (
          <p>{t.stale.replace('{date}', formatDate(checkedAt))}</p>
        )}
        {state.kind === 'steps' && <p className="hint">{t.checked} {formatDate(checkedAt)}</p>}
        <p><Link className="btn" href="/">Open Ma’aya</Link></p>
      </article>
    </main>
  );
}

/** The list of guides, with a note on any whose steps are being rechecked. */
export function GuideIndex({ now = new Date() }: { now?: Date }) {
  return (
    <main className="legal-page">
      <p className="back"><Link href="/">Back to Ma’aya</Link></p>
      <article lang="en" dir="ltr" className="legal-version" aria-labelledby="guides-title">
        <h1 id="guides-title">Egypt guides for tourists, expats and foreigners living here</h1>
        <p className="lede dark">Plain steps for Egypt visas, residence permits, customs, SIM cards, driving licences and other everyday paperwork. {NOT_GOVERNMENT}</p>
        <ul>
          {guideProcedures().map(procedure => (
            <li key={procedure.id}>
              <Link href={`/guides/${procedure.id}`}>{procedure.title.en}</Link>
              {' '}<span className="muted">{categoryLabel(procedure.category).en}{guideState(procedure, now).kind === 'stale' ? ' · being rechecked' : ''}</span>
            </li>
          ))}
        </ul>
      </article>
    </main>
  );
}
