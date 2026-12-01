/** The kinds of place that help someone finish a task. Order is the order shown in the filters. */
export const PLACE_KINDS = ['fawry', 'copy', 'bank', 'office', 'supermarket'] as const;
export type PlaceKind = (typeof PLACE_KINDS)[number];

export type Place = {
  id: string;
  kind: PlaceKind;
  nameEn?: string;
  nameAr?: string;
  lat: number;
  lng: number;
  /**
   * `osm` places come from OpenStreetMap and are not checked by us. `user` places were added in this page only.
   * `shared` places were added by a signed-in person and live on the server.
   */
  source: 'osm' | 'user' | 'shared';
  /** Shared places only: the server id, and how many other people have confirmed it. */
  sharedId?: string;
  confirmations?: number;
  /** Shared places only: still waiting for confirmations or a moderator, so shown as unconfirmed. */
  pending?: boolean;
};

export type LatLng = { lat: number; lng: number };
export type Bbox = { south: number; west: number; north: number; east: number };
