import { StorageProvider } from './storageProvider';

export class ChromeStorageProvider implements StorageProvider {
  readonly id = 'chrome' as const;
  readonly name = 'Chrome Extension Storage (chrome.storage.local)';

  isAvailable(): boolean {
    return typeof window !== 'undefined' && Boolean(window.chrome?.storage?.local);
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.isAvailable()) return null;

    return new Promise((resolve, reject) => {
      try {
        window.chrome!.storage!.local!.get([key], (result) => {
          const err = window.chrome?.runtime?.lastError;
          if (err) {
            reject(new Error(err.message || 'chrome.storage.local.get failed'));
            return;
          }
          const value = result ? result[key] : undefined;
          resolve(value !== undefined ? (value as T) : null);
        });
      } catch (e) {
        reject(e);
      }
    });
  }

  async set<T>(key: string, value: T): Promise<void> {
    if (!this.isAvailable()) {
      throw new Error('chrome.storage.local is not available');
    }

    return new Promise((resolve, reject) => {
      try {
        window.chrome!.storage!.local!.set({ [key]: value }, () => {
          const err = window.chrome?.runtime?.lastError;
          if (err) {
            reject(new Error(err.message || 'chrome.storage.local.set failed'));
            return;
          }
          resolve();
        });
      } catch (e) {
        reject(e);
      }
    });
  }

  async remove(key: string): Promise<void> {
    if (!this.isAvailable()) return;

    return new Promise((resolve, reject) => {
      try {
        window.chrome!.storage!.local!.remove([key], () => {
          const err = window.chrome?.runtime?.lastError;
          if (err) {
            reject(new Error(err.message || 'chrome.storage.local.remove failed'));
            return;
          }
          resolve();
        });
      } catch (e) {
        reject(e);
      }
    });
  }

  async clear(): Promise<void> {
    if (!this.isAvailable()) return;

    return new Promise((resolve, reject) => {
      try {
        window.chrome!.storage!.local!.clear(() => {
          const err = window.chrome?.runtime?.lastError;
          if (err) {
            reject(new Error(err.message || 'chrome.storage.local.clear failed'));
            return;
          }
          resolve();
        });
      } catch (e) {
        reject(e);
      }
    });
  }

  async estimateSizeBytes(key?: string): Promise<number> {
    if (!this.isAvailable()) return 0;

    if (window.chrome?.storage?.local?.getBytesInUse) {
      return new Promise((resolve) => {
        try {
          window.chrome!.storage!.local!.getBytesInUse!(key ? [key] : null, (bytes) => {
            if (window.chrome?.runtime?.lastError) {
              resolve(0);
              return;
            }
            resolve(typeof bytes === 'number' ? bytes : 0);
          });
        } catch {
          resolve(0);
        }
      });
    }

    if (key) {
      const value = await this.get<unknown>(key);
      if (value === null) return 0;
      return new Blob([JSON.stringify(value)]).size;
    }

    return 0;
  }
}
