/**
 * Turn a feature off from the host's settings, with no new app release. A store app calls the website's routes,
 * so switching one off here switches it off in the apps too. Anything other than the word "false" leaves it on.
 */
export const aiSummaryEnabled = (env: Record<string, string | undefined> = process.env) => env.AI_SUMMARY_ENABLED?.trim().toLowerCase() !== 'false';

/** Only the live website counts visits: not the phone apps, not test deployments, not a developer's machine. */
export const countsVisits = (env: Record<string, string | undefined> = process.env) => env.VERCEL_ENV === 'production' && env.MAAYA_NATIVE_BUILD !== '1';

/**
 * A copy that is not the live website (a test deployment, a developer's machine) carries a strip saying so, so nobody
 * mistakes it for what people see. The live website and the store apps never show it.
 */
export const isTestCopy = (env: Record<string, string | undefined> = process.env) => env.VERCEL_ENV !== 'production' && env.MAAYA_NATIVE_BUILD !== '1';
