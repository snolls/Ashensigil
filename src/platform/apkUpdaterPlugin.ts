import { registerPlugin } from '@capacitor/core';
import type { PluginListenerHandle } from '@capacitor/core';

export interface ApkDownloadProgressEvent {
  progress: number;
  bytesDownloaded: number;
  totalBytes: number;
}

export interface ApkInstallResult {
  started?: boolean;
  needsPermission?: boolean;
  filePath?: string;
}

export interface ApkUpdaterPluginInterface {
  downloadAndInstallApk(options: { url: string }): Promise<ApkInstallResult>;
  installCachedApk(): Promise<ApkInstallResult>;
  addListener(
    eventName: 'downloadProgress',
    listenerFunc: (event: ApkDownloadProgressEvent) => void
  ): Promise<PluginListenerHandle>;
}

export const ApkUpdater = registerPlugin<ApkUpdaterPluginInterface>('ApkUpdater');
