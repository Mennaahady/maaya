// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { plusStateFromAnswer } from '@/features/plus/access';
import { findProcedure } from '@/knowledge/procedures/catalog';
import { handleStepsRequest, type PlusState } from './handler';

const full = findProcedure('residence-apply')!;
const request = (id = 'residence-apply', token: string | null = 'tok') => new Request(`https://maaya.example/api/steps?id=${id}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
const deps = (plus: PlusState = 'active', more: Partial<Parameters<typeof handleStepsRequest>[1]> = {}) => ({ allow: () => true, plus: async () => plus, now: () => new Date('2026-12-12T10:00:00Z'), ...more });

async function read(response: Response) {
  expect(response.headers.get('cache-control')).toBe('no-store');
  const body = await response.json();
  if (response.status !== 200) expect(JSON.stringify(body)).not.toContain(full.steps[1].text.en);
  return { status: response.status, body };
}

describe('the full steps route', () => {
  it('gives a member the whole service', async () => {
    expect(await read(await handleStepsRequest(request(), deps()))).toEqual({ status: 200, body: { procedure: full } });
  });

  it('refuses everyone else', async () => {
    expect(await read(await handleStepsRequest(request('residence-apply', null), deps()))).toEqual({ status: 401, body: { error: 'sign-in' } });
    expect(await read(await handleStepsRequest(request(), deps('signed-out')))).toEqual({ status: 401, body: { error: 'sign-in' } });
    expect(await read(await handleStepsRequest(request(), deps('none')))).toEqual({ status: 403, body: { error: 'no-plus' } });
    expect(await read(await handleStepsRequest(request(), deps('unknown')))).toEqual({ status: 503, body: { error: 'unavailable' } });
  });

  it('has nothing for an id it does not know, and no steps once a source is overdue', async () => {
    expect((await read(await handleStepsRequest(request('nope'), deps()))).status).toBe(404);
    expect(await read(await handleStepsRequest(request(), deps('active', { now: () => new Date('2030-01-01T00:00:00Z') })))).toEqual({ status: 409, body: { error: 'stale' } });
  });

  it('slows a caller who asks too often, before looking anything up', async () => {
    expect((await read(await handleStepsRequest(request(), deps('active', { allow: () => false })))).status).toBe(429);
  });
});

describe('what the database says about Plus', () => {
  it('tells apart a member, a non-member, a bad sign-in and trouble', () => {
    expect(plusStateFromAnswer({ data: '2027-01-01T00:00:00Z', error: null, status: 200 })).toBe('active');
    expect(plusStateFromAnswer({ data: null, error: null, status: 200 })).toBe('none');
    expect(plusStateFromAnswer({ data: null, error: { code: 'PGRST301' }, status: 401 })).toBe('signed-out');
    expect(plusStateFromAnswer({ data: null, error: { code: '28000' }, status: 400 })).toBe('signed-out');
    expect(plusStateFromAnswer({ data: null, error: { code: '57014' }, status: 500 })).toBe('unknown');
  });
});
