import built from '../../../public/partners/list.json';
import { apiBase, apiUrl } from '@/lib/http/api-base';
import type { KeyValueStore } from '@/lib/journey/storage';
import type { Localized } from '@/lib/procedures/types';

/**
 * Businesses that pay to be listed as partners. A listing is not guidance and not a recommendation: it is shown
 * apart, under a “Paid partner” flag, and never changes the checked steps, the places or what people wrote. Say only what the business
 * has told us, in our own words. No licence or quality is claimed without proof.
 *
 * The list is public/partners/list.json. The website serves it and the apps carry a copy as built, so a partner
 * is added or taken down by editing it and deploying the website (docs/PARTNERS.md).
 */
export type Partner = {
  id: string;
  name: string;
  offer: Localized;
  /** In international form, as it is read out. */
  phone: string;
  /** Their own website, opened outside the app. A listing is the one place the app links out. */
  website: string;
  /** Their logo, a file of ours, so that showing it asks nothing of their server. */
  logo: { src: string; width: number; height: number };
  /** True for a free trial listing. It is flagged "Pilot partner" and never "Paid partner", which would be untrue. Left out when not a pilot. */
  pilot?: true;
};

export const PARTNERS_PATH = '/partners/list.json';
const KEY = 'maaya.partners.v1';
const MOST = 50;
const ID = /^[a-z0-9-]{1,40}$/;
const PHONE = /^\+?[0-9 ]{7,20}$/;
// One file name inside /partners/: never another site, never another folder.
const LOGO = /^\/partners\/[a-z0-9-]+\.(svg|png|webp|jpg)$/;

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const isText = (value: unknown, most: number): value is string => typeof value === 'string' && value.trim() !== '' && value.length <= most;
const isSize = (value: unknown): value is number => Number.isInteger(value) && (value as number) > 0 && (value as number) <= 2000;

function isWebsite(value: unknown): value is string {
  if (!isText(value, 200)) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password;
  } catch { return false; }
}

function parsePartner(value: unknown): Partner | null {
  if (!isRecord(value)) return null;
  const { id, name, offer, phone, website, logo, pilot } = value;
  if (typeof id !== 'string' || !ID.test(id)) return null;
  // Not plainly true or false: drop it, so a trial is never shown under the paid flag by mistake.
  if (pilot !== undefined && typeof pilot !== 'boolean') return null;
  if (!isText(name, 60) || !isRecord(offer) || !isText(offer.en, 400) || !isText(offer.ar, 400)) return null;
  if (typeof phone !== 'string' || !PHONE.test(phone) || !isWebsite(website)) return null;
  if (!isRecord(logo) || typeof logo.src !== 'string' || !LOGO.test(logo.src) || !isSize(logo.width) || !isSize(logo.height)) return null;
  return { id, name, offer: { en: offer.en, ar: offer.ar }, phone, website, logo: { src: logo.src, width: logo.width, height: logo.height }, ...(pilot === true ? { pilot } : {}) };
}

/**
 * Read a list that came over the network or out of storage. A bad entry is dropped alone. Null means this is no
 * list we can use, which is different from an empty one: an empty list takes every partner down.
 */
export function parsePartners(value: unknown): Partner[] | null {
  if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.partners)) return null;
  const seen = new Set<string>();
  const partners = value.partners.slice(0, MOST).flatMap(entry => {
    const partner = parsePartner(entry);
    if (!partner || seen.has(partner.id)) return [];
    seen.add(partner.id);
    return [partner];
  });
  return partners.length === 0 && value.partners.length > 0 ? null : partners;
}

/** The list as it was when this copy of the app was built. */
export const PARTNERS: Partner[] = parsePartners(built) ?? [];

type Fetcher = (url: string, init: RequestInit) => Promise<Pick<Response, 'ok' | 'json'>>;

/** The list as the website has it now, or null when it cannot be read. Nothing about the person is sent. */
export async function fetchPartners(base: string = apiBase(), fetcher: Fetcher = fetch): Promise<Partner[] | null> {
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 8000);
  try {
    const response = await fetcher(apiUrl(PARTNERS_PATH, base), { cache: 'no-cache', credentials: 'omit', signal: stop.signal });
    return response.ok ? parsePartners(await response.json()) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

// The last list read is kept, so a partner who was taken down does not come back when the phone is offline.
export function savedPartners(store: KeyValueStore | undefined): Partner[] | null {
  try { return parsePartners(JSON.parse(store?.getItem(KEY) ?? 'null')); } catch { return null; }
}

export function savePartners(store: KeyValueStore | undefined, partners: Partner[]): void {
  try { store?.setItem(KEY, JSON.stringify({ version: 1, partners })); } catch { /* the list still shows for this visit */ }
}

/** A logo this copy of the app carries comes from the app. One added since comes from the website. */
export function logoSrc(partner: Partner, base: string = apiBase()): string {
  return PARTNERS.some(carried => carried.logo.src === partner.logo.src) ? partner.logo.src : apiUrl(partner.logo.src, base);
}
