/**
 * The two files that let the website vouch for the store apps, so a link to the website opens the app and no
 * other app can claim it (Android App Links and iPhone Universal Links). They need a domain you own, the app id,
 * the Android signing fingerprint and the Apple team id, all supplied as settings. Until they are set the routes
 * answer 404, which is what a site with no app should do.
 *
 * Setting them up does not change how sign-in returns today (maaya://auth). Moving sign-in to a web address is the
 * last step, listed in docs/STORE_BUILD.md, and needs a store build.
 */
type Env = Record<string, string | undefined>;

const PACKAGE = /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/;
const FINGERPRINT = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;
const TEAM = /^[A-Z0-9]{10}$/;

/** The address on the website that the apps open, and that sign-in will return to. */
export const APP_LINK_PATH = '/auth/*';

export function assetLinks(env: Env = process.env) {
  const appId = env.APP_ID?.trim() ?? '';
  const prints = (env.ANDROID_SHA256_FINGERPRINTS ?? '').split(',').map(print => print.trim().toUpperCase()).filter(print => FINGERPRINT.test(print));
  if (!PACKAGE.test(appId) || prints.length === 0) return null;
  return [{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: appId, sha256_cert_fingerprints: prints } }];
}

export function appleSiteAssociation(env: Env = process.env) {
  const appId = env.APP_ID?.trim() ?? '';
  const team = env.APPLE_TEAM_ID?.trim().toUpperCase() ?? '';
  if (!PACKAGE.test(appId) || !TEAM.test(team)) return null;
  return { applinks: { details: [{ appIDs: [`${team}.${appId}`], components: [{ '/': APP_LINK_PATH }] }] } };
}
