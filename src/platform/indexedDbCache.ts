import type { ICacheStore } from '../../electron/coreContracts';

const DB_NAME = 'sanctuary_codex_cache_v1';
const STORE_NAME = 'entries';

interface StoredCacheEntry {
  fullKey: string;
  namespace: string;
  key: string;
  value: unknown;
  mtimeMs: number;
}

/**
 * In-memory cache with asynchronous IndexedDB persistence implementing ICacheStore.
 * Supports tens of MB (Blizzard game DB + translated builds) with zero synchronous I/O lag on Android.
 */
export class IndexedDbCacheStore implements ICacheStore {
  private mem = new Map<string, { value: unknown; mtimeMs: number }>();
  private dbPromise: Promise<IDBDatabase | null> | null = null;
  private hydrated = false;

  private makeFullKey(namespace: string, key: string): string {
    const safeNs = String(namespace).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || 'default';
    const safeKey = String(key).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || 'item';
    return `${safeNs}::${safeKey}`;
  }

  private openDb(): Promise<IDBDatabase | null> {
    if (this.dbPromise) return this.dbPromise;
    if (typeof indexedDB === 'undefined') {
      this.dbPromise = Promise.resolve(null);
      return this.dbPromise;
    }
    this.dbPromise = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME, { keyPath: 'fullKey' });
          }
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    return this.dbPromise;
  }

  /** Hydrate lightweight namespaces (preferences, tierlists, builds, bossloot, hub, translations) into RAM at startup */
  async hydrate(): Promise<void> {
    if (this.hydrated) return;
    this.hydrated = true;
    const db = await this.openDb();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => {
          const rows = (req.result || []) as StoredCacheEntry[];
          for (const row of rows) {
            if (row && row.fullKey) {
              this.mem.set(row.fullKey, { value: row.value, mtimeMs: row.mtimeMs || Date.now() });
            }
          }
          resolve();
        };
        req.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  readJson<T>(namespace: string, key: string): T | null {
    const hit = this.mem.get(this.makeFullKey(namespace, key));
    if (!hit) return null;
    return hit.value as T;
  }

  writeJson<T>(namespace: string, key: string, data: T): void {
    const fullKey = this.makeFullKey(namespace, key);
    const mtimeMs = Date.now();
    this.mem.set(fullKey, { value: data, mtimeMs });
    void this.persistEntry({ fullKey, namespace, key, value: data, mtimeMs });
  }

  async writeJsonAsync<T>(namespace: string, key: string, data: T): Promise<void> {
    const fullKey = this.makeFullKey(namespace, key);
    const mtimeMs = Date.now();
    this.mem.set(fullKey, { value: data, mtimeMs });
    await this.persistEntry({ fullKey, namespace, key, value: data, mtimeMs });
  }

  private async persistEntry(entry: StoredCacheEntry): Promise<void> {
    const db = await this.openDb();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(entry);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  exists(namespace: string, key: string): boolean {
    return this.mem.has(this.makeFullKey(namespace, key));
  }

  getMtimeMs(namespace: string, key: string): number {
    return this.mem.get(this.makeFullKey(namespace, key))?.mtimeMs || 0;
  }

  clearNamespace(namespace: string): void {
    const prefix = `${String(namespace).replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40) || 'default'}::`;
    const toDelete: string[] = [];
    for (const k of this.mem.keys()) {
      if (k.startsWith(prefix)) toDelete.push(k);
    }
    for (const k of toDelete) this.mem.delete(k);
    void this.deleteKeysFromDb(toDelete);
  }

  clearAllData(): void {
    for (const ns of ['tierlists', 'builds', 'gamedb', 'bossloot', 'hub', 'translations']) {
      this.clearNamespace(ns);
    }
  }

  private async deleteKeysFromDb(keys: string[]): Promise<void> {
    if (keys.length === 0) return;
    const db = await this.openDb();
    if (!db) return;
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        for (const k of keys) store.delete(k);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
}
