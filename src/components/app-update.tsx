'use client';

import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { CapacitorUpdater } from '@capgo/capacitor-updater';
import { useEffect } from 'react';
import { startUpdates } from '@/infrastructure/app-update/update';
import { apiBase } from '@/infrastructure/http/api-base';
import { isNative } from '@/infrastructure/native/platform';

const LOOKED = 'maaya.update-looked';
let running = false;

/** Session storage empties when the app is closed, so this is true once per start. */
function firstLook(): boolean {
  try {
    const first = !window.sessionStorage.getItem(LOOKED);
    window.sessionStorage.setItem(LOOKED, '1');
    return first;
  } catch { return false; }
}

async function check() {
  if (running) return;
  running = true;
  try {
    await startUpdates({
      updater: CapacitorUpdater,
      fetcher: (input, init) => fetch(input, init),
      base: apiBase(),
      builtAt: Number(process.env.NEXT_PUBLIC_APP_BUILT_AT) || 0,
      platform: Capacitor.getPlatform(),
      appBuild: async () => Number((await App.getInfo()).build),
      firstLook,
    });
  } finally { running = false; }
}

/** In the store apps only: looks for newer pages when the app starts and when it is opened again. Shows nothing. */
export function AppUpdate() {
  useEffect(() => {
    if (!isNative()) return;
    void check();
    const listener = App.addListener('resume', () => { void check(); });
    return () => { void listener.then(handle => handle.remove()); };
  }, []);
  return null;
}
