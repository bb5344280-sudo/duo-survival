import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.duosurvival.app',
  appName: 'DUO SURVIVAL',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
