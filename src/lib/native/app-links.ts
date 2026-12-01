import { isNative } from './platform';

/**
 * Listen for the app being opened from a link (the sign-in coming back). Only in the app. Returns a function
 * that stops listening. The handler decides what a link means; this passes every link along unchanged.
 */
export async function listenForLinks(handler: (url: string) => void): Promise<() => void> {
  if (!isNative()) return () => {};
  try {
    const { App } = await import('@capacitor/app');
    const handle = await App.addListener('appUrlOpen', event => handler(event.url));
    return () => { void handle.remove(); };
  } catch { return () => {}; }
}
