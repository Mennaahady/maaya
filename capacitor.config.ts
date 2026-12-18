import { readFileSync } from 'node:fs';
import type { CapacitorConfig } from '@capacitor/cli';

/**
 * The iPhone app is updated through the App Store only: Apple rejected the live-update plugin under Guideline 2.5.2
 * (build 9, 17 December 2026). Capacitor includes every package.json dependency by default, so the iPhone project is given
 * the same list without that one plugin. Android keeps live updates (src/infrastructure/app-update).
 */
const packageJson = JSON.parse(readFileSync('package.json', 'utf8')) as { dependencies?: object; devDependencies?: object };
const iosPlugins = [...Object.keys(packageJson.dependencies ?? {}), ...Object.keys(packageJson.devDependencies ?? {})]
  .filter(name => name !== '@capgo/capacitor-updater');

/**
 * appId is permanent once an app is published, on both stores. com.maayaapp.app comes from the domain
 * maayaapp.com: own the domain before the first upload. docs/STORE_BUILD.md lists every file that carries the id,
 * and a test keeps them the same.
 */
const config: CapacitorConfig = {
  appId: 'com.maayaapp.app',
  appName: 'Ma’aya',
  webDir: 'out',
  server: {
    // Android serves the bundled pages from https://localhost. The server's CORS list expects exactly this.
    androidScheme: 'https',
  },
  ios: {
    includePlugins: iosPlugins,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: '#FEF9EF',
      showSpinner: false,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#FEF9EF',
    },
    // A purchase stays open with Apple or Google until our server has checked it, so one lost on the way comes back on the next start.
    NativePurchases: {
      autoFinishTransactions: false,
    },
    // New pages come from maayaapp.com (src/infrastructure/app-update). The app does the asking itself; nothing goes to Capgo.
    CapacitorUpdater: {
      autoUpdate: 'off',
      statsUrl: '',
      updateUrl: '',
      channelUrl: '',
      autoDeleteFailed: false,
      appReadyTimeout: 20000,
    },
    LocalNotifications: {
      iconColor: '#782679',
    },
  },
};

export default config;
