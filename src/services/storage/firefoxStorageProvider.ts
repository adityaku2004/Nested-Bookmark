import { StorageProvider } from './storageProvider';

export class FirefoxStorageProvider implements StorageProvider {
  readonly id = 'firefox' as const;
  readonly name = 'Firefox Extension Storage (browser.storage.local)';

  isAvailable(): boolean {
    return typeof window !== 'undefined' && Boolean(window.browser?.storage?.local);
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.isAvailable()) return null;

    const result = await window.browser!.storage!.local!.get(key);
    const value = result ? result[key] : undefined;
    return value !== undefined ? (value as T) : null;
  }

  async set<T>(key: string, value: T): Promise<void> {
    if (!this.isAvailable()) {
      throw new Error('browser.storage.local is not available');
    }

    await window.browser!.storage!.local!.set({ [key]: value });
  }

  async remove(key: string): Promise<void> {
    if (!this.isAvailable()) return;
    await window.browser!.storage!.local!.remove(key);
  }

  async clear(): Promise<void> {
    if (!this.isAvailable()) return;
    await window.browser!.storage!.local!.clear();
  }

  async estimateSizeBytes(key?: string): Promise<number> {
    if (!this.isAvailable()) return 0;
    try {
      const payload = key
        ? await this.get<unknown>(key)
        : await window.browser!.storage!.local!.get(null);
      if (!payload) return 0;
      return new Blob([JSON.stringify(payload)]).size;
    } catch {
      return 0;
    }
  }
}
