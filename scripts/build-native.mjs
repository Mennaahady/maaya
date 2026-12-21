// Builds the static pages that the Google Play and App Store apps bundle, into out/.
// Usage:  npm run build:native
// Set NEXT_PUBLIC_API_BASE to the deployed website (https://...): the bundled app calls the AI summary route
// there, because a static export cannot contain server routes. Set the Supabase and
// legal variables too (see .env.example). Then run `npx cap sync` to copy out/ into the Android and iOS projects.
import { spawnSync } from 'node:child_process';
import { existsSync, rmSync } from 'node:fs';
import nextEnv from '@next/env';

// Read the .env files the way `next build` does, so the checks below see them. Shell values still win.
nextEnv.loadEnvConfig(process.cwd());

const base = process.env.NEXT_PUBLIC_API_BASE;
if (!base || !/^https:\/\//.test(base)) {
  console.error('NEXT_PUBLIC_API_BASE must be set to the deployed website, for example https://maaya.example');
  console.error('Without it the bundled app cannot reach the AI summary.');
  process.exit(1);
}
for (const name of ['NEXT_PUBLIC_SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_ANON_KEY', 'NEXT_PUBLIC_SUPPORT_EMAIL']) {
  if (!process.env[name]) console.warn(`Warning: ${name} is not set. Accounts or the support address will be missing in this build.`);
}

// The pages carry the time they were built, so the app can tell whether the website has newer ones.
const builtAt = process.env.NEXT_PUBLIC_APP_BUILT_AT || String(Date.now());
// A published update left in public/ must not be packed inside the app.
rmSync('public/app-update', { recursive: true, force: true });

// MAAYA_WEBPACK=1 builds with webpack: a worktree whose node_modules is a link to another folder is refused by Turbopack.
const result = spawnSync('npx', ['next', 'build', ...(process.env.MAAYA_WEBPACK === '1' ? ['--webpack'] : [])], { stdio: 'inherit', shell: true, env: { ...process.env, MAAYA_NATIVE_BUILD: '1', NEXT_PUBLIC_APP_BUILT_AT: builtAt } });
if (result.status !== 0) process.exit(result.status ?? 1);
if (!existsSync('out/index.html')) {
  console.error('The build finished but out/index.html is missing.');
  process.exit(1);
}
console.log('Static pages are in out/. Next: npx cap sync');
