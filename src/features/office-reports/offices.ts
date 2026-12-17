import type { Localized } from '@/knowledge/procedures/types';

export type OfficeId = 'abbasiya' | 'heliopolis' | 'bouth' | 'qubba' | 'rod-el-farag' | 'may-15' | 'amireya' | 'dar-el-salam' | 'madinaty' | 'new-cairo' | 'city-stars' | 'maxim-mall';

/** Names come from the step text of the passport-offices-cairo service (the part before the first bracket or colon). */
export const OFFICES: { id: OfficeId; name: Localized }[] = [
  { id: 'abbasiya', name: { en: 'Abbasiya', ar: 'العباسية' } },
  { id: 'heliopolis', name: { en: 'Heliopolis', ar: 'مصر الجديدة' } },
  { id: 'bouth', name: { en: 'El Bouth El Islamiya', ar: 'البعوث الإسلامية' } },
  { id: 'qubba', name: { en: 'Hadayek El Qubba', ar: 'حدائق القبة' } },
  { id: 'rod-el-farag', name: { en: 'Rod El Farag', ar: 'روض الفرج' } },
  { id: 'may-15', name: { en: '15 May', ar: '15 مايو' } },
  { id: 'amireya', name: { en: 'Amireya', ar: 'الأميرية' } },
  { id: 'dar-el-salam', name: { en: 'Dar El Salam', ar: 'دار السلام' } },
  { id: 'madinaty', name: { en: 'Madinaty', ar: 'مدينتي' } },
  { id: 'new-cairo', name: { en: 'New Cairo', ar: 'القاهرة الجديدة' } },
  { id: 'city-stars', name: { en: 'City Stars mall desk', ar: 'مندوبية سيتي ستارز' } },
  { id: 'maxim-mall', name: { en: 'Maxim mall desk', ar: 'مندوبية ماكسيم مول' } },
];

/** Services that show the office reports panel. */
export const OFFICE_REPORT_SERVICES: readonly string[] = [
  'passport-new',
  'passport-replacement',
  'passport-offices-cairo',
  'movements-certificate',
  'foreign-nationality-permission',
  'nationality-certificate',
];

export type WaitBand = 'under-30' | '30-60' | '1-2h' | 'over-2h';
export type VisitOutcome = 'done' | 'partly' | 'sent-away';

/** The kinds of extra paper a visit report can name. No free text, so nothing personal fits in them. */
export const PAPER_KINDS = ['photos', 'id-copy', 'proof-of-address', 'employer-or-school-letter', 'family-certificate', 'other'] as const;
export type PaperKind = (typeof PAPER_KINDS)[number];

/** The same kind of paper asked of 2 or more different people, at one office, for one service. */
export type PaperPattern = { officeId: OfficeId; serviceId: ReportService; kind: PaperKind; people: number; firstDay: string; lastDay: string };
/** The services a visit can be filed under: the launch journeys. */
export type ReportService = 'passport-new' | 'residence-apply' | 'tourist-stay-extension';

export type OfficeReport = {
  id: string;
  officeId: OfficeId;
  /** YYYY-MM-DD, never a time of day. */
  visitDay: string;
  wait: WaitBand;
  extraPapers: boolean;
  outcome: VisitOutcome;
  note: string | null;
  /** Only when 2 different people named the same service for this office, or on the person's own list. */
  serviceId?: ReportService | null;
};

export type OfficeSummary = {
  officeId: OfficeId;
  reports: number;
  thisWeek: number;
  usualWait: WaitBand;
  extraAsked: number;
  latestDay: string;
  firstDay: string;
  notes: { id: string; note: string; day: string }[];
};
