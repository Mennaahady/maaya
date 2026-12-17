import { render, waitFor } from '@testing-library/react';
import { Capacitor } from '@capacitor/core';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppUpdate } from './app-update';

const updater = vi.hoisted(() => ({ notifyAppReady: vi.fn(async () => {}), list: vi.fn(async () => ({ bundles: [] })), download: vi.fn(), set: vi.fn() }));
vi.mock('@capgo/capacitor-updater', () => ({ CapacitorUpdater: updater }));
vi.mock('@capacitor/app', () => ({ App: { addListener: vi.fn(async () => ({ remove: vi.fn() })), getInfo: vi.fn(async () => ({ build: '4' })) } }));

afterEach(() => { vi.restoreAllMocks(); updater.notifyAppReady.mockClear(); });

describe('the update check in the store apps', () => {
  it('tells the app its pages loaded', async () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(true);
    render(<AppUpdate />);
    await waitFor(() => expect(updater.notifyAppReady).toHaveBeenCalled());
  });

  it('does nothing on the website', () => {
    vi.spyOn(Capacitor, 'isNativePlatform').mockReturnValue(false);
    const { container } = render(<AppUpdate />);
    expect(container).toBeEmptyDOMElement();
    expect(updater.notifyAppReady).not.toHaveBeenCalled();
  });
});
