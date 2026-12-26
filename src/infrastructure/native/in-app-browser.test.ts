import { describe, expect, it } from 'vitest';
import { CHROME_ANDROID, CHROME_IPHONE, FACEBOOK_ANDROID, FACEBOOK_IPHONE, INSTAGRAM, LINKEDIN_ANDROID, LINKEDIN_IPHONE, SAFARI_IPHONE } from '@/test/user-agents';
import { isInAppBrowser } from './in-app-browser';

describe('the browser inside a social app', () => {
  it('is recognised for Facebook and Instagram on both phones', () => {
    for (const agent of [INSTAGRAM, FACEBOOK_IPHONE, FACEBOOK_ANDROID]) expect(isInAppBrowser(agent)).toBe(true);
  });

  it('is recognised for LinkedIn on both phones (simulated user-agent strings)', () => {
    for (const agent of [LINKEDIN_IPHONE, LINKEDIN_ANDROID]) expect(isInAppBrowser(agent)).toBe(true);
  });

  it('is not claimed for Chrome or Safari', () => {
    for (const agent of [CHROME_ANDROID, SAFARI_IPHONE, CHROME_IPHONE, '']) expect(isInAppBrowser(agent)).toBe(false);
  });
});
