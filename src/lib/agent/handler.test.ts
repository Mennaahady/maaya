import { describe, expect, it, vi } from 'vitest';
import { catalog } from '@/lib/procedures/catalog';
import type { Complete } from './answer';
import { createLimiter, handleAgentRequest } from './handler';

const NOW = () => new Date('2026-11-25T10:00:00Z');
const SOURCE = catalog[0].sources[0].id;
const ask = 'How do I do a remote power of attorney for cases?';
const post = (body: unknown, headers: Record<string, string> = {}) => new Request('http://localhost/api/agent', { method: 'POST', headers, body: typeof body === 'string' ? body : JSON.stringify(body) });
const open = { allow: () => true, now: NOW };

describe('handleAgentRequest', () => {
  it('answers from the sources and marks the response as not cacheable', async () => {
    const complete: Complete = async () => ({ text: `Sign in first [${SOURCE}].`, refused: false });
    const response = await handleAgentRequest(post({ question: ask, language: 'en', audience: 'egyptian' }), { ...open, complete });
    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toMatchObject({ kind: 'answer' });
  });

  it('shows the sources alone when no model is configured', async () => {
    const response = await handleAgentRequest(post({ question: ask, language: 'en', audience: null }), open);
    expect(await response.json()).toMatchObject({ kind: 'sources-only', reason: 'no-model' });
  });

  it('accepts a missing audience, and rejects an unknown one', async () => {
    expect((await handleAgentRequest(post({ question: ask, language: 'en' }), open)).status).toBe(200);
    expect((await handleAgentRequest(post({ question: ask, language: 'en', audience: 'wizard' }), open)).status).toBe(400);
  });

  it('rejects bad JSON, a missing question, an unknown language and a huge body', async () => {
    expect((await handleAgentRequest(post('{nope'), open)).status).toBe(400);
    expect((await handleAgentRequest(post({ language: 'en' }), open)).status).toBe(400);
    expect((await handleAgentRequest(post({ question: ask, language: 'fr' }), open)).status).toBe(400);
    expect((await handleAgentRequest(post({ question: 'x'.repeat(5000), language: 'en' }), open)).status).toBe(413);
  });

  it('turns a caller away once they pass the limit, and does not call the model for them', async () => {
    const complete = vi.fn<Complete>().mockResolvedValue({ text: `Sign in first [${SOURCE}].`, refused: false });
    const allow = createLimiter(1, 60_000, () => 0);
    const request = () => post({ question: ask, language: 'en' }, { 'x-forwarded-for': '1.2.3.4' });
    expect((await handleAgentRequest(request(), { ...open, allow, complete })).status).toBe(200);
    complete.mockClear();
    expect((await handleAgentRequest(request(), { ...open, allow, complete })).status).toBe(429);
    expect(complete).not.toHaveBeenCalled();
  });
});

describe('createLimiter', () => {
  it('counts each caller separately and forgets old hits', () => {
    let t = 0;
    const allow = createLimiter(2, 1000, () => t);
    expect([allow('a'), allow('a'), allow('a'), allow('b')]).toEqual([true, true, false, true]);
    t = 1500;
    expect(allow('a')).toBe(true);
  });
});
