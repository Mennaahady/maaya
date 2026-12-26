import { beforeEach, describe, expect, it, vi } from 'vitest';
import { catalog, egyptEVisa } from '@/knowledge/procedures/catalog';

const native = vi.hoisted(() => ({ isNative: false }));
const plugins = vi.hoisted(() => ({
  share: vi.fn(),
  position: vi.fn(),
  requestPermissions: vi.fn(),
  schedule: vi.fn(),
  cancel: vi.fn(),
  addListener: vi.fn(),
  minimize: vi.fn(),
  browserOpen: vi.fn(),
  browserClose: vi.fn(),
}));

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => native.isNative } }));
vi.mock('@capacitor/share', () => ({ Share: { share: plugins.share } }));
vi.mock('@capacitor/geolocation', () => ({ Geolocation: { getCurrentPosition: plugins.position } }));
vi.mock('@capacitor/local-notifications', () => ({ LocalNotifications: { requestPermissions: plugins.requestPermissions, schedule: plugins.schedule, cancel: plugins.cancel } }));
vi.mock('@capacitor/app', () => ({ App: { addListener: plugins.addListener, minimizeApp: plugins.minimize } }));
vi.mock('@capacitor/browser', () => ({ Browser: { open: plugins.browserOpen, close: plugins.browserClose } }));

import { listenForBack, listenForLinks } from './app-links';
import { parseAuthLink } from './auth-link';
import { closeExternal, openExternal } from './browser';
import { getPosition } from './location';
import { authRedirect, isNative, NATIVE_AUTH_REDIRECT } from './platform';
import { cancelJourneyReminder, REMINDER_ID, remindersAvailable, scheduleJourneyReminder } from './reminders';
import { procedureShareText, shareProcedure } from './share';

beforeEach(() => {
  native.isNative = false;
  for (const mock of Object.values(plugins)) mock.mockReset();
  vi.unstubAllGlobals();
});

describe('platform', () => {
  it('is the website by default and the app when Capacitor says so', () => {
    expect(isNative()).toBe(false);
    native.isNative = true;
    expect(isNative()).toBe(true);
  });

  it('returns sign-in to the app address on a phone and to the site otherwise', () => {
    expect(authRedirect()).toBe(`${window.location.origin}/`);
    native.isNative = true;
    expect(authRedirect()).toBe(NATIVE_AUTH_REDIRECT);
    expect(NATIVE_AUTH_REDIRECT).toBe('maaya://auth');
  });
});

describe('share', () => {
  it('shares only reviewed content: title, checked steps and the date we checked them, with no link', () => {
    const text = procedureShareText(egyptEVisa, 'en');
    expect(text).toContain(egyptEVisa.title.en);
    for (const step of egyptEVisa.steps) expect(text).toContain(step.text.en);
    expect(text).not.toContain('http');
    expect(text).not.toContain(egyptEVisa.sources[0].publisher.en);
    expect(text).toContain('Last checked 2026-12-01');
    expect(text).toMatch(/Not an official source/);
    expect(procedureShareText(egyptEVisa, 'ar')).toContain(egyptEVisa.steps[0].text.ar);
  });

  it('uses the phone’s share sheet in the app', async () => {
    native.isNative = true;
    plugins.share.mockResolvedValue({});
    expect(await shareProcedure(catalog[0], 'en')).toBe('shared');
    expect(plugins.share).toHaveBeenCalledWith(expect.objectContaining({ title: 'Steps from Ma’aya', text: expect.stringContaining(catalog[0].title.en) }));
  });

  it('uses the browser’s share where it has one, and says unsupported where it has not', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { ...navigator, share });
    expect(await shareProcedure(catalog[0], 'en')).toBe('shared');
    expect(share).toHaveBeenCalledOnce();
    vi.stubGlobal('navigator', { ...navigator, share: undefined });
    expect(await shareProcedure(catalog[0], 'en')).toBe('unsupported');
  });

  it('treats closing the share sheet as cancelled, and anything else as failed', async () => {
    native.isNative = true;
    plugins.share.mockRejectedValueOnce(new Error('Share canceled'));
    expect(await shareProcedure(catalog[0], 'en')).toBe('cancelled');
    plugins.share.mockRejectedValueOnce(new Error('boom'));
    expect(await shareProcedure(catalog[0], 'en')).toBe('failed');
  });
});

describe('location', () => {
  it('asks the phone in the app, for an approximate position without high accuracy', async () => {
    native.isNative = true;
    plugins.position.mockResolvedValue({ coords: { latitude: 30.05, longitude: 31.24 } });
    expect(await getPosition()).toEqual({ ok: true, point: { lat: 30.05, lng: 31.24 } });
    expect(plugins.position).toHaveBeenCalledWith(expect.objectContaining({ enableHighAccuracy: false }));
  });

  it('says denied when the phone permission is refused, and unavailable for anything else', async () => {
    native.isNative = true;
    plugins.position.mockRejectedValueOnce(new Error('Location permission was denied'));
    expect(await getPosition()).toEqual({ ok: false, reason: 'denied' });
    plugins.position.mockRejectedValueOnce(new Error('Location request timed out'));
    expect(await getPosition()).toEqual({ ok: false, reason: 'unavailable' });
  });

  it('uses the browser on the website', async () => {
    const getCurrentPosition = vi.fn((ok: (p: unknown) => void) => ok({ coords: { latitude: 30.1, longitude: 31.3 } }));
    vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition } });
    expect(await getPosition()).toEqual({ ok: true, point: { lat: 30.1, lng: 31.3 } });
    const denied = vi.fn((_ok: unknown, fail: (e: { code: number; PERMISSION_DENIED: number }) => void) => fail({ code: 1, PERMISSION_DENIED: 1 }));
    vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition: denied } });
    expect(await getPosition()).toEqual({ ok: false, reason: 'denied' });
    vi.stubGlobal('navigator', { ...navigator, geolocation: undefined });
    expect(await getPosition()).toEqual({ ok: false, reason: 'unavailable' });
  });
});

describe('reminders', () => {
  const now = new Date('2026-12-01T10:00:00Z');

  it('exist only in the app, and do nothing on the website', async () => {
    expect(remindersAvailable()).toBe(false);
    expect(await scheduleJourneyReminder('en', now)).toEqual({ ok: false, reason: 'unavailable' });
    await cancelJourneyReminder();
    expect(plugins.schedule).not.toHaveBeenCalled();
    expect(plugins.cancel).not.toHaveBeenCalled();
  });

  it('asks permission, then schedules one reminder 2 days ahead that does not name the procedure', async () => {
    native.isNative = true;
    plugins.requestPermissions.mockResolvedValue({ display: 'granted' });
    const result = await scheduleJourneyReminder('en', now);
    expect(result).toEqual({ ok: true, at: '2026-12-03T10:00:00.000Z' });
    const notification = plugins.schedule.mock.calls[0][0].notifications[0];
    expect(notification).toMatchObject({ id: REMINDER_ID, title: 'Pick up your journey' });
    expect(notification.schedule.at.toISOString()).toBe('2026-12-03T10:00:00.000Z');
    // The plugin asks for an exact alarm unless told not to, which opens an Android settings screen.
    expect(notification.isExactNotification).toBe(false);
    for (const procedure of catalog) expect(`${notification.title} ${notification.body}`).not.toContain(procedure.title.en);
  });

  it('schedules in Arabic, and replaces an earlier reminder rather than adding another', async () => {
    native.isNative = true;
    plugins.requestPermissions.mockResolvedValue({ display: 'granted' });
    await scheduleJourneyReminder('ar', now);
    expect(plugins.cancel).toHaveBeenCalledWith({ notifications: [{ id: REMINDER_ID }] });
    expect(plugins.schedule.mock.calls[0][0].notifications[0].title).toBe('كمّل مشوارك');
  });

  it('does not schedule when notifications are refused, and reports a failure', async () => {
    native.isNative = true;
    plugins.requestPermissions.mockResolvedValueOnce({ display: 'denied' });
    expect(await scheduleJourneyReminder('en', now)).toEqual({ ok: false, reason: 'denied' });
    expect(plugins.schedule).not.toHaveBeenCalled();
    plugins.requestPermissions.mockRejectedValueOnce(new Error('boom'));
    expect(await scheduleJourneyReminder('en', now)).toEqual({ ok: false, reason: 'failed' });
  });

  it('cancels the reminder in the app', async () => {
    native.isNative = true;
    await cancelJourneyReminder();
    expect(plugins.cancel).toHaveBeenCalledWith({ notifications: [{ id: REMINDER_ID }] });
  });
});

describe('sign-in return link', () => {
  it('reads a code, or tokens, from our address only', () => {
    expect(parseAuthLink('maaya://auth?code=abc123')).toEqual({ kind: 'code', code: 'abc123' });
    expect(parseAuthLink('maaya://auth/?code=abc123')).toEqual({ kind: 'code', code: 'abc123' });
    expect(parseAuthLink('maaya://auth#access_token=a1&refresh_token=r1&expires_in=3600')).toEqual({ kind: 'tokens', accessToken: 'a1', refreshToken: 'r1' });
  });

  it('reports an error return, and one with nothing usable', () => {
    expect(parseAuthLink('maaya://auth?error=access_denied')).toEqual({ kind: 'error' });
    expect(parseAuthLink('maaya://auth#error_description=nope')).toEqual({ kind: 'error' });
    expect(parseAuthLink('maaya://auth')).toEqual({ kind: 'error' });
    expect(parseAuthLink('maaya://auth#access_token=only')).toEqual({ kind: 'error' });
  });

  it('ignores any link that is not ours, including look-alikes', () => {
    for (const other of ['https://evil.example/?code=abc', 'maaya://other?code=abc', 'maaya://authx?code=abc', 'maaya://auth.evil.example?code=abc', 'other://auth?code=abc', '']) expect(parseAuthLink(other)).toBeNull();
  });
});

describe('links and the browser sheet', () => {
  it('listens for links only in the app, passes each one along, and stops on request', async () => {
    const remove = vi.fn();
    plugins.addListener.mockResolvedValue({ remove });
    const handler = vi.fn();
    expect(await listenForLinks(handler)).toBeInstanceOf(Function);
    expect(plugins.addListener).not.toHaveBeenCalled();
    native.isNative = true;
    const stop = await listenForLinks(handler);
    const callback = plugins.addListener.mock.calls[0][1] as (event: { url: string }) => void;
    callback({ url: 'maaya://auth?code=1' });
    expect(handler).toHaveBeenCalledWith('maaya://auth?code=1');
    stop();
    expect(remove).toHaveBeenCalledOnce();
  });

  it('makes Android’s back button go back a screen, and puts the app away only from the first one', async () => {
    const remove = vi.fn();
    plugins.addListener.mockResolvedValue({ remove });
    await listenForBack();
    expect(plugins.addListener).not.toHaveBeenCalled();
    native.isNative = true;
    const back = vi.spyOn(window.history, 'back').mockImplementation(() => {});
    const stop = await listenForBack();
    expect(plugins.addListener.mock.calls[0][0]).toBe('backButton');
    const press = plugins.addListener.mock.calls[0][1] as (event: { canGoBack: boolean }) => void;
    press({ canGoBack: true });
    expect(back).toHaveBeenCalledOnce();
    expect(plugins.minimize).not.toHaveBeenCalled();
    // Opened straight onto an inner screen: first back goes home, the next puts the app away.
    window.history.replaceState(null, '', '/#places');
    press({ canGoBack: false });
    expect(window.location.hash).toBe('');
    expect(plugins.minimize).not.toHaveBeenCalled();
    press({ canGoBack: false });
    expect(plugins.minimize).toHaveBeenCalledOnce();
    stop();
    expect(remove).toHaveBeenCalledOnce();
    back.mockRestore();
  });

  it('opens and closes the phone’s browser sheet', async () => {
    await openExternal('https://accounts.example/sign-in');
    expect(plugins.browserOpen).toHaveBeenCalledWith({ url: 'https://accounts.example/sign-in' });
    await closeExternal();
    expect(plugins.browserClose).not.toHaveBeenCalled();
    native.isNative = true;
    await closeExternal();
    expect(plugins.browserClose).toHaveBeenCalledOnce();
  });
});
