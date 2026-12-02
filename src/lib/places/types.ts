/**
 * The kinds of place that help someone get through the day, in the groups the filters show. A person looks for
 * "a plumber" or "a school", not for a map tag, so every kind is something they would say.
 */
export const PLACE_GROUPS = [
  { id: 'money', kinds: ['fawry', 'bank', 'office', 'post', 'police'] },
  { id: 'shops', kinds: ['supermarket', 'kiosk', 'bakery', 'pharmacy', 'copy', 'hardware'] },
  { id: 'learning', kinds: ['school', 'nursery', 'university'] },
  { id: 'health', kinds: ['hospital', 'clinic'] },
  { id: 'repair', kinds: ['plumber', 'electrician', 'carpenter', 'hvac'] },
  { id: 'cars', kinds: ['mechanic', 'fuel'] },
] as const;

export type PlaceGroup = (typeof PLACE_GROUPS)[number]['id'];
export type PlaceKind = (typeof PLACE_GROUPS)[number]['kinds'][number];
export const PLACE_KINDS: readonly PlaceKind[] = PLACE_GROUPS.flatMap(group => [...group.kinds]);

/** The group a kind is listed under. */
export const groupOf = (kind: PlaceKind): PlaceGroup => PLACE_GROUPS.find(group => (group.kinds as readonly string[]).includes(kind))?.id ?? 'shops';

export type Place = {
  id: string;
  kind: PlaceKind;
  nameEn?: string;
  nameAr?: string;
  lat: number;
  lng: number;
  /**
   * `osm` places come from OpenStreetMap and are not checked by us. `user` places were added in this page only.
   * `shared` places were added by a signed-in person and live on the server. `directory` places come from the
   * Overture Maps open dataset, built into this site (see directory.ts), and are not checked by us either.
   */
  source: 'osm' | 'directory' | 'user' | 'shared';
  /** Directory places only: a business phone number from the open listing, and how sure the dataset is the place exists (0 to 100). */
  phone?: string;
  confidence?: number;
  /** Shared places only: the server id, and how many other people have confirmed it. */
  sharedId?: string;
  confirmations?: number;
  /** Shared places only: still waiting for confirmations or a moderator, so shown as unconfirmed. */
  pending?: boolean;
};

export type LatLng = { lat: number; lng: number };
export type Bbox = { south: number; west: number; north: number; east: number };
