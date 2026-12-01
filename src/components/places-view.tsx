'use client';

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import type { Language } from '@/lib/i18n/direction';
import { PLACE_DEFAULTS, type Audience } from '@/lib/audience/audience';
import { bboxAround, directionsUrl, distanceMeters, formatDistance, isValidPoint } from '@/lib/places/geo';
import { fetchPlaces } from '@/lib/places/overpass';
import type { RatingResponse } from '@/lib/reviews/handler';
import { rankPlaces, summarizeRatings, type PlaceRatingReport, type RankMode, type RatingSummary } from '@/lib/reviews/ratings';
import { PLACE_KINDS, type LatLng, type Place, type PlaceKind } from '@/lib/places/types';
import { placesCopy } from './places-copy';

const PlacesMap = lazy(() => import('./places-map'));

/** Cairo, near Tahrir. Only the starting view of the map, never a claim about where the person is. */
const CAIRO: LatLng = { lat: 30.0444, lng: 31.2357 };
const SEARCH_RADIUS_M = 1500;

type Status = 'idle' | 'loading' | 'error' | 'done';
type Geo = 'idle' | 'asking' | 'denied' | 'unavailable';

export function PlacesView({ language, audience = null, ratings = [], onBack }: { language: Language; audience?: Audience | null; /** Ratings from people. Empty until accounts exist. */ ratings?: PlaceRatingReport[]; onBack: () => void }) {
  const t = placesCopy[language];
  const locale = language === 'ar' ? 'ar-EG' : 'en';
  const numbers = new Intl.NumberFormat(locale);

  const [center, setCenter] = useState<LatLng>(CAIRO);
  const [zoom, setZoom] = useState(13);
  const [kinds, setKinds] = useState<PlaceKind[]>(audience ? [...PLACE_DEFAULTS[audience]] : [...PLACE_KINDS]);
  const [found, setFound] = useState<Place[]>([]);
  const [mine, setMine] = useState<Place[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const [geo, setGeo] = useState<Geo>('idle');
  const [me, setMe] = useState<LatLng | null>(null);
  const [searchedAt, setSearchedAt] = useState<LatLng | null>(null);
  const [focus, setFocus] = useState<{ point: LatLng; nonce: number } | null>(null);
  const [addKind, setAddKind] = useState<PlaceKind>('fawry');
  const [addName, setAddName] = useState('');
  const [addedNotice, setAddedNotice] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const [rankMode, setRankMode] = useState<RankMode>('closest');
  const [licensed, setLicensed] = useState<Record<string, 'loading' | 'error' | RatingResponse>>({});

  useEffect(() => () => controller.current?.abort(), []);

  function toggle(kind: PlaceKind) {
    setKinds(current => (current.includes(kind) ? current.filter(k => k !== kind) : [...current, kind]));
  }

  async function search() {
    if (kinds.length === 0) return;
    controller.current?.abort();
    const next = new AbortController();
    controller.current = next;
    setStatus('loading');
    const at = center;
    try {
      const places = await fetchPlaces(bboxAround(at, SEARCH_RADIUS_M), kinds, undefined, next.signal);
      if (next.signal.aborted) return;
      setFound(places);
      setSearchedAt(at);
      setStatus('done');
    } catch {
      if (next.signal.aborted) return;
      setStatus('error');
    }
  }

  // Location is asked for only when the person presses the button. It is kept in this page's memory and never sent to us.
  function locate() {
    if (typeof navigator === 'undefined' || !navigator.geolocation) { setGeo('unavailable'); return; }
    setGeo('asking');
    navigator.geolocation.getCurrentPosition(
      position => {
        const point = { lat: position.coords.latitude, lng: position.coords.longitude };
        if (!isValidPoint(point)) { setGeo('unavailable'); return; }
        setMe(point);
        setCenter(point);
        setFocus({ point, nonce: Date.now() });
        setGeo('idle');
      },
      error => setGeo(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable'),
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  function addPlace(event: React.FormEvent) {
    event.preventDefault();
    const name = addName.trim().slice(0, 60);
    const place: Place = {
      id: `user-${Date.now()}-${mine.length}`,
      kind: addKind,
      nameEn: name && /[A-Za-z]/.test(name) ? name : undefined,
      nameAr: name && /[؀-ۿ]/.test(name) ? name : undefined,
      lat: center.lat,
      lng: center.lng,
      source: 'user',
    };
    if (name && !place.nameEn && !place.nameAr) place.nameEn = name;
    setMine(current => [...current, place]);
    setAddName('');
    setAddedNotice(true);
  }

  const all = useMemo(() => [...found, ...mine].filter(place => kinds.includes(place.kind)), [found, mine, kinds]);
  const origin = me ?? searchedAt ?? center;
  const summaries = useMemo(() => {
    const now = new Date();
    return Object.fromEntries(all.map(place => [place.id, summarizeRatings(ratings, place.id, now)])) as Record<string, RatingSummary>;
  }, [all, ratings]);
  const anyRated = Object.values(summaries).some(summary => summary.status === 'ok');
  const sorted = useMemo(
    () => rankPlaces(all.map(place => ({ place, meters: distanceMeters(origin, place) })), summaries, anyRated ? rankMode : 'closest'),
    [all, origin, summaries, rankMode, anyRated],
  );

  async function showLicensed(place: Place, name: string) {
    setLicensed(current => ({ ...current, [place.id]: 'loading' }));
    try {
      const response = await fetch('/api/place-rating', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, lat: place.lat, lng: place.lng }) });
      if (!response.ok) throw new Error(String(response.status));
      const data = (await response.json()) as RatingResponse;
      setLicensed(current => ({ ...current, [place.id]: data }));
    } catch {
      setLicensed(current => ({ ...current, [place.id]: 'error' }));
    }
  }

  const nameOf = (place: Place) => (language === 'ar' ? place.nameAr ?? place.nameEn : place.nameEn ?? place.nameAr) ?? t.unnamed;
  const geoMessage = geo === 'asking' ? t.locating : geo === 'denied' ? t.locateDenied : geo === 'unavailable' ? t.locateUnavailable : '';

  return (
    <div className="view places">
      <button type="button" className="btn ghost back" onClick={onBack}>{t.back}</button>
      <h2 id="view-title" tabIndex={-1} className="view-title">{t.title}</h2>
      <p className="lede dark">{t.lead}</p>

      <fieldset className="kinds">
        <legend>{t.kindsLabel}</legend>
        <div className="chips">
          {PLACE_KINDS.map(kind => (
            <label key={kind} className={kinds.includes(kind) ? `chip kind-${kind} on` : `chip kind-${kind}`}>
              <input type="checkbox" checked={kinds.includes(kind)} onChange={() => toggle(kind)} />
              <span className="chip-dot" aria-hidden="true" />{t.kinds[kind]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="places-map-wrap">
        <Suspense fallback={<div className="places-map places-map-loading" aria-hidden="true" />}>
          <PlacesMap center={center} zoom={zoom} places={all} label={t.mapLabel} focus={focus} onMove={(point, level) => { setCenter(point); setZoom(level); }} />
        </Suspense>
      </div>

      <div className="actions">
        <button type="button" className="btn" onClick={search} disabled={status === 'loading' || kinds.length === 0}>
          {status === 'loading' ? t.searching : t.search}
        </button>
        <button type="button" className="btn ghost" onClick={locate} disabled={geo === 'asking'}>{t.locate}</button>
      </div>
      <p className="hint">{t.searchHint}</p>
      <p className="hint">{t.privacy}</p>
      {kinds.length === 0 && <p className="error" role="alert">{t.noKinds}</p>}
      {geoMessage && <p className="notice" role="status">{geoMessage}</p>}
      {status === 'error' && <p className="error summary" role="alert">{t.searchFailed}</p>}

      <section aria-labelledby="places-list-title" className="places-list">
        <h3 id="places-list-title">{t.listTitle}{status === 'done' || mine.length > 0 ? ` · ${numbers.format(sorted.length)} ${t.found}` : ''}</h3>
        {anyRated && (
          <div className="sort" role="group" aria-label={t.sortLabel}>
            {(['closest', 'rated'] as const).map(mode => (
              <button key={mode} type="button" className={rankMode === mode ? 'chip on' : 'chip'} aria-pressed={rankMode === mode} onClick={() => setRankMode(mode)}>{mode === 'closest' ? t.sortClosest : t.sortRated}</button>
            ))}
          </div>
        )}
        {sorted.length > 0 && !anyRated && <p className="hint">{t.noPeopleRatings}</p>}
        <div aria-live="polite">
          {sorted.length === 0 ? (
            <p className="gap">{status === 'done' ? t.noneFound : t.beforeSearch}</p>
          ) : (
            <ul>
              {sorted.map(({ place, meters }) => (
                <li key={place.id} className={`place kind-${place.kind}`}>
                  <span className="chip-dot" aria-hidden="true" />
                  <div className="place-body">
                    <p className="place-name" dir="auto"><b>{nameOf(place)}</b> <span className="place-kind">{t.kinds[place.kind]}</span></p>
                    <p className="hint">{formatDistance(meters, locale)} · {place.source === 'osm' ? t.fromOsm : t.fromYou}</p>
                    {summaries[place.id]?.status === 'ok' && (() => { const s = summaries[place.id] as Extract<RatingSummary, { status: 'ok' }>; return <p className="place-rating">{t.peopleRating.replace('{mean}', numbers.format(s.mean)).replace('{count}', numbers.format(s.count))}</p>; })()}
                    {place.source === 'osm' && (place.nameEn || place.nameAr) && (() => {
                      const entry = licensed[place.id];
                      if (!entry) return <button type="button" className="link-btn" onClick={() => showLicensed(place, (place.nameEn ?? place.nameAr) as string)}>{t.googleShow}</button>;
                      if (entry === 'loading') return <p className="hint">{t.googleLoading}</p>;
                      if (entry === 'error' || entry.kind === 'unavailable') return <p className="hint">{t.googleUnavailable}</p>;
                      if (entry.kind === 'none') return <p className="hint">{t.googleNone}</p>;
                      return <p className="place-rating">{t.googleResult.replace('{rating}', numbers.format(entry.rating.rating)).replace('{count}', numbers.format(entry.rating.count))} · <a href={entry.rating.url} target="_blank" rel="noreferrer">Google</a><br /><span className="hint">{t.googleNote}</span></p>;
                    })()}
                  </div>
                  <a className="place-go" href={directionsUrl(place)} target="_blank" rel="noreferrer">{t.directions}</a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <p className="hint">{t.caution} {t.attribution}</p>
      </section>

      <form className="add-place" onSubmit={addPlace} aria-labelledby="add-title">
        <h3 id="add-title">{t.addTitle}</h3>
        <p className="hint">{t.addHint}</p>
        <div className="field">
          <label htmlFor="add-kind">{t.addKind}</label>
          <select id="add-kind" value={addKind} onChange={e => setAddKind(e.target.value as PlaceKind)}>
            {PLACE_KINDS.map(kind => <option key={kind} value={kind}>{t.kinds[kind]}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="add-name">{t.addName}</label>
          <input id="add-name" type="text" maxLength={60} value={addName} onChange={e => setAddName(e.target.value)} />
        </div>
        <button type="submit" className="btn ghost">{t.addButton}</button>
        {addedNotice && <p className="notice" role="status">{t.added}</p>}
      </form>
    </div>
  );
}
