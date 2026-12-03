'use client';

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { Language } from '@/lib/i18n/direction';
import type { Backend } from '@/lib/backend/backend';
import { PLACE_DEFAULTS, PLACE_DEFAULTS_UNSET, type Audience } from '@/lib/audience/audience';
import { apiUrl } from '@/lib/http/api-base';
import { getPosition } from '@/lib/native/location';
import { bboxAround, directionsUrl, distanceMeters, formatDistance, isValidPoint } from '@/lib/places/geo';
import { fetchDirectory, mergePlaces } from '@/lib/places/directory';
import { fetchPlaces } from '@/lib/places/overpass';
import type { RatingResponse } from '@/lib/reviews/handler';
import { rankPlaces, summarizeRatings, type PlaceRatingReport, type RankMode, type RatingSummary } from '@/lib/reviews/ratings';
import type { PlaceChoice } from '@/lib/places/intent';
import { groupOf, PLACE_GROUPS, type LatLng, type Place, type PlaceKind } from '@/lib/places/types';
import { placesCopy } from './places-copy';
import { Dropdown } from './dropdown';
import { BlockButton } from './block-button';
import { peopleCopy } from './people-copy';
import { ReportButton } from './report-button';

const PlacesMap = lazy(() => import('./places-map'));

/** Cairo, near Tahrir. Only the starting view of the map, never a claim about where the person is. */
const CAIRO: LatLng = { lat: 30.0444, lng: 31.2357 };
const SEARCH_RADIUS_M = 1500;
/** How many places the list and the map show at first. A dense area can have a thousand, so the rest wait behind "show more". */
const PAGE = 40;
/** The dropdown's choices: the everyday set for this person, one whole group, or one kind. */
type Choice = 'common' | PlaceChoice;

function kindsFor(choice: Choice, audience: Audience | null): PlaceKind[] {
  if (choice === 'common') return [...(audience ? PLACE_DEFAULTS[audience] : PLACE_DEFAULTS_UNSET)];
  const group = PLACE_GROUPS.find(item => `group:${item.id}` === choice);
  return group ? [...group.kinds] : [choice as PlaceKind];
}

type Status = 'idle' | 'loading' | 'error' | 'done';
type Geo = 'idle' | 'asking' | 'denied' | 'unavailable';

type Props = {
  language: Language;
  audience?: Audience | null;
  /** Extra ratings from people, on top of the ones fetched from the server. */
  ratings?: PlaceRatingReport[];
  /** With a backend, places people added are shown, and a signed-in person can rate, confirm, add and report. */
  backend?: Backend | null;
  signedIn?: boolean;
  onSignIn?: () => void;
  onBack: () => void;
  /** What the person asked for in the ask box. The view opens on it and lists the built-in directory at once. */
  asked?: PlaceChoice | null;
};

export function PlacesView({ language, audience = null, ratings = [], backend = null, signedIn = false, onSignIn, onBack, asked = null }: Props) {
  const t = placesCopy[language];
  const locale = language === 'ar' ? 'ar-EG' : 'en';
  const numbers = new Intl.NumberFormat(locale);

  const [center, setCenter] = useState<LatLng>(CAIRO);
  const [zoom, setZoom] = useState(13);
  const [choice, setChoice] = useState<Choice>(asked ?? 'common');
  // True while the list holds only the built-in directory, shown on arrival without asking any outside server.
  const [directoryOnly, setDirectoryOnly] = useState(false);
  // Kinds of places the person added themselves stay visible whatever the dropdown says, until they pick again.
  const [addedKinds, setAddedKinds] = useState<PlaceKind[]>([]);
  const [searchedKinds, setSearchedKinds] = useState<PlaceKind[]>([]);
  const kinds = useMemo(() => [...new Set([...kindsFor(choice, audience), ...addedKinds])], [choice, audience, addedKinds]);
  const [found, setFound] = useState<Place[]>([]);
  const [mine, setMine] = useState<Place[]>([]);
  const [status, setStatus] = useState<Status>('idle');
  const [geo, setGeo] = useState<Geo>('idle');
  const [me, setMe] = useState<LatLng | null>(null);
  const [searchedAt, setSearchedAt] = useState<LatLng | null>(null);
  const [outside, setOutside] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const [focus, setFocus] = useState<{ point: LatLng; nonce: number } | null>(null);
  const [addKind, setAddKind] = useState<PlaceKind>('fawry');
  const [addName, setAddName] = useState('');
  const [addedNotice, setAddedNotice] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const [rankMode, setRankMode] = useState<RankMode>('closest');
  const [shared, setShared] = useState<Place[]>([]);
  const [blockedNotice, setBlockedNotice] = useState(false);
  const [serverRatings, setServerRatings] = useState<PlaceRatingReport[]>([]);
  const [myStars, setMyStars] = useState<Record<string, number>>({});
  const [rating, setRating] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, { kind: 'ok' | 'error'; text: string }>>({});
  const [addMessage, setAddMessage] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  const [licensed, setLicensed] = useState<Record<string, 'loading' | 'error' | RatingResponse>>({});

  useEffect(() => () => controller.current?.abort(), []);

  // Someone who asked for a place sees the directory around the middle of the map straight away. The directory is
  // part of this site, so nothing is sent anywhere: OpenStreetMap is asked only when they press the button.
  useEffect(() => {
    if (!asked) return;
    let gone = false;
    const wanted = kindsFor(asked, audience);
    fetchDirectory(bboxAround(CAIRO, SEARCH_RADIUS_M), wanted)
      .then(result => {
        if (gone) return;
        setFound(result.places);
        setSearchedAt(CAIRO);
        setSearchedKinds(wanted);
        setStatus('done');
        setDirectoryOnly(true);
      })
      .catch(() => { /* the button still searches */ });
    return () => { gone = true; };
    // Only on arrival: later choices are made on this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [asked]);

  function choose(next: Choice) {
    setChoice(next);
    setAddedKinds([]);
    setLimit(PAGE);
  }

  async function search() {
    controller.current?.abort();
    const next = new AbortController();
    controller.current = next;
    setStatus('loading');
    setLimit(PAGE);
    setSearchedKinds(kinds);
    setDirectoryOnly(false);
    const at = center;
    const box = bboxAround(at, SEARCH_RADIUS_M);
    // All three start together. The directory is built into this site, so it answers at once and is shown straight
    // away; the public OpenStreetMap servers can take many seconds, and their places join the list when they arrive.
    const settle = <T,>(promise: Promise<T>) => promise.then(value => ({ status: 'fulfilled' as const, value }), () => ({ status: 'rejected' as const }));
    const osmTask = settle(fetchPlaces(box, kinds, undefined, next.signal));
    const peopleTask = settle(backend ? backend.listPlaces(box) : Promise.resolve(null));
    const directory = await settle(fetchDirectory(box, kinds, undefined, next.signal));
    if (next.signal.aborted) return;
    const fromDirectory = directory.status === 'fulfilled' ? directory.value : null;
    setOutside(fromDirectory !== null && !fromDirectory.covered);
    if (fromDirectory && fromDirectory.places.length > 0) { setFound(fromDirectory.places); setSearchedAt(at); }
    const [osm, people] = await Promise.all([osmTask, peopleTask]);
    if (next.signal.aborted) return;
    const fromOsm = osm.status === 'fulfilled' || fromDirectory ? mergePlaces(fromDirectory?.places ?? [], osm.status === 'fulfilled' ? osm.value : []) : null;
    const fromPeople = people.status === 'fulfilled' && people.value && people.value.ok ? people.value.value.filter(place => kinds.includes(place.kind)) : [];
    setFound(fromOsm ?? []);
    setShared(fromPeople);
    setSearchedAt(at);
    // Places people added still show if the OpenStreetMap data did not load, with the error beside them.
    setStatus(fromOsm ? 'done' : 'error');
    if (backend) {
      const ids = [...(fromOsm ?? []), ...fromPeople].map(place => place.sharedId ?? place.id);
      const loaded = await backend.listPlaceRatings(ids);
      if (!next.signal.aborted && loaded.ok) setServerRatings(loaded.value);
    }
  }

  // The blocked place goes at once. The list is then asked again, because the same person may have added others.
  async function afterBlock(place: Place) {
    setBlockedNotice(true);
    setShared(current => current.filter(item => item.id !== place.id));
    if (!backend || !searchedAt) return;
    const result = await backend.listPlaces(bboxAround(searchedAt, SEARCH_RADIUS_M));
    if (result.ok) setShared(result.value.filter(item => searchedKinds.includes(item.kind)));
  }

  const note = (id: string, kind: 'ok' | 'error', text: string) => setNotes(current => ({ ...current, [id]: { kind, text } }));

  async function rate(place: Place, stars: number) {
    if (!backend) return;
    if (!signedIn) { note(place.id, 'error', t.signInToDo); return; }
    const result = await backend.ratePlace(place.sharedId ?? place.id, stars);
    if (result.ok) { setMyStars(current => ({ ...current, [place.id]: stars })); note(place.id, 'ok', t.rateThanks); } else note(place.id, 'error', t.rateFailed);
  }

  async function confirm(place: Place) {
    if (!backend || !place.sharedId) return;
    if (!signedIn) { note(place.id, 'error', t.signInToDo); return; }
    const result = await backend.confirmPlace(place.sharedId);
    if (result.ok) {
      setShared(current => current.map(item => (item.id === place.id ? { ...item, confirmations: (item.confirmations ?? 0) + 1 } : item)));
      note(place.id, 'ok', t.confirmThanks);
    } else note(place.id, 'error', t.confirmFailed);
  }

  // Location is asked for only when the person presses the button. It is kept in this page's memory and never sent to us.
  async function locate() {
    setGeo('asking');
    const result = await getPosition();
    if (!result.ok) { setGeo(result.reason); return; }
    if (!isValidPoint(result.point)) { setGeo('unavailable'); return; }
    setMe(result.point);
    setCenter(result.point);
    setFocus({ point: result.point, nonce: Date.now() });
    setGeo('idle');
  }

  async function addPlace(event: React.FormEvent) {
    event.preventDefault();
    const name = addName.trim().slice(0, 60);
    // A place the person adds must show on the map, so its kind is switched on if it was off.
    setAddedKinds(current => (kinds.includes(addKind) ? current : [...current, addKind]));
    // A signed-in person shares it through the server. It then waits as unconfirmed.
    if (backend && signedIn) {
      const result = await backend.addPlace({ kind: addKind, name, lat: center.lat, lng: center.lng });
      if (result.ok) {
        const isArabic = /[؀-ۿ]/.test(name);
        setShared(current => [...current, { id: `shared-new-${Date.now()}`, kind: addKind, nameEn: name && !isArabic ? name : undefined, nameAr: name && isArabic ? name : undefined, lat: center.lat, lng: center.lng, source: 'shared', pending: true, confirmations: 0 }]);
        setAddName('');
        setAddMessage({ kind: 'ok', text: t.addedShared });
      } else setAddMessage({ kind: 'error', text: t.addFailed });
      return;
    }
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

  const all = useMemo(() => [...found, ...shared, ...mine].filter(place => kinds.includes(place.kind)), [found, shared, mine, kinds]);
  const allRatings = useMemo(() => [...ratings, ...serverRatings], [ratings, serverRatings]);
  const origin = me ?? searchedAt ?? center;
  const summaries = useMemo(() => {
    const now = new Date();
    return Object.fromEntries(all.map(place => [place.id, summarizeRatings(allRatings, place.sharedId ?? place.id, now)])) as Record<string, RatingSummary>;
  }, [all, allRatings]);
  const anyRated = Object.values(summaries).some(summary => summary.status === 'ok');
  const sorted = useMemo(
    () => rankPlaces(all.map(place => ({ place, meters: distanceMeters(origin, place) })), summaries, anyRated ? rankMode : 'closest'),
    [all, origin, summaries, rankMode, anyRated],
  );

  const shown = useMemo(() => sorted.slice(0, limit), [sorted, limit]);

  async function showLicensed(place: Place, name: string) {
    setLicensed(current => ({ ...current, [place.id]: 'loading' }));
    try {
      const response = await fetch(apiUrl('/api/place-rating'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, lat: place.lat, lng: place.lng }) });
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

      <div className="kind-choice">
        <Dropdown
          label={t.kindsLabel}
          value={choice}
          onChange={next => choose(next as Choice)}
          groups={[
            { options: [{ value: 'common', label: t.common }] },
            ...PLACE_GROUPS.map(group => ({
              label: t.groups[group.id],
              options: [{ value: `group:${group.id}`, label: t.allIn.replace('{group}', t.groups[group.id]), dot: `group-${group.id}` }, ...group.kinds.map(kind => ({ value: kind, label: t.kinds[kind], dot: `group-${group.id}` }))],
            })),
          ]}
        />
        {choice === 'common' && <p className="hint">{kindsFor(choice, audience).map(kind => t.kinds[kind]).join(language === 'ar' ? '، ' : ', ')}</p>}
      </div>

      <div className="places-map-wrap">
        <Suspense fallback={<div className="places-map places-map-loading" aria-hidden="true" />}>
          <PlacesMap center={center} zoom={zoom} places={shown.map(item => item.place)} label={t.mapLabel} focus={focus} onMove={(point, level) => { setCenter(point); setZoom(level); }} />
        </Suspense>
      </div>

      <div className="actions">
        <button type="button" className="btn" onClick={search} disabled={status === 'loading'}>
          {status === 'loading' ? t.searching : t.search}
        </button>
        <button type="button" className="btn ghost" onClick={locate} disabled={geo === 'asking'}>{t.locate}</button>
      </div>
      <p className="hint">{t.searchHint}</p>
      <p className="hint">{t.privacy}</p>
      {directoryOnly && status === 'done' && <p className="notice" role="status">{t.directoryOnly}</p>}
      {/* Choosing never sends anything by itself: only the button does, so say when it is needed. */}
      {searchedAt && status !== 'loading' && kinds.some(kind => !searchedKinds.includes(kind) && !addedKinds.includes(kind)) && <p className="notice" role="status">{t.searchAgain}</p>}
      {outside && status !== 'idle' && status !== 'loading' && <p className="notice" role="status">{t.outsideDirectory}</p>}
      {geoMessage && <p className="notice" role="status">{geoMessage}</p>}
      {status === 'error' && <p className="error summary" role="alert">{t.searchFailed}</p>}

      <section aria-labelledby="places-list-title" className="places-list">
        <h3 id="places-list-title">{t.listTitle}{status === 'done' || sorted.length > 0 ? ` · ${numbers.format(sorted.length)} ${t.found}` : ''}</h3>
        {anyRated && (
          <div className="sort" role="group" aria-label={t.sortLabel}>
            {(['closest', 'rated'] as const).map(mode => (
              <button key={mode} type="button" className={rankMode === mode ? 'chip on' : 'chip'} aria-pressed={rankMode === mode} onClick={() => setRankMode(mode)}>{mode === 'closest' ? t.sortClosest : t.sortRated}</button>
            ))}
          </div>
        )}
        {sorted.length > 0 && !anyRated && <p className="hint">{t.noPeopleRatings}</p>}
        <div aria-live="polite">
          {blockedNotice && <p className="notice" role="status">{peopleCopy[language].blockDone}</p>}
          {sorted.length === 0 ? (
            <p className="gap">{status === 'done' ? t.noneFound : t.beforeSearch}</p>
          ) : (
            <ul>
              {shown.map(({ place, meters }) => (
                <li key={place.id} className={`place group-${groupOf(place.kind)}`}>
                  <span className="chip-dot" aria-hidden="true" />
                  <div className="place-body">
                    <p className="place-name" dir="auto"><b>{nameOf(place)}</b> <span className="place-kind">{t.kinds[place.kind]}</span></p>
                    <p className="hint">{formatDistance(meters, locale)} · {place.source === 'osm' ? t.fromOsm : place.source === 'directory' ? t.fromDirectory : place.source === 'shared' ? (place.pending ? t.fromSharedPending : t.fromSharedConfirmed).replace('{n}', numbers.format(place.confirmations ?? 0)) : t.fromYou}</p>
                    {place.phone && <p className="hint"><a href={`tel:${place.phone.replace(/[^+\d]/g, '')}`}>{t.call} {place.phone}</a></p>}
                    {summaries[place.id]?.status === 'ok' && (() => { const s = summaries[place.id] as Extract<RatingSummary, { status: 'ok' }>; return <p className="place-rating">{t.peopleRating.replace('{mean}', numbers.format(s.mean)).replace('{count}', numbers.format(s.count))}</p>; })()}
                    {(place.source === 'osm' || place.source === 'directory') && (place.nameEn || place.nameAr) && (() => {
                      const entry = licensed[place.id];
                      if (!entry) return <button type="button" className="link-btn" onClick={() => showLicensed(place, (place.nameEn ?? place.nameAr) as string)}>{t.googleShow}</button>;
                      if (entry === 'loading') return <p className="hint">{t.googleLoading}</p>;
                      if (entry === 'error' || entry.kind === 'unavailable') return <p className="hint">{t.googleUnavailable}</p>;
                      if (entry.kind === 'none') return <p className="hint">{t.googleNone}</p>;
                      return <p className="place-rating">{t.googleResult.replace('{rating}', numbers.format(entry.rating.rating)).replace('{count}', numbers.format(entry.rating.count))} · <a href={entry.rating.url} target="_blank" rel="noreferrer">Google</a><br /><span className="hint">{t.googleNote}</span></p>;
                    })()}
                    {/* Without accounts there is no report button, so a listing can still be taken to support by its code. */}
                    {!backend && (place.source === 'directory' || place.source === 'osm') && (
                      <p className="hint"><Link href="/support">{t.tellUs}</Link> <span dir="ltr">({place.id})</span></p>
                    )}
                    {backend && place.source !== 'user' && (
                      <div className="place-actions">
                        {rating === place.id ? (
                          <div className="stars" role="group" aria-label={t.rate}>
                            {[1, 2, 3, 4, 5].map(n => (
                              <button key={n} type="button" className="star" aria-pressed={myStars[place.id] === n} aria-label={t.starLabel.replace('{n}', numbers.format(n))} onClick={() => rate(place, n)}>{n}</button>
                            ))}
                          </div>
                        ) : (
                          <button type="button" className="link-btn" onClick={() => setRating(place.id)}>{t.rate}</button>
                        )}
                        {place.source === 'shared' && place.pending && place.sharedId && <button type="button" className="link-btn" onClick={() => confirm(place)}>{t.confirm}</button>}
                        {(place.source === 'directory' || place.source === 'osm') && <ReportButton language={language} backend={backend} signedIn={signedIn} targetType="listing" targetId={place.id} onSignIn={onSignIn} attach={{ text: `${nameOf(place)} | ${t.kinds[place.kind]}${place.phone ? ` | ${place.phone}` : ''} | ${place.lat.toFixed(5)}, ${place.lng.toFixed(5)}`, note: t.listingNote }} />}
                        {place.source === 'shared' && place.sharedId && <ReportButton language={language} backend={backend} signedIn={signedIn} targetType="place" targetId={place.sharedId} onSignIn={onSignIn} />}
                        {place.source === 'shared' && place.sharedId && <BlockButton language={language} backend={backend} signedIn={signedIn} targetType="place" targetId={place.sharedId} onSignIn={onSignIn} onBlocked={() => afterBlock(place)} />}
                      </div>
                    )}
                    {notes[place.id] && <p className={notes[place.id].kind === 'error' ? 'error' : 'hint'} role={notes[place.id].kind === 'error' ? 'alert' : 'status'}>{notes[place.id].text}</p>}
                    {notes[place.id]?.text === t.signInToDo && onSignIn && <button type="button" className="link-btn" onClick={onSignIn}>{t.signInButton}</button>}
                  </div>
                  <a className="place-go" href={directionsUrl(place)} target="_blank" rel="noreferrer">{t.directions}</a>
                </li>
              ))}
            </ul>
          )}
          {sorted.length > shown.length && (
            <div className="show-more">
              <p className="hint">{t.showing.replace('{shown}', numbers.format(shown.length)).replace('{total}', numbers.format(sorted.length))}</p>
              <button type="button" className="btn ghost" onClick={() => setLimit(current => current + PAGE)}>{t.showMore.replace('{n}', numbers.format(Math.min(PAGE, sorted.length - shown.length)))}</button>
            </div>
          )}
        </div>
        <p className="hint">{t.caution} {t.attribution}</p>
      </section>

      <form className="add-place" onSubmit={addPlace} aria-labelledby="add-title">
        <h3 id="add-title">{t.addTitle}</h3>
        <p className="hint">{t.addHint}</p>
        <Dropdown
          label={t.addKind}
          value={addKind}
          onChange={next => setAddKind(next as PlaceKind)}
          groups={PLACE_GROUPS.map(group => ({ label: t.groups[group.id], options: group.kinds.map(kind => ({ value: kind, label: t.kinds[kind], dot: `group-${group.id}` })) }))}
        />
        <div className="field">
          <label htmlFor="add-name">{t.addName}</label>
          <input id="add-name" type="text" maxLength={60} value={addName} onChange={e => setAddName(e.target.value)} />
        </div>
        <button type="submit" className="btn ghost">{t.addButton}</button>
        {addedNotice && !addMessage && <p className="notice" role="status">{t.added}</p>}
        {addMessage && <p className={addMessage.kind === 'error' ? 'error summary' : 'notice'} role={addMessage.kind === 'error' ? 'alert' : 'status'}>{addMessage.text}</p>}
        {backend && !signedIn && <p className="hint">{t.addSignInHint}</p>}
      </form>
    </div>
  );
}
