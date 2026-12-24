import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.snolls.sanctuarycodex',
  appName: 'Sanctuary Codex',
  webDir: 'dist',
  backgroundColor: '#0b0b0c',
  plugins: {
    CapacitorHttp: {
      enabled: true,
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0b0b0c',
    },
  },
  android: {
    backgroundColor: '#0b0b0c',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
