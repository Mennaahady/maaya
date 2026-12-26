import { describe, expect, it, vi } from 'vitest';
import type Anthropic from '@anthropic-ai/sdk';
import { findProcedure } from '@/knowledge/procedures/catalog';
import type { PlusState } from '@/features/plus/access';
import type { Complete } from './answer';
import { handleAgentRequest } from './handler';
import type { Turn } from './loop';

const NOW = () => new Date('2026-12-12T10:00:00Z');
const ask = 'How do I apply for a residence permit as a foreigner?';
const post = (question: string, headers: Record<string, string> = {}, more: Record<string, unknown> = {}) => new Request('https://maaya.example/api/agent', {
  method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer tok', ...headers }, body: JSON.stringify({ question, language: 'en', ...more }),
});

function setup(state: PlusState = 'none', spends = false, freeAnswer = false) {
  const lock = { plus: vi.fn(async () => state), spendCredit: vi.fn(async () => spends), freeToday: vi.fn(async (request: Request) => Boolean(request) && freeAnswer) };
  const complete = vi.fn<Complete>(async () => ({ text: 'NOT_COVERED', refused: false }));
  const agent = vi.fn<Turn>(async () => ({ content: [] as Anthropic.ContentBlock[], stop_reason: 'end_turn' as const }));
  const access = vi.fn(async () => 'free' as const);
  return { lock, complete, agent, access, deps: { allow: () => true, now: NOW, lock, complete, agent, access } };
}
const untouched = (t: ReturnType<typeof setup>) => { expect(t.complete).not.toHaveBeenCalled(); expect(t.agent).not.toHaveBeenCalled(); expect(t.access).not.toHaveBeenCalled(); };

type Body = { kind: string; reason?: string; passages: { id: string; procedureId: string }[] };
const read = async (request: Request, deps: Parameters<typeof handleAgentRequest>[1]) => (await handleAgentRequest(request, deps)).json() as Promise<Body>;

/** Every locked step of every service named in an answer. None of them may appear in what a locked caller is sent. */
const lockedTexts = (body: Body) => [...new Set(body.passages.map(passage => passage.procedureId))].flatMap(id => findProcedure(id)!.steps.slice(1).map(step => step.text.en));

describe('AI answers on the locked website', () => {
  it('gives someone without Plus the first step only, and calls no answering model', async () => {
    const t = setup();
    const body = await read(post(ask, { Authorization: '' }), t.deps);
    expect(body).toMatchObject({ kind: 'sources-only', reason: 'plus-needed' });
    for (const passage of body.passages) expect(passage.id).toBe(`${passage.procedureId}:${findProcedure(passage.procedureId)!.steps[0].id}`);
    untouched(t);
    expect(t.lock.spendCredit).not.toHaveBeenCalled();
  });

  it('leaks nothing to someone who claims to have done every step', async () => {
    const t = setup();
    const service = findProcedure('residence-apply')!;
    const body = await read(post(ask, {}, { progress: { procedureId: service.id, done: service.steps.map(step => step.id) } }), t.deps);
    const sent = JSON.stringify(body);
    for (const text of [...lockedTexts(body), ...service.steps.slice(1).map(step => step.text.en)]) expect(sent).not.toContain(text);
    untouched(t);
  });

  it.each(['capacitor://localhost', 'https://localhost'])('answers the phone app at %s as before', async origin => {
    const t = setup();
    await read(post(ask, { Origin: origin }), t.deps);
    expect(t.agent).toHaveBeenCalled();
    expect(t.lock.plus).not.toHaveBeenCalled();
  });

  it('answers a member as before, and the website’s own origin is not a phone', async () => {
    const t = setup('active');
    await read(post(ask, { Origin: 'https://maayaapp.com' }), t.deps);
    expect(t.lock.plus).toHaveBeenCalledWith('tok');
    expect(t.agent).toHaveBeenCalled();
  });

  it('answers an emergency question as an unlocked website would, with no sales message', async () => {
    const t = setup();
    const question = 'Someone is sexually harassing me, what do I do?';
    const open = await read(post(question), { allow: () => true, now: NOW });
    const body = await read(post(question), t.deps);
    expect(body.passages[0].procedureId).toBe('harassment-help');
    expect(body.passages.length).toBeGreaterThan(1);
    expect(body).toEqual({ ...open, reason: 'as-written' });
    untouched(t);
  });

  it.each(['violence at home and I need a divorce', 'I was harassed while renewing my residence permit'])('never puts the sales message on a question that needs help too: %s', async question => {
    const t = setup('none', true);
    const body = await read(post(question), t.deps);
    expect(body).toMatchObject({ kind: 'sources-only', reason: 'as-written' });
    expect(t.lock.spendCredit).not.toHaveBeenCalled();
    untouched(t);
  });

  it('spends a story credit for a full answer', async () => {
    const t = setup('none', true);
    await read(post(ask), t.deps);
    expect(t.lock.spendCredit).toHaveBeenCalledWith('tok', expect.objectContaining({ requestId: expect.any(String) }));
    expect(t.agent).toHaveBeenCalled();
    expect(t.access).not.toHaveBeenCalled();
  });

  it.each(['', 'Bearer tok'])('gives the first question of the day a full answer, and says the next one needs Plus (%#)', async authorization => {
    const t = setup('none', true, true);
    // With the model failing, the full answer is every checked step as written, so what was sent can be read.
    t.agent.mockRejectedValue(new Error('down'));
    t.complete.mockRejectedValue(new Error('down'));
    const body = await read(post(ask, { Authorization: authorization }), t.deps) as Body & { nextNeedsPlus?: boolean };
    expect(t.agent).toHaveBeenCalled();
    expect(body.passages.some(passage => passage.id !== `${passage.procedureId}:${findProcedure(passage.procedureId)!.steps[0].id}`)).toBe(true);
    expect(body.nextNeedsPlus).toBe(true);
    // The free answer of the day is used before a story credit, and counts as no other free question.
    expect(t.lock.spendCredit).not.toHaveBeenCalled();
    expect(t.access).not.toHaveBeenCalled();
  });

  it('keeps the free answer of the day for a question there is something to answer', async () => {
    const t = setup('none', false, true);
    await read(post('what colour is the moon'), t.deps);
    await read(post('Someone is sexually harassing me, what do I do?'), t.deps);
    expect(t.lock.freeToday).not.toHaveBeenCalled();
  });

  it('keeps it while the AI is switched off, and leaves a member’s answers unmarked', async () => {
    const off = setup('none', false, true);
    expect(await read(post(ask), { ...off.deps, enabled: false })).toMatchObject({ reason: 'plus-needed' });
    expect(off.lock.freeToday).not.toHaveBeenCalled();
    const member = setup('active', false, true);
    expect(await read(post(ask), member.deps)).not.toHaveProperty('nextNeedsPlus');
    expect(member.lock.freeToday).not.toHaveBeenCalled();
  });

  it('says it could not check Plus, and takes no credit, when the database is in trouble', async () => {
    const t = setup('unknown', true);
    expect(await read(post(ask), t.deps)).toMatchObject({ reason: 'plus-unchecked' });
    expect(t.lock.spendCredit).not.toHaveBeenCalled();
    untouched(t);
  });

  it('takes no credit from a sign-in that is not valid', async () => {
    const t = setup('signed-out', true);
    expect(await read(post(ask), t.deps)).toMatchObject({ reason: 'plus-needed' });
    expect(t.lock.spendCredit).not.toHaveBeenCalled();
  });
});
