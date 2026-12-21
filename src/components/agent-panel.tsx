'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { AgentAnswer, Citation } from '@/ai/answer';
import type { Backend } from '@/infrastructure/backend/backend';
import { deviceCode } from '@/ai/device-code';
import { answerLanguage } from '@/ai/answer-language';
import { giveAiConsent, loadAiConsent, withdrawAiConsent, type AiConsent } from '@/features/consent/ai-consent';
import { apiUrl } from '@/infrastructure/http/api-base';
import { deviceStore } from '@/features/journey/storage';
import type { Audience } from '@/features/audience/audience';
import { STEPS_LOCKED, catalog, findProcedure } from '@/knowledge/procedures/app-catalog';
import { matchProcedures } from '@/knowledge/procedures/evaluate';
import type { Progress } from '@/ai/context';
import { FollowUpPlus } from './follow-up-plus';
import { partnersFor, type Partner } from '@/features/partners/partners';
import { PartnerCard } from './partner-card';
import { FreeAppCard } from './free-app-card';
import { freeAppsFor } from '@/features/partners/free-apps';
import { WaitingRoad } from './ahwa/waiting-road';
import { isUrgent } from '@/ai/urgent';
import { priceLabel } from '@/features/plus/passes';
import { MONETIZATION } from '@/features/plus/monetization';
import type { Language } from '@/shared/i18n/direction';
import { agentCopy } from './agent-copy';
import { lockCopy } from './lock-copy';
import { isNative } from '@/infrastructure/native/platform';
import { ReportButton } from './report-button';

type State = { status: 'idle' } | { status: 'loading' } | { status: 'done'; answer: AgentAnswer; language: Language; asked: string } | { status: 'error'; rateLimited: boolean; asked: string };

/** The server checks that every sentence cites what it was given. The app shows the words without the marks. */
function withoutMarks(text: string, citations: Citation[]) {
  return text.replace(/\s*\[([^\[\]\s]+)\]/g, (mark, id) => (citations.some(citation => citation.id === id) ? '' : mark));
}

// One sentence to a line, which is far easier to follow on a phone. "2 p.m." and "e.g." are not ends of one.
const SENTENCE_END = /(?<=[.!?؟۔])(?<!\b[ap]\.m\.|\be\.g\.|\bi\.e\.)\s+/i;

/** What Ask keeps while another screen shows. In memory only: a question is never written to the device. */
export type AskMemory = {
  state: State; previous: string; about: string[]; audience: Audience | null;
  attempt: { text: string; id: string; running: boolean } | null;
};

type Props = {
  /** False where the screen's own heading already says "Ask Ma'aya". */
  titled?: boolean;
  /** Keeps the last answer across screens. */
  memory?: { current: AskMemory | null };
  /** Told what is in the box, so Home shows the same words. */
  onDraft?: (question: string) => void;
  language: Language;
  audience: Audience | null;
  initialQuestion: string;
  /** With a backend, a signed-in person can report a bad AI answer. */
  backend?: Backend | null;
  signedIn?: boolean;
  onSignIn?: () => void;
  /** Opens Home at the "Who is this for?" setting. */
  onChangeAudience?: () => void;
  /** Goes up each time the person submits a question elsewhere on the page. The panel then answers it at once, once they have agreed to use the AI. */
  askNow?: number;
  /** Lets a person jump from an answer to the steps of the service it came from. */
  onOpenService?: (id: string) => void;
  /** The steps the person saved on this device and ticked off, so a question about what is next carries on from there. */
  progress?: Progress | null;
  /** The partner list. One whose topics fit the answer shows under it, flagged as paid. */
  partners?: Partner[];
  /** Told whether an answer with steps is showing, so the page can leave out the ways to browse below it. */
  onAnswered?: (answered: boolean) => void;
};

export function AgentPanel({ titled = true, memory, onDraft, language, audience, initialQuestion, backend = null, signedIn = false, onSignIn, onChangeAudience, askNow = 0, onOpenService, onAnswered, progress = null, partners = [] }: Props) {
  const t = agentCopy[language];
  const [question, setQuestion] = useState(initialQuestion);
  // What was on screen before, unless it was for someone else or was still on its way.
  const [kept] = useState(() => (memory?.current && memory.current.audience === audience ? memory.current : null));
  const [state, setState] = useState<State>(kept && kept.state.status !== 'loading' ? kept.state : { status: 'idle' });
  const [empty, setEmpty] = useState(false);
  // The AI summary stays off until the person agrees. The agreement is kept on their device and read after the first render.
  const [consent, setConsent] = useState<AiConsent | null>(null);
  const [consentRead, setConsentRead] = useState(false);
  const handled = useRef(0);
  const [ticked, setTicked] = useState(false);
  const [needConsent, setNeedConsent] = useState(false);
  const [withdrawn, setWithdrawn] = useState(false);
  const [reportId] = useState(() => `ai-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`);
  const controller = useRef<AbortController | null>(null);
  // The question answered last, sent with the next one so a follow-up such as "and after that?" makes sense.
  const previous = useRef(kept?.previous ?? '');
  // The services that answer came from.
  const about = useRef<string[]>(kept?.about ?? []);
  // Asking the same thing again after a failure sends the same id, so it is not paid for twice.
  const attempt = useRef<AskMemory['attempt']>(kept?.attempt ? { ...kept.attempt, running: false } : null);
  const box = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    if (memory) memory.current = { state, previous: previous.current, about: about.current, audience, attempt: attempt.current };
  }, [memory, state, audience]);
  const write = (next: string) => { setQuestion(next); onDraft?.(next); };
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConsent(loadAiConsent(deviceStore()));
    setConsentRead(true);
  }, []);

  async function ask(event: React.FormEvent) {
    event.preventDefault();
    if (!question.trim()) { setEmpty(true); return; }
    setEmpty(false);
    if (!consent) {
      if (!ticked) { setNeedConsent(true); return; }
      // The effect below answers a question from the top of the page once consent exists. This press answers this one, so mark that one as done.
      handled.current = askNow;
      setConsent(giveAiConsent(deviceStore()));
      setNeedConsent(false);
      setWithdrawn(false);
    }
    await run(question);
  }

  async function run(text: string) {
    // A second press while the same question is on its way adds nothing.
    if (attempt.current?.running && attempt.current.text === text) return;
    if (attempt.current?.text !== text) attempt.current = { text, id: globalThis.crypto?.randomUUID?.() ?? '', running: false };
    const mine = attempt.current;
    mine.running = true;
    controller.current?.abort();
    const next = new AbortController();
    controller.current = next;
    setState({ status: 'loading' });
    try {
      // A signed-in person sends their sign-in token, so the server knows whose free question to count and whether they have Plus.
      const token = backend ? await backend.accessToken() : null;
      // A signed-out person's free questions are counted by a random code kept on this device, not by internet address.
      const device = token ? null : deviceCode(deviceStore());
      // A question in Arabic is answered in Arabic, as the server also does, whatever language the app shows.
      const asked = answerLanguage(text, language);
      const response = await fetch(apiUrl('/api/agent'), { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(device ? { 'X-Maaya-Device': device } : {}) }, body: JSON.stringify({ question: text, language: asked, audience, ...(previous.current && previous.current !== text ? { previous: previous.current, ...(about.current.length ? { about: about.current } : {}) } : {}), ...(progress ? { progress } : {}), ...(mine.id ? { requestId: mine.id } : {}) }), signal: next.signal });
      if (next.signal.aborted) return;
      if (!response.ok) { setState({ status: 'error', rateLimited: response.status === 429, asked: text }); return; }
      const received = (await response.json()) as AgentAnswer;
      setState({ status: 'done', answer: received, language: asked, asked: text });
      // Delivered: the next press of the same words is a new question.
      if (received.kind === 'answer') attempt.current = null;
      previous.current = text;
      about.current = received.kind === 'answer' || received.kind === 'sources-only' ? [...new Set(received.passages.map(passage => passage.procedureId))] : [];
    } catch {
      if (!next.signal.aborted) setState({ status: 'error', rateLimited: false, asked: text });
    } finally {
      mine.running = false;
    }
  }

  function takeBack() {
    controller.current?.abort();
    withdrawAiConsent(deviceStore());
    setConsent(null);
    setTicked(false);
    setWithdrawn(true);
    setState({ status: 'idle' });
  }

  // A question typed at the top of the page is answered here as soon as the person has agreed to use the AI.
  useEffect(() => {
    if (!askNow || askNow === handled.current || !consentRead || !consent || !initialQuestion.trim()) return;
    handled.current = askNow;
    void run(initialQuestion);
    // run reads language and audience when called; the question and consent are what trigger it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askNow, consentRead, consent, initialQuestion]);

  // A new question from the top of the page replaces what is in the box. Adjusted while rendering, not in an effect.
  const [seenAsk, setSeenAsk] = useState(askNow);
  if (askNow !== seenAsk) {
    setSeenAsk(askNow);
    setQuestion(initialQuestion);
  }

  const answer = state.status === 'done' ? state.answer : null;
  // The answer, and the words around it, are in the language of the question.
  const said = state.status === 'done' ? state.language : language;
  const r = agentCopy[said];
  const answered = answer?.kind === 'answer' || (answer?.kind === 'sources-only' && answer.passages.length > 0);
  useEffect(() => { onAnswered?.(answered); }, [answered, onAnswered]);
  // The words of the question, kept after an answer and after a failure, so a partner that fits them shows whatever the answer was.
  const askedWords = state.status === 'done' || state.status === 'error' ? state.asked : '';
  // A card under any finished question except one refused for what it carried (an ID, a phone number); never while still waiting.
  const showsAds = (state.status === 'done' && answer?.kind !== 'rejected') || state.status === 'error';
  const services = [...new Set((answer?.kind === 'answer' || answer?.kind === 'sources-only' ? answer.passages : []).map(passage => passage.procedureId))].map(id => findProcedure(id)).filter((procedure): procedure is NonNullable<typeof procedure> => procedure !== null);
  // Read from the box, so the numbers show while the words are typed, before any AI and whatever it says.
  const urgent = isUrgent(question) ? agentCopy[answerLanguage(question, language)] : null;
  const message =
    state.status === 'error' ? (state.rateLimited ? r.rateLimited : r.error)
    // A story is asked for only where one can be sent.
    : answer?.kind === 'not-covered' ? (backend ? `${r.notCovered} ${r.notCoveredInvite}` : r.notCovered)
    : answer?.kind === 'other-audience' ? r.otherAudience
    : answer?.kind === 'rejected' ? { empty: r.empty, 'too-long': r.tooLong, 'personal-details': r.personal, refused: r.refused }[answer.reason]
    : null;
  // When nothing checked answers the question, the closest services we have, from our own list, not the AI.
  const close = answer?.kind === 'not-covered' && !urgent && onOpenService ? matchProcedures(catalog, state.status === 'done' ? state.asked : '', said).slice(0, 3) : [];
  const saved = progress ? findProcedure(progress.procedureId) : null;

  function askAgain() {
    write('');
    box.current?.focus();
  }

  return (
    <section className="agent" aria-label={t.title}>
      <div className="voice">{titled && <b>{t.title}</b>}<span className="note-tag">{t.tag}</span></div>
      {saved && <p className="notice" role="status">{t.continuing.replace('{service}', saved.title[language]).replace('{done}', String(saved.steps.filter(step => progress?.done.includes(step.id)).length)).replace('{total}', String(saved.steps.length))}</p>}
      <form onSubmit={ask} className="agent-form">
        <div className="field">
          <label htmlFor="agent-question">{t.label}</label>
          <textarea ref={box} id="agent-question" rows={2} maxLength={500} value={question} onChange={e => write(e.target.value)} aria-invalid={empty} />
          {empty && <span className="error" role="alert">{t.empty}</span>}
        </div>
        {urgent && (
          <p className="urgent-numbers" role="alert" dir="auto">{urgent.urgent} <a href="tel:123">{urgent.ambulance}</a> <a href="tel:122">{urgent.police}</a></p>
        )}
        {!consent && consentRead && askNow > 0 && initialQuestion.trim() !== '' && state.status === 'idle' && <p className="notice" role="status">{t.consentFirst}</p>}
        {!consent && (
          <div className="check-line-wrap">
            <label className="check-line">
              <input type="checkbox" checked={ticked} onChange={e => { setTicked(e.target.checked); if (e.target.checked) setNeedConsent(false); }} aria-describedby={needConsent ? 'agent-consent-error' : undefined} />
              <span>{t.consentLabel} <Link href="/privacy">{t.consentLink}</Link></span>
            </label>
            {needConsent && <span className="error" id="agent-consent-error" role="alert">{t.consentNeeded}</span>}
          </div>
        )}
        <button type="submit" className="btn ghost" disabled={state.status === 'loading'}>{state.status === 'loading' ? t.asking : t.ask}</button>
        {state.status === 'loading' && <WaitingRoad />}
        <p className="hint">{t.privacy}</p>
      </form>

      {consent && (
        <p className="hint">{t.agreed} <button type="button" className="link-btn" onClick={takeBack}>{t.withdraw}</button></p>
      )}
      {withdrawn && !consent && <p className="notice" role="status">{t.withdrawn}</p>}

      <div aria-live="polite" className="agent-result" dir="auto">
        {message && <p className={state.status === 'error' || answer?.kind === 'rejected' ? 'notice fix' : 'notice'}>{message}</p>}
        {answer?.kind === 'other-audience' && <p><a className="btn ghost" href="#home" onClick={onChangeAudience && (e => { e.preventDefault(); onChangeAudience(); })}>{r.changeAudience}</a></p>}
        {answer?.kind === 'answer' && (
          <div className="agent-text" lang={said} dir="auto">
            {withoutMarks(answer.text, answer.citations).split(SENTENCE_END).map((line, index) => <p key={index}>{line}</p>)}
          </div>
        )}
        {answer?.kind === 'sources-only' && (
          <>
            <p className="notice">{answer.reason === 'plus-needed' ? lockCopy[said][answer.passages.some(passage => findProcedure(passage.procedureId)?.hasFees) ? 'lockedAnswer' : 'lockedAnswerNoFees'].replace('{month}', priceLabel('month', said))
              : answer.reason === 'plus-unchecked' ? lockCopy[said].unchecked
              : answer.reason === 'as-written' ? lockCopy[said].asWritten
              : answer.reason !== 'free-limit' ? r.sourcesOnly
              : signedIn ? (MONETIZATION ? r.freeLimitIn.replace('{month}', priceLabel('month', said)).replace('{year}', priceLabel('year', said)) : r.freeLimitInNoPlus)
              : answer.perDay ? (MONETIZATION ? r.freeLimitOutCount : r.freeLimitOutCountNoPlus).replace('{count}', String(answer.perDay)) : (MONETIZATION ? r.freeLimitOut : r.freeLimitOutNoPlus)}</p>
            {answer.reason === 'free-limit' && answer.passages.length > 0 && <p className="hint">{r.freeLimitSteps}</p>}
            {MONETIZATION && answer.reason === 'plus-needed' && onSignIn && backend && <FollowUpPlus key={state.status === 'done' ? state.asked : ''} language={said} backend={backend} signedIn={Boolean(signedIn)} onSignIn={onSignIn} asked={state.status === 'done' ? state.asked : ''} />}
            {answer.reason === 'free-limit' && onSignIn && (MONETIZATION || !signedIn) && <p><button type="button" className="btn ghost" onClick={onSignIn}>{signedIn ? r.seePlus : r.signInForMore}</button></p>}
            {[...new Set(answer.passages.map(passage => passage.procedureId))].map(id => (
              <div key={id} className="agent-group" lang={said} dir={said === 'ar' ? 'rtl' : 'ltr'}>
                {findProcedure(id) && <h5 dir="auto">{findProcedure(id)?.title[said]}</h5>}
                <ul className="agent-passages">{answer.passages.filter(passage => passage.procedureId === id).map(passage => <li key={passage.id} dir="auto">{passage.text[said]}</li>)}</ul>
              </div>
            ))}
          </>
        )}
        {/* Outside the answer, flagged as paid: a partner whose topics fit the services the answer came from, or the
            words of the question, also when we have nothing checked on it (a tour is no government service). */}
        {showsAds && partnersFor(partners, services, 1, askedWords).map(partner => (
          <div key={partner.id} className="agent-partners" lang={said}>
            <p className="hint">{r.partnerNote}</p>
            <PartnerCard partner={partner} language={said} place="answer" />
          </div>
        ))}
        {showsAds && freeAppsFor(services, askedWords).map(app => <FreeAppCard key={app.id} app={app} language={said} />)}
        {/* The free full answer of the day: the follow-up is what Plus is offered for. */}
        {MONETIZATION && answered && answer?.nextNeedsPlus && onSignIn && backend && !isNative() && <FollowUpPlus key={state.status === 'done' ? state.asked : ''} language={said} backend={backend} signedIn={Boolean(signedIn)} onSignIn={onSignIn} />}
        {answered && !answer?.nextNeedsPlus && !(answer?.kind === 'sources-only' && (answer.reason === 'free-limit' || answer.reason === 'plus-needed')) && (
          // Without an account the free question is used: the way on is a free account, not another question.
          // The locked website gives a free account no more answers, so it does not say it does.
          !signedIn && onSignIn && backend && !(STEPS_LOCKED && !isNative()) ? (
            <div className="agent-follow" lang={said}>
              <p className="hint">{r.keepGoing}</p>
              <button type="button" className="btn" onClick={onSignIn}>{r.signInForMore}</button>
            </div>
          ) : (
            <div className="agent-follow" lang={said}>
              <p className="hint">{r.followUp}</p>
              <button type="button" className="btn ghost" onClick={askAgain}>{r.askAgain}</button>
            </div>
          )
        )}
        {close.length > 0 && (
          <div className="agent-follow" lang={said}>
            <p className="hint">{r.closeMatches}</p>
            <ul className="agent-services">
              {close.map(procedure => (
                <li key={procedure.id}><button type="button" className="btn ghost" onClick={() => onOpenService?.(procedure.id)}>{procedure.title[said]}</button></li>
              ))}
            </ul>
          </div>
        )}
        {services.length > 0 && onOpenService && (
          <ul className="agent-services">
            {services.slice(0, 3).map(procedure => (
              <li key={procedure.id}><button type="button" className="btn ghost" onClick={() => onOpenService(procedure.id)}>{r.openService}: {procedure.title[said]}</button></li>
            ))}
          </ul>
        )}
        {answer?.kind === 'answer' && (
          <ReportButton language={said} backend={backend} signedIn={signedIn} targetType="ai-answer" targetId={reportId} onSignIn={onSignIn} attach={{ text: `Q: ${question.slice(0, 150)} A: ${answer.text.slice(0, 250)}`, note: r.reportNote }} />
        )}
      </div>
    </section>
  );
}
