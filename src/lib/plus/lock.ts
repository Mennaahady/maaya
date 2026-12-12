/** STEPS_NEED_PLUS=1 puts the website's later steps and fees behind Plus. next.config.ts reads the same setting. */
export const stepsLocked = (env: Record<string, string | undefined> = process.env): boolean => env.STEPS_NEED_PLUS === '1';

/** The day the website's lock starts, told to people before it does. */
export const LOCK_FROM = '2026-12-20';
