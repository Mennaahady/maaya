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
  /** `osm` places come from OpenStreetMap and are not checked by us. `user` places were added in this page. */
  source: 'osm' | 'user';
};

export type LatLng = { lat: number; lng: number };
export type Bbox = { south: number; west: number; north: number; east: number };
