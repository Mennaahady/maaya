export type Localized = { en: string; ar: string };

/** A document or page a claim comes from. Dates are ISO (YYYY-MM-DD). */
export type Source = {
  id: string;
  title: Localized;
  publisher: Localized;
  url: string;
  publishedDate: string;
  checkedAt: string;
  /** After this day the source is stale and the steps built on it are withheld. */
  reviewBy: string;
  owner: string;
  /** What the source covers, and what it does not establish. */
  scope: Localized;
};

/** One claim shown to the user. Every step names the source it comes from. */
export type Step = { id: string; text: Localized; sourceId: string };

/** The user must confirm each question for the sourced steps to apply to them. */
export type Question = { id: string; label: Localized };

export type Procedure = {
  id: string;
  title: Localized;
  keywords: { en: string[]; ar: string[] };
  questions: Question[];
  sources: Source[];
  steps: Step[];
  /** Things the sources do not establish, shown so nobody assumes them. */
  notEstablished: Localized[];
};

export type Answers = Record<string, boolean>;

export type Evaluation =
  | { status: 'supported'; procedure: Procedure; steps: Step[]; sources: Source[] }
  | { status: 'out-of-scope'; procedure: Procedure; unmet: Question[]; sources: Source[] }
  | { status: 'stale'; procedure: Procedure; staleSources: Source[]; sources: Source[] }
  | { status: 'not-covered' };
