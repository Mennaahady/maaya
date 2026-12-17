import type { LatLng, Place } from './types';

/** How close, on screen, two pins have to be before they are drawn as one. */
const CLOSE_PX = 44;
/** From this zoom on, every place has its own pin: there is no closer view to separate them with. */
const APART_FROM = 17;

export type Cluster = { point: LatLng; places: Place[] };

/** A place's position in the map's own pixels at a zoom level (the usual web map projection). */
function pixels({ lat, lng }: LatLng, zoom: number) {
  const size = 256 * 2 ** zoom;
  const sin = Math.sin((lat * Math.PI) / 180);
  return { x: ((lng + 180) / 360) * size, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size };
}

type Group = { places: Place[]; lat: number; lng: number; x: number; y: number };

/** Two groups as one, drawn at the middle of all their places. */
function merge(a: Group, b: Group): Group {
  const places = [...a.places, ...b.places];
  const middle = (one: number, two: number) => (one * a.places.length + two * b.places.length) / places.length;
  return { places, lat: middle(a.lat, b.lat), lng: middle(a.lng, b.lng), x: middle(a.x, b.x), y: middle(a.y, b.y) };
}

const close = (a: Group, b: Group) => Math.hypot(a.x - b.x, a.y - b.y) < CLOSE_PX;

/** Places that would cover each other on screen, grouped, until no two groups are drawn on top of each other. */
export function cluster(places: Place[], zoom: number): Cluster[] {
  if (zoom >= APART_FROM) return places.map(place => ({ point: { lat: place.lat, lng: place.lng }, places: [place] }));
  const groups: Group[] = [];
  for (const place of places) {
    let next: Group = { places: [place], lat: place.lat, lng: place.lng, ...pixels(place, zoom) };
    // A merge moves the middle, which can bring it close to another group, so look again after each one.
    for (let i = groups.findIndex(group => close(group, next)); i >= 0; i = groups.findIndex(group => close(group, next))) {
      next = merge(groups.splice(i, 1)[0], next);
    }
    groups.push(next);
  }
  return groups.map(group => ({ point: { lat: group.lat, lng: group.lng }, places: group.places }));
}
