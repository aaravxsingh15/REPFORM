import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.repform.app',
  appName: 'REPFORM',
  webDir: 'dist',
  backgroundColor: '#080909',
  android: { allowMixedContent: false },
  plugins: {
    SplashScreen: { launchShowDuration: 600, backgroundColor: '#080909', showSpinner: false, androidScaleType: 'CENTER_CROP' },
    LocalNotifications: { smallIcon: 'ic_stat_repform', iconColor: '#C4F84C' },
  },
};
export default config;
