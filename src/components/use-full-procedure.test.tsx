import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Backend } from '@/lib/backend/backend';
import { findProcedure } from '@/lib/procedures/catalog';
import { previewProcedure } from '@/lib/procedures/preview';
import { useFullProcedure } from './use-full-procedure';

const full = findProcedure('residence-apply')!;
const preview = previewProcedure(full);
const backend = { accessToken: async () => 'tok' } as unknown as Backend;
const answer = (status: number, body: unknown = {}) => async () => Response.json(body, { status });
afterEach(() => vi.unstubAllGlobals());

const use = (procedure = preview, signedIn = true) => renderHook(props => useFullProcedure(props.procedure, backend, props.signedIn), { initialProps: { procedure, signedIn } });

describe('a member’s full steps', () => {
  it('asks nothing for a service that is not locked, or for someone signed out', () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    expect(use(full).result.current).toMatchObject({ state: 'open', procedure: full });
    expect(use(preview, false).result.current).toMatchObject({ state: 'locked', procedure: preview });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('fetches the whole service with the sign-in token', async () => {
    const fetcher = vi.fn(answer(200, { procedure: full }));
    vi.stubGlobal('fetch', fetcher);
    const { result } = use();
    expect(result.current.state).toBe('loading');
    await waitFor(() => expect(result.current.state).toBe('full'));
    expect(result.current.procedure).toEqual(full);
    expect(fetcher).toHaveBeenCalledWith('/api/steps?id=residence-apply', { headers: { Authorization: 'Bearer tok' } });
  });

  it.each([401, 403])('is locked when the server answers %i', async status => {
    vi.stubGlobal('fetch', answer(status));
    const { result } = use();
    await waitFor(() => expect(result.current.state).toBe('locked'));
    expect(result.current.procedure).toBe(preview);
  });

  it('says it failed, never that Plus is needed, when the server or the network is in trouble, and tries again', async () => {
    vi.stubGlobal('fetch', answer(503));
    const { result } = use();
    await waitFor(() => expect(result.current.state).toBe('failed'));
    vi.stubGlobal('fetch', answer(200, { procedure: full }));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.state).toBe('full'));
    vi.stubGlobal('fetch', async () => { throw new TypeError('offline'); });
    const offline = use();
    await waitFor(() => expect(offline.result.current.state).toBe('failed'));
  });

  it('forgets what it fetched when the person signs out', async () => {
    vi.stubGlobal('fetch', answer(200, { procedure: full }));
    const hook = use();
    await waitFor(() => expect(hook.result.current.state).toBe('full'));
    hook.rerender({ procedure: preview, signedIn: false });
    expect(hook.result.current).toMatchObject({ state: 'locked', procedure: preview });
    vi.stubGlobal('fetch', answer(403));
    hook.rerender({ procedure: preview, signedIn: true });
    await waitFor(() => expect(hook.result.current.state).toBe('locked'));
  });
});
