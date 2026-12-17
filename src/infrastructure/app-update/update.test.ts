// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { startUpdates, type Bundle, type UpdateDeps } from './update';

const BUILT = 1_000_000;
const manifest = { builtAt: 2_000_000, version: '1.0.2000000', url: '/app-update/2000000.zip', checksum: 'abc', minBuild: { android: 4, ios: 9 } };

function setup(options: { bundles?: Bundle[]; latest?: unknown; status?: number; build?: number; platform?: string; seen?: boolean; builtAt?: number } = {}) {
  const updater = {
    notifyAppReady: vi.fn(async () => {}),
    list: vi.fn(async () => ({ bundles: options.bundles ?? [] })),
    download: vi.fn(async ({ version }: { version: string }) => ({ id: 'new', version, status: 'pending' })),
    set: vi.fn(async () => {}),
  };
  const fetcher = vi.fn(async () => new Response(JSON.stringify('latest' in options ? options.latest : manifest), { status: options.status ?? 200 }));
  let seen = options.seen ?? false;
  const deps: UpdateDeps = {
    updater,
    fetcher: fetcher as unknown as typeof fetch,
    base: 'https://maayaapp.com',
    builtAt: options.builtAt ?? BUILT,
    platform: options.platform ?? 'android',
    appBuild: async () => options.build ?? 4,
    firstLook: () => { const first = !seen; seen = true; return first; },
  };
  return { deps, updater, fetcher };
}

describe('app updates', () => {
  it('confirms the running pages loaded, even with no network', async () => {
    const { deps, updater } = setup();
    deps.fetcher = (async () => { throw new TypeError('offline'); }) as typeof fetch;
    expect(await startUpdates(deps)).toBe('error');
    expect(updater.notifyAppReady).toHaveBeenCalled();
  });

  it('downloads newer pages from our own site and leaves them for the next start', async () => {
    const { deps, updater, fetcher } = setup();
    expect(await startUpdates(deps)).toBe('downloaded');
    expect(fetcher).toHaveBeenCalledWith('https://maayaapp.com/app-update/latest.json', { cache: 'no-store' });
    expect(updater.download).toHaveBeenCalledWith({ url: 'https://maayaapp.com/app-update/2000000.zip', version: '1.0.2000000', checksum: 'abc' });
    expect(updater.set).not.toHaveBeenCalled();
  });

  it('switches to downloaded pages at the start of the app, the newest first', async () => {
    const { deps, updater } = setup({ bundles: [{ id: 'a', version: '1.0.1500000', status: 'pending' }, { id: 'b', version: '1.0.2000000', status: 'pending' }] });
    expect(await startUpdates(deps)).toBe('applied');
    expect(updater.set).toHaveBeenCalledWith({ id: 'b' });
    expect(updater.download).not.toHaveBeenCalled();
  });

  it('never switches in the middle of use', async () => {
    const { deps, updater } = setup({ seen: true, bundles: [{ id: 'b', version: '1.0.2000000', status: 'pending' }] });
    expect(await startUpdates(deps)).toBe('waiting');
    expect(updater.set).not.toHaveBeenCalled();
    expect(updater.download).not.toHaveBeenCalled();
  });

  it('does not try again with pages that failed to start', async () => {
    const { deps, updater } = setup({ bundles: [{ id: 'b', version: '1.0.2000000', status: 'error' }] });
    expect(await startUpdates(deps)).toBe('failed-before');
    expect(updater.set).not.toHaveBeenCalled();
    expect(updater.download).not.toHaveBeenCalled();
  });

  it('downloads again after a download that was cut off', async () => {
    const { deps, updater } = setup({ bundles: [{ id: 'b', version: '1.0.2000000', status: 'downloading' }] });
    expect(await startUpdates(deps)).toBe('downloaded');
    expect(updater.download).toHaveBeenCalled();
  });

  it('ignores pages no newer than the ones running', async () => {
    const { deps, updater } = setup({ builtAt: 2_000_000, bundles: [{ id: 'a', version: '1.0.1500000', status: 'success' }] });
    expect(await startUpdates(deps)).toBe('current');
    expect(updater.set).not.toHaveBeenCalled();
    expect(updater.download).not.toHaveBeenCalled();
  });

  it('keeps an app that lacks a needed plugin on its own pages', async () => {
    const old = setup({ build: 3 });
    expect(await startUpdates(old.deps)).toBe('old-app');
    expect(old.updater.download).not.toHaveBeenCalled();
    const iphone = setup({ platform: 'ios', build: 8 });
    expect(await startUpdates(iphone.deps)).toBe('old-app');
  });

  it('takes pages only from our own site, and only from a whole description', async () => {
    for (const latest of [{ ...manifest, url: 'https://example.com/x.zip' }, { ...manifest, url: '//example.com/x.zip' }, { ...manifest, checksum: '' }, { ...manifest, builtAt: 'soon' }, null]) {
      const { deps, updater } = setup({ latest });
      expect(await startUpdates(deps)).toBe('none');
      expect(updater.download).not.toHaveBeenCalled();
    }
  });

  it('does nothing when nothing is published', async () => {
    const { deps, updater } = setup({ status: 404 });
    expect(await startUpdates(deps)).toBe('none');
    expect(updater.download).not.toHaveBeenCalled();
  });

  it('does not replace pages from a build with no time stamp, such as a developer’s', async () => {
    const { deps, fetcher } = setup({ builtAt: 0 });
    expect(await startUpdates(deps)).toBe('none');
    expect(fetcher).not.toHaveBeenCalled();
  });
});
