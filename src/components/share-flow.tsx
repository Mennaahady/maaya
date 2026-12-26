'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import type { Language } from '@/shared/i18n/direction';
import type { Backend } from '@/infrastructure/backend/backend';
import { parseAmount } from '@/features/costs/costs';
import { draftIssues, hasBlockingIssue, validateDraft, type DraftField, type ShareDraft } from '@/features/share/draft';
import type { Copy } from './home-copy';
import { MONETIZATION } from '@/features/plus/monetization';
import { shareCopy } from './share-copy';
import { Icon } from './ahwa/icons';
import { countEvent } from './visit-counter';

/** Drafts on their way to the server, so leaving Share and coming back cannot send one twice. */
const inFlight = new WeakSet<ShareDraft>();

export type ShareStage = 'write' | 'review' | 'submitted';

type Props = {
  language: Language;
  t: Copy;
  draft: ShareDraft;
  onDraft: (next: ShareDraft) => void;
  stage: ShareStage;
  onStage: (next: ShareStage) => void;
  /** A story is sent to the server and held for a moderator. Without a backend there is no form at all. */
  backend: Backend;
  signedIn?: boolean;
  onSignIn?: () => void;
  /** Offered as the first name when someone chooses to sign their story. Stories are anonymous until they do. */
  accountName?: string;
  procedureId?: string | null;
  /** The reviewed procedures a story can be filed under. */
  procedures?: { id: string; title: string; group?: string }[];
  onProcedure?: (id: string | null) => void;
};

const REQUIRED_ORDER: DraftField[] = ['goal', 'institution', 'area', 'month', 'steps', 'outcome', 'cost'];

type FieldProps = {
  id: string; label: string; hint?: string; optional?: boolean; message?: string; issueText: string; optionalText: string;
  children: (props: Record<string, string | boolean | undefined>) => ReactNode;
};

function Field({ id, label, hint, optional, message, issueText, optionalText, children }: FieldProps) {
  const described = [hint ? `${id}-hint` : '', message ? `${id}-error` : '', issueText ? `${id}-issue` : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}{optional && <span className="opt"> {optionalText}</span>}</label>
      {hint && <p className="hint" id={`${id}-hint`}>{hint}</p>}
      {children({ id, 'aria-describedby': described, 'aria-invalid': message ? true : undefined, 'aria-required': optional ? undefined : true })}
      {message && <p className="error" id={`${id}-error`}>{message}</p>}
      {issueText && <p className="issue-line" id={`${id}-issue`}>{issueText}</p>}
    </div>
  );
}

export function ShareFlow({ language, t, draft, onDraft, stage, onStage, backend, signedIn = false, onSignIn, accountName = '', procedureId = null, procedures = [], onProcedure }: Props) {
  const s = shareCopy[language];
  const uid = useId();
  const [attempted, setAttempted] = useState(false);
  const [sendState, setSendState] = useState<'idle' | 'sending' | 'failed' | 'signin'>('idle');
  const headingRef = useRef<HTMLHeadingElement>(null);
  const previous = useRef<ShareStage>(stage);
  const problems = validateDraft(draft);
  const issues = draftIssues(draft);
  const blocked = hasBlockingIssue(issues);
  const holds = issues.filter(issue => issue.severity === 'hold');
  const fixes = issues.filter(issue => issue.severity === 'fix');

  // Move focus where the user's attention should go after a stage change.
  useEffect(() => {
    if (previous.current === stage) return;
    if (stage === 'write') document.getElementById(`${uid}-goal`)?.focus();
    else headingRef.current?.focus();
    previous.current = stage;
  }, [stage, uid]);

  const set = <K extends keyof ShareDraft>(key: K, value: ShareDraft[K]) => onDraft({ ...draft, [key]: value });
  const monthLabel = (value: string) => {
    const parsed = new Date(`${value}-01T12:00:00Z`);
    return Number.isNaN(parsed.getTime()) ? value : new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en', { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(parsed);
  };
  const costValue = parseAmount(draft.cost);
  const money = new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en', { style: 'currency', currency: 'EGP', maximumFractionDigits: 2 });
  const outcomeLabel = (value: ShareDraft['outcome']) => ({ done: s.outcome.done, partly: s.outcome.partly, open: s.outcome.open, 'gave-up': s.outcome.gaveUp, '': '' })[value];

  // Props for the stable <Field> wrapper below. It must live outside this component so inputs keep focus while typing.
  const meta = (name: string, hint?: string, optional?: boolean) => {
    const id = `${uid}-${name}`;
    const problem = attempted ? problems[name as DraftField] : undefined;
    const message = problem === 'invalid-month' ? s.invalidMonth : problem === 'invalid-cost' ? s.invalidCost : problem ? s.required : undefined;
    const issueText = issues.filter(issue => issue.field === name).map(issue => s.issue[issue.kind]).join(' ');
    return { id, hint, optional, message, issueText, optionalText: s.optional };
  };

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (blocked) return;
    if (!signedIn) { setSendState('signin'); return; }
    if (inFlight.has(draft)) return;
    inFlight.add(draft);
    setSendState('sending');
    const result = await backend.submitStory(draft, procedureId);
    inFlight.delete(draft);
    if (result.ok) { setSendState('idle'); countEvent('story-sent'); onStage('submitted'); } else setSendState(result.reason === 'signed-out' ? 'signin' : 'failed');
  }

  function review(event: React.FormEvent) {
    event.preventDefault();
    setAttempted(true);
    const first = REQUIRED_ORDER.find(name => problems[name]);
    if (first) { document.getElementById(`${uid}-${first}`)?.focus(); return; }
    onStage('review');
  }

  if (stage === 'write') {
    const missing = attempted && REQUIRED_ORDER.some(name => problems[name]);
    return (
      <form className="write" onSubmit={review} noValidate>
        {missing && <p className="error summary" role="alert">{s.errorSummary}</p>}
        <p className="notice">{s.publicNote}</p>
        {MONETIZATION && <p className="hint">{s.creditsNote}</p>}
        {onProcedure && procedures.length > 0 && (
          <div className="field">
            <label htmlFor={`${uid}-about`}>{s.aboutLabel} <span className="opt">{s.optional}</span></label>
            <select id={`${uid}-about`} value={procedureId ?? ''} onChange={e => onProcedure(e.target.value || null)}>
              <option value="">{s.aboutNone}</option>
              {[...new Set(procedures.map(procedure => procedure.group ?? ''))].map(group => {
                const options = procedures.filter(procedure => (procedure.group ?? '') === group).map(procedure => <option key={procedure.id} value={procedure.id}>{procedure.title}</option>);
                return group ? <optgroup key={group} label={group}>{options}</optgroup> : options;
              })}
            </select>
          </div>
        )}
        <Field label={s.goal.label} {...meta('goal')}>{p => <input type="text" {...p} value={draft.goal} placeholder={s.goal.placeholder} onChange={e => set('goal', e.target.value)} />}</Field>
        <Field label={s.institution.label} {...meta('institution', s.institution.hint)}>{p => <input type="text" {...p} value={draft.institution} placeholder={s.institution.placeholder} onChange={e => set('institution', e.target.value)} />}</Field>
        <Field label={s.area.label} {...meta('area', s.area.hint)}>
          {p => (
            <>
              <input type="text" {...p} list={`${uid}-areas`} value={draft.area} placeholder={s.area.placeholder} onChange={e => set('area', e.target.value)} />
              <datalist id={`${uid}-areas`}>{s.areas.map(area => <option key={area} value={area} />)}</datalist>
            </>
          )}
        </Field>
        <Field label={s.month.label} {...meta('month', s.month.hint)}>{p => <input type="month" {...p} value={draft.month} onChange={e => set('month', e.target.value)} />}</Field>
        <Field label={s.steps.label} {...meta('steps', s.steps.hint)}>{p => <textarea rows={6} {...p} value={draft.steps} onChange={e => set('steps', e.target.value)} />}</Field>
        <Field label={s.requirements.label} {...meta('requirements', undefined, true)}>{p => <textarea rows={3} {...p} value={draft.requirements} onChange={e => set('requirements', e.target.value)} />}</Field>
        <Field label={s.unexpected.label} {...meta('unexpected', undefined, true)}>{p => <textarea rows={3} {...p} value={draft.unexpected} onChange={e => set('unexpected', e.target.value)} />}</Field>
        <Field label={s.outcome.label} {...meta('outcome')}>
          {p => (
            <select {...p} value={draft.outcome} onChange={e => set('outcome', e.target.value as ShareDraft['outcome'])}>
              <option value="">{s.outcome.choose}</option>
              <option value="done">{s.outcome.done}</option>
              <option value="partly">{s.outcome.partly}</option>
              <option value="open">{s.outcome.open}</option>
              <option value="gave-up">{s.outcome.gaveUp}</option>
            </select>
          )}
        </Field>
        <Field label={s.cost.label} {...meta('cost', s.cost.hint, true)}>{p => <input type="text" inputMode="decimal" {...p} value={draft.cost} onChange={e => set('cost', e.target.value)} />}</Field>
        <Field label={s.advice.label} {...meta('advice', undefined, true)}>{p => <textarea rows={3} {...p} value={draft.advice} onChange={e => set('advice', e.target.value)} />}</Field>
        <button className="btn" type="submit">{t.review}<Icon name="arrow" mirror /></button>
      </form>
    );
  }

  const summary = (
    <section className="people draft" aria-labelledby={`${uid}-draft-title`}>
      <h3 id={`${uid}-draft-title`}>{t.draftTitle}</h3>
      <dl className="story">
        <div><dt>{s.goal.label}</dt><dd>{draft.goal}</dd></div>
        <div><dt>{s.institution.label}</dt><dd>{draft.institution} · {draft.area} · {monthLabel(draft.month)}</dd></div>
        <div><dt>{s.steps.label}</dt><dd className="quote">{draft.steps}</dd></div>
        {draft.requirements && <div><dt>{s.requirements.label}</dt><dd>{draft.requirements}</dd></div>}
        {draft.unexpected && <div><dt>{s.unexpected.label}</dt><dd>{draft.unexpected}</dd></div>}
        <div><dt>{s.outcome.label}</dt><dd>{outcomeLabel(draft.outcome)}</dd></div>
        {costValue !== null && <div><dt>{s.totalCost}</dt><dd>{money.format(costValue)}</dd></div>}
        {draft.advice && <div><dt>{s.advice.label}</dt><dd>{draft.advice}</dd></div>}
        <div><dt>{s.displayTitle}</dt><dd>{draft.display === 'first-name' && draft.firstName.trim() ? draft.firstName.trim() : s.anonymous}</dd></div>
      </dl>
    </section>
  );

  if (stage === 'submitted') {
    return (
      <div className="share-review">
        <h3 ref={headingRef} tabIndex={-1} className="review-title">{s.sentTitle}</h3>
        <p className="notice" role="status">{s.sentToReview}</p>
        {summary}
        <button type="button" className="btn ghost" onClick={() => onStage('write')}>{t.edit}</button>
      </div>
    );
  }

  return (
    <form className="share-review" onSubmit={submit}>
      <h3 ref={headingRef} tabIndex={-1} className="review-title">{s.previewTitle}</h3>
      <p className="muted">{s.previewIntro}</p>
      {fixes.length > 0 && (
        <div className="notice fix" role="alert">
          <strong>{s.fixBefore}</strong>
          <ul>{fixes.map(issue => <li key={`${issue.field}-${issue.kind}`}>{s.issue[issue.kind]}</li>)}</ul>
        </div>
      )}
      {holds.length > 0 && (
        <div className="notice">
          <strong>{s.holdNote}</strong>
          <ul>{holds.map(issue => <li key={`${issue.field}-${issue.kind}`}>{s.issue[issue.kind]}</li>)}</ul>
        </div>
      )}
      {summary}
      <fieldset className="display-choice">
        <legend>{s.displayTitle}</legend>
        <label className="check-line"><input type="radio" name={`${uid}-display`} checked={draft.display === 'anonymous'} onChange={() => set('display', 'anonymous')} />{s.anonymous}</label>
        <label className="check-line"><input type="radio" name={`${uid}-display`} checked={draft.display === 'first-name'} onChange={() => onDraft({ ...draft, display: 'first-name', firstName: draft.firstName || accountName })} />{s.firstName}</label>
        {draft.display === 'first-name' && (
          <div className="field">
            <label htmlFor={`${uid}-firstName`}>{s.firstNameLabel}</label>
            <input id={`${uid}-firstName`} type="text" value={draft.firstName} maxLength={30} onChange={e => set('firstName', e.target.value)} />
          </div>
        )}
      </fieldset>
      <label className="check-line"><input type="checkbox" required />{t.consent}</label>
      <div className="actions">
        {sendState === 'signin' && (
          <div className="notice" role="alert">
            <p>{s.sendSignIn}</p>
            {onSignIn && <button type="button" className="btn ghost" onClick={onSignIn}>{s.sendSignInButton}</button>}
          </div>
        )}
        {sendState === 'failed' && <p className="error summary" role="alert">{s.sendFailed}</p>}
        <button className="btn" type="submit" disabled={blocked || sendState === 'sending'}>{sendState === 'sending' ? s.sending : s.submit}<Icon name="arrow" mirror /></button>
        <button className="btn ghost" type="button" onClick={() => onStage('write')}>{s.back}</button>
      </div>
    </form>
  );
}
