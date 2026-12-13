import { Capacitor } from '@capacitor/core';

const ApkUpdater = Capacitor.Plugins.ApkUpdaterPlugin as {
  downloadAndInstallApk: (options: { url: string }) => Promise<void>;
};

export { ApkUpdater };