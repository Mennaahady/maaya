// Zips the built app pages and writes the description the installed apps read (/app-update/latest.json).
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { zipSync } from 'fflate';

function collect(dir, prefix, files) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) collect(full, `${prefix}${name}/`, files);
    else files[prefix + name] = readFileSync(full);
  }
  return files;
}

export function packBundle({ out, dest, builtAt, minBuild }) {
  if (!existsSync(path.join(out, 'index.html'))) throw new Error(`No index.html in ${out}: nothing to publish.`);
  const zip = zipSync(collect(out, '', {}));
  const manifest = { builtAt, version: `1.0.${builtAt}`, url: `/app-update/${builtAt}.zip`, checksum: createHash('sha256').update(zip).digest('hex'), minBuild };
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  writeFileSync(path.join(dest, `${builtAt}.zip`), zip);
  writeFileSync(path.join(dest, 'latest.json'), JSON.stringify(manifest));
  return manifest;
}
