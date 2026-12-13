import { Capacitor } from '@capacitor/core';

const ApkInstaller = Capacitor.Plugins.ApkInstallerPlugin as {
  installApk: (options: { filePath: string }) => Promise<void>;
};

export { ApkInstaller };