/**
 * The kinds of place that help someone get through the day, in the groups the filters show. A person looks for
 * "a plumber" or "a school", not for a map tag, so every kind is something they would say.
 */
export const PLACE_GROUPS = [
  { id: 'money', kinds: ['fawry', 'bank', 'office', 'post', 'police'] },
  { id: 'shops', kinds: ['supermarket', 'kiosk', 'bakery', 'pharmacy', 'copy', 'hardware'] },
  { id: 'learning', kinds: ['school', 'nursery', 'university'] },
  { id: 'health', kinds: ['hospital', 'clinic'] },
  { id: 'repair', kinds: ['plumber', 'electrician', 'carpenter', 'hvac', 'painter', 'locksmith'] },
  { id: 'home', kinds: ['cleaning', 'domestic', 'pest', 'mover', 'laundry'] },
  { id: 'cars', kinds: ['mechanic', 'fuel'] },
] as const;

export type PlaceGroup = (typeof PLACE_GROUPS)[number]['id'];
export type PlaceKind = (typeof PLACE_GROUPS)[number]['kinds'][number];
export const PLACE_KINDS: readonly PlaceKind[] = PLACE_GROUPS.flatMap(group => [...group.kinds]);

/**
 * Kinds found only in the built-in directory (Overture open data). The shared-places table accepts a fixed list of
 * kinds (user_places_kind_check), so a person cannot add a place of these from the app.
 */
export const DIRECTORY_ONLY_KINDS: readonly PlaceKind[] = ['cleaning', 'domestic', 'pest', 'mover', 'laundry', 'painter', 'locksmith'];

/** The groups and kinds the add-a-place picker offers: every kind except the directory-only ones. */
export const ADDABLE_GROUPS: { id: PlaceGroup; kinds: PlaceKind[] }[] = PLACE_GROUPS
  .map(group => ({ id: group.id, kinds: (group.kinds as readonly PlaceKind[]).filter(kind => !DIRECTORY_ONLY_KINDS.includes(kind)) }))
  .filter(group => group.kinds.length > 0);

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
