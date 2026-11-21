export interface BookmarkMetadata {
  note?: string;
  noteModified?: number;
  favorite?: boolean;
  visitCount?: number;
  isSecret?: boolean;
  passwordHash?: string;
  passwordSalt?: string;
}

const STORAGE_KEY = 'cross_browser_bookmark_metadata_v1';

class BookmarkMetadataService {
  private cache: Record<string, BookmarkMetadata> = {};
  private loaded = false;

  private isExtensionStorageAvailable(): boolean {
    if (typeof window === 'undefined') return false;
    return !!((window as any).chrome?.storage?.local || (window as any).browser?.storage?.local);
  }

  async loadAll(): Promise<Record<string, BookmarkMetadata>> {
    if (this.loaded) return this.cache;

    if (typeof window === 'undefined') return {};

    try {
      const chromeStorage = (window as any).chrome?.storage?.local;
      const browserStorage = (window as any).browser?.storage?.local;

      if (chromeStorage?.get) {
        return new Promise((resolve) => {
          chromeStorage.get([STORAGE_KEY], (res: any) => {
            this.cache = res?.[STORAGE_KEY] || {};
            this.loaded = true;
            resolve(this.cache);
          });
        });
      } else if (browserStorage?.get) {
        const res = await browserStorage.get(STORAGE_KEY);
        this.cache = res?.[STORAGE_KEY] || {};
        this.loaded = true;
        return this.cache;
      }
    } catch (e) {
      console.warn('Extension storage lookup failed, falling back to localStorage:', e);
    }

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      this.cache = stored ? JSON.parse(stored) : {};
    } catch {
      this.cache = {};
    }

    this.loaded = true;
    return this.cache;
  }

  async getMetadata(id: string): Promise<BookmarkMetadata | undefined> {
    await this.loadAll();
    return this.cache[id];
  }

  async setMetadata(id: string, metadata: Partial<BookmarkMetadata>): Promise<void> {
    await this.loadAll();
    const existing = this.cache[id] || {};
    this.cache[id] = {
      ...existing,
      ...metadata,
    };
    await this.persist();
  }

  async deleteMetadata(id: string): Promise<void> {
    await this.loadAll();
    delete this.cache[id];
    await this.persist();
  }

  private async persist(): Promise<void> {
    if (typeof window === 'undefined') return;

    try {
      const chromeStorage = (window as any).chrome?.storage?.local;
      const browserStorage = (window as any).browser?.storage?.local;

      if (chromeStorage?.set) {
        chromeStorage.set({ [STORAGE_KEY]: this.cache });
      } else if (browserStorage?.set) {
        await browserStorage.set({ [STORAGE_KEY]: this.cache });
      }
    } catch (e) {
      console.warn('Failed to persist to extension storage:', e);
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.cache));
    } catch {}
  }
}

export const bookmarkMetadataService = new BookmarkMetadataService();
