'use client';

import { useEffect, useState } from 'react';
import type { Backend } from '@/infrastructure/backend/backend';
import type { PublicStory, StepPeople } from '@/infrastructure/backend/people';
import { computeConsensus, DEFAULT_OPTIONS } from '@/features/consensus/consensus';
import { summarizeCosts } from '@/features/costs/costs';
import type { Language } from '@/shared/i18n/direction';
import type { Procedure } from '@/knowledge/procedures/types';
import { BlockButton } from './block-button';
import { peopleCopy } from './people-copy';
import { ReportButton } from './report-button';

type Legacy = { title: string; empty: string; noCosts: string };

type Props = {
  language: Language;
  /** The procedure whose steps are shown. Without one, only stories are listed. */
  procedure?: Procedure | null;
  backend: Backend | null;
  signedIn: boolean;
  onSignIn?: () => void;
  /** What to show while there is no backend: the honest empty lines from before accounts existed. */
  legacy: Legacy;
  /** Extra class on the section, for where it is placed. */
  className?: string;
};

type Loaded = { steps: Record<string, StepPeople>; stories: PublicStory[] };
type State = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; data: Loaded };

/**
 * What people say, from real data: agreement per step, what people paid, and stories a person has
 * checked. Agreement and costs only appear once 5 different people have given one. Never called "verified".
 */
export function PeoplePanel({ language, procedure = null, backend, signedIn, onSignIn, legacy, className = '' }: Props) {
  const t = peopleCopy[language];
  const numbers = new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en');
  const money = new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en', { style: 'currency', currency: 'EGP', maximumFractionDigits: 0 });
  const [state, setState] = useState<State>({ status: 'loading' });
  const procedureId = procedure?.id ?? null;
  // Raised after a block, so the server is asked again and leaves out what this person no longer sees.
  const [blocks, setBlocks] = useState(0);

  useEffect(() => {
    if (!backend) return;
    let alive = true;
    (async () => {
      const [steps, stories] = await Promise.all([procedureId ? backend.listPublicCheckIns(procedureId) : Promise.resolve({ ok: true as const, value: {} }), backend.listStories(procedureId)]);
      if (!alive) return;
      setState(steps.ok && stories.ok ? { status: 'ready', data: { steps: steps.value, stories: stories.value } } : { status: 'failed' });
    })();
    return () => { alive = false; };
  }, [backend, procedureId, blocks]);

  if (!backend) {
    return (
      <section className={`people ${className}`.trim()} aria-labelledby="people-title">
        <h3 id="people-title">{legacy.title}</h3>
        <p className="gap">{legacy.empty}</p>
        <p className="gap small-gap">{legacy.noCosts}</p>
      </section>
    );
  }

  const now = new Date();
  const data = state.status === 'ready' ? state.data : null;

  return (
    <section className={`people ${className}`.trim()} aria-labelledby="people-title">
      <h3 id="people-title">{legacy.title}</h3>
      <p className="hint">{t.note}</p>
      {state.status === 'loading' && <p className="hint" role="status">{t.loading}</p>}
      {state.status === 'failed' && <p className="error" role="alert">{t.failed}</p>}

      {data && procedure && (
        <div className="people-steps">
          <h4>{t.stepsTitle}</h4>
          <ol>
            {procedure.steps.filter(step => !step.locked).map(step => {
              const people = data.steps[step.id] ?? { observations: [], costs: [] };
              const consensus = computeConsensus(people.observations, {}, now);
              const cost = summarizeCosts(people.costs, {}, now);
              return (
                <li key={step.id}>
                  <p className="people-step-text">{step.text[language]}</p>
                  <p className={`people-status ${consensus.status}`}><b>{t.status[consensus.status]}</b></p>
                  {consensus.status === 'insufficient'
                    ? <p className="hint">{t.needed.replace('{min}', numbers.format(DEFAULT_OPTIONS.minAccounts))}</p>
                    : <p className="hint">{t.counts.replace('{same}', numbers.format(consensus.same)).replace('{different}', numbers.format(consensus.different)).replace('{total}', numbers.format(consensus.total))}</p>}
                  {cost.status === 'reported' && cost.low !== null && cost.median !== null && cost.high !== null
                    ? <p className="hint">{t.costRange.replace('{low}', money.format(cost.low)).replace('{high}', money.format(cost.high)).replace('{median}', money.format(cost.median)).replace('{n}', numbers.format(cost.n))}</p>
                    : <p className="hint">{t.costNone}</p>}
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {data && (
        <div className="people-stories">
          <h4>{t.storiesTitle}</h4>
          {blocks > 0 && <p className="notice" role="status">{t.blockDone}</p>}
          {data.stories.length === 0 ? <p className="gap">{t.noStories}</p> : (
            <ul>
              {data.stories.map(story => (
                <li key={story.id} className="story-card">
                  <p className="story-goal" dir="auto"><b>{story.goal}</b></p>
                  <p className="hint" dir="auto">{story.institution} · {story.area} · {story.month} · {story.firstName ?? t.anonymous}</p>
                  <p dir="auto" className="story-steps">{story.steps}</p>
                  {story.requirements && <p dir="auto" className="hint">{story.requirements}</p>}
                  {story.unexpected && <p dir="auto" className="hint">{story.unexpected}</p>}
                  <p className="hint">{t.outcomes[story.outcome as keyof typeof t.outcomes]}{story.cost !== null ? ` · ${t.cost} ${money.format(story.cost)}` : ''}</p>
                  {story.advice && <p dir="auto">{story.advice}</p>}
                  <div className="place-actions">
                    <ReportButton language={language} backend={backend} signedIn={signedIn} targetType="story" targetId={story.id} onSignIn={onSignIn} />
                    <BlockButton language={language} backend={backend} signedIn={signedIn} targetType="story" targetId={story.id} signed={story.firstName !== null} onSignIn={onSignIn} onBlocked={() => setBlocks(n => n + 1)} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
