import { StorageProvider } from './storageProvider';

const DB_NAME = 'IndependentBookmarkExtensionDB';
const DB_VERSION = 1;
const STORE_NAME = 'storage_entries';

export class IndexedDBStorageProvider implements StorageProvider {
  readonly id = 'indexeddb' as const;
  readonly name = 'IndexedDB Storage (Large Database Engine)';

  private dbPromise: Promise<IDBDatabase> | null = null;
  private memoryFallback = new Map<string, unknown>();

  isAvailable(): boolean {
    return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
  }

  private openDatabase(): Promise<IDBDatabase> {
    if (this.dbPromise) return this.dbPromise;

    this.dbPromise = new Promise((resolve, reject) => {
      if (!this.isAvailable()) {
        reject(new Error('IndexedDB is not available'));
        return;
      }

      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      };

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        this.dbPromise = null;
        reject(request.error || new Error('Failed to open IndexedDB'));
      };
    });

    return this.dbPromise;
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.isAvailable()) {
      return (this.memoryFallback.get(key) as T) ?? null;
    }

    try {
      const db = await this.openDatabase();
      return await new Promise<T | null>((resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(key);

        req.onsuccess = () => {
          resolve(req.result !== undefined ? (req.result as T) : null);
        };
        req.onerror = () => {
          reject(req.error || new Error('IndexedDB read failed'));
        };
      });
    } catch {
      return (this.memoryFallback.get(key) as T) ?? null;
    }
  }

  async set<T>(key: string, value: T): Promise<void> {
    this.memoryFallback.set(key, value);
    if (!this.isAvailable()) return;

    const db = await this.openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(value, key);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error || new Error('IndexedDB write failed'));
    });
  }

  async remove(key: string): Promise<void> {
    this.memoryFallback.delete(key);
    if (!this.isAvailable()) return;

    const db = await this.openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(key);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error || new Error('IndexedDB remove failed'));
    });
  }

  async clear(): Promise<void> {
    this.memoryFallback.clear();
    if (!this.isAvailable()) return;

    const db = await this.openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.clear();

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error || new Error('IndexedDB clear failed'));
    });
  }

  async estimateSizeBytes(key?: string): Promise<number> {
    try {
      if (key) {
        const value = await this.get<unknown>(key);
        if (value === null) return 0;
        return new Blob([JSON.stringify(value)]).size;
      }

      if (!this.isAvailable()) return 0;
      const db = await this.openDatabase();
      return await new Promise<number>((resolve) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => {
          const all = req.result || [];
          resolve(new Blob([JSON.stringify(all)]).size);
        };
        req.onerror = () => resolve(0);
      });
    } catch {
      return 0;
    }
  }
}
