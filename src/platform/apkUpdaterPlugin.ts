import { Capacitor } from '@capacitor/core';

const ApkUpdater = (Capacitor as any).Plugins.ApkUpdaterPlugin as {
  downloadAndInstallApk: (options: { url: string }) => Promise<void>;
};

export { ApkUpdater };