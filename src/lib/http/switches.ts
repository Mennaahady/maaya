/**
 * Turn a feature off from the host's settings, with no new app release. A store app calls the website's routes,
 * so switching one off here switches it off in the apps too. Anything other than the word "false" leaves it on.
 */
export const aiSummaryEnabled = (env: Record<string, string | undefined> = process.env) => env.AI_SUMMARY_ENABLED?.trim().toLowerCase() !== 'false';
export const placeRatingsEnabled = (env: Record<string, string | undefined> = process.env) => env.PLACE_RATINGS_ENABLED?.trim().toLowerCase() !== 'false';
