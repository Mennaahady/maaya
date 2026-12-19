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

/**
 * Android's back button. It goes back one screen; on the first screen it puts the app away, as Android apps do.
 * Does nothing outside the app. Returns a function that stops listening.
 */
export async function listenForBack(): Promise<() => void> {
  if (!isNative()) return () => {};
  try {
    const { App } = await import('@capacitor/app');
    const handle = await App.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack) { window.history.back(); return; }
      // Opened straight onto an inner screen: back goes to the home screen first.
      if (window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname);
        window.dispatchEvent(new PopStateEvent('popstate'));
        return;
      }
      void App.minimizeApp();
    });
    return () => { void handle.remove(); };
  } catch { return () => {}; }
}
