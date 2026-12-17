import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Backend } from '@/infrastructure/backend/backend';
import { findProcedure } from '@/knowledge/procedures/catalog';
import { previewProcedure } from '@/knowledge/procedures/preview';
import { useFullProcedure } from './use-full-procedure';

const full = findProcedure('residence-apply')!;
const preview = previewProcedure(full);
const backend = { accessToken: async () => 'tok' } as unknown as Backend;
const answer = (status: number, body: unknown = {}) => async () => Response.json(body, { status });
afterEach(() => vi.unstubAllGlobals());

const draw = (procedure = preview, signedIn = true) => renderHook(props => useFullProcedure(props.procedure, backend, props.signedIn, props.screen), { initialProps: { procedure, signedIn, screen: 'home' } });

describe('a member’s full steps', () => {
  it('asks nothing for a service that is not locked, or for someone signed out', () => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    expect(draw(full).result.current).toMatchObject({ state: 'open', procedure: full });
    expect(draw(preview, false).result.current).toMatchObject({ state: 'locked', procedure: preview });
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('fetches the whole service with the sign-in token', async () => {
    const fetcher = vi.fn(answer(200, { procedure: full }));
    vi.stubGlobal('fetch', fetcher);
    const { result } = draw();
    expect(result.current.state).toBe('loading');
    await waitFor(() => expect(result.current.state).toBe('full'));
    expect(result.current.procedure).toEqual(full);
    expect(fetcher).toHaveBeenCalledWith('/api/steps?id=residence-apply', { headers: { Authorization: 'Bearer tok' } });
  });

  it('is locked when the server says there is no Plus', async () => {
    vi.stubGlobal('fetch', answer(403));
    const { result } = draw();
    await waitFor(() => expect(result.current.state).toBe('locked'));
    expect(result.current.procedure).toBe(preview);
  });

  it('says it failed, never that Plus is needed, when the server or the network is in trouble, and tries again', async () => {
    vi.stubGlobal('fetch', answer(503));
    const { result } = draw();
    await waitFor(() => expect(result.current.state).toBe('failed'));
    vi.stubGlobal('fetch', answer(200, { procedure: full }));
    act(() => result.current.retry());
    await waitFor(() => expect(result.current.state).toBe('full'));
    vi.stubGlobal('fetch', async () => { throw new TypeError('offline'); });
    const offline = draw();
    await waitFor(() => expect(offline.result.current.state).toBe('failed'));
  });

  it('never sells Plus to someone whose sign-in was not accepted, or could not be read', async () => {
    vi.stubGlobal('fetch', answer(401));
    const refused = draw();
    await waitFor(() => expect(refused.result.current.state).toBe('failed'));
    const noToken = { accessToken: async () => null } as unknown as Backend;
    const unread = renderHook(() => useFullProcedure(preview, noToken, true, 'home'));
    await waitFor(() => expect(unread.result.current.state).toBe('failed'));
  });

  it('asks again after someone who just paid comes back from another screen', async () => {
    vi.stubGlobal('fetch', answer(403));
    const hook = draw();
    await waitFor(() => expect(hook.result.current.state).toBe('locked'));
    vi.stubGlobal('fetch', answer(200, { procedure: full }));
    hook.rerender({ procedure: preview, signedIn: true, screen: 'account' });
    await waitFor(() => expect(hook.result.current.state).toBe('full'));
  });

  it('says so when the steps are overdue for review', async () => {
    vi.stubGlobal('fetch', answer(409));
    const { result } = draw();
    await waitFor(() => expect(result.current.state).toBe('stale'));
  });

  it('forgets what it fetched when the person signs out', async () => {
    vi.stubGlobal('fetch', answer(200, { procedure: full }));
    const hook = draw();
    await waitFor(() => expect(hook.result.current.state).toBe('full'));
    hook.rerender({ procedure: preview, signedIn: false, screen: 'home' });
    expect(hook.result.current).toMatchObject({ state: 'locked', procedure: preview });
    vi.stubGlobal('fetch', answer(403));
    hook.rerender({ procedure: preview, signedIn: true, screen: 'home' });
    await waitFor(() => expect(hook.result.current.state).toBe('locked'));
  });
});
