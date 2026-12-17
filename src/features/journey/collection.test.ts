import { describe, expect, it } from 'vitest';
import { findProcedure } from '@/knowledge/procedures/catalog';
import { previewProcedure } from '@/knowledge/procedures/preview';
import { planSteps } from '@/knowledge/rules/rules';
import { activeJourney, COLLECTION_KEY, diffPlan, EMPTY, forget, legacyView, loadCollection, markSeen, nextStep, saveCollection, startJourney, updateActive, type Collection } from './collection';
import { JOURNEY_KEY, parseJourney, type KeyValueStore } from './storage';

const NOW = new Date('2026-12-17T10:00:00Z');
const passport = findProcedure('passport-new')!;
const residence = findProcedure('residence-apply')!;
const planFor = (id: string, answers = {}) => planSteps(findProcedure(id)!, answers, findProcedure, NOW).steps;
const start = (collection: Collection, id: string, answers = {}, owner: string | null = null) => startJourney(collection, id, planFor(id, answers), findProcedure, NOW, owner);

function memory(initial: Record<string, string> = {}, failOn: string[] = []) {
  const data = new Map(Object.entries(initial));
  const store: KeyValueStore = {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => { if (failOn.includes(key)) throw new Error('full'); data.set(key, value); },
    removeItem: key => { data.delete(key); },
  };
  return { store, data };
}
const v1 = (id: string, done: number, length = findProcedure(id)!.steps.length) => JSON.stringify({ procedureId: id, checked: Array.from({ length }, (_, i) => i < done), checkIns: {} });

describe('several journeys', () => {
  it('keeps two independent', () => {
    let collection = start(start(EMPTY, 'passport-new'), 'residence-apply');
    collection = updateActive(collection, journey => ({ ...journey, done: ['apply'] }));
    collection = start(collection, 'passport-new');
    expect(activeJourney(collection)!.done).toEqual([]);
    expect(collection.journeys).toHaveLength(2);
    collection = forget(collection, activeJourney(collection)!.id);
    expect(activeJourney(collection)!.procedureId).toBe('residence-apply');
    expect(activeJourney(collection)!.done).toEqual(['apply']);
  });

  it('keeps done steps when answers change, and shows what is added and removed first', () => {
    let collection = start(EMPTY, 'passport-new', { student: 'yes', military: 'no' });
    collection = updateActive(collection, journey => ({ ...journey, done: ['id-card', 'student'] }));
    const next = planFor('passport-new', { student: 'no', military: 'yes' });
    const diff = diffPlan(activeJourney(collection)!, next, findProcedure);
    expect(diff.added).toEqual(['military']);
    expect(diff.removed).toEqual(['student']);
    expect(diff.changed).toEqual([]);
    const after = activeJourney(start(collection, 'passport-new', { student: 'no', military: 'yes' }))!;
    expect(after.done).toEqual(['id-card']);
    expect(after.done).not.toContain('military');
  });

  it('flags a step whose wording changed, and never ticks it by itself', () => {
    const collection = start(EMPTY, 'passport-new');
    const changed = { ...passport, steps: passport.steps.map(step => (step.id === 'photos' ? { ...step, text: { ...step.text, en: 'Four photos.' } } : step)) };
    const find = (id: string) => (id === passport.id ? changed : findProcedure(id));
    expect(diffPlan(activeJourney(collection)!, planFor('passport-new'), find).changed).toEqual(['photos']);
    expect(diffPlan(activeJourney(markSeen(collection, find))!, planFor('passport-new'), find).changed).toEqual([]);
    // A website preview says nothing about the steps it leaves out.
    const locked = (id: string) => (id === passport.id ? previewProcedure(passport) : findProcedure(id));
    expect(diffPlan(activeJourney(collection)!, activeJourney(collection)!.steps, locked).changed).toEqual([]);
  });

  it('gives the next step in order, and none when all are done', () => {
    let collection = start(EMPTY, 'residence-apply');
    collection = updateActive(collection, journey => ({ ...journey, done: ['apply'] }));
    expect(nextStep(activeJourney(collection)!)!.ref).toBe('transfer');
    collection = updateActive(collection, journey => ({ ...journey, done: journey.steps.map(step => step.ref) }));
    expect(nextStep(activeJourney(collection)!)).toBeNull();
  });

  it('gives the older one-checklist shape to the parts of the app that use it', () => {
    let collection = start(EMPTY, 'residence-apply', { newborn: 'yes' });
    collection = updateActive(collection, journey => ({ ...journey, done: ['apply', 'residence-types/newborn'] }));
    const legacy = legacyView(activeJourney(collection)!, residence);
    expect(legacy.checked).toEqual(residence.steps.map(step => step.id === 'apply'));
  });
});

describe('moving from the old single checklist', () => {
  it('keeps the ticks by the old order and leaves a copy the old app can read', () => {
    const { store, data } = memory({ [JOURNEY_KEY]: v1('passport-new', 2) });
    const collection = loadCollection(store, findProcedure, NOW);
    expect(activeJourney(collection)!.done).toEqual(['id-card', 'student']);
    expect(saveCollection(store, collection, findProcedure)).toBe(true);
    expect(parseJourney(data.get(JOURNEY_KEY)!)!.checked.filter(Boolean)).toHaveLength(2);
    expect(loadCollection(store, findProcedure, NOW).journeys).toHaveLength(1);
  });

  it('asks for a review when the step count no longer matches, ticks nothing and loses nothing', () => {
    const old = v1('passport-new', 3, 4);
    const { store } = memory({ [JOURNEY_KEY]: old });
    const journey = activeJourney(loadCollection(store, findProcedure, NOW))!;
    expect(journey.review).toBe('migrated');
    expect(journey.done).toEqual([]);
    expect(journey.legacy).toBe(old);
  });

  it('leaves the old copy alone when the new one cannot be written, and tries again next time', () => {
    const old = v1('passport-new', 1);
    const { store, data } = memory({ [JOURNEY_KEY]: old }, [COLLECTION_KEY]);
    const collection = loadCollection(store, findProcedure, NOW);
    expect(saveCollection(store, collection, findProcedure)).toBe(false);
    expect(data.get(JOURNEY_KEY)).toBe(old);
    expect(activeJourney(loadCollection(store, findProcedure, NOW))!.done).toEqual(['id-card']);
  });

  it('survives being interrupted between the two writes', () => {
    const { store, data } = memory({ [JOURNEY_KEY]: v1('passport-new', 1) });
    let collection = loadCollection(store, findProcedure, NOW);
    collection = start(collection, 'residence-apply');
    // The new copy was written, the old one was not.
    data.set(COLLECTION_KEY, JSON.stringify({ ...collection, mirror: data.get(JOURNEY_KEY) }));
    const again = loadCollection(store, findProcedure, NOW);
    expect(again.journeys.map(journey => journey.procedureId)).toEqual(['passport-new', 'residence-apply']);
    expect(activeJourney(again)!.procedureId).toBe('residence-apply');
  });

  it('takes in what an older version of the app changed after a rollback', () => {
    const { store, data } = memory();
    saveCollection(store, start(start(EMPTY, 'passport-new'), 'residence-apply'), findProcedure);
    data.set(JOURNEY_KEY, v1('passport-new', 3));
    const collection = loadCollection(store, findProcedure, NOW);
    expect(collection.journeys).toHaveLength(2);
    expect(activeJourney(collection)!.procedureId).toBe('passport-new');
    expect(activeJourney(collection)!.done).toEqual(['id-card', 'student', 'military']);
  });

  it('keeps the older copy right for a website preview, which has every step id but not every sentence', () => {
    const { store, data } = memory();
    const locked = (id: string) => (id === passport.id ? previewProcedure(passport) : findProcedure(id));
    const collection = updateActive(start(start(EMPTY, 'residence-apply'), 'passport-new'), journey => ({ ...journey, done: ['id-card'] }));
    saveCollection(store, collection, locked);
    expect(parseJourney(data.get(JOURNEY_KEY)!)).toMatchObject({ procedureId: 'passport-new', checked: passport.steps.map(step => step.id === 'id-card') });
  });

  it('starts empty on damaged or blocked storage, without overwriting what it cannot read', () => {
    expect(loadCollection(undefined, findProcedure, NOW)).toEqual(EMPTY);
    expect(loadCollection(memory({ [COLLECTION_KEY]: '{oops' }).store, findProcedure, NOW).journeys).toEqual([]);
  });
});
