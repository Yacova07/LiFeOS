import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.lifeos.max',
  appName: 'LifeOS Max',
  webDir: 'dist',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_lifeos',
      iconColor: '#38BDF8',
      sound: 'lifeos_chime.wav',
    },
  },
};

export default config;
