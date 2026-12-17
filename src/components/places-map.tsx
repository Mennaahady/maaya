'use client';

import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { cluster } from '@/features/places/cluster';
import { groupOf, type LatLng, type Place } from '@/features/places/types';

export type PlacesMapProps = {
  center: LatLng;
  zoom: number;
  places: Place[];
  label: string;
  /** Called when the person stops moving or zooming the map. */
  onMove: (center: LatLng, zoom: number) => void;
  /** The language's numerals, for the count on a group of places. */
  locale?: string;
  /** True when pictures of the map are not arriving. */
  onTiles?: (failed: boolean) => void;
  /** Moves the map when this changes (for example after "use my location"). */
  focus?: { point: LatLng; nonce: number } | null;
};

function markerIcon(place: Place) {
  // The colour comes from a class, not an inline style, so a strict Content-Security-Policy can forbid inline styles.
  return L.divIcon({
    className: 'place-pin',
    html: `<span class="group-${groupOf(place.kind)}"></span>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

export default function PlacesMap({ center, zoom, places, label, onMove, focus, locale = 'en', onTiles }: PlacesMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const moveHandler = useRef(onMove);
  const tileHandler = useRef(onTiles);
  const [level, setLevel] = useState(zoom);

  useEffect(() => { moveHandler.current = onMove; tileHandler.current = onTiles; }, [onMove, onTiles]);

  useEffect(() => {
    if (!container.current || map.current) return;
    const instance = L.map(container.current, { center: [center.lat, center.lng], zoom, zoomControl: true, attributionControl: true });
    const tiles = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
    }).addTo(instance);
    tiles.on('tileerror', () => tileHandler.current?.(true));
    tiles.on('tileload', () => tileHandler.current?.(false));
    layer.current = L.layerGroup().addTo(instance);
    instance.on('moveend', () => {
      const at = instance.getCenter();
      setLevel(instance.getZoom());
      moveHandler.current({ lat: at.lat, lng: at.lng }, instance.getZoom());
    });
    map.current = instance;
    return () => { instance.remove(); map.current = null; layer.current = null; };
    // The map is created once. Later changes arrive through the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const group = layer.current;
    if (!group) return;
    group.clearLayers();
    const numbers = new Intl.NumberFormat(locale);
    // Pins that would cover each other are one counted pin, which opens them up when pressed. The list below has them all.
    for (const { point, places: together } of cluster(places, level)) {
      if (together.length === 1) {
        const [place] = together;
        L.marker([place.lat, place.lng], { icon: markerIcon(place), title: place.nameEn ?? place.nameAr ?? '', keyboard: false }).addTo(group);
        continue;
      }
      const count = numbers.format(together.length);
      L.marker([point.lat, point.lng], { icon: L.divIcon({ className: 'place-cluster', html: `<span>${count}</span>`, iconSize: [44, 44], iconAnchor: [22, 22] }), title: count, keyboard: false })
        .on('click', () => map.current?.setView([point.lat, point.lng], Math.min(level + 2, 18)))
        .addTo(group);
    }
  }, [places, level, locale]);

  useEffect(() => {
    if (focus && map.current) map.current.setView([focus.point.lat, focus.point.lng], Math.max(map.current.getZoom(), 15));
  }, [focus]);

  return <div ref={container} className="places-map" role="application" aria-label={label} />;
}
