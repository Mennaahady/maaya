import { describe, expect, it, vi } from 'vitest';
import type { Complete } from './answer';
import { handleAgentRequest } from './handler';
import type { Turn } from './loop';

const NOW = () => new Date('2026-12-17T10:00:00Z');
const post = (signal?: AbortSignal) => new Request('http://localhost/api/agent', { method: 'POST', signal, body: JSON.stringify({ question: 'How do I do a remote power of attorney for cases?', language: 'en', audience: 'egyptian' }) });
const open = { allow: () => true, now: NOW };
const hang = () => new Promise<never>(() => {});

describe('the limit on model calls and time for one question', () => {
  it('stops calling once the calls are used, and shows the checked passages', async () => {
    const turn = vi.fn<Turn>(async () => ({ stop_reason: 'tool_use', content: [{ type: 'tool_use', id: 't', name: 'search_services', input: { query: 'x' } }] as never }));
    const route = vi.fn<Complete>(async () => ({ text: '[]', refused: false }));
    const complete = vi.fn<Complete>(async () => ({ text: 'x', refused: false }));
    const response = await handleAgentRequest(post(), { ...open, agent: turn, route, complete, limits: { calls: 3, ms: 5000 } });
    expect(turn.mock.calls.length + route.mock.calls.length + complete.mock.calls.length).toBe(3);
    expect(await response.json()).toMatchObject({ kind: 'sources-only' });
  });

  it('gives up on a call that takes too long, without waiting for it', async () => {
    let signal: AbortSignal | undefined;
    const complete = vi.fn<Complete>((_request, options) => { signal = options?.signal; return hang(); });
    const response = await handleAgentRequest(post(), { ...open, complete, limits: { calls: 10, ms: 50 } });
    expect(await response.json()).toMatchObject({ kind: 'sources-only', reason: 'model-error' });
    expect(signal?.aborted).toBe(true);
  }, 3000);

  it('makes no call for someone who has already gone', async () => {
    const gone = new AbortController();
    const complete = vi.fn<Complete>(async () => ({ text: 'x', refused: false }));
    await handleAgentRequest(post(gone.signal), { ...open, allow: () => { gone.abort(); return true; }, complete });
    expect(complete).not.toHaveBeenCalled();
  });
});
