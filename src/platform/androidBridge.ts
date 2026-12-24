import { Capacitor, CapacitorHttp } from '@capacitor/core';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Browser } from '@capacitor/browser';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { setCoreFetcher, coreFetch } from '../../electron/coreContracts';
import { D4GameDatabase } from '../../electron/d4Resolver';
import { D4Translator } from '../../electron/translator';
import { MaxrollScraper, TIER_CATEGORIES } from '../../electron/scraper';
import { IndexedDbCacheStore } from './indexedDbCache';
import { MlKitOcr, cropDataUrl } from './mlKitPlugin';
import { clusterOcrLinesIntoTooltips } from './ocrColumnCluster';
import { ApkUpdater } from './apkUpdaterPlugin';
import { BUG_RELAY_URL } from '../config/bugRelay';
import type {
  AppPreferences,
  AppUpdateState,
  BuildDetailData,
  D4DesktopApi,
  GameLanguage,
  ScannerCaptureEvent,
  ScannerCaptureResult,
  ScannerCropRect,
  ScannerSubCapture,
} from '../types/maxroll';

declare const __APP_VERSION__: string;
declare const __ANDROID_VERSION__: string;

const PREFS_STORAGE_KEY = 'sc_mobile_prefs_v1';
const GITHUB_RELEASES_API = 'https://api.github.com/repos/snolls/Sanctuary-Codex/releases?per_page=20';
const GITHUB_RELEASES_URL = 'https://github.com/snolls/Sanctuary-Codex/releases';

function extractReleaseSemver(input: string): string {
  const m = String(input || '').match(/(\d+\.\d+\.\d+)/);
  return m ? m[1] : '';
}

function compareSemver(a: string, b: string): number {
  const pa = extractReleaseSemver(a).split('.').map((n) => parseInt(n, 10) || 0);
  const pb = extractReleaseSemver(b).split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function stripDataUrlPrefix(dataUrl: string): string {
  const idx = dataUrl.indexOf(',');
  return idx >= 0 ? dataUrl.slice(idx + 1) : dataUrl;
}

function readMobilePrefs(): AppPreferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        language: parsed.language === 'enus' ? 'enus' : 'eses',
        favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
        autoCheckOnTabChange: parsed.autoCheckOnTabChange !== false,
        scannerHotkey: 'Camera',
        scannerHotkeyEnabled: false,
      };
    }
  } catch {
    // ignore
  }
  return {
    language: 'eses',
    favorites: [],
    autoCheckOnTabChange: true,
    scannerHotkey: 'Camera',
    scannerHotkeyEnabled: false,
  };
}

function writeMobilePrefs(prefs: AppPreferences): void {
  try {
    localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore
  }
}

/**
 * Install the native CapacitorHttp fetcher on Android so Maxroll, Blizzard CDN,
 * translation services, and GitHub Releases work with zero CORS issues.
 */
function installNativeHttpFetcher(): void {
  if (!Capacitor.isNativePlatform()) return;
  setCoreFetcher(async (url, init) => {
    const method = (init?.method || 'GET').toUpperCase();
    const headers: Record<string, string> = { ...(init?.headers || {}) };
    const res = await CapacitorHttp.request({
      url,
      method,
      headers,
      data: init?.body,
      responseType: 'text',
      connectTimeout: 20_000,
      readTimeout: 25_000,
    });
    const status = res.status || 0;
    const rawText = typeof res.data === 'string' ? res.data : JSON.stringify(res.data ?? '');
    const resHeaders = (res.headers || {}) as Record<string, string>;
    const lowerHeaders = new Map<string, string>();
    for (const [k, v] of Object.entries(resHeaders)) {
      lowerHeaders.set(k.toLowerCase(), Array.isArray(v) ? v.join('; ') : String(v));
    }
    return {
      ok: status >= 200 && status < 300,
      status,
      headers: {
        get: (name: string) => lowerHeaders.get(name.toLowerCase()) ?? null,
        getSetCookie: () => {
          const sc = lowerHeaders.get('set-cookie');
          return sc ? [sc] : [];
        },
      },
      text: async () => rawText,
      json: async <T = any>() => (typeof res.data === 'object' && res.data !== null ? (res.data as T) : (JSON.parse(rawText) as T)),
    };
  });
}

/**
 * Creates and attaches `window.d4Api` when running outside Electron (Android Capacitor or mobile web preview).
 */
export async function ensureCrossPlatformApi(): Promise<void> {
  if (typeof window === 'undefined' || window.d4Api) return;

  const isNative = Capacitor.isNativePlatform();
  installNativeHttpFetcher();

  // Style Android status bar to match Sanctuary Codex dark gothic theme
  if (isNative) {
    StatusBar.setBackgroundColor({ color: '#0b0b0c' }).catch(() => {});
    StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
  }

  const cache = new IndexedDbCacheStore();
  await cache.hydrate();

  const buildListeners = new Set<(b: BuildDetailData) => void>();
  const updateListeners = new Set<(st: AppUpdateState) => void>();
  const scannerListeners = new Set<(ev: ScannerCaptureEvent) => void>();

  const emitBuildUpdated = (b: BuildDetailData) => {
    for (const cb of buildListeners) {
      try {
        cb(b);
      } catch {
        // ignore
      }
    }
  };
  const emitUpdateState = (st: AppUpdateState) => {
    for (const cb of updateListeners) {
      try {
        cb(st);
      } catch {
        // ignore
      }
    }
  };
  const emitScannerEvent = (ev: ScannerCaptureEvent) => {
    for (const cb of scannerListeners) {
      try {
        cb(ev);
      } catch {
        // ignore
      }
    }
  };

  const db = new D4GameDatabase(cache);
  const translator = new D4Translator(cache);
  const scraper = new MaxrollScraper(cache, db, translator, (updated) => {
    emitBuildUpdated(updated as unknown as BuildDetailData);
  });

  const currentVersion =
    typeof __ANDROID_VERSION__ === 'string'
      ? __ANDROID_VERSION__
      : typeof __APP_VERSION__ === 'string'
        ? __APP_VERSION__
        : '1.0.44';
  let updateState: AppUpdateState = {
    status: 'idle',
    currentVersion,
    isPackaged: isNative,
  };

  // Cache latest full-resolution camera photo in RAM so touch manual crop works at 100% quality
  let lastCaptureId: string | null = null;
  let lastFullDataUrl: string | null = null;

  const runMobileOcr = async (
    dataUrl: string,
    langHint: GameLanguage = 'eses',
    cropNorm?: ScannerCropRect,
    captureId?: string
  ): Promise<ScannerCaptureResult> => {
    const useCached = Boolean(captureId && captureId === lastCaptureId && lastFullDataUrl);
    const sourceDataUrl = useCached ? lastFullDataUrl! : dataUrl;
    const base64 = stripDataUrlPrefix(sourceDataUrl);
    const activeCaptureId = useCached ? lastCaptureId! : `mob_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    if (!useCached) {
      lastCaptureId = activeCaptureId;
      lastFullDataUrl = sourceDataUrl;
    }

    if (!isNative) {
      const preview = await cropDataUrl(sourceDataUrl, cropNorm);
      return {
        ok: false,
        captureId: activeCaptureId,
        lines: [],
        rawText: '',
        croppedPreviewDataUrl: preview.dataUrl,
        fullPreviewDataUrl: sourceDataUrl,
        ocrMs: 0,
        ocrLang: langHint === 'enus' ? 'en-US' : 'es-ES',
        error:
          langHint === 'enus'
            ? 'ML Kit offline OCR runs inside the Android APK. You can edit OCR text manually here for web testing.'
            : 'El OCR offline ML Kit funciona dentro de la APK de Android. Aquí puedes editar el texto OCR manualmente para pruebas.',
      };
    }

    try {
      const res = await MlKitOcr.recognizeImage({
        base64,
        crop: cropNorm,
      });
      if (!res.ok) {
        const preview = await cropDataUrl(sourceDataUrl, cropNorm);
        return {
          ok: false,
          captureId: activeCaptureId,
          lines: [],
          rawText: '',
          croppedPreviewDataUrl: preview.dataUrl,
          fullPreviewDataUrl: sourceDataUrl,
          ocrMs: res.ocrMs || 0,
          ocrLang: 'ML Kit',
          error: res.error || 'No se pudo leer texto en la foto.',
        };
      }

      const clustered = clusterOcrLinesIntoTooltips(res.lines || [], Boolean(cropNorm));
      const primaryCropRect = cropNorm || clustered.primaryBox;
      const primPreview = await cropDataUrl(sourceDataUrl, primaryCropRect);

      let secondaryCapture: ScannerSubCapture | undefined;
      if (clustered.secondaryLines && clustered.secondaryLines.length >= 4) {
        const secPreview = await cropDataUrl(sourceDataUrl, clustered.secondaryBox);
        secondaryCapture = {
          lines: clustered.secondaryLines,
          rawText: clustered.secondaryLines.join('\n'),
          croppedPreviewDataUrl: secPreview.dataUrl,
          ocrMs: res.ocrMs,
        };
      }

      return {
        ok: clustered.primaryLines.length > 0,
        captureId: activeCaptureId,
        lines: clustered.primaryLines,
        rawText: clustered.primaryLines.join('\n'),
        croppedPreviewDataUrl: primPreview.dataUrl,
        fullPreviewDataUrl: sourceDataUrl,
        secondaryCapture,
        ocrMs: res.ocrMs || 0,
        ocrLang: 'ML Kit',
        fullSize: res.width && res.height ? { width: res.width, height: res.height } : undefined,
        error:
          clustered.primaryLines.length === 0
            ? langHint === 'enus'
              ? 'No item text detected in photo. Try moving closer to the TV or use Adjust crop.'
              : 'No se detectó texto del objeto en la foto. Acércate un poco más a la TV o usa Ajustar recorte.'
            : undefined,
      };
    } catch (err: any) {
      const preview = await cropDataUrl(sourceDataUrl, cropNorm);
      return {
        ok: false,
        captureId: activeCaptureId,
        lines: [],
        rawText: '',
        croppedPreviewDataUrl: preview.dataUrl,
        fullPreviewDataUrl: sourceDataUrl,
        ocrMs: 0,
        ocrLang: 'ML Kit',
        error: err?.message || 'Error ejecutando ML Kit OCR.',
      };
    }
  };

  const checkForApkUpdates = async (manual = false): Promise<AppUpdateState> => {
    updateState = { ...updateState, status: 'checking', manual, error: undefined };
    emitUpdateState(updateState);
    try {
      const res = await coreFetch(GITHUB_RELEASES_API, {
        headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'SanctuaryCodex-Android' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const list = await res.json<any[]>();

      // Find the highest-version published release that actually includes an Android .apk asset
      // (supports dedicated `android-vX.Y.Z` releases as well as legacy unified releases with .apk,
      // while completely ignoring Windows-only `vX.Y.Z` desktop releases).
      let bestCandidate: {
        version: string;
        releaseUrl: string;
        apkUrl: string;
        body?: string;
        isAndroidTag: boolean;
      } | null = null;

      for (const rel of Array.isArray(list) ? list : []) {
        if (!rel || rel.draft || rel.prerelease) continue;
        const assets = Array.isArray(rel.assets) ? rel.assets : [];
        const apkAsset = assets.find(
          (a: any) => typeof a?.name === 'string' && /\.apk$/i.test(a.name) && typeof a?.browser_download_url === 'string'
        );
        if (!apkAsset) continue;
        const rawTag = String(rel.tag_name || '');
        // Prefer the APK's own version from its filename (e.g. Sanctuary-Codex-Android-1.0.46.apk)
        // so carrying the same APK inside Desktop releases (v1.0.52+) NEVER triggers false Android updates.
        const ver = extractReleaseSemver(String(apkAsset.name || '')) || extractReleaseSemver(rawTag);
        if (!ver) continue;
        const isAndroidTag = /^android-v/i.test(rawTag);
        if (
          !bestCandidate ||
          compareSemver(ver, bestCandidate.version) > 0 ||
          (compareSemver(ver, bestCandidate.version) === 0 && isAndroidTag && !bestCandidate.isAndroidTag)
        ) {
          bestCandidate = {
            version: ver,
            releaseUrl: typeof rel.html_url === 'string' ? rel.html_url : GITHUB_RELEASES_URL,
            apkUrl: apkAsset.browser_download_url,
            body: typeof rel.body === 'string' ? rel.body : undefined,
            isAndroidTag,
          };
        }
      }

      if (bestCandidate && compareSemver(bestCandidate.version, currentVersion) > 0) {
        updateState = {
          status: 'available',
          currentVersion,
          availableVersion: bestCandidate.version,
          releaseNotes: bestCandidate.body,
          releaseUrl: bestCandidate.releaseUrl,
          apkDownloadUrl: bestCandidate.apkUrl,
          manual,
          isPackaged: isNative,
        };
      } else {
        updateState = {
          status: 'not-available',
          currentVersion,
          manual,
          isPackaged: isNative,
        };
      }
      emitUpdateState(updateState);
      return updateState;
    } catch (err: any) {
      updateState = {
        status: 'error',
        currentVersion,
        error: err?.message || 'Error comprobando actualizaciones',
        manual,
        isPackaged: isNative,
      };
      emitUpdateState(updateState);
      return updateState;
    }
  };

  const api: D4DesktopApi = {
    getCategories: async () => TIER_CATEGORIES as any,
    getTierListCached: async (category, lang = 'eses') =>
      scraper.getCachedTierList(category as any, lang) as any,
    syncTierList: async (category, lang = 'eses', force = false) =>
      scraper.syncTierList(category as any, lang, force) as any,
    getBuildCached: async (url, lang) => scraper.getCachedBuild(url, lang) as any,
    syncBuildDetail: async (url, lang, force = false) =>
      scraper.syncBuildDetail(url, lang, force) as any,
    getBossLootCached: async (lang) => scraper.getCachedBossLoot(lang) as any,
    syncBossLoot: async (lang, force = false) => scraper.syncBossLoot(lang, force) as any,
    getD4HubCached: async (lang = 'eses') => scraper.getCachedD4Hub(lang) as any,
    syncD4Hub: async (lang = 'eses', force = false) => scraper.syncD4Hub(lang, force) as any,
    getPreferences: async () => readMobilePrefs(),
    savePreferences: async (patch) => {
      const next = { ...readMobilePrefs(), ...patch };
      writeMobilePrefs(next);
      return next;
    },
    openExternal: async (url) => {
      if (isNative) {
        await Browser.open({ url });
      } else {
        window.open(url, '_blank', 'noopener,noreferrer');
      }
    },
    clearCache: async () => {
      cache.clearAllData();
    },
    getUpdateState: async () => updateState,
    checkForUpdates: (manual = true) => checkForApkUpdates(manual),
    downloadUpdate: async () => {
      updateState = { ...updateState, status: 'downloading', progress: 0, error: undefined };
      emitUpdateState(updateState);
      let progressSub: { remove: () => Promise<void> } | null = null;
      try {
        const targetUrl = updateState.apkDownloadUrl || updateState.releaseUrl || GITHUB_RELEASES_URL;
        if (isNative) {
          progressSub = await ApkUpdater.addListener('downloadProgress', (ev) => {
            updateState = {
              ...updateState,
              status: 'downloading',
              progress: typeof ev?.progress === 'number' ? ev.progress : updateState.progress,
            };
            emitUpdateState(updateState);
          });
          const res = await ApkUpdater.downloadAndInstallApk({ url: targetUrl });
          if (res?.needsPermission) {
            updateState = {
              ...updateState,
              status: 'downloaded',
              progress: 100,
              error:
                'Activa "Permitir desde esta fuente" en Ajustes de Android y pulsa de nuevo Instalar.',
            };
          } else {
            updateState = { ...updateState, status: 'downloaded', progress: 100, error: undefined };
          }
        } else {
          window.open(targetUrl, '_blank', 'noopener,noreferrer');
          updateState = { ...updateState, status: 'available', error: undefined };
        }
        emitUpdateState(updateState);
      } catch (err: any) {
        updateState = { ...updateState, status: 'error', error: err?.message || 'Error descargando actualización' };
        emitUpdateState(updateState);
      } finally {
        if (progressSub) {
          void progressSub.remove().catch(() => {});
        }
      }
    },
    installUpdate: async () => {
      const targetUrl = updateState.apkDownloadUrl || updateState.releaseUrl || GITHUB_RELEASES_URL;
      if (isNative) {
        try {
          const res = await ApkUpdater.installCachedApk();
          if (res?.needsPermission) {
            updateState = {
              ...updateState,
              status: 'downloaded',
              error:
                'Activa "Permitir desde esta fuente" en Ajustes de Android y pulsa de nuevo Instalar.',
            };
            emitUpdateState(updateState);
          }
        } catch {
          // If cached APK was cleared by Android, re-download cleanly
          await api.downloadUpdate();
        }
      } else {
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
      }
    },
    onUpdateState: (cb) => {
      updateListeners.add(cb);
      return () => updateListeners.delete(cb);
    },
    onBuildUpdated: (cb) => {
      buildListeners.add(cb);
      return () => buildListeners.delete(cb);
    },
    getScannerStatus: async () => ({
      ocrAvailable: true,
      ocrLanguages: ['es-ES', 'en-US'],
      defaultLang: 'es-ES',
      hotkey: 'Camera',
      activeHotkey: null,
      hotkeyEnabled: false,
      hotkeyError: null,
      platform: isNative ? 'android' : 'web',
      cameraMode: true,
    }),
    captureScreenForItem: async (lang = 'eses', source = 'camera') => {
      emitScannerEvent({ status: 'capturing' });
      try {
        const photo = await Camera.getPhoto({
          quality: 92,
          allowEditing: false,
          resultType: CameraResultType.Base64,
          source: source === 'gallery' ? CameraSource.Photos : CameraSource.Camera,
          correctOrientation: true,
          width: 1920,
        });
        if (!photo.base64String) {
          const cancelled: ScannerCaptureResult = {
            ok: false,
            lines: [],
            rawText: '',
            croppedPreviewDataUrl: '',
            ocrMs: 0,
            ocrLang: 'ML Kit',
            error: lang === 'enus' ? 'Photo capture cancelled.' : 'Captura de foto cancelada.',
          };
          emitScannerEvent({ status: 'done', result: cancelled });
          return cancelled;
        }
        const mime = photo.format ? `image/${photo.format}` : 'image/jpeg';
        const dataUrl = `data:${mime};base64,${photo.base64String}`;
        const result = await runMobileOcr(dataUrl, lang);
        emitScannerEvent({ status: 'done', result });
        return result;
      } catch (err: any) {
        const msg = String(err?.message || '');
        const cancelled = /cancel/i.test(msg);
        const failRes: ScannerCaptureResult = {
          ok: false,
          lines: [],
          rawText: '',
          croppedPreviewDataUrl: '',
          ocrMs: 0,
          ocrLang: 'ML Kit',
          error: cancelled
            ? ''
            : msg || (lang === 'enus' ? 'Could not open camera/gallery.' : 'No se pudo abrir la cámara o galería.'),
        };
        emitScannerEvent({ status: 'done', result: failRes });
        return failRes;
      }
    },
    analyzeItemImage: (dataUrl, lang = 'eses', cropNorm, captureId) =>
      runMobileOcr(dataUrl, lang, cropNorm, captureId),
    onScannerCapture: (cb) => {
      scannerListeners.add(cb);
      return () => scannerListeners.delete(cb);
    },
    submitBugReport: async (payload) => {
      const relayUrl = BUG_RELAY_URL.trim();
      if (!relayUrl) {
        return { ok: false, notConfigured: true, error: 'Relay de reportes aún no configurado.' };
      }
      try {
        if (isNative) {
          const res = await CapacitorHttp.post({
            url: relayUrl,
            headers: {
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            data: payload,
            connectTimeout: 15_000,
            readTimeout: 15_000,
          });
          const data = typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
          if (res.status < 200 || res.status >= 300 || !data?.ok) {
            return {
              ok: false,
              error: data?.error || `Error del servidor de reportes (HTTP ${res.status})`,
            };
          }
          return {
            ok: true,
            issueNumber: typeof data.issueNumber === 'number' ? data.issueNumber : undefined,
            issueUrl: typeof data.issueUrl === 'string' ? data.issueUrl : undefined,
          };
        }

        const res = await fetch(relayUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.ok) {
          return { ok: false, error: data?.error || `Error HTTP ${res.status}` };
        }
        return {
          ok: true,
          issueNumber: typeof data.issueNumber === 'number' ? data.issueNumber : undefined,
          issueUrl: typeof data.issueUrl === 'string' ? data.issueUrl : undefined,
        };
      } catch (err: any) {
        return {
          ok: false,
          error: err?.message || 'No se pudo conectar con el servidor de reportes.',
        };
      }
    },
  };

  window.d4Api = api;

  // Wire Android hardware back button cleanly (dispatches Escape first for modals/fullscreen, then custom back event)
  if (isNative) {
    CapApp.addListener('backButton', ({ canGoBack }) => {
      const hasModalOrFullscreen = Boolean(
        document.querySelector('.guide-modal-backdrop, .update-modal-backdrop, .scanner-crop-backdrop, .interactive-board-shell.is-fullscreen')
      );
      if (hasModalOrFullscreen) {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
        return;
      }
      const ev = new CustomEvent('sc:android-back', { cancelable: true });
      window.dispatchEvent(ev);
      if (!ev.defaultPrevented && !canGoBack) {
        CapApp.minimizeApp().catch(() => {});
      }
    }).catch(() => {});

    // Check for APK updates softly 5s after launch and every 30 min
    setTimeout(() => void checkForApkUpdates(false), 5000);
    setInterval(() => void checkForApkUpdates(false), 30 * 60 * 1000);
  }
}
