import { Capacitor } from '@capacitor/core';

const ApkInstaller = (Capacitor as any).Plugins.ApkInstallerPlugin as {
  installApk: (options: { filePath: string }) => Promise<void>;
};

export { ApkInstaller };