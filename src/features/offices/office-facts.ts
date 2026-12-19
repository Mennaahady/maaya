/**
 * What is known about each Cairo passports office. Nothing is retyped here: every claim points at a step in the
 * catalog, so its words, its source and its review date are the ones the guide already uses. A claim past its
 * review date loses its words and keeps only who to ask.
 */
import { OFFICES, type OfficeId } from '@/features/office-reports/offices';
import type { Localized, Procedure } from '@/knowledge/procedures/types';

/** The journeys this launch covers. */
export const PILOT_SERVICES = ['passport-new', 'residence-apply', 'tourist-stay-extension'] as const;
export type PilotService = (typeof PILOT_SERVICES)[number];

type Ref = { procedureId: string; stepId: string };

export type OfficialFact = {
  status: 'official';
  text: Localized;
  /** On the website the words come with Plus; the claim is still dated. */
  locked: boolean;
  authority: Localized;
  url: string;
  checkedAt: string;
  reviewBy: string;
  ref: Ref;
};
export type ExpiredFact = { status: 'expired'; authority: Localized; url: string; checkedAt: string; reviewBy: string; ref: Ref };
export type OfficeFact = OfficialFact | ExpiredFact;

export type OfficeFacts = {
  id: OfficeId;
  name: Localized;
  /** Who the office serves and where it is, in the authority's words. */
  served: OfficeFact;
  services: { id: PilotService; fact: OfficeFact }[];
  /** Pilot services no source says this office does. Unknown, not "no". */
  notStated: PilotService[];
  hours: OfficeFact | null;
};

const DESKS: OfficeId[] = ['city-stars', 'maxim-mall'];
/** The offices the Ministry's residence page names (the main office is Abbasiya). */
const RESIDENCE_LISTED: OfficeId[] = ['abbasiya', 'heliopolis', 'bouth', 'amireya', 'new-cairo'];

const areaRef = (office: OfficeId): Ref => ({ procedureId: 'passport-offices-cairo', stepId: DESKS.includes(office) ? 'malls' : office });

/** Where the claim that an office does a service comes from, or null when no source says so. */
function serviceRef(office: OfficeId, service: PilotService): Ref | null {
  if (service === 'passport-new') return areaRef(office);
  if (RESIDENCE_LISTED.includes(office)) return { procedureId: service === 'residence-apply' ? 'residence-types' : 'tourist-stay-extension', stepId: 'offices' };
  // The Cairo sections page, not the residence page, says Madinaty handles residence for people living nearby.
  if (office === 'madinaty') return areaRef(office);
  return null;
}

const today = (now: Date) => now.toISOString().slice(0, 10);

function fact(ref: Ref, find: (id: string) => Procedure | null, now: Date): OfficeFact | null {
  const procedure = find(ref.procedureId);
  const step = procedure?.steps.find(item => item.id === ref.stepId);
  const source = step && procedure?.sources.find(item => item.id === step.sourceId);
  if (!step || !source) return null;
  const dated = { authority: source.publisher, url: source.url, checkedAt: source.checkedAt, reviewBy: source.reviewBy, ref };
  if (source.reviewBy < today(now)) return { status: 'expired', ...dated };
  return { status: 'official', text: step.text, locked: Boolean(step.locked), ...dated };
}

export function officeFacts(office: OfficeId, find: (id: string) => Procedure | null, now: Date = new Date()): OfficeFacts {
  const name = OFFICES.find(item => item.id === office)!.name;
  const served = fact(areaRef(office), find, now)!;
  const services: OfficeFacts['services'] = [];
  const notStated: PilotService[] = [];
  for (const id of PILOT_SERVICES) {
    const ref = serviceRef(office, id);
    const known = ref && fact(ref, find, now);
    if (known) services.push({ id, fact: known });
    else notStated.push(id);
  }
  const hours = office === 'abbasiya' ? fact({ procedureId: 'residence-apply', stepId: 'hours-passports' }, find, now) : null;
  return { id: office, name, served, services, notStated, hours };
}
