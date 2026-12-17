/**
 * The store apps carry their own copy of the pages. This fetches a newer copy from maayaapp.com, so a fix or a
 * re-read guide reaches them without a store release (docs/superpowers/specs/2026-12-17-app-updates-design.md).
 * A download is used at the next start of the app, never while someone is using it.
 */

export type Bundle = { id: string; version: string; status: string };

/** The parts of @capgo/capacitor-updater used here. */
export type Updater = {
  notifyAppReady: () => Promise<unknown>;
  list: () => Promise<{ bundles: Bundle[] }>;
  download: (options: { url: string; version: string; checksum: string }) => Promise<unknown>;
  set: (options: { id: string }) => Promise<unknown>;
};

export type UpdateDeps = {
  updater: Updater;
  fetcher: typeof fetch;
  /** The website, for example https://maayaapp.com. */
  base: string;
  /** When the running pages were built, in milliseconds. 0 for a build that carries no stamp. */
  builtAt: number;
  platform: string;
  /** The store build number of the installed app. */
  appBuild: () => Promise<number>;
  /** True once per start of the app, false for later page loads within it. */
  firstLook: () => boolean;
};

export type UpdateResult = 'none' | 'current' | 'old-app' | 'failed-before' | 'waiting' | 'downloaded' | 'applied' | 'error';

type Manifest = { builtAt: number; version: string; url: string; checksum: string; minBuild: Record<string, number> };

/** The build time is the last part of a bundle's version. */
const stampOf = (version: string) => Number(version.split('.').pop()) || 0;

function readManifest(value: unknown, base: string): Manifest | null {
  const found = value as Partial<Manifest> | null;
  if (!found || typeof found.builtAt !== 'number' || typeof found.version !== 'string' || typeof found.url !== 'string') return null;
  if (typeof found.checksum !== 'string' || !found.checksum || typeof found.minBuild !== 'object' || !found.minBuild) return null;
  const url = new URL(found.url, base);
  if (url.origin !== new URL(base).origin) return null;
  return { ...found as Manifest, url: url.href };
}

export async function startUpdates({ updater, fetcher, base, builtAt, platform, appBuild, firstLook }: UpdateDeps): Promise<UpdateResult> {
  try {
    // Without this within a few seconds of a switch, the plugin goes back to the previous pages.
    await updater.notifyAppReady();
    if (!builtAt || !base) return 'none';
    const atStart = firstLook();
    const newer = (await updater.list()).bundles.filter(bundle => stampOf(bundle.version) > builtAt);
    const ready = newer.filter(bundle => bundle.status === 'pending' || bundle.status === 'success')
      .sort((a, b) => stampOf(b.version) - stampOf(a.version))[0];
    if (ready) {
      if (!atStart) return 'waiting';
      await updater.set({ id: ready.id });
      return 'applied';
    }
    const response = await fetcher(`${base}/app-update/latest.json`, { cache: 'no-store' });
    const manifest = response.ok ? readManifest(await response.json(), base) : null;
    if (!manifest) return 'none';
    if (manifest.builtAt <= builtAt) return 'current';
    if (newer.some(bundle => bundle.version === manifest.version && bundle.status === 'error')) return 'failed-before';
    if (!(await appBuild() >= (manifest.minBuild[platform] ?? Infinity))) return 'old-app';
    await updater.download({ url: manifest.url, version: manifest.version, checksum: manifest.checksum });
    return 'downloaded';
  } catch {
    // No network, or a broken download: keep the pages we have and try again next time.
    return 'error';
  }
}
