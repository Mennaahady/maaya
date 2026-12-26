'use client';

import { Fragment, useCallback, useEffect, useRef, useState, useMemo } from 'react';
import Link from 'next/link';
import { getDirection, type Language } from '@/shared/i18n/direction';
import { browserLanguages, loadLanguage, saveLanguage } from '@/shared/i18n/language-choice';
import { catalog, findProcedure } from '@/knowledge/procedures/app-catalog';
import { CATEGORIES, type CategoryId } from '@/knowledge/procedures/categories';
import { evaluate, matchProcedures } from '@/knowledge/procedures/evaluate';
import type { Answers, Evaluation, Procedure } from '@/knowledge/procedures/types';
import { copy } from './home-copy';
import { AiDot } from './ahwa/ai-dot';
import { Icon, type IconName } from './ahwa/icons';
import { Road, type Stop } from './ahwa/road';
import { RoadScene } from './ahwa/road-scene';
import { ShareFlow, type ShareStage } from './share-flow';
import { CreditsChip } from './credits-chip';
import { useAiCredits } from './use-ai-credits';
import { StepCheckIn } from './step-checkin';
import { LockedSteps } from './locked-steps';
import { useFullProcedure } from './use-full-procedure';
import { PlacesView } from './places-view';
import { AgentPanel, type AskMemory } from './agent-panel';
import { Dropdown } from './dropdown';
import { placeIntent, type PlaceChoice } from '@/features/places/intent';
import { groupOf } from '@/features/places/types';
import { placesCopy } from './places-copy';
import { AccountPanel } from './account-panel';
import { countEvent, countScreen } from './visit-counter';
import { ShareInvite } from './share-invite';
import { inviteCopy } from './invite-copy';
import { clearReturn, loadReturn, saveReturn, type ReturnTarget } from '@/features/invite/return-target';
import { takeSignInStarted } from '@/features/invite/sign-in-flag';
import { Feedback, FeedbackInvite } from './feedback';
import { feedbackCopy } from './feedback-copy';
import { PeoplePanel } from './people-panel';
import { OfficeReportsPanel } from './office-reports-panel';
import { OFFICE_REPORT_SERVICES, OFFICES, type OfficeId } from '@/features/office-reports/offices';
import { OfficeList, OfficeView } from './office-view';
import { OfficesButton } from './office-entry';
import { officeCopy } from './office-copy';
import { OfflineNotice } from './offline-notice';
import { PartnerCard } from './partner-card';
import { WeekendView } from './weekend-view';
import { weekendName } from '@/features/weekend/plans';
import { FreeAppCard } from './free-app-card';
import { FREE_APPS, freeAppsFor } from '@/features/partners/free-apps';
import { partnersFor } from '@/features/partners/partners';
import { MakerLine } from './maker-line';
import { usePartners } from './use-partners';
import { MONETIZATION } from '@/features/plus/monetization';
import { clearWaiting, loadWaiting } from '@/features/plus/waiting-question';
import { listenForBack, listenForLinks } from '@/infrastructure/native/app-links';
import { useViewHistory } from './use-view-history';
import { closeExternal } from '@/infrastructure/native/browser';
import { isNative } from '@/infrastructure/native/platform';
import { cancelJourneyReminder, remindersAvailable, scheduleJourneyReminder } from '@/infrastructure/native/reminders';
import { shareProcedure as shareWithPhone } from '@/infrastructure/native/share';
import { useCheckInSync } from './use-checkin-sync';
import { activeJourney, clearCollection, diffPlan, EMPTY, forget, forOwner, legacyView, loadCollection, markSeen, saveCollection, startJourney, updateJourney, type Collection } from '@/features/journey/collection';
import { planSteps, questionsFor } from '@/knowledge/rules/rules';
import type { CheckIn } from '@/features/checkins/checkin';
import { switches } from '@/shared/switches';
import { savedRows } from './saved-steps';
import { SavedControls } from './saved-controls';
import { TailorForm } from './tailor-form';
import { journeysCopy } from './journeys-copy';
import { useExpiry } from './use-expiry';
import { ExpiryReminders } from './expiry-reminders';
import { onExpiryAlertTap } from '@/infrastructure/native/expiry-alerts';
import { loadAiConsent } from '@/features/consent/ai-consent';
import { loadProgressShare, saveProgressShare } from '@/features/consent/progress-share';
import { MemoryPanel } from './memory-panel';
import { NextStep } from './next-step';
import { memoryCopy } from './memory-copy';
import { accountCopy } from './account-copy';
import { getBackend } from '@/infrastructure/backend';
import { withdrawAiConsent } from '@/features/consent/ai-consent';
import type { Session } from '@/infrastructure/backend/backend';
import { AUDIENCES, loadAudience, saveAudience, type Audience } from '@/features/audience/audience';
import { deviceStore, loadJourney, saveJourney as storeJourney, type Journey } from '@/features/journey/storage';
import { emptyDraft, type ShareDraft } from '@/features/share/draft';

/** Each office has its own address, so it can be shared, reloaded and come back to. */
const OFFICE_VIEWS = OFFICES.map(office => `office-${office.id}` as const);
const VIEWS = ['home', 'help', 'share', 'explore', 'journeys', 'places', 'account', 'partners', 'weekend', 'offices', ...OFFICE_VIEWS] as const;
type View = 'home' | 'help' | 'share' | 'explore' | 'journeys' | 'places' | 'account' | 'partners' | 'weekend' | 'offices' | `office-${OfficeId}`;
const OTHER = 'other';
/** How many starting points the home screen shows before “Show more”. */
const FIRST_STARTS = 4;
/** How many suggestions sit under the ask box. */
const IDEAS = 3;
/** Set once a visitor has passed the sign-up page, so it is not put in front of them again. */
const WELCOME_KEY = 'maaya.welcome.v1';
/** Whether the wide screen's side bar is left collapsed. */
const RAIL_KEY = 'maaya.rail.v1';
/** Everyday things people look for nearby. Not a partner surface: nothing in this list is paid for. */
const LOCAL_FINDS = ['pharmacy', 'supermarket', 'bakery', 'plumber', 'electrician', 'mechanic'] as const;

/** Every screen starts at its top. On a phone the app is what scrolls, on a wide screen the page does. */
function toTop() {
  const app = document.getElementById('app');
  if (app) app.scrollTop = 0;
  document.documentElement.scrollTop = 0;
}

export default function HomeScreen() {
  const [language, setLanguage] = useState<Language>('en');
  // The saved choice, or the phone's language, read after the first render so the server and the browser draw the same page.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLanguage(loadLanguage(deviceStore(), browserLanguages()));
  }, []);
  const chooseLanguage = (next: Language) => { saveLanguage(deviceStore(), next); setLanguage(next); };
  // Goes up each time a question is submitted at the top, so the assistant answers it at once.
  const [askNonce, setAskNonce] = useState(0);
  // Each submission has its own number, so one that was already sent is never taken for a new one.
  const submissions = useRef(0);
  const submit = () => { submissions.current += 1; setAskNonce(submissions.current); };
  // The last answer on Ask, kept while other screens show.
  const askMemory = useRef<AskMemory | null>(null);
  const homeBox = useRef<HTMLTextAreaElement | null>(null);
  // An AI answer with steps is the answer: the ways to browse below it stay out of the way until asked for.
  const [agentAnswered, setAgentAnswered] = useState(false);
  const [browseOpen, setBrowseOpen] = useState(false);
  const onAgentAnswered = useCallback((answered: boolean) => { setAgentAnswered(answered); if (answered) setBrowseOpen(false); }, []);
  // Going back must not send the last question to the assistant again, so the signal to answer is cleared.
  // Where to scroll after going back. Anything else starts at the top.
  const restore = useRef<number | null>(null);
  const [view, setView, goBack, origin] = useViewHistory<View>(VIEWS, 'home', (_next, scroll) => { setAskNonce(0); restore.current = scroll; });
  const officeId = view.startsWith('office-') ? (view.slice('office-'.length) as OfficeId) : null;
  const [question, setQuestion] = useState('');
  const [selected, setSelected] = useState<string>(catalog[0].id);
  const [answers, setAnswers] = useState<Answers>({});
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  // True after a suggestion was tapped: the help screen then starts with its answer, not with the ways to ask.
  const [picked, setPicked] = useState(false);
  const [draft, setDraft] = useState<ShareDraft>(emptyDraft);
  const [shareStage, setShareStage] = useState<ShareStage>('write');
  const [shareProcedure, setShareProcedure] = useState<string | null>(null);
  // With tailored checklists on, several are kept and the active one stands in for the single one below.
  const tailored = switches().tailoredJourneys;
  const [single, setJourney] = useState<Journey | null>(null);
  const [collection, setCollection] = useState<Collection>(EMPTY);
  const [tailoring, setTailoring] = useState<Procedure | null>(null);
  // What Ma'aya remembers uses the same store, and adds owners, a next step and a separate yes for the AI.
  const companion = switches().companionMemory;
  const collectionOn = tailored || companion;
  const [remembering, setRemembering] = useState<string | null>(null);
  const [shareTicks, setShareTicks] = useState(false);
  const [consented, setConsented] = useState(false);
  const [audience, setAudience] = useState<Audience | null>(null);
  const [category, setCategory] = useState<CategoryId>(catalog[0].category);
  // The place the person asked for in the ask box, if that is why the map is opening.
  const [askedPlace, setAskedPlace] = useState<PlaceChoice | null>(null);
  const [allStarts, setAllStarts] = useState(false);
  const [railClosed, setRailClosed] = useState(false);
  // Read after the first render, so the server and the browser draw the same page.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (deviceStore()?.getItem(RAIL_KEY) === 'closed') setRailClosed(true);
  }, []);
  // The map measures itself only when the window changes size, and the bar changes its width too.
  useEffect(() => { window.dispatchEvent(new Event('resize')); }, [railClosed]);
  const toggleRail = () => {
    deviceStore()?.setItem(RAIL_KEY, railClosed ? 'open' : 'closed');
    setRailClosed(!railClosed);
  };
  const deviceLoaded = useRef(false);
  const [backend] = useState(() => getBackend());
  const [session, setSession] = useState<Session | null>(null);
  // An answer belongs to whoever asked for it: it goes when the person signs in or out.
  const owner = useRef<string | null>(null);
  useEffect(() => {
    const next = session?.userId ?? null;
    if (owner.current && owner.current !== next) askMemory.current = null;
    owner.current = next;
  }, [session]);
  const [sessionKnown, setSessionKnown] = useState(false);
  // Where a prompt to sign in came from, so signing in (or "Back to guide") brings the person back there.
  const [returnTo, setReturnTo] = useState<ReturnTarget | null>(null);
  // Set while the story form is open because of the invitation: it adds a short note and a way to cancel.
  const [shareFrom, setShareFrom] = useState<string | null>(null);
  // Starts as passed, so the server, the website and a returning visitor draw the app straight away.
  const [welcomed, setWelcomed] = useState(true);
  useEffect(() => {
    // Only the store apps open on the sign-up page. On the website a first visit goes straight to the guides, and an
    // account is asked for only where one is needed (the person icon, publishing a story, saving progress).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (isNative() && deviceStore()?.getItem(WELCOME_KEY) !== 'seen') setWelcomed(false);
  }, []);
  const passWelcome = () => { deviceStore()?.setItem(WELCOME_KEY, 'seen'); setWelcomed(true); };
  // The sign-up page stands alone: first thing for a new visitor in the store apps, and wherever the account is asked for while signed out.
  const joining = Boolean(backend) && !session && (view === 'account' || (view === 'home' && !welcomed && sessionKnown));
  // Which screens people open. The first, the home screen, is already counted as the page itself.
  // The twelve office screens are counted as one.
  const screenName = !joining ? (officeId ? 'office' : view) : view === 'account' ? 'account' : 'welcome';
  const counted = useRef<string>('home');
  useEffect(() => {
    if (counted.current === screenName) return;
    counted.current = screenName;
    countScreen(screenName);
  }, [screenName]);
  // Read on the Partners screen, and on the help screen, where a partner whose topics fit the answer shows under it.
  const partners = usePartners(view === 'partners' || view === 'help');
  // A follow-up typed before buying Plus is sent once Plus has started.
  const signedInNow = Boolean(session);
  useEffect(() => {
    const waiting = signedInNow && backend ? loadWaiting(deviceStore()) : null;
    if (!waiting || !backend) return;
    let alive = true;
    void backend.plusUntil().then(plus => {
      if (!alive || !plus.ok || !plus.value) return;
      clearWaiting(deviceStore());
      setQuestion(waiting);
      setSelected(matchProcedures(catalog, waiting, language)[0]?.id ?? OTHER);
      setEvaluation(null);
      setView('help');
      submit();
    });
    return () => { alive = false; };
    // Runs when the person is known to be signed in; the language only picks which service is shown beside it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedInNow, backend]);
  const firstRender = useRef(true);
  const tickCounted = useRef(false);
  // Set on the way Home from "Change who this is for", so the screen opens at the setting and not at its top.
  const toSetting = useRef(false);
  const t = copy[language];
  const dir = getDirection(language);
  const numbers = new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en');
  const me = session?.userId ?? null;
  // What this person may see: another account's checklists stay out of sight.
  const mine = useMemo(() => forOwner(collection, me), [collection, me]);
  const active = collectionOn ? activeJourney(mine) : null;
  const activeProcedure = active ? findProcedure(active.procedureId) : null;
  const journey = useMemo(() => (!collectionOn ? single : active && activeProcedure ? legacyView(active, activeProcedure) : null), [collectionOn, single, active, activeProcedure]);
  const saved = journey ? findProcedure(journey.procedureId) : null;
  const checked = journey?.checked ?? [];
  const done = checked.filter(Boolean).length;
  const selectedProcedure = findProcedure(selected);
  // Procedures are grouped by topic. Topics with something for this person come first, and inside a topic so do their procedures.
  const fits = (procedure: Procedure) => !audience || procedure.audiences.includes(audience);
  const topics = CATEGORIES.map(topic => ({ ...topic, items: catalog.filter(procedure => procedure.category === topic.id) })).filter(topic => topic.items.length > 0).sort((a, b) => Number(!a.items.some(fits)) - Number(!b.items.some(fits)));
  const listed = (topics.find(topic => topic.id === category)?.items ?? []).slice().sort((a, b) => Number(!fits(a)) - Number(!fits(b)));
  const unmatched = question.trim() !== '' && matchProcedures(catalog, question, language).length === 0;

  // Source dates are stored as ISO days. They are shown in the reader's language and numerals.
  const formatDate = (value: string) => {
    const parsed = new Date(`${value}T12:00:00Z`);
    return Number.isNaN(parsed.getTime()) ? value : new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(parsed);
  };

  useEffect(() => { document.documentElement.lang = language; document.documentElement.dir = dir; }, [language, dir]);

  // The journey and the audience choice live on this device. They are read after the first render so the server and browser render the same page.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setShareTicks(loadProgressShare(deviceStore()));
    if (switches().tailoredJourneys || switches().companionMemory) setCollection(loadCollection(deviceStore(), findProcedure, new Date()));
    else setJourney(loadJourney(deviceStore()));
    setAudience(loadAudience(deviceStore()));
    /* eslint-enable react-hooks/set-state-in-effect */
    deviceLoaded.current = true;
  }, []);
  useEffect(() => {
    if (deviceLoaded.current && !collectionOn) storeJourney(deviceStore(), single);
  }, [single, collectionOn]);
  useEffect(() => {
    // An empty list is not written over storage that has not been read yet.
    if (deviceLoaded.current && collectionOn && collection !== EMPTY) saveCollection(deviceStore(), collection, findProcedure, me);
  }, [collection, collectionOn, me]);
  useEffect(() => {
    // Read when My journeys opens: the agreement is given and withdrawn on the Ask screen.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (view === 'journeys') setConsented(Boolean(loadAiConsent(deviceStore())));
  }, [view]);
  useEffect(() => {
    if (deviceLoaded.current) saveAudience(deviceStore(), audience);
  }, [audience]);

  // With a backend, follow the sign-in. Nothing here runs while the backend is off.
  useEffect(() => {
    if (!backend) return;
    let alive = true;
    backend.getSession().then(current => { if (alive) { setSession(current); setSessionKnown(true); } });
    const stop = backend.onSessionChange(next => { if (alive) setSession(next); });
    return () => { alive = false; stop(); };
  }, [backend]);

  // A pending return is read once the page is up: signing in with Google or a link reloads the site, and this is how it finds its way back.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReturnTo(loadReturn(deviceTab(), returnCheck, Date.now()));
    // Read once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Leaving the sign-in screen without signing in drops the return, so a later sign-in from the person icon starts fresh.
  const wasOn = useRef<View>('home');
  useEffect(() => {
    if (wasOn.current === 'account' && view !== 'account') { clearReturn(deviceTab()); setReturnTo(null); }
    wasOn.current = view;
  }, [view]);
  // A sign-in finished: count it once, then bring the person back to where they were, or to the story form they asked for.
  const signedInId = session?.userId ?? null;
  useEffect(() => {
    if (!signedInId || !sessionKnown) return;
    if (takeSignInStarted()) countEvent('sign-in-done');
    const target = loadReturn(deviceTab(), returnCheck, Date.now());
    if (!target) return;
    clearReturn(deviceTab());
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReturnTo(null);
    if (target.share) {
      setShareProcedure(target.share.procedureId);
      setShareFrom(target.back);
      openView('share');
    } else openView(target.back as View);
    // Runs when someone signs in; the helpers it calls read the latest screen themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signedInId, sessionKnown]);

  useCheckInSync(backend, me, journey);
  // On the locked website the screens hold previews. These swap in the whole service for someone with Plus.
  const answerService = useFullProcedure(evaluation && evaluation.status !== 'not-covered' ? evaluation.procedure : null, backend, Boolean(session), view);
  const journeyService = useFullProcedure(saved, backend, Boolean(session), view);
  const lockedCount = (procedure: Procedure) => procedure.steps.filter(step => step.locked).length;
  /** Set when the steps are overdue for review, by the same rule as the server, whoever is looking. */
  const overdue = (procedure: Procedure, state: typeof answerService.state) => {
    const answered = Object.fromEntries(procedure.questions.map(question => [question.id, true]));
    if (state !== 'stale' && evaluate(procedure, answered, new Date()).status !== 'stale') return null;
    return t.stale.replace('{date}', formatDate(procedure.sources.map(source => source.checkedAt).sort()[0]));
  };
  const lockNotice = (procedure: Procedure, service: { state: typeof answerService.state; retry: () => void }) => lockedCount(procedure) > 0 && (
    <LockedSteps language={language} count={lockedCount(procedure)} state={service.state} signedIn={Boolean(session)} onPlus={backend ? () => askSignIn() : undefined} onRetry={service.retry} hasFees={Boolean(procedure.hasFees)} stale={overdue(procedure, service.state)} />
  );
  const credits = useAiCredits(MONETIZATION ? backend : null, Boolean(session), view);

  // Android's back button walks the same history as the browser's.
  useEffect(() => {
    let stop: (() => void) | undefined;
    let alive = true;
    listenForBack().then(remove => { if (alive) stop = remove; else remove(); });
    return () => { alive = false; stop?.(); };
  }, []);

  // In the app, sign-in comes back as a maaya://auth link. Finish it, then close the phone's browser sheet.
  useEffect(() => {
    if (!backend) return;
    let stop: (() => void) | undefined;
    let alive = true;
    listenForLinks(async url => {
      const result = await backend.handleAuthLink(url);
      if (result.ok) void closeExternal();
    }).then(remove => { if (alive) stop = remove; else remove(); });
    return () => { alive = false; stop?.(); };
  }, [backend]);

  // Sharing and reminders are checked after the first render, so the server and the phone render the same page.
  const [canShare, setCanShare] = useState(false);
  // The feedback pages are website-only, so the store apps' prerendered page must not draw the link.
  const [onWebsite, setOnWebsite] = useState(false);
  const expiry = useExpiry(switches().expiryReminders, language, me);
  const [canRemind, setCanRemind] = useState(false);
  const [reminderAt, setReminderAt] = useState<string | null>(null);
  const [nativeNote, setNativeNote] = useState<string | null>(null);
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setOnWebsite(!isNative());
    setCanShare(isNative() || (typeof navigator !== 'undefined' && typeof navigator.share === 'function'));
    setCanRemind(remindersAvailable());
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  async function share(procedure: Procedure) {
    const result = await shareWithPhone(procedure, language);
    setNativeNote(result === 'failed' ? t.shareFailed : null);
  }

  async function remind() {
    const result = await scheduleJourneyReminder(language);
    if (result.ok) { setReminderAt(result.at); setNativeNote(null); }
    else setNativeNote(result.reason === 'denied' ? t.reminderDenied : t.reminderFailed);
  }

  async function cancelReminder() {
    await cancelJourneyReminder();
    setReminderAt(null);
  }

  // A signed-in person's audience is kept on their account: adopt it on a new device, save a new choice.
  useEffect(() => {
    if (!backend || !session) return;
    if (audience) { void backend.saveAudience(audience); return; }
    let alive = true;
    backend.loadAudience().then(result => { if (alive && result.ok && result.value) setAudience(result.value); });
    return () => { alive = false; };
  }, [backend, session, audience]);

  // Move focus to the new view's heading so keyboard and screen-reader users land on it.
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    toTop();
    document.getElementById('view-title')?.focus({ preventScroll: true });
    if (restore.current) {
      const app = document.getElementById('app');
      if (app) app.scrollTop = restore.current;
      document.documentElement.scrollTop = restore.current;
    }
    restore.current = null;
    if (toSetting.current && view === 'home') document.getElementById('who-for')?.scrollIntoView?.({ block: 'center' });
    toSetting.current = false;
  }, [view]);

  const deviceTab = (): Storage | undefined => { try { return window.sessionStorage; } catch { return undefined; } };
  const returnCheck = { views: VIEWS as readonly string[], isProcedure: (id: string) => Boolean(findProcedure(id)) };

  /**
   * Opens the sign-in screen from a prompt to sign in, remembering the screen it came from. `share` is set when it is the
   * invitation to share an experience: after signing in the story form opens, for that service, with nothing filled in.
   */
  function askSignIn(share?: { procedureId: string | null }) {
    const target = { back: view, ...(share ? { share } : {}) };
    saveReturn(deviceTab(), target, Date.now());
    setReturnTo({ ...target, at: Date.now() });
    openView('account');
  }

  /** "Back to guide" and the like: where the person was before signing in, without signing in. */
  function leaveSignIn() {
    const back = returnTo?.back ?? 'home';
    clearReturn(deviceTab());
    setReturnTo(null);
    openView(back as View);
  }

  function openView(next: View) {
    if (next !== 'share') setShareFrom(null);
    // The screen already showing: back to its top, since what it holds may be about to change.
    if (next === view) toTop();
    setAskedPlace(null);
    setPicked(false);
    // Moving between screens sends nothing: only asking does.
    setAskNonce(0);
    if (next === 'help') preselect();
    setView(next);
    setEvaluation(null);
  }

  /** Points the list of services on Ask at what was typed. */
  function preselect() {
    const match = matchProcedures(catalog, question, language)[0];
    setSelected(match?.id ?? (question.trim() ? OTHER : catalog[0].id));
    if (match) setCategory(match.category);
  }

  /** The person asked: go to Ask with their words, which answers them once they have agreed to use the AI. */
  function ask() {
    setAskedPlace(null);
    setPicked(false);
    preselect();
    if (question.trim()) submit();
    setView('help');
    setEvaluation(null);
  }

  // The ask box at the top. A question that fits exactly one service opens that service, as a tap on a suggestion does.
  // Several fits, none, or a place named alongside: the assistant screen, which can narrow it down or answer in words.
  function submitQuestion() {
    const matches = matchProcedures(catalog, question, language);
    const place = placeIntent(question);
    if (matches.length === 1 && !place) return openAnswer(matches[0]);
    // "Find me a plumber" is about the map, not paperwork: open it there, and send the question nowhere.
    if (place && matches.length === 0) {
      setAskNonce(0);
      setAskedPlace(place);
      setView('places');
      setEvaluation(null);
      return;
    }
    ask();
  }

  // What someone ticked for one procedure must not count for another, so a new choice starts with no answers.
  function choose(id: string) {
    setSelected(id);
    setAnswers({});
    setEvaluation(null);
  }

  function chooseTopic(id: CategoryId) {
    setCategory(id);
    const items = topics.find(topic => topic.id === id)?.items ?? [];
    choose((items.find(fits) ?? items[0])?.id ?? OTHER);
  }

  // A suggestion is a ready question: one tap opens its answer, or the places it asks for. Nothing is copied into
  // the ask box and nothing is sent to the AI.
  function startWith(text: string) {
    const matches = matchProcedures(catalog, text, language);
    const match = matches.find(fits) ?? matches[0];
    if (match) return openAnswer(match);
    setAskNonce(0);
    setAskedPlace(placeIntent(text));
    setEvaluation(null);
    setView('places');
  }

  function openAnswer(match: Procedure) {
    setAskNonce(0);
    setCategory(match.category);
    choose(match.id);
    setPicked(true);
    // Steps wait only for what the person has to confirm. Someone the sources do not cover is told so at once.
    if (match.questions.length === 0 || (audience && !match.audiences.includes(audience))) setEvaluation(evaluate(match, {}, new Date(), audience));
    setView('help');
  }

  // Arriving from a printed QR code: no sign-up page first, and a poster strip opens its own service. The code
  // is taken out of the address, so a reload does not jump back to it.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (!params.has('scan')) return;
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.hash}`);
    // The address is only known in the browser, so what it asks for is applied after the first render.
    /* eslint-disable react-hooks/set-state-in-effect */
    passWelcome();
    const match = findProcedure(params.get('open') ?? '');
    if (match) openAnswer(match);
    /* eslint-enable react-hooks/set-state-in-effect */
    // Read once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Ticking the last thing to confirm shows the steps, with nothing more to press.
  function confirmCondition(id: string, value: boolean) {
    const next = { ...answers, [id]: value };
    setAnswers(next);
    if (selectedProcedure?.questions.every(q => next[q.id] === true)) setEvaluation(evaluate(selectedProcedure, next, new Date(), audience));
  }

  /** A service in full where it is here, so that a checklist is never built from a website preview. */
  const findFull = (id: string) => [answerService.procedure, journeyService.procedure].find(item => item?.id === id && !item.locked) ?? findProcedure(id);

  function saveChecklist(procedureId: string, plan = planSteps(findFull(procedureId)!, {}, findFull, new Date()).steps) {
    // A change keeps its owner; a new checklist belongs to the account only when memory is on.
    const owner = mine.journeys.find(item => item.procedureId === procedureId)?.owner ?? (companion ? me : null);
    setCollection(current => startJourney(current, procedureId, plan, findFull, new Date(), owner));
    setTailoring(null);
    setRemembering(null);
  }

  function saveJourney(procedureId: string, stepCount: number) {
    if (collectionOn) {
      const procedure = findFull(procedureId);
      if (!procedure) return;
      const kept = mine.journeys.find(item => item.procedureId === procedureId);
      // Already saved: show it as it is. New, with questions to ask: ask them first.
      if (kept) setCollection(current => ({ ...current, activeId: kept.id }));
      else if (tailored && !procedure.locked && questionsFor(procedureId).length > 0) setTailoring(procedure);
      else if (companion) setRemembering(procedureId);
      else saveChecklist(procedureId);
      return;
    }
    setJourney(current => (current?.procedureId === procedureId ? current : { procedureId, checked: Array(stepCount).fill(false), checkIns: {} }));
  }

  // Under the ask box. Before anything is typed: a few ready questions that the list further down is not already
  // showing. While typing: what we have that fits, so one tap gets there. Both come from our own list, not from the AI.
  const ideas: { label: string; open: () => void }[] = question.trim()
    ? matchProcedures(catalog, question, language).sort((a, b) => Number(!fits(a)) - Number(!fits(b))).slice(0, IDEAS).map(procedure => ({ label: procedure.title[language], open: () => openAnswer(procedure) }))
    // An example fills the box, to be changed to fit, and sends nothing.
    : t.examples[audience ?? 'expat'].map(text => ({ label: text, open: () => { setQuestion(text); homeBox.current?.focus(); } }));

  const nav: { id: View; icon: IconName; label: string; name: string }[] = [
    { id: 'home', icon: 'home', label: t.home, name: t.home },
    { id: 'explore', icon: 'explore', label: t.navExplore, name: t.explore },
    { id: 'help', icon: 'ask', label: t.navAsk, name: `${t.navAsk}: ${t.get}` },
    { id: 'share', icon: 'share', label: t.navShare, name: t.share },
    { id: 'journeys', icon: 'journeys', label: t.journeys, name: t.journeys },
  ];

  const money = new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en', { style: 'currency', currency: 'EGP', maximumFractionDigits: 2 });
  const dot = <span className="stop-dot" aria-hidden="true" />;
  // The app shows what was read and links to no page. The day it was checked stays: it says how fresh it is.
  const checkedLine = (sources: { checkedAt: string }[]) => <p className="source-line">{t.checked} {formatDate(sources.map(source => source.checkedAt).sort()[0])}</p>;

  const kept = journeyService.procedure;
  const keptSteps = kept ? kept.steps.filter(step => !step.locked) : [];
  // The rows of the saved checklist, from step ids when tailored and from positions otherwise.
  const rows = active
    ? savedRows(active, language, findFull, new Date())
    : keptSteps.map((step, index) => ({ ref: step.id, text: step.text[language], checked: checked[index] === true, own: true, check: false, expired: undefined as string | undefined }));
  const total = active ? active.steps.length : checked.length;
  const doneCount = active ? active.steps.filter(step => active.done.includes(step.ref)).length : done;
  const here = rows.findIndex(row => !row.checked);
  const reworded = active ? diffPlan(active, active.steps, findFull).changed.length > 0 : false;
  function tick(ref: string, on: boolean) {
    // The first tick of a visit, as a total. Which service or step it was is never sent.
    if (on && !tickCounted.current) { tickCounted.current = true; countEvent('step-ticked'); }
    if (collectionOn) { if (active) setCollection(current => updateJourney(current, active.id, item => ({ ...item, done: on ? [...item.done.filter(done => done !== ref), ref] : item.done.filter(done => done !== ref) }))); return; }
    const index = keptSteps.findIndex(step => step.id === ref);
    setJourney(current => (current ? { ...current, checked: current.checked.map((value, i) => (i === index ? on : value)) } : current));
  }
  function checkIn(stepId: string, next: CheckIn) {
    // Written while signed in, it belongs to this account and may be sent. Written as a guest, it is a draft that stays here.
    const plain: CheckIn = { ...next };
    delete plain.by;
    next = me ? { ...plain, by: me } : plain;
    if (collectionOn) { if (active) setCollection(current => updateJourney(current, active.id, item => ({ ...item, checkIns: { ...item.checkIns, [stepId]: next } }))); return; }
    setJourney(current => (current ? { ...current, checkIns: { ...current.checkIns, [stepId]: next } } : current));
  }
  function clearActive() {
    if (collectionOn) { if (active) forgetJourney(active.id); return; }
    else setJourney(null);
    setTailoring(null);
    void cancelJourneyReminder();
    setReminderAt(null);
  }

  function forgetJourney(id: string) {
    setCollection(current => forget(current, id));
    if (switches().expiryReminders) void expiry.removeForJourney(id);
    askMemory.current = null;
    setTailoring(null);
    void cancelJourneyReminder();
    setReminderAt(null);
  }
  function forgetEverything() {
    void expiry.clear();
    setJourney(null);
    setCollection(EMPTY);
    clearCollection(deviceStore());
    setAudience(null);
    withdrawAiConsent(deviceStore());
    setConsented(false);
    saveProgressShare(deviceStore(), false);
    setShareTicks(false);
    askMemory.current = null;
    void cancelJourneyReminder();
    setReminderAt(null);
  }
  const showJourney = (id: string) => { setCollection(current => ({ ...current, activeId: id })); openView('journeys'); };

  // What an empty My journeys shows: how a checklist looks, with nothing to tick and nothing kept.
  const sampleStops: Stop[] = t.sampleSteps.map((text, index) => ({ key: `sample-${index}`, state: index === 0 ? 'here' : 'todo', content: (<>{dot}<p className="stop-text">{text}</p></>) }));

  const assistant = (
    <section className="assistant" id="browse" aria-label={t.assistant}>
      <div className="voice"><AiDot state="idle" /><b>{t.assistant}</b><span className="note-tag">{t.aiTag}</span></div>
      <p className="say">{t.selectType}</p>
      {unmatched && <p className="on-dark-note">{t.noMatch}</p>}
      <Dropdown tone="dark" label={t.chooseTopic} value={category} onChange={next => chooseTopic(next as CategoryId)} groups={[{ options: topics.map(topic => ({ value: topic.id, label: topic.label[language] })) }]} />
      <div className="options" role="radiogroup" aria-label={t.selectType}>
        {listed.map(procedure => (
          <label key={procedure.id} className={selected === procedure.id ? 'option selected' : 'option'}>
            <input type="radio" name="procedure" checked={selected === procedure.id} onChange={() => choose(procedure.id)} />{procedure.title[language]}
          </label>
        ))}
        <label className={selected === OTHER ? 'option selected' : 'option'}>
          <input type="radio" name="procedure" checked={selected === OTHER} onChange={() => choose(OTHER)} />{t.otherType}
        </label>
      </div>
      {selectedProcedure?.questions.map(q => (
        <label className="check-line" key={q.id}>
          <input type="checkbox" checked={answers[q.id] === true} onChange={e => setAnswers(current => ({ ...current, [q.id]: e.target.checked }))} />{q.label[language]}
        </label>
      ))}
      <button type="button" className="btn on-dark" onClick={() => setEvaluation(evaluate(selectedProcedure, answers, new Date(), audience))}>{t.continue}<Icon name="arrow" mirror /></button>
    </section>
  );

  // What a tapped suggestion still needs from the person before its steps can be shown.
  const confirmPanel = selectedProcedure && (
    <section className="source" aria-labelledby="source-title">
      <h2 id="source-title">{selectedProcedure.title[language]}</h2>
      <p className="muted">{t.confirmFirst}</p>
      {selectedProcedure.questions.map(q => (
        <label className="check-line" key={q.id}>
          <input type="checkbox" checked={answers[q.id] === true} onChange={e => confirmCondition(q.id, e.target.checked)} />{q.label[language]}
        </label>
      ))}
      <button type="button" className="btn" onClick={() => setEvaluation(evaluate(selectedProcedure, answers, new Date(), audience))}>{t.continue}<Icon name="arrow" mirror /></button>
    </section>
  );

  const sourcePanel = (result: Evaluation) => {
    if (result.status === 'not-covered') {
      return (
        <section className="source" aria-labelledby="source-title">
          <h2 id="source-title">{t.verifiable}</h2>
          <p>{backend ? `${t.notCovered} ${t.notCoveredInvite}` : t.notCovered}</p>
          {backend && <button type="button" className="btn ghost" onClick={() => openView('share')}>{t.share}<Icon name="arrow" mirror /></button>}
        </section>
      );
    }
    const procedure = answerService.procedure?.id === result.procedure.id ? answerService.procedure : result.procedure;
    const scope = procedure.sources[0].scope[language];
    return (
      <>
      <section className="source" aria-labelledby="source-title">
        <h2 id="source-title">{result.status === 'supported' ? t.official : t.verifiable}</h2>
        {result.status === 'supported' && (
          <>
            <p className="proc">{procedure.title[language]}</p>
            {procedure.basis && <p className="hint">{procedure.basis[language]}</p>}
            <ol>{procedure.steps.filter(step => !step.locked).map(step => <li key={step.id}>{step.text[language]}</li>)}</ol>
            {lockNotice(procedure, answerService)}
            {/* A preview has no fees to show, which is not the same as there being none. */}
            {!procedure.locked && (
              <div className="fees">
                <h3>{t.feesTitle}</h3>
                {procedure.fees.length > 0
                  ? <ul>{procedure.fees.map(fee => <li key={fee.id}><b>{money.format(fee.amountEgp)}</b> {fee.label[language]}{fee.unit ? ` · ${fee.unit[language]}` : ''}</li>)}</ul>
                  : <p className="muted">{t.feeNone}</p>}
              </div>
            )}
          </>
        )}
        {result.status === 'other-audience' && (
          <>
            <p>{t.otherAudience.replace('{audience}', t.audienceNames[result.audience])}</p>
            {scope && <p className="muted">{scope}</p>}
          </>
        )}
        {result.status === 'out-of-scope' && (
          <>
            {scope && <p>{scope}</p>}
            <p className="muted">{t.notConfirmed} {result.unmet.map(q => q.label[language]).join(', ')}</p>
          </>
        )}
        {result.status === 'stale' && <p>{t.stale.replace('{date}', formatDate(result.staleSources[0].checkedAt))}</p>}
        {result.status !== 'stale' && checkedLine(result.sources)}
        {result.status === 'supported' && <button type="button" className="btn" onClick={() => saveJourney(procedure.id, result.steps.length)}>{t.journeys} +</button>}
        {result.status === 'supported' && canShare && <button type="button" className="btn ghost" onClick={() => share(procedure)}>{t.shareSteps}</button>}
        {nativeNote && <p className="error" role="alert">{nativeNote}</p>}
        {result.status === 'supported' && <Feedback language={language} />}
        {result.status === 'supported' && journey?.procedureId === procedure.id && <p className="notice" role="status">{t.saved}</p>}
        {remembering === procedure.id && (
          <div className="notice">
            <p><b>{memoryCopy[language].rememberTitle}</b></p>
            <p>{memoryCopy[language].rememberWhat}</p>
            <div className="actions">
              <button type="button" className="btn" onClick={() => saveChecklist(procedure.id)}>{memoryCopy[language].remember}</button>
              <button type="button" className="link-btn" onClick={() => setRemembering(null)}>{memoryCopy[language].cancel}</button>
            </div>
          </div>
        )}
        {tailoring?.id === procedure.id && <TailorForm language={language} procedure={tailoring} find={findFull} now={new Date()} onSave={plan => saveChecklist(tailoring.id, plan)} onCancel={() => setTailoring(null)} />}
      </section>
      {/* Outside the checked steps, flagged as paid: a partner whose topics fit this service. */}
      {result.status === 'supported' && partnersFor(partners, [procedure]).map(partner => <PartnerCard key={partner.id} partner={partner} language={language} place="answer" />)}
      {result.status === 'supported' && freeAppsFor([procedure]).map(app => <FreeAppCard key={app.id} app={app} language={language} />)}
      </>
    );
  };

  // Jump from an answer to the steps of the service it came from, in the browse list below.
  function openService(id: string) {
    const procedure = findProcedure(id);
    if (!procedure) return;
    setCategory(procedure.category);
    choose(id);
    setBrowseOpen(true);
    // The browse list shows again on this press, so scroll once it is drawn.
    requestAnimationFrame(() => document.getElementById('browse')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }));
  }

  // A tap on an expiry alert opens My journeys, on the checklist it was set from.
  const openRef = useRef<(journeyId: string | null) => void>(() => {});
  useEffect(() => {
    openRef.current = journeyId => {
      if (journeyId) setCollection(current => (forOwner(current, me).journeys.some(item => item.id === journeyId) ? { ...current, activeId: journeyId } : current));
      openView('journeys');
    };
  });
  useEffect(() => {
    let stop = () => {};
    let alive = true;
    void onExpiryAlertTap(journeyId => openRef.current(journeyId)).then(remove => { if (alive) stop = remove; else remove(); });
    return () => { alive = false; stop(); };
  }, []);

  /** From an empty My journeys: to the list of services, where a checklist starts. */
  function startChecklist() {
    setPicked(false);
    setEvaluation(null);
    setBrowseOpen(true);
    openView('help');
    requestAnimationFrame(() => document.getElementById('browse')?.scrollIntoView?.({ block: 'start' }));
  }

  const placeAsked = placeIntent(question);
  const placeName = (choice: PlaceChoice) => (choice.startsWith('group:') ? placesCopy[language].groups[choice.slice(6) as keyof typeof placesCopy.en.groups] : placesCopy[language].kinds[choice as keyof typeof placesCopy.en.kinds]);
  // A question about paperwork that also names a place keeps the answer and offers the map beside it.
  const mapOffer = placeAsked && (
    <button type="button" className="btn ghost map-offer" onClick={() => { setAskedPlace(placeAsked); setView('places'); }}>{t.showOnMap.replace('{place}', placeName(placeAsked))}<Icon name="arrow" mirror /></button>
  );

  // The steps saved on this device and the ones ticked off, so a question about what is next carries on from there.
  const progress = saved && journey && (!companion || shareTicks) ? { procedureId: saved.id, done: saved.steps.filter((_, index) => journey.checked[index]).map(step => step.id) } : null;
  // Before there is anything to follow, the screen is for asking.
  const hasResults = picked || agentAnswered || Boolean(evaluation);
  const agentStop = { key: 'agent', state: evaluation ? ('done' as const) : ('here' as const), content: (<>{dot}{mapOffer}<AgentPanel titled={hasResults} memory={askMemory} onDraft={setQuestion} language={language} audience={audience} initialQuestion={question} askNow={askNonce} onOpenService={openService} onAnswered={onAgentAnswered} progress={progress} partners={partners} backend={backend} signedIn={Boolean(session)} onSignIn={() => askSignIn()} onChangeAudience={() => { toSetting.current = true; openView('home'); }} /></>) };

  const answerStops: Stop[] = evaluation
    ? [
        { key: 'source', state: 'here', content: (<>{dot}{sourcePanel(evaluation)}</>) },
        ...(evaluation.status !== 'not-covered' && OFFICE_REPORT_SERVICES.includes(evaluation.procedure.id)
          ? [{ key: 'office-reports', state: 'todo' as const, content: (<>{dot}<OfficesButton language={language} onOpen={() => openView('offices')} /><OfficeReportsPanel language={language} backend={backend} signedIn={Boolean(session)} onSignIn={() => askSignIn()} /></>) }]
          : []),
        {
          key: 'people',
          state: 'todo',
          content: (
            <>
              {dot}
              <PeoplePanel
                language={language}
                procedure={evaluation.status === 'not-covered' ? null : answerService.procedure}
                backend={backend}
                signedIn={Boolean(session)}
                onSignIn={() => askSignIn()}
                legacy={{ title: t.whatPeopleSay, empty: t.empty }}
              />
            </>
          ),
        },
      ]
    : [];
  const askStops: Stop[] = [
    agentStop,
    { key: 'ask', state: evaluation ? 'done' : 'todo', content: (<>{dot}{assistant}</>) },
  ];
  // A tapped suggestion already says what is wanted, so only its answer shows. The ways to ask are one press away,
  // and nothing around the answer can be tapped by mistake or move it.
  const helpStops: Stop[] = picked
    ? (evaluation ? answerStops : [{ key: 'confirm', state: 'here', content: (<>{dot}{confirmPanel}</>) }])
    : agentAnswered && !browseOpen && !evaluation
      ? [agentStop]
      : [...askStops, ...(evaluation ? answerStops : [{ key: 'next', state: 'todo' as const, content: (<>{dot}<p className="stop-text muted">{t.helpNext}</p></>) }])];

  return (
    <main className={joining ? 'app joining' : railClosed ? 'app rail-closed' : 'app'} id="app" lang={language} dir={dir}>
      {!joining && <div className="chrome">
        <header className="topbar">
          <a className="brand" href="#content" onClick={e => { e.preventDefault(); openView('home'); }} aria-label={t.mainAction}>
            {/* Temporary text lockup: the approved m mark plus a typeset wordmark, until the final wordmark is drawn. */}
            <span className="lockup" aria-hidden="true">
              {/* A plain image: next/image writes a style attribute, which the Content-Security-Policy forbids. This file is small and local. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="lockup-mark" src="/maaya-mark.svg" alt="" width={360} height={360} fetchPriority="high" />
              <span className="lockup-text"><b>ma’aya<i>.</i></b><span lang="ar">معايا</span></span>
            </span>
          </a>
          <div className="topbar-actions">
            {MONETIZATION && backend && <CreditsChip language={language} count={credits} onClick={() => openView('share')} />}
            {backend && (
              <button type="button" className="account-button" aria-label={accountCopy[language].entry} aria-current={view === 'account' ? 'page' : undefined} onClick={() => openView('account')}>
                <Icon name="account" />
              </button>
            )}
            <label className="language-picker">
              <span className="sr-only">{t.language}</span>
              <select aria-label={t.language} value={language} onChange={e => chooseLanguage(e.target.value as Language)}>
                <option value="en">EN</option><option value="ar">عربي</option>
              </select>
            </label>
          </div>
        </header>
        <button type="button" className="rail-toggle" aria-label={railClosed ? t.expandBar : t.collapseBar} title={railClosed ? t.expandBar : t.collapseBar} aria-expanded={!railClosed} onClick={toggleRail}>
          <span><Icon name="arrow" mirror /></span>
        </button>
        <nav className="tabbar" aria-label={t.navLabel}>
          {nav.map(item => (
            <button key={item.id} type="button" className={item.id === 'help' ? 'tab is-agent' : 'tab'} aria-label={item.name} title={railClosed ? item.name : undefined} aria-current={view === item.id ? 'page' : undefined} onClick={() => openView(item.id)}>
              <span className="tab-icon">
                {/* The phone bar raises the mark as its middle button. The side bar already carries it at the top, so shows the plain icon. */}
                {item.id === 'help' && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="agent-mark" src="/maaya-mark.svg" alt="" width={360} height={360} />
                )}
                <Icon name={item.icon} mirror={item.id === 'explore' || item.id === 'share' || item.id === 'journeys'} />
              </span>
              <span className="tab-label" aria-hidden="true">{item.label}</span>
            </button>
          ))}
        </nav>
      </div>}

      <div className="stage" id="content">
        <OfflineNotice language={language} />
        {view === 'home' && !joining && (
          <div className="view home" aria-live="polite">
            {companion && <NextStep language={language} journeys={mine.journeys} find={findProcedure} now={new Date()} onOpen={showJourney} onArchive={id => setCollection(current => updateJourney(current, id, item => ({ ...item, archived: true })))} onRemind={switches().expiryReminders ? showJourney : undefined} />}
            <section className="hero">
              <div className="hero-copy">
                {session?.firstName && <p className="hello" dir="auto">{accountCopy[language].hello.replace('{name}', session.firstName)}</p>}
                <h1 id="view-title" tabIndex={-1}>
                  {t.title.split(' ').map((word, index) => <Fragment key={`${language}-${index}`}>{index > 0 && ' '}<span className="pop">{word}</span></Fragment>)}
                </h1>
                <RoadScene pauseLabel={t.pauseRoad} />
              </div>
              <div className="hero-side">
              <form className="ask" onSubmit={e => { e.preventDefault(); submitQuestion(); }}>
                <div className="voice"><span className="note-tag">{t.aiTag}</span></div>
                <label htmlFor="question">{t.ask}</label>
                <textarea ref={homeBox} id="question" rows={2} maxLength={500} value={question} onChange={e => setQuestion(e.target.value)} placeholder={t.placeholder} />
                <div className="ask-foot">
                  <span className="privacy">{t.privacy}</span>
                  <button className="btn" type="submit">{t.go}<Icon name="arrow" mirror /></button>
                </div>
                {ideas.length > 0 && (
                  <div className="ideas" role="group" aria-label={t.ideas} aria-live="off">
                    {ideas.map(idea => <button key={idea.label} type="button" className="idea" onClick={idea.open}>{idea.label}</button>)}
                  </div>
                )}
              </form>
              </div>
            </section>


            <fieldset id="who-for" className="kinds audience">
              <legend>{t.audienceTitle}</legend>
              <div className="chips">
                {AUDIENCES.map(id => (
                  <label key={id} className={audience === id ? 'chip on' : 'chip'}>
                    <input type="radio" name="audience" checked={audience === id} onChange={() => setAudience(id)} />{t.audienceLabels[id]}
                  </label>
                ))}
              </div>
            </fieldset>

            <section className="starts" aria-labelledby="starts-title">
              <h2 id="starts-title">{audience === 'tourist' ? t.startsTitleVisit : t.startsTitle}</h2>
              <ul>
                {t.starts[audience ?? 'expat'].slice(0, allStarts ? undefined : FIRST_STARTS).map(text => (
                  <li key={text}><button type="button" className="start-row" onClick={() => startWith(text)}><span>{text}</span><Icon name="arrow" mirror /></button></li>
                ))}
              </ul>
              {t.starts[audience ?? 'expat'].length > FIRST_STARTS && (
                <button type="button" className="btn ghost" aria-expanded={allStarts} onClick={() => setAllStarts(value => !value)}>{allStarts ? t.fewerStarts : t.moreStarts}</button>
              )}
            </section>

            <FeedbackInvite language={language} />
          </div>
        )}

        {view === 'help' && (
          <div className="view help" aria-live="polite">
            <h1 id="view-title" tabIndex={-1} className="view-title">{hasResults ? t.resultTitle : t.askTitle}</h1>
            <Road stops={helpStops} label={hasResults ? t.resultTitle : t.askTitle} animate={Boolean(evaluation)} />
            {picked && question.trim() !== '' && <button type="button" className="btn" onClick={ask}>{t.askAbout}<Icon name="arrow" mirror /></button>}
            {picked && <button type="button" className="btn ghost" onClick={() => { setQuestion(''); askMemory.current = null; openView('help'); }}>{t.askElse}</button>}
          </div>
        )}

        {view === 'share' && (
          <div className="view share">
            <h1 id="view-title" tabIndex={-1} className="view-title">{t.share}</h1>
            {backend ? (
              <>
                {shareFrom && session && shareStage !== 'submitted' && (
                  <section className="notice share-ready" aria-label={inviteCopy[language].shareReady}>
                    <p>{inviteCopy[language].shareReady}</p>
                    <button type="button" className="btn ghost" onClick={() => { const back = shareFrom; setShareFrom(null); openView(back as View); }}>{inviteCopy[language].shareCancel}</button>
                  </section>
                )}
                <ShareFlow language={language} t={t} draft={draft} onDraft={setDraft} stage={shareStage} onStage={setShareStage} backend={backend} signedIn={Boolean(session)} onSignIn={() => askSignIn()} accountName={session?.firstName} procedureId={shareProcedure} onProcedure={setShareProcedure} procedures={CATEGORIES.flatMap(topic => catalog.filter(procedure => procedure.category === topic.id).map(procedure => ({ id: procedure.id, title: procedure.title[language], group: topic.label[language] })))} />
              </>
            ) : (
              <>
                <p className="lede dark">{t.shareClosed}</p>
                <button type="button" className="btn ghost" onClick={() => openView('explore')}>{placesCopy[language].backExplore}</button>
              </>
            )}
          </div>
        )}

        {view === 'explore' && (
          <div className="view explore">
            <h1 id="view-title" tabIndex={-1} className="view-title">{t.learnTitle}</h1>
            <section className="places-entry" aria-labelledby="places-entry-title">
              <h2 id="places-entry-title">{t.placesEntry}</h2>
              <button type="button" className="btn ghost" onClick={() => openView('places')}>{t.openMap}<Icon name="arrow" mirror /></button>
              <OfficesButton language={language} label="short" onOpen={() => openView('offices')} />
            </section>

            <aside className="finds" aria-labelledby="finds-title">
              <h2 id="finds-title">{t.finds}</h2>
              <ul>
                {LOCAL_FINDS.map(kind => (
                  <li key={kind} className={`group-${groupOf(kind)}`}>
                    <button type="button" onClick={() => { setAskedPlace(kind); setView('places'); }}><span className="chip-dot" aria-hidden="true" />{placesCopy[language].kinds[kind]}</button>
                  </li>
                ))}
              </ul>
            </aside>
            {FREE_APPS.map(app => <FreeAppCard key={app.id} app={app} language={language} />)}
            <PeoplePanel
              className="community-block"
              language={language}
              backend={backend}
              signedIn={Boolean(session)}
              onSignIn={() => askSignIn()}
              legacy={{ title: t.whatPeopleSay, empty: t.empty }}
            />
            {/* After what helps with the errand: the art, and the businesses that pay to be listed. */}
            <section className="also-here" aria-labelledby="also-title">
              <h2 id="also-title">{t.alsoHere}</h2>
              <button type="button" className="btn ghost" onClick={() => openView('weekend')}>{weekendName(t)}<Icon name="arrow" mirror /></button>
              {MONETIZATION && <button type="button" className="btn ghost" onClick={() => openView('partners')}>{t.paidPartners}<Icon name="arrow" mirror /></button>}
            </section>
          </div>
        )}

        {view === 'weekend' && <WeekendView language={language} t={t} />}

        {view === 'partners' && (
          <div className="view partners">
            <h1 id="view-title" tabIndex={-1} className="view-title">{t.partners}</h1>
            {partners.length === 0 && <p className="muted">{t.partnersNone}</p>}
            {partners.map(partner => <PartnerCard key={partner.id} partner={partner} language={language} place="partners" />)}
          </div>
        )}

        {(view === 'account' || joining) && backend && (
          <AccountPanel
            language={language}
            backend={backend}
            session={session}
            onLanguage={chooseLanguage}
            onBack={() => { if (!session) passWelcome(); if (returnTo) { leaveSignIn(); return; } if (view !== 'home') openView('home'); }}
            onReturn={leaveSignIn}
            returning={returnTo && view === 'account' ? { share: Boolean(returnTo.share) } : null}
            onDeleted={forgetEverything}
          />
        )}

        {view === 'places' && <PlacesView asked={askedPlace} language={language} audience={audience} backend={backend} signedIn={Boolean(session)} onSignIn={() => askSignIn()} backLabel={origin === 'explore' ? placesCopy[language].backExplore : origin === 'help' ? placesCopy[language].backAsk : placesCopy[language].back} onBack={() => { setAskedPlace(null); goBack(); }} extra={<OfficesButton language={language} label="short" onOpen={() => openView('offices')} />} />}

        {view === 'offices' && <OfficeList language={language} backend={backend} signedIn={Boolean(session)} onSignIn={() => askSignIn()} backLabel={officeCopy[language].back} onBack={goBack} onOpen={office => openView(`office-${office}`)} />}
        {officeId && <OfficeView key={officeId} officeId={officeId} language={language} backend={backend} signedIn={Boolean(session)} onSignIn={() => askSignIn()} backLabel={officeCopy[language].back} onBack={goBack} onOpenService={id => { const procedure = findProcedure(id); if (procedure) openAnswer(procedure); }} />}

        {view === 'journeys' && (
          <div className="view journeys">
            <h1 id="view-title" tabIndex={-1} className="view-title">{t.checklist}</h1>
            {saved && !collectionOn && <button type="button" className="btn ghost" onClick={clearActive}>{t.clearJourney}</button>}
            {active && <SavedControls language={language} collection={mine} find={findProcedure} full={tailored && kept && !kept.locked ? kept : null} reworded={reworded} onSelect={id => { setTailoring(null); setCollection(current => ({ ...current, activeId: id })); }} onSeen={() => setCollection(current => markSeen(current, findFull))} onTailor={() => setTailoring(kept)} onRemove={clearActive} onOffices={() => openView('offices')} />}
            {active && kept && tailoring?.id === kept.id && <TailorForm language={language} procedure={tailoring} find={findFull} now={new Date()} current={active} onSave={plan => saveChecklist(tailoring.id, plan)} onCancel={() => setTailoring(null)} />}
            {saved && canRemind && (reminderAt
              ? (
                <p className="notice" role="status">
                  {t.reminderOn.replace('{date}', new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long' }).format(new Date(reminderAt)))}{' '}
                  <button type="button" className="link-btn" onClick={cancelReminder}>{t.reminderCancel}</button>
                </p>
              )
              : <button type="button" className="btn ghost" onClick={remind}>{t.reminderSet}</button>)}
            {nativeNote && <p className="error" role="alert">{nativeNote}</p>}
            {saved ? (
              <>
                <p className="proc" dir="auto">{saved.title[language]}</p>
                <p className="progress">{numbers.format(doneCount)} / {numbers.format(total)}</p>
                <Road
                  label={t.checklist}
                  stops={rows.map((row, index) => ({
                    key: `step-${row.ref}`,
                    state: row.checked ? 'done' : index === here ? 'here' : 'todo',
                    content: (
                      <>
                        <label className="step">
                          <input className="stop-dot" type="checkbox" checked={row.checked} onChange={e => tick(row.ref, e.target.checked)} />
                          <span className="stop-text"><b>{numbers.format(index + 1)}</b> {row.expired ? journeysCopy[language].old.replace('{authority}', row.expired) : row.text}</span>
                        </label>
                        {row.check && <p className="hint">{journeysCopy[language].checkApplies}</p>}
                        {index === here && <button type="button" className="btn step-continue" onClick={() => openAnswer(saved)}>{t.continueStep}<Icon name="arrow" mirror /></button>}
                        {row.checked && row.own && (
                          <StepCheckIn
                            language={language}
                            t={t}
                            stepId={row.ref}
                            syncNote={backend ? (session ? t.checkinCounted : t.checkinSignIn) : undefined}
                            draft={Boolean(backend && me && journey?.checkIns[row.ref] && journey.checkIns[row.ref].by !== me)}
                            onSend={() => { const written = journey?.checkIns[row.ref]; if (written) checkIn(row.ref, written); }}
                            checkIn={journey?.checkIns[row.ref]}
                            onChange={next => checkIn(row.ref, next)}
                          />
                        )}
                      </>
                    ),
                  }))}
                />
                {kept && lockNotice(kept, journeyService)}
                {switches().shareInvite && (
                  <ShareInvite language={language} ready={Boolean(backend) && sessionKnown && !session && doneCount > 0} onSignIn={() => askSignIn({ procedureId: saved.id })} />
                )}
              </>
            ) : (
              <div className="empty">
                <h2>{t.sampleTitle}</h2>
                <p className="muted">{t.sampleNote}</p>
                <Road label={t.sampleTitle} stops={sampleStops} />
                <button type="button" className="btn" onClick={startChecklist}>{t.startChecklist}<Icon name="arrow" mirror /></button>
              </div>
            )}
            {switches().expiryReminders && <ExpiryReminders language={language} expiry={expiry} journeyId={active?.id} />}
            {companion && (
              <MemoryPanel
                language={language}
                journeys={mine.journeys}
                dates={expiry.state.items}
                audienceName={audience ? t.audienceLabels[audience] : null}
                find={findProcedure}
                account={me}
                share={shareTicks}
                consented={consented}
                onShare={on => { saveProgressShare(deviceStore(), on); setShareTicks(on); }}
                onWithdraw={() => { withdrawAiConsent(deviceStore()); setConsented(false); askMemory.current = null; }}
                onForgetJourney={forgetJourney}
                onForgetDate={id => { void expiry.remove(id); }}
                onForgetAudience={() => setAudience(null)}
                onClaim={id => setCollection(current => updateJourney(current, id, item => ({ ...item, owner: me })))}
                onClear={forgetEverything}
              />
            )}
          </div>
        )}

        {!joining && <footer className="site-footer">
          <span>{t.footer}</span>
          <span className="maker"><MakerLine text={t.maker} /></span>
          <nav className="legal-links" aria-label={accountCopy[language].privacy}>
            <Link href="/privacy">{accountCopy[language].privacy}</Link>
            <Link href="/terms">{accountCopy[language].terms}</Link>
            <Link href="/support">{accountCopy[language].support}</Link>
            {onWebsite && <Link href={language === 'ar' ? '/ar/feedback' : '/feedback'}>{feedbackCopy[language].open}</Link>}
            <Link href="/delete-account">{accountCopy[language].deleteTitle}</Link>
          </nav>
        </footer>}
      </div>
    </main>
  );
}
