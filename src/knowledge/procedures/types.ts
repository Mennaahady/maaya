import type { Audience } from '@/features/audience/audience';
import type { CategoryId } from './categories';

export type Localized = { en: string; ar: string };

/** A document or page a claim comes from. Dates are ISO (YYYY-MM-DD). */
export type Source = {
  id: string;
  title: Localized;
  publisher: Localized;
  url: string;
  /** Null when the publisher shows no date. Never fill it in from the day we read the page. */
  publishedDate: string | null;
  checkedAt: string;
  /** After this day the source is stale and the steps built on it are withheld. */
  reviewBy: string;
  owner: string;
  /** What the source covers, and what it does not establish. */
  scope: Localized;
};

/** One claim shown to the user. Every step names the source it comes from. */
export type Step = { id: string; text: Localized; sourceId: string; /** Its text is left out of the website's preview: it comes with Plus. */ locked?: true };

/** An official fee. It must name the source that states it; the source's check date and review-by day apply. */
export type Fee = { id: string; label: Localized; amountEgp: number; unit?: Localized; sourceId: string };

/** The user must confirm each question for the sourced steps to apply to them. */
export type Question = { id: string; label: Localized };

export type Procedure = {
  id: string;
  title: Localized;
  /** The topic it is listed under. */
  category: CategoryId;
  keywords: { en: string[]; ar: string[] };
  questions: Question[];
  /** Who the sources cover. Someone outside this list is told so, not shown steps that may not apply to them. */
  audiences: Audience[];
  sources: Source[];
  steps: Step[];
  /** Official fees. Empty when the sources do not state one: never fill this in from memory or from people's reports. */
  fees: Fee[];
  /** Things the sources do not establish, shown so nobody assumes them. */
  notEstablished: Localized[];
  /** Set on a guide that rests on news reports alone: what it rests on and when, shown above the steps. It is not a step, so it is never numbered and never saved to a checklist. */
  basis?: Localized;
  /** Set on the website's preview of a service: later steps, fees and source notes are left out. */
  locked?: true;
  /** On a preview, what search reads in place of the step sentences: their words and ideas, sorted. */
  /** On a preview: fees were taken out. A preview without this never had any. */
  hasFees?: true;
  searchFeatures?: { en: string[]; ar: string[] };
};

export type Answers = Record<string, boolean>;

export type Evaluation =
  | { status: 'supported'; procedure: Procedure; steps: Step[]; sources: Source[] }
  | { status: 'other-audience'; procedure: Procedure; audience: Audience; sources: Source[] }
  | { status: 'out-of-scope'; procedure: Procedure; unmet: Question[]; sources: Source[] }
  | { status: 'stale'; procedure: Procedure; staleSources: Source[]; sources: Source[] }
  | { status: 'not-covered' };
