import { MONETIZATION } from './monetization';

/**
 * STEPS_NEED_PLUS=1 puts the website's later steps and fees behind Plus, but only while MONETIZATION is on, so the
 * setting left on the host cannot lock anything. next.config.ts reads the same two things.
 */
export const stepsLocked = (env: Record<string, string | undefined> = process.env): boolean => MONETIZATION && env.STEPS_NEED_PLUS === '1';

/** The day the website's lock started. The terms say it in words. */
export const LOCK_FROM = '2026-12-12';
