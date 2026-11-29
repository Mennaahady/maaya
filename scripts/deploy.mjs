// Test, build the static export and deploy to Firebase Hosting (https://mashya.web.app).
// Needs the Firebase CLI (`npm i -g firebase-tools`) and `firebase login`.
import { spawnSync } from 'node:child_process';

function run(command, args, env = {}) {
  const result = spawnSync(command, args, { stdio: 'inherit', shell: true, env: { ...process.env, ...env } });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run('npm', ['test']);
run('npx', ['next', 'build'], { MASHYA_STATIC_EXPORT: '1' });
run('firebase', ['deploy', '--only', 'hosting']);
