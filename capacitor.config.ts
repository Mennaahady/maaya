import type { CapacitorConfig } from '@capacitor/cli';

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
    LocalNotifications: {
      iconColor: '#782679',
    },
  },
};

export default config;
