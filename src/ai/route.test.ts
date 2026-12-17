import { describe, expect, it, vi } from 'vitest';
import { AUDIENCES } from '@/features/audience/audience';
import { catalog } from '@/knowledge/procedures/catalog';
import { buildKnowledge } from '@/knowledge/sources/knowledge';
import { answerQuestion, type Complete } from './answer';
import { buildRoutePrompt, parseRoute, routableEntries, routeQuestion, ROUTE_MAX } from './route';

const knowledge = buildKnowledge(catalog, new Date('2026-12-09T10:00:00Z'));
const entries = routableEntries(knowledge, catalog);
const target = entries[0];
const other = entries[1];
const reply = (text: string, refused = false): Complete => async () => ({ text, refused });
// A question the keyword search cannot match to anything.
const odd = 'qqqq zzzz xxxx';

describe('routableEntries', () => {
  it('lists only services that have reviewed passages to answer from, once each, with both titles', () => {
    const withPassages = new Set(knowledge.passages.map(passage => passage.procedureId));
    expect(entries.length).toBeGreaterThan(0);
    expect(new Set(entries.map(entry => entry.id)).size).toBe(entries.length);
    for (const entry of entries) {
      expect(withPassages.has(entry.id)).toBe(true);
      expect(entry.en).toBeTruthy();
      expect(entry.ar).toBeTruthy();
    }
  });
});

describe('buildRoutePrompt', () => {
  it('shows the list with ids and titles, and tells the model to answer with ids only', () => {
    const { system, user } = buildRoutePrompt(odd, entries);
    expect(user).toContain(`${target.id} | ${target.en} | ${target.ar}`);
    expect(user).toContain(`Question: ${odd}`);
    expect(system).toMatch(/JSON array/);
    expect(system).toMatch(/Do not answer the question/);
  });
});

describe('parseRoute', () => {
  const allowed = [target.id, other.id];

  it('reads a bare array, one in a code fence, and one inside a sentence', () => {
    expect(parseRoute(`["${target.id}"]`, allowed)).toEqual([target.id]);
    expect(parseRoute('```json\n' + `["${other.id}"]` + '\n```', allowed)).toEqual([other.id]);
    expect(parseRoute(`It is about: ["${target.id}", "${other.id}"].`, allowed)).toEqual([target.id, other.id]);
  });

  it('drops ids that are not on the list, repeats, and anything past the cap', () => {
    expect(parseRoute(`["made-up", "${target.id}", "${target.id}"]`, allowed)).toEqual([target.id]);
    const many = Array.from({ length: 10 }, (_, index) => `id${index}`);
    expect(parseRoute(JSON.stringify(many), many)).toHaveLength(ROUTE_MAX);
  });

  it('returns nothing for an empty array, prose, broken JSON or non-strings', () => {
    for (const text of ['[]', 'I think it is the passport one', '["unterminated', '[1, 2]', '{"id": "x"}', '']) {
      expect(parseRoute(text, allowed)).toEqual([]);
    }
  });
});

describe('routeQuestion', () => {
  const input = { question: odd, knowledge, catalog };

  it('returns the services the model picked', async () => {
    expect(await routeQuestion({ ...input, route: reply(`["${target.id}"]`) })).toEqual([target.id]);
  });

  it('returns nothing when the call fails or is refused, so the answer path stays as it was', async () => {
    expect(await routeQuestion({ ...input, route: async () => { throw new Error('network'); } })).toEqual([]);
    expect(await routeQuestion({ ...input, route: reply(`["${target.id}"]`, true) })).toEqual([]);
  });
});

describe('routeQuestion failures are logged without the question', () => {
  it('logs that the router failed and its status, never the question or the error text', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const failure = Object.assign(new Error('Your question was: my secret words'), { status: 404 });
    await routeQuestion({ question: 'my secret words', knowledge, catalog, route: async () => { throw failure; } });
    expect(log).toHaveBeenCalledOnce();
    const line = String(log.mock.calls[0][0]);
    expect(line).toContain('[agent] router failed');
    expect(line).toContain('404');
    expect(JSON.stringify(log.mock.calls)).not.toContain('secret');
    log.mockRestore();
  });

  it('stays quiet when the router answered, even with nothing picked', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    await routeQuestion({ question: 'anything', knowledge, catalog, route: reply('[]') });
    await routeQuestion({ question: 'anything', knowledge, catalog, route: reply('', true) });
    expect(log).not.toHaveBeenCalled();
    log.mockRestore();
  });
});

describe('the pick log', () => {
  it('reports the ids picked and whether the reply held a list, and never the question', async () => {
    const seen: unknown[] = [];
    const onPicked = (ids: string[], listed: boolean) => seen.push({ ids, listed });
    await routeQuestion({ question: 'my secret words', knowledge, catalog, route: reply(`["${target.id}"]`), onPicked });
    await routeQuestion({ question: 'my secret words', knowledge, catalog, route: reply('[]'), onPicked });
    await routeQuestion({ question: 'my secret words', knowledge, catalog, route: reply('I think it is about ID cards'), onPicked });
    await routeQuestion({ question: 'my secret words', knowledge, catalog, route: reply(`["made-up"]`), onPicked });
    expect(seen).toEqual([{ ids: [target.id], listed: true }, { ids: [], listed: true }, { ids: [], listed: false }, { ids: [], listed: true }]);
    expect(JSON.stringify(seen)).not.toContain('secret');
  });

  it('is not called when the router fails or refuses, which has its own log', async () => {
    const onPicked = vi.fn();
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    await routeQuestion({ question: 'q', knowledge, catalog, route: async () => { throw new Error('down'); }, onPicked });
    await routeQuestion({ question: 'q', knowledge, catalog, route: reply('x', true), onPicked });
    expect(onPicked).not.toHaveBeenCalled();
    log.mockRestore();
  });

  it('passes through answerQuestion and the handler, so one setting can switch it on', async () => {
    const onPicked = vi.fn();
    await answerQuestion({ language: 'en', audience: null, knowledge, catalog, question: 'qqqq zzzz', complete: reply('x'), route: reply(`["${target.id}"]`), onRoute: onPicked });
    expect(onPicked).toHaveBeenCalledWith([target.id], true);
  });
});

describe('answerQuestion with a route', () => {
  const base = { language: 'en' as const, audience: null, knowledge, catalog, question: odd };
  const sourceOf = (procedureId: string) => knowledge.passages.find(passage => passage.procedureId === procedureId)!.sourceId;

  it('uses the routed services, and the model sees only their passages', async () => {
    const sourceId = sourceOf(target.id);
    const complete = vi.fn<Complete>().mockResolvedValue({ text: `Do this [${sourceId}].`, refused: false });
    const result = await answerQuestion({ ...base, complete, route: reply(`["${target.id}"]`) });
    expect(result.kind).toBe('answer');
    const { user } = complete.mock.calls[0][0];
    for (const passage of knowledge.passages.filter(item => item.procedureId === target.id).slice(0, 3)) expect(user).toContain(passage.text.en);
    for (const passage of knowledge.passages.filter(item => item.procedureId === other.id)) expect(user).not.toContain(passage.text.en);
  });

  it('still checks the citations of the answer, so a routed answer cannot cite what it was not given', async () => {
    const result = await answerQuestion({ ...base, complete: reply('Do this [made-up].'), route: reply(`["${target.id}"]`) });
    expect(result).toMatchObject({ kind: 'sources-only', reason: 'as-written' });
  });

  it('says not covered, without asking for an answer, when the router picks nothing or a made-up id', async () => {
    for (const picked of ['[]', '["made-up"]', 'no idea']) {
      const complete = vi.fn<Complete>();
      expect(await answerQuestion({ ...base, complete, route: reply(picked) })).toEqual({ kind: 'not-covered' });
      expect(complete).not.toHaveBeenCalled();
    }
  });

  it('says not covered when the router fails, as it did before routing existed', async () => {
    expect(await answerQuestion({ ...base, complete: reply('x'), route: async () => { throw new Error('down'); } })).toEqual({ kind: 'not-covered' });
  });

  it('prefers what the router picked over the keyword ranking', async () => {
    const keywordFirst = 'How do I do a remote power of attorney for cases?';
    const sourceId = sourceOf(other.id);
    const complete = vi.fn<Complete>().mockResolvedValue({ text: `Do this [${sourceId}].`, refused: false });
    await answerQuestion({ ...base, question: keywordFirst, complete, route: reply(`["${other.id}"]`) });
    const { user } = complete.mock.calls[0][0];
    expect(user).toContain(knowledge.passages.find(passage => passage.procedureId === other.id)!.text.en);
  });

  it('keeps the keyword result when the router picks nothing or fails', async () => {
    const question = 'How do I do a remote power of attorney for cases?';
    for (const route of [reply('[]'), reply('no idea'), async () => { throw new Error('down'); }, reply('["made-up"]')]) {
      expect((await answerQuestion({ ...base, question, complete: reply('Do this [x].'), route })).kind).not.toBe('not-covered');
    }
  });

  it('never routes a question that is refused first: empty, too long, or with an ID, phone or email', async () => {
    const route = vi.fn<Complete>();
    for (const question of ['   ', 'power '.repeat(200), 'Power of attorney for 29001011234567']) await answerQuestion({ ...base, question, complete: reply('x'), route });
    expect(route).not.toHaveBeenCalled();
  });

  it('does not route when there is no model to answer, so nothing shows that was not asked for', async () => {
    const route = vi.fn<Complete>();
    expect(await answerQuestion({ ...base, route })).toEqual({ kind: 'not-covered' });
    expect(route).not.toHaveBeenCalled();
  });

  it('still tells a person outside the routed service’s audience, rather than showing steps that do not apply', async () => {
    const audiencesOf = (id: string) => knowledge.passages.filter(item => item.procedureId === id).flatMap(item => item.audiences);
    const restricted = entries.find(entry => AUDIENCES.some(audience => !audiencesOf(entry.id).includes(audience)))!;
    const outside = AUDIENCES.find(audience => !audiencesOf(restricted.id).includes(audience))!;
    expect(await answerQuestion({ ...base, audience: outside, complete: reply('x'), route: reply(`["${restricted.id}"]`) })).toEqual({ kind: 'other-audience' });
  });
});

describe('something stolen or lost', () => {
  it('tells the router to pick only a service for that very thing', () => {
    expect(buildRoutePrompt('someone stole my phone', []).system).toMatch(/stolen or lost, pick only a service that replaces that very thing/);
  });
});
