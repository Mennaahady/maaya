import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { parseBackendConfig } from '@/infrastructure/backend/config';
import { PARTNERS, parsePartners, type Partner } from './partners';

type Env = Record<string, string | undefined>;

/** A row of the `partners` table, as the live-partners policy lets anyone read it. */
export type PartnerRow = {
  id: string; name: string; offer_en: string; offer_ar: string; phone: string; website: string;
  logo_path: string; logo_width: number; logo_height: number; pilot: boolean; topics: string[] | null; rank: number;
};

const COLUMNS = 'id, name, offer_en, offer_ar, phone, website, logo_path, logo_width, logo_height, pilot, topics, rank';

/** The rows as the list the app reads. A bad row is dropped alone; the order is the owner's rank, then the id. */
export function rowsToPartners(rows: PartnerRow[]): Partner[] {
  const sorted = [...rows].sort((a, b) => a.rank - b.rank || a.id.localeCompare(b.id));
  return parsePartners({
    version: 1,
    partners: sorted.map(row => ({
      id: row.id, name: row.name, offer: { en: row.offer_en, ar: row.offer_ar }, phone: row.phone, website: row.website,
      logo: { src: row.logo_path, width: row.logo_width, height: row.logo_height },
      ...(row.pilot ? { pilot: true } : {}),
      ...(row.topics?.length ? { topics: row.topics } : {}),
    })),
  }) ?? [];
}

export type PartnerSource = () => Promise<Partner[]>;

/**
 * The live partners: the database when it answers, the copy built into this version when it cannot (no settings,
 * the table not made yet, a network error). An answer is kept for a minute, so a busy hour asks the database little.
 */
export function partnerSource(read: (() => Promise<PartnerRow[] | null>) | null, now: () => number = Date.now, keepMs = 60_000): PartnerSource {
  let kept: { at: number; partners: Partner[] } | null = null;
  return async () => {
    if (!read) return PARTNERS;
    if (kept && now() - kept.at < keepMs) return kept.partners;
    let rows: PartnerRow[] | null = null;
    try { rows = await read(); } catch { rows = null; }
    if (!rows) return kept?.partners ?? PARTNERS;
    kept = { at: now(), partners: rowsToPartners(rows) };
    return kept.partners;
  };
}

/** Reads the table with the public key: the policy shows only the listings that are live today. */
export function partnerSourceFromEnv(env: Env = process.env): PartnerSource {
  const config = parseBackendConfig(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!config) return partnerSource(null);
  const client: SupabaseClient = createClient(config.url, config.anonKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return partnerSource(async () => {
    const { data, error } = await client.from('partners').select(COLUMNS);
    return error ? null : (data as PartnerRow[]);
  });
}

/** A logo uploaded to the partner-logos bucket, by file name. Null for any other name. */
export function logoUrl(file: string, env: Env = process.env): string | null {
  const config = parseBackendConfig(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!config || !/^[a-z0-9-]+\.(svg|png|webp|jpg)$/.test(file)) return null;
  return `${config.url}/storage/v1/object/public/partner-logos/${file}`;
}

export const LOGO_TYPES: Record<string, string> = { svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg' };

/** One shared source for the server, so the list route and the tap route agree. */
export const livePartners: PartnerSource = partnerSourceFromEnv();
