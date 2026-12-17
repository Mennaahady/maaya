'use client';

import { useId, useState } from 'react';
import type { Language } from '@/shared/i18n/direction';
import type { Procedure } from '@/knowledge/procedures/types';
import { planSteps, questionsFor, stepOf, UNRESOLVED, type Answer, type Answers, type Plan, type PlanStep } from '@/knowledge/rules/rules';
import { diffPlan, type SavedJourney } from '@/features/journey/collection';
import { journeysCopy } from './journeys-copy';

type Props = {
  language: Language;
  /** The whole service, not a website preview. */
  procedure: Procedure;
  find: (id: string) => Procedure | null | undefined;
  now: Date;
  /** The checklist being changed, to show what differs before it is replaced. */
  current?: SavedJourney;
  onSave: (plan: PlanStep[]) => void;
  onCancel: () => void;
};

/** Ask only what changes a step, show the result, then save. The answers stay in memory and are not kept. */
export function TailorForm({ language, procedure, find, now, current, onSave, onCancel }: Props) {
  const t = journeysCopy[language];
  const uid = useId();
  const [answers, setAnswers] = useState<Answers>({});
  const [plan, setPlan] = useState<Plan | null>(null);
  const text = (ref: string) => stepOf(ref, procedure.id, find)?.step.text[language] ?? ref;
  const options: [Answer, string][] = [['yes', t.yes], ['no', t.no], ['unknown', t.unsure]];

  if (!plan) {
    return (
      <form className="tailor" onSubmit={event => { event.preventDefault(); setPlan(planSteps(procedure, answers, find, now)); }}>
        <h3>{t.askTitle}</h3>
        <p className="hint">{t.askNote}</p>
        {questionsFor(procedure.id).map(question => (
          <fieldset key={question.id} className="display-choice">
            <legend>{question.ask[language]}</legend>
            <p className="hint">{question.why[language]}</p>
            {options.map(([value, label]) => (
              <label key={value} className="check-line"><input type="radio" name={`${uid}-${question.id}`} checked={(answers[question.id] ?? 'unknown') === value} onChange={() => setAnswers(all => ({ ...all, [question.id]: value }))} />{label}</label>
            ))}
          </fieldset>
        ))}
        <div className="actions">
          <button type="submit" className="btn">{t.review}</button>
          <button type="button" className="link-btn" onClick={() => setPlan(planSteps(procedure, {}, find, now))}>{t.skip}</button>
          <button type="button" className="link-btn" onClick={onCancel}>{t.cancel}</button>
        </div>
      </form>
    );
  }

  const diff = current ? diffPlan(current, plan.steps, find) : null;
  const lists: [string, string[]][] = diff ? [[t.added, diff.added], [t.removed, diff.removed], [t.changed, diff.changed]] : [];
  return (
    <div className="tailor">
      <h3>{t.reviewTitle}</h3>
      {diff && (lists.every(([, refs]) => refs.length === 0)
        ? <p className="notice">{t.unchanged}</p>
        : lists.filter(([, refs]) => refs.length > 0).map(([label, refs]) => (
          <div key={label} className="notice">
            <p><b>{label}</b></p>
            <ul aria-label={label}>{refs.map(ref => <li key={ref}>{text(ref)}</li>)}</ul>
          </div>
        )))}
      <ol>
        {plan.steps.map(step => <li key={step.ref}>{text(step.ref)}{step.status === 'check' && <p className="hint">{t.checkApplies}</p>}</li>)}
      </ol>
      {plan.toConfirm.length > 0 && (
        <div>
          <p><b>{t.toConfirm}</b></p>
          <ul>{plan.toConfirm.map(item => <li key={item.ref}>{text(item.ref)}</li>)}</ul>
        </div>
      )}
      {(UNRESOLVED[procedure.id] ?? []).length > 0 && (
        <div>
          <p><b>{t.unresolved}</b></p>
          <ul>{UNRESOLVED[procedure.id].map(item => <li key={item.en}>{item[language]}</li>)}</ul>
        </div>
      )}
      <div className="actions">
        <button type="button" className="btn" onClick={() => onSave(plan.steps)}>{t.save}</button>
        <button type="button" className="link-btn" onClick={() => setPlan(null)}>{t.change}</button>
        <button type="button" className="link-btn" onClick={onCancel}>{t.cancel}</button>
      </div>
    </div>
  );
}
