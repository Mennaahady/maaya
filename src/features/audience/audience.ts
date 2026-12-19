import type { KeyValueStore } from '@/features/journey/storage';
import type { PlaceKind } from '@/features/places/types';

/** Who the person is, so the app can show what fits them. Chosen by the person, never guessed. */
export const AUDIENCES = ['egyptian', 'tourist', 'expat'] as const;
export type Audience = (typeof AUDIENCES)[number];

export const AUDIENCE_KEY = 'maaya.audience.v1';

export const isAudience = (value: unknown): value is Audience => typeof value === 'string' && (AUDIENCES as readonly string[]).includes(value);

/** Which kinds of place start switched on in the places view. A starting point only: the person can change it. */
export const PLACE_DEFAULTS: Record<Audience, PlaceKind[]> = {
  egyptian: ['fawry', 'copy', 'bank', 'office', 'supermarket', 'pharmacy', 'kiosk'],
  tourist: ['bank', 'supermarket', 'kiosk', 'pharmacy', 'hospital'],
  expat: ['fawry', 'copy', 'bank', 'office', 'supermarket', 'kiosk', 'pharmacy', 'school', 'clinic'],
};

/** Before a person says who they are: the everyday things most people look for. */
export const PLACE_DEFAULTS_UNSET: PlaceKind[] = ['fawry', 'copy', 'bank', 'office', 'supermarket', 'kiosk', 'pharmacy', 'clinic', 'school'];

export function parseAudience(raw: string | null): Audience | null {
  return isAudience(raw) ? raw : null;
}

// Storage can be missing or blocked. None of that may break the page.
export function loadAudience(store: KeyValueStore | undefined): Audience | null {
  try { return parseAudience(store?.getItem(AUDIENCE_KEY) ?? null); } catch { return null; }
}

export function saveAudience(store: KeyValueStore | undefined, audience: Audience | null): void {
  try {
    if (!store) return;
    if (audience) store.setItem(AUDIENCE_KEY, audience);
    else store.removeItem(AUDIENCE_KEY);
  } catch { /* the choice still works for this visit */ }
}
