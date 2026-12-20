import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.nilote.max',
  appName: 'LifeOS Max',
  webDir: 'dist',
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_nilote',
      iconColor: '#38BDF8',
      sound: 'nilote_chime.wav',
    },
  },
};

export default config;
