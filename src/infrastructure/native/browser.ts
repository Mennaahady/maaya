import { isNative } from './platform';

/** Open a page in the phone's own browser sheet, used for Apple and Google sign-in. */
export async function openExternal(url: string): Promise<void> {
  const { Browser } = await import('@capacitor/browser');
  await Browser.open({ url });
}

/** Close that sheet once sign-in has come back to the app. */
export async function closeExternal(): Promise<void> {
  if (!isNative()) return;
  try {
    const { Browser } = await import('@capacitor/browser');
    await Browser.close();
  } catch { /* already closed */ }
}
