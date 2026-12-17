import { isNative } from './platform';

/**
 * The browsers that social and chat apps open links in. Google refuses to sign anyone in from inside one, so there
 * the sign-up page must not stand in the way, and the Google button must not be offered.
 */
const INSIDE_AN_APP = /FBAN|FBAV|FB_IAB|Instagram|Messenger|musical_ly|Bytedance|Snapchat|LinkedInApp|; wv\)/i;

export const isInAppBrowser = (userAgent: string): boolean => INSIDE_AN_APP.test(userAgent);

/** True for a website visitor inside another app's browser. Never for our own phone apps, which sign in outside it. */
export function inSocialBrowser(): boolean {
  return !isNative() && typeof navigator !== 'undefined' && isInAppBrowser(navigator.userAgent);
}
