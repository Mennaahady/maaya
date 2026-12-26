// Makes the "Secret Key (for OAuth)" that Supabase's Apple provider needs, from the Sign in with Apple key (.p8).
// Apple lets this secret live at most six months, so run it again before it runs out and paste the new one into Supabase.
//
//   node scripts/apple-client-secret.mjs "C:\path\to\AuthKey_3652496Y6S.p8" | Set-Clipboard
//
// The secret goes to the clipboard, not the screen. Nothing is sent anywhere.
import { createPrivateKey, sign } from 'node:crypto';
import { readFileSync } from 'node:fs';

const TEAM_ID = '4WR28TXMZK';
const KEY_ID = '3652496Y6S';
const CLIENT_ID = 'com.maayaapp.signin'; // the Services ID used for web sign-in
const SIX_MONTHS = 180 * 24 * 60 * 60 - 60;

const file = process.argv[2];
if (!file) {
  console.error('Give the path to the .p8 key file.');
  process.exit(1);
}

const base64url = value => Buffer.from(value).toString('base64url');
const now = Math.floor(Date.now() / 1000);
const header = base64url(JSON.stringify({ alg: 'ES256', kid: KEY_ID, typ: 'JWT' }));
const payload = base64url(JSON.stringify({ iss: TEAM_ID, iat: now, exp: now + SIX_MONTHS, aud: 'https://appleid.apple.com', sub: CLIENT_ID }));
const key = createPrivateKey(readFileSync(file, 'utf8'));
const signature = sign('sha256', Buffer.from(`${header}.${payload}`), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url');

process.stdout.write(`${header}.${payload}.${signature}`);
console.error(`Secret made. It runs out on ${new Date((now + SIX_MONTHS) * 1000).toISOString().slice(0, 10)}.`);
