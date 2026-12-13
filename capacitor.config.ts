import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.snolls.sanctuarycodex',
  appName: 'Sanctuary Codex',
  webDir: 'dist',
  backgroundColor: '#0a090d',
  plugins: {
    CapacitorHttp: {
      enabled: true,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0e0c14',
    },
  },
  android: {
    backgroundColor: '#0a090d',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
