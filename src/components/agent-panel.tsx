'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import type { AgentAnswer, Citation } from '@/lib/agent/answer';
import type { Audience } from '@/lib/audience/audience';
import type { Language } from '@/lib/i18n/direction';
import { agentCopy } from './agent-copy';

type State = { status: 'idle' } | { status: 'loading' } | { status: 'done'; answer: AgentAnswer } | { status: 'error'; rateLimited: boolean };

/** Replace each [source-id] with a small number that matches the source list below it. */
function withNumbers(text: string, citations: Citation[]) {
  return text.split(/(\[[^\[\]\s]+\])/).map((part, index) => {
    const id = /^\[([^\[\]\s]+)\]$/.exec(part)?.[1];
    const at = id ? citations.findIndex(citation => citation.id === id) : -1;
    return at >= 0 ? <sup key={index} className="cite">{at + 1}</sup> : <Fragment key={index}>{part}</Fragment>;
  });
}

export function AgentPanel({ language, audience, initialQuestion }: { language: Language; audience: Audience | null; initialQuestion: string }) {
  const t = agentCopy[language];
  const day = (value: string) => {
    const parsed = new Date(`${value}T12:00:00Z`);
    return Number.isNaN(parsed.getTime()) ? value : new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(parsed);
  };
  const [question, setQuestion] = useState(initialQuestion);
  const [state, setState] = useState<State>({ status: 'idle' });
  const [empty, setEmpty] = useState(false);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => () => controller.current?.abort(), []);

  async function ask(event: React.FormEvent) {
    event.preventDefault();
    if (!question.trim()) { setEmpty(true); return; }
    setEmpty(false);
    controller.current?.abort();
    const next = new AbortController();
    controller.current = next;
    setState({ status: 'loading' });
    try {
      const response = await fetch('/api/agent', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question, language, audience }), signal: next.signal });
      if (next.signal.aborted) return;
      if (!response.ok) { setState({ status: 'error', rateLimited: response.status === 429 }); return; }
      setState({ status: 'done', answer: (await response.json()) as AgentAnswer });
    } catch {
      if (!next.signal.aborted) setState({ status: 'error', rateLimited: false });
    }
  }

  const answer = state.status === 'done' ? state.answer : null;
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
        <button type="submit" className="btn ghost" disabled={state.status === 'loading'}>{state.status === 'loading' ? t.asking : t.ask}</button>
        <p className="hint">{t.privacy}</p>
      </form>

      <div aria-live="polite" className="agent-result">
        {message && <p className={state.status === 'error' || answer?.kind === 'rejected' ? 'notice fix' : 'notice'}>{message}</p>}
        {answer?.kind === 'answer' && <p className="agent-text" dir="auto">{withNumbers(answer.text, citations)}</p>}
        {answer?.kind === 'sources-only' && (
          <>
            <p className="notice">{t.sourcesOnly}</p>
            <ul className="agent-passages">{answer.passages.map(passage => <li key={passage.id} dir="auto">{passage.text[language]}</li>)}</ul>
          </>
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
