// Builds the static pages that the Google Play and App Store apps bundle, into out/.
// Usage:  npm run build:native
// Set NEXT_PUBLIC_API_BASE to the deployed website (https://...): the bundled app calls the AI summary and
// Google ratings routes there, because a static export cannot contain server routes. Set the Supabase and
// legal variables too (see .env.example). Then run `npx cap sync` to copy out/ into the Android and iOS projects.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import nextEnv from '@next/env';

// Read the .env files the way `next build` does, so the checks below see them. Shell values still win.
nextEnv.loadEnvConfig(process.cwd());

const base = process.env.NEXT_PUBLIC_API_BASE;
if (!base || !/^https:\/\//.test(base)) {
  console.error('NEXT_PUBLIC_API_BASE must be set to the deployed website, for example https://maaya.example');
  console.error('Without it the bundled app cannot reach the AI summary or Google ratings.');
  process.exit(1);
}
for (const name of ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'NEXT_PUBLIC_SUPPORT_EMAIL']) {
  if (!process.env[name]) console.warn(`Warning: ${name} is not set. Accounts or the support address will be missing in this build.`);
}

const result = spawnSync('npx', ['next', 'build'], { stdio: 'inherit', shell: true, env: { ...process.env, MAAYA_NATIVE_BUILD: '1' } });
if (result.status !== 0) process.exit(result.status ?? 1);
if (!existsSync('out/index.html')) {
  console.error('The build finished but out/index.html is missing.');
  process.exit(1);
}
console.log('Static pages are in out/. Next: npx cap sync');
