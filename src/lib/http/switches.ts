/**
 * Turn a feature off from the host's settings, with no new app release. A store app calls the website's routes,
 * so switching one off here switches it off in the apps too. Anything other than the word "false" leaves it on.
 */
export const aiSummaryEnabled = (env: Record<string, string | undefined> = process.env) => env.AI_SUMMARY_ENABLED?.trim().toLowerCase() !== 'false';

/** Only the live website counts visits: not the phone apps, not test deployments, not a developer's machine. */
export const countsVisits = (env: Record<string, string | undefined> = process.env) => env.VERCEL_ENV === 'production' && env.MAAYA_NATIVE_BUILD !== '1';
