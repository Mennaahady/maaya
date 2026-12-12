import Link from 'next/link';
import { guideProcedures, guideState } from '@/lib/guides/guides';
import { guidePath, type GuideLang } from '@/lib/guides/metadata';
import { SEARCH_META } from '@/lib/guides/search-meta';
import { SEARCH_META_AR } from '@/lib/guides/search-meta-ar';
import { priceLabel } from '@/lib/plus/passes';
import { stepsLocked } from '@/lib/plus/lock';
import { categoryLabel } from '@/lib/procedures/categories';
import { previewProcedure } from '@/lib/procedures/preview';
import type { Procedure } from '@/lib/procedures/types';
import { copy } from './home-copy';
import { lockCopy } from './lock-copy';

const PAGE = {
  en: {
    dir: 'ltr', locale: 'en-GB', numbers: 'en', other: 'ar', otherName: 'العربية', join: ', ', stop: '.',
    all: 'All guides for visitors and residents', home: 'Back to Ma’aya', open: 'Open Ma’aya', allSteps: 'Get all steps in Ma’aya', covers: 'Covers', forYou: 'These steps are for you if', unknown: 'What we could not confirm', rechecked: ' · being rechecked',
    notGovernment: 'Ma’aya is not a government service. It tells you what was read from the official service, so check there before you pay or hand anything over.',
    indexTitle: 'Egypt guides for tourists, expats and foreigners living here',
    indexLede: 'Plain steps for Egypt visas, residence permits, customs, SIM cards, driving licences and other everyday paperwork.',
  },
  ar: {
    dir: 'rtl', locale: 'ar-EG', numbers: 'ar-EG', other: 'en', otherName: 'English', join: '، ', stop: '.',
    all: 'كل الأدلة للزائرين والمقيمين', home: 'ارجع لمعايا', open: 'افتح معايا', allSteps: 'كل الخطوات في معايا', covers: 'بتغطي', forYou: 'الخطوات دي ليك لو', unknown: 'اللي ماقدرناش نتأكد منه', rechecked: ' · بنراجعه',
    notGovernment: 'معايا مش جهة حكومية. بنقولك اللي اتقرا من الخدمة نفسها، فراجع هناك قبل ما تدفع أو تسلّم أي حاجة.',
    indexTitle: 'دليل الأجانب والمقيمين والزائرين في مصر',
    indexLede: 'خطوات واضحة للتأشيرة والإقامة والجمارك وشريحة الموبايل ورخصة القيادة وباقي ورق الحياة اليومية.',
  },
} as const;

/** One guide for someone who is new to Egypt, in the language of its address. */
export function GuidePage({ procedure, lang = 'en', now = new Date() }: { procedure: Procedure; lang?: GuideLang; now?: Date }) {
  const t = copy[lang];
  const page = PAGE[lang];
  // These pages are public, so on the locked website they are written from the preview.
  const shown = stepsLocked() ? previewProcedure(procedure) : procedure;
  const lockedCount = shown.steps.filter(step => step.locked).length;
  const state = guideState(shown, now);
  const checkedAt = state.kind === 'stale' ? state.checkedAt : procedure.sources.map(source => source.checkedAt).sort()[0];
  const parsed = new Date(`${checkedAt}T12:00:00Z`);
  const date = Number.isNaN(parsed.getTime()) ? checkedAt : new Intl.DateTimeFormat(page.locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(parsed);
  const money = new Intl.NumberFormat(page.numbers, { style: 'currency', currency: 'EGP', maximumFractionDigits: 2 });
  const search = (lang === 'ar' ? SEARCH_META_AR : SEARCH_META)[procedure.id];
  const covers = procedure.audiences.map(audience => t.audienceNames[audience]).join(page.join);
  return (
    <main className="legal-page" lang={lang} dir={page.dir}>
      <p className="back">
        <Link href={guidePath(lang)}>{page.all}</Link>
        {' · '}<Link href={guidePath(page.other, procedure.id)} lang={page.other}>{page.otherName}</Link>
      </p>
      <article lang={lang} dir={page.dir} className="legal-version" aria-labelledby="guide-title">
        <h1 id="guide-title">{procedure.title[lang]}</h1>
        {search && <p>{search.description}</p>}
        <p className="lede dark">{categoryLabel(procedure.category)[lang]}{page.stop} {page.covers}: {covers}{page.stop} {page.notGovernment}</p>
        {state.kind === 'steps' ? (
          <>
            {procedure.questions.length > 0 && (
              <section aria-labelledby="guide-covers">
                <h2 id="guide-covers">{page.forYou}</h2>
                <ul>{procedure.questions.map(question => <li key={question.id}>{question.label[lang]}</li>)}</ul>
              </section>
            )}
            <section aria-labelledby="guide-steps">
              <h2 id="guide-steps">{t.official}</h2>
              <ol>{state.steps.filter(step => !step.locked).map(step => <li key={step.id}>{step.text[lang]}</li>)}</ol>
              {lockedCount > 0 && <p className="notice">{lockCopy[lang][shown.hasFees ? 'locked' : 'lockedNoFees'].replace('{n}', new Intl.NumberFormat(page.numbers).format(lockedCount)).replace('{month}', priceLabel('month', lang))}</p>}
            </section>
            {!shown.locked && (
              <section aria-labelledby="guide-fees">
                <h2 id="guide-fees">{t.feesTitle}</h2>
                {procedure.fees.length > 0
                  ? <ul>{procedure.fees.map(fee => <li key={fee.id}><b>{money.format(fee.amountEgp)}</b> {fee.label[lang]}{fee.unit ? ` · ${fee.unit[lang]}` : ''}</li>)}</ul>
                  : <p>{t.feeNone}</p>}
              </section>
            )}
            {!shown.locked && procedure.notEstablished.length > 0 && (
              <section aria-labelledby="guide-unknown">
                <h2 id="guide-unknown">{page.unknown}</h2>
                <ul>{procedure.notEstablished.map(item => <li key={item.en}>{item[lang]}</li>)}</ul>
              </section>
            )}
          </>
        ) : (
          <p>{t.stale.replace('{date}', date)}</p>
        )}
        {state.kind === 'steps' && <p className="hint">{t.checked} {date}</p>}
        <p>{shown.locked && state.kind === 'steps'
          ? <Link className="btn" href={`/?scan=guide&open=${procedure.id}`}>{page.allSteps}</Link>
          : <Link className="btn" href="/">{page.open}</Link>}</p>
      </article>
    </main>
  );
}

/** The list of guides, with a note on any whose steps are being rechecked. */
export function GuideIndex({ lang = 'en', now = new Date() }: { lang?: GuideLang; now?: Date }) {
  const page = PAGE[lang];
  return (
    <main className="legal-page" lang={lang} dir={page.dir}>
      <p className="back">
        <Link href="/">{page.home}</Link>
        {' · '}<Link href={guidePath(page.other)} lang={page.other}>{page.otherName}</Link>
      </p>
      <article lang={lang} dir={page.dir} className="legal-version" aria-labelledby="guides-title">
        <h1 id="guides-title">{page.indexTitle}</h1>
        <p className="lede dark">{page.indexLede} {page.notGovernment}</p>
        <ul>
          {guideProcedures().map(procedure => (
            <li key={procedure.id}>
              <Link href={guidePath(lang, procedure.id)}>{procedure.title[lang]}</Link>
              {' '}<span className="muted">{categoryLabel(procedure.category)[lang]}{guideState(procedure, now).kind === 'stale' ? page.rechecked : ''}</span>
            </li>
          ))}
        </ul>
      </article>
    </main>
  );
}
