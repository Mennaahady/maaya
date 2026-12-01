import type { CapacitorConfig } from '@capacitor/cli';

/**
 * The store apps. `npm run build:native` writes the static pages to out/, and `npx cap sync` copies them
 * into android/ and ios/. See docs/STORE_BUILD.md.
 *
 * appId is permanent once an app is published, on both stores. com.maaya.app is a placeholder: change it to
 * a reversed domain you own BEFORE the first store upload.
 */
const config: CapacitorConfig = {
  appId: 'com.maaya.app',
  appName: 'Ma’aya',
  webDir: 'out',
  server: {
    // Android serves the bundled pages from https://localhost. The server's CORS list expects exactly this.
    androidScheme: 'https',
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
    LocalNotifications: {
      iconColor: '#782679',
    },
  },
};

export default config;
