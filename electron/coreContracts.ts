/**
 * Cross-platform contracts shared by Electron Desktop (Windows) and Capacitor Mobile (Android).
 * Strictly zero Node.js or Electron imports so Vite can bundle core modules cleanly for Android.
 */

export interface ICacheStore {
  readJson<T>(namespace: string, key: string): T | null;
  writeJson<T>(namespace: string, key: string, data: T): void;
  writeJsonAsync<T>(namespace: string, key: string, data: T): Promise<void>;
  exists(namespace: string, key: string): boolean;
  getMtimeMs(namespace: string, key: string): number;
  clearNamespace(namespace: string): void;
  clearAllData(): void;
}

export interface CoreFetchInit {
  method?: string;
  headers?: Record<string, string>;
  body?: string;
  signal?: AbortSignal;
}

export interface CoreFetchHeaders {
  get(name: string): string | null;
  getSetCookie?: () => string[];
}

export interface CoreFetchResponse {
  ok: boolean;
  status: number;
  headers: CoreFetchHeaders;
  text(): Promise<string>;
  json<T = any>(): Promise<T>;
}

export type CoreFetcher = (url: string, init?: CoreFetchInit) => Promise<CoreFetchResponse>;

let activeFetcher: CoreFetcher = async (url, init) => {
  const res = await fetch(url, init as RequestInit);
  const rawHeaders = res.headers as Headers & { getSetCookie?: () => string[] };
  return {
    ok: res.ok,
    status: res.status,
    headers: {
      get: (name: string) => rawHeaders.get(name),
      getSetCookie: typeof rawHeaders.getSetCookie === 'function' ? () => rawHeaders.getSetCookie!() : undefined,
    },
    text: () => res.text(),
    json: () => res.json(),
  };
};

export function setCoreFetcher(fetcher: CoreFetcher): void {
  activeFetcher = fetcher;
}

export function coreFetch(url: string, init?: CoreFetchInit): Promise<CoreFetchResponse> {
  return activeFetcher(url, init);
}

/**
 * Pure-JS deterministic 80-bit hex hash (dual FNV-1a + djb2 mix).
 * Zero Node `crypto` dependency so it works identically in Electron and Android WebView.
 */
export function hashString(input: string, length = 20): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  let h3 = 5381;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= (ch + i) & 0xffff;
    h2 = Math.imul(h2, 0x85ebca6b);
    h3 = (Math.imul(h3, 33) ^ ch) >>> 0;
  }
  const p1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const p2 = (h2 >>> 0).toString(16).padStart(8, '0');
  const p3 = (h3 >>> 0).toString(16).padStart(8, '0');
  return `${p1}${p2}${p3}`.slice(0, length);
}

export function hashObject(value: unknown, length = 16): string {
  return hashString(JSON.stringify(value), length);
}
