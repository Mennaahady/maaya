'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import type { LatLng, Place } from '@/lib/places/types';

export type PlacesMapProps = {
  center: LatLng;
  zoom: number;
  places: Place[];
  label: string;
  /** Called when the person stops moving or zooming the map. */
  onMove: (center: LatLng, zoom: number) => void;
  /** Moves the map when this changes (for example after "use my location"). */
  focus?: { point: LatLng; nonce: number } | null;
};

const KIND_COLOR: Record<Place['kind'], string> = {
  fawry: '#F36C51',
  copy: '#782679',
  bank: '#371144',
  office: '#B94029',
  supermarket: '#FD9C5F',
};

function markerIcon(place: Place) {
  const color = KIND_COLOR[place.kind];
  return L.divIcon({
    className: 'place-pin',
    html: `<span style="background:${color}"></span>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

export default function PlacesMap({ center, zoom, places, label, onMove, focus }: PlacesMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const moveHandler = useRef(onMove);

  useEffect(() => { moveHandler.current = onMove; }, [onMove]);

  useEffect(() => {
    if (!container.current || map.current) return;
    const instance = L.map(container.current, { center: [center.lat, center.lng], zoom, zoomControl: true, attributionControl: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
    }).addTo(instance);
    layer.current = L.layerGroup().addTo(instance);
    instance.on('moveend', () => {
      const at = instance.getCenter();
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
    for (const place of places) {
      const name = place.nameEn ?? place.nameAr ?? '';
      L.marker([place.lat, place.lng], { icon: markerIcon(place), title: name, keyboard: false }).addTo(group);
    }
  }, [places]);

  useEffect(() => {
    if (focus && map.current) map.current.setView([focus.point.lat, focus.point.lng], Math.max(map.current.getZoom(), 15));
  }, [focus]);

  return <div ref={container} className="places-map" role="application" aria-label={label} />;
}
