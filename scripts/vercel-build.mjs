// Vercel runs this instead of `npm run build`. A production deploy also builds the pages for the store apps and
// publishes them under /app-update/, so installed apps pick up every deploy without a store release.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { packBundle } from './pack-bundle.mjs';

function run(command, args, env) {
  const result = spawnSync(command, args, { stdio: 'inherit', shell: true, env });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

if (process.env.VERCEL_ENV === 'production' || process.env.MAAYA_PUBLISH_APP === '1') {
  // Only the public values the store builds use: none of the website's switches or Vercel's own build settings.
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^(NEXT_PUBLIC_|NEXT_PRIVATE_|NEXT_ADAPTER_)/.test(name)));
  const builtAt = Date.now();
  Object.assign(env, JSON.parse(readFileSync('src/infrastructure/app-update/app-env.json', 'utf8')), { NEXT_PUBLIC_APP_BUILT_AT: String(builtAt), NEXT_PUBLIC_GOOGLE_CLIENT_ID: '' });
  run('node', ['scripts/build-native.mjs'], env);
  const { minBuild } = JSON.parse(readFileSync('src/infrastructure/app-update/shell.json', 'utf8'));
  const manifest = packBundle({ out: 'out', dest: 'public/app-update', builtAt, minBuild });
  console.log(`App update ${manifest.version} published.`);
  // Start the website build clean, keeping the cache.
  rmSync('out', { recursive: true, force: true });
  if (existsSync('.next')) for (const name of readdirSync('.next')) if (name !== 'cache') rmSync(`.next/${name}`, { recursive: true, force: true });
}

run('npx', ['next', 'build'], process.env);
