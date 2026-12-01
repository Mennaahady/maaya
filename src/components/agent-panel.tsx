'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import type { AgentAnswer, Citation } from '@/lib/agent/answer';
import type { Backend } from '@/lib/backend/backend';
import { giveAiConsent, loadAiConsent, withdrawAiConsent, type AiConsent } from '@/lib/consent/ai-consent';
import { apiUrl } from '@/lib/http/api-base';
import { deviceStore } from '@/lib/journey/storage';
import type { Audience } from '@/lib/audience/audience';
import { findProcedure } from '@/lib/procedures/catalog';
import type { Language } from '@/lib/i18n/direction';
import { agentCopy } from './agent-copy';
import { ReportButton } from './report-button';

type State = { status: 'idle' } | { status: 'loading' } | { status: 'done'; answer: AgentAnswer } | { status: 'error'; rateLimited: boolean };

/** Replace each [source-id] with a small number that matches the source list below it. */
function withNumbers(text: string, citations: Citation[]) {
  return text.split(/(\[[^\[\]\s]+\])/).map((part, index) => {
    const id = /^\[([^\[\]\s]+)\]$/.exec(part)?.[1];
    const at = id ? citations.findIndex(citation => citation.id === id) : -1;
    return at >= 0 ? <sup key={index} className="cite">{at + 1}</sup> : <Fragment key={index}>{part}</Fragment>;
  });
}

type Props = {
  language: Language;
  audience: Audience | null;
  initialQuestion: string;
  /** With a backend, a signed-in person can report a bad AI answer. */
  backend?: Backend | null;
  signedIn?: boolean;
  onSignIn?: () => void;
  /** Goes up each time the person submits a question elsewhere on the page. The panel then answers it at once, once they have agreed to use the AI. */
  askNow?: number;
  /** Lets a person jump from an answer to the steps of the service it came from. */
  onOpenService?: (id: string) => void;
};

export function AgentPanel({ language, audience, initialQuestion, backend = null, signedIn = false, onSignIn, askNow = 0, onOpenService }: Props) {
  const t = agentCopy[language];
  const day = (value: string) => {
    const parsed = new Date(`${value}T12:00:00Z`);
    return Number.isNaN(parsed.getTime()) ? value : new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(parsed);
  };
  const [question, setQuestion] = useState(initialQuestion);
  const [state, setState] = useState<State>({ status: 'idle' });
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

  useEffect(() => () => controller.current?.abort(), []);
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
    controller.current?.abort();
    const next = new AbortController();
    controller.current = next;
    setState({ status: 'loading' });
    try {
      const response = await fetch(apiUrl('/api/agent'), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: text, language, audience }), signal: next.signal });
      if (next.signal.aborted) return;
      if (!response.ok) { setState({ status: 'error', rateLimited: response.status === 429 }); return; }
      setState({ status: 'done', answer: (await response.json()) as AgentAnswer });
    } catch {
      if (!next.signal.aborted) setState({ status: 'error', rateLimited: false });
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
  const services = [...new Set((answer?.kind === 'answer' || answer?.kind === 'sources-only' ? answer.passages : []).map(passage => passage.procedureId))].map(id => findProcedure(id)).filter((procedure): procedure is NonNullable<typeof procedure> => procedure !== null);
  const message =
    state.status === 'error' ? (state.rateLimited ? t.rateLimited : t.error)
    : answer?.kind === 'not-covered' ? t.notCovered
    : answer?.kind === 'other-audience' ? t.otherAudience
    : answer?.kind === 'rejected' ? { empty: t.empty, 'too-long': t.tooLong, 'personal-details': t.personal, 'bad-answer': t.badAnswer, refused: t.refused }[answer.reason]
    : null;
  const citations = answer?.kind === 'answer' || answer?.kind === 'sources-only' ? answer.citations : [];

  return (
    <section className="agent" aria-labelledby="agent-title">
      <div className="voice"><b id="agent-title">{t.title}</b><span className="note-tag">{t.tag}</span></div>
      <p className="hint">{t.lead}</p>
      <form onSubmit={ask} className="agent-form">
        <div className="field">
          <label htmlFor="agent-question">{t.label}</label>
          <textarea id="agent-question" rows={2} maxLength={500} value={question} onChange={e => setQuestion(e.target.value)} aria-invalid={empty} />
          {empty && <span className="error" role="alert">{t.empty}</span>}
        </div>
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
        <p className="hint">{t.privacy}</p>
      </form>

      {consent && (
        <p className="hint">{t.agreed} <button type="button" className="link-btn" onClick={takeBack}>{t.withdraw}</button></p>
      )}
      {withdrawn && !consent && <p className="notice" role="status">{t.withdrawn}</p>}

      <div aria-live="polite" className="agent-result">
        {message && <p className={state.status === 'error' || answer?.kind === 'rejected' ? 'notice fix' : 'notice'}>{message}</p>}
        {answer?.kind === 'answer' && <p className="agent-text" dir="auto">{withNumbers(answer.text, citations)}</p>}
        {answer?.kind === 'sources-only' && (
          <>
            <p className="notice">{t.sourcesOnly}</p>
            {[...new Set(answer.passages.map(passage => passage.procedureId))].map(id => (
              <div key={id} className="agent-group">
                {findProcedure(id) && <h5 dir="auto">{findProcedure(id)?.title[language]}</h5>}
                <ul className="agent-passages">{answer.passages.filter(passage => passage.procedureId === id).map(passage => <li key={passage.id} dir="auto">{passage.text[language]}</li>)}</ul>
              </div>
            ))}
          </>
        )}
        {services.length > 0 && onOpenService && (
          <ul className="agent-services">
            {services.slice(0, 3).map(procedure => (
              <li key={procedure.id}><button type="button" className="btn ghost" onClick={() => onOpenService(procedure.id)}>{t.openService}: {procedure.title[language]}</button></li>
            ))}
          </ul>
        )}
        {answer?.kind === 'answer' && (
          <ReportButton language={language} backend={backend} signedIn={signedIn} targetType="ai-answer" targetId={reportId} onSignIn={onSignIn} attach={{ text: `Q: ${question.slice(0, 150)} A: ${answer.text.slice(0, 250)}`, note: t.reportNote }} />
        )}
        {citations.length > 0 && (
          <div className="agent-sources">
            <h4>{t.from}</h4>
            <ol>
              {citations.map((citation, index) => (
                <li key={citation.id} value={index + 1}>
                  <span dir={language === 'ar' ? 'rtl' : 'ltr'}>{citation.title[language]}</span> · {citation.publisher[language]} · {t.checked} {day(citation.checkedAt)}{' '}
                  <a href={citation.url} target="_blank" rel="noreferrer">{t.openSource}</a>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </section>
  );
}
