import {
  BookmarkBackupEnvelope,
  BookmarkNode,
  CustomMetadataMap,
  ExtensionSettings,
  FolderRecord,
  IndependentBookmarkDatabase,
  LinkRecord,
  StorageBackendId,
  StorageEngineMode,
  StorageStats,
} from '../types/bookmark';
import {
  decryptPrivateContent,
  deriveFolderCryptoMaterial,
  encryptPrivateContent,
  PrivateFolderDecryptedContent,
  verifyAndDeriveFolderKey,
} from '../utils/passwordUtils';
import { getFaviconUrl, normalizeBookmarkUrl } from '../utils/treeUtils';
import { createInitialDatabase } from './seedData';
import { ChromeStorageProvider } from './storage/chromeStorageProvider';
import { FirefoxStorageProvider } from './storage/firefoxStorageProvider';
import { IndexedDBStorageProvider } from './storage/indexedDBProvider';
import { StorageProvider } from './storage/storageProvider';
import {
  ImportDestinationConfig,
  ImportExecutionResult,
  ImportFailedEntry,
  ImportPreviewSummary,
  ImportProgressState,
} from './import/importTypes';

const DATABASE_KEY = 'independent_bookmark_vault_db_v2';
const EXTENSION_STORAGE_SOFT_LIMIT_BYTES = 3.5 * 1024 * 1024; // Offload payloads > 3.5 MB to IndexedDB

interface IndexedDBPointer {
  __offloadedToIndexedDB: true;
  updatedAt: number;
  estimatedBytes: number;
}

type RecordStore = {
  folders: Record<string, FolderRecord>;
  links: Record<string, LinkRecord>;
};

export interface CreateSecretFolderOptions {
  isSecret: boolean;
  password?: string;
  unlockAfterCreate?: boolean;
}

export interface CreateLinkInputOptions {
  tags?: string[];
  note?: string;
  customMeta?: CustomMetadataMap;
  index?: number;
}

function isPointer(value: unknown): value is IndexedDBPointer {
  return Boolean(
    value &&
      typeof value === 'object' &&
      (value as IndexedDBPointer).__offloadedToIndexedDB === true
  );
}

function isValidDatabase(value: unknown): value is IndependentBookmarkDatabase {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as IndependentBookmarkDatabase;
  return (
    typeof candidate.folders === 'object' &&
    candidate.folders !== null &&
    typeof candidate.links === 'object' &&
    candidate.links !== null
  );
}

function cloneRecord<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

function sanitizeTags(tags?: string[]): string[] {
  if (!Array.isArray(tags)) return [];
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const tag of tags) {
    const trimmed = String(tag).trim().replace(/^#/, '');
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      clean.push(trimmed);
    }
  }
  return clean;
}

class IndependentBookmarkService {
  private chromeStorage = new ChromeStorageProvider();
  private firefoxStorage = new FirefoxStorageProvider();
  private indexedDBStorage = new IndexedDBStorageProvider();

  private db: IndependentBookmarkDatabase | null = null;
  private loadPromise: Promise<IndependentBookmarkDatabase> | null = null;
  private offloadedToIndexedDB = false;

  // In-memory only: AES-GCM keys and decrypted subtrees for unlocked secret folders
  private unlockedKeys = new Map<string, CryptoKey>();
  private unlockedSubtrees = new Map<string, PrivateFolderDecryptedContent>();

  private getPrimaryExtensionProvider(): StorageProvider | null {
    if (this.chromeStorage.isAvailable()) return this.chromeStorage;
    if (this.firefoxStorage.isAvailable()) return this.firefoxStorage;
    return null;
  }

  getActiveStorageBackend(): StorageBackendId {
    if (this.db?.settings?.storagePreference === 'indexeddb' || this.offloadedToIndexedDB) {
      return 'indexeddb';
    }
    const ext = this.getPrimaryExtensionProvider();
    return ext ? ext.id : 'indexeddb';
  }

  getBackendLabel(backendId: StorageBackendId): string {
    switch (backendId) {
      case 'chrome':
        return 'chrome.storage.local';
      case 'firefox':
        return 'browser.storage.local';
      case 'indexeddb':
        return 'IndexedDB Vault';
    }
  }

  private async ensureDatabaseLoaded(): Promise<IndependentBookmarkDatabase> {
    if (this.db) return this.db;
    if (this.loadPromise) return this.loadPromise;

    this.loadPromise = (async () => {
      const extProvider = this.getPrimaryExtensionProvider();
      let loadedDb: IndependentBookmarkDatabase | null = null;

      if (extProvider) {
        try {
          const extData = await extProvider.get<IndependentBookmarkDatabase | IndexedDBPointer>(
            DATABASE_KEY
          );
          if (isPointer(extData)) {
            this.offloadedToIndexedDB = true;
            const idbData = await this.indexedDBStorage.get<IndependentBookmarkDatabase>(
              DATABASE_KEY
            );
            if (isValidDatabase(idbData)) {
              loadedDb = idbData;
            }
          } else if (isValidDatabase(extData)) {
            this.offloadedToIndexedDB = false;
            loadedDb = extData;
          }
        } catch (err) {
          console.warn('Extension storage read failed, checking IndexedDB:', err);
        }
      }

      if (!loadedDb) {
        try {
          const idbData = await this.indexedDBStorage.get<IndependentBookmarkDatabase>(
            DATABASE_KEY
          );
          if (isValidDatabase(idbData)) {
            this.offloadedToIndexedDB = Boolean(extProvider);
            loadedDb = idbData;
          }
        } catch (err) {
          console.warn('IndexedDB read failed:', err);
        }
      }

      if (!loadedDb) {
        const prefersLight =
          typeof window !== 'undefined' &&
          window.matchMedia?.('(prefers-color-scheme: light)').matches;
        loadedDb = createInitialDatabase(prefersLight ? 'light' : 'dark');
        this.db = this.normalizeDatabaseStructure(loadedDb);
        await this.persistDatabase();
      } else {
        this.db = this.normalizeDatabaseStructure(loadedDb);
      }

      return this.db;
    })();

    try {
      return await this.loadPromise;
    } finally {
      this.loadPromise = null;
    }
  }

  private normalizeDatabaseStructure(
    raw: IndependentBookmarkDatabase
  ): IndependentBookmarkDatabase {
    const now = Date.now();
    const folders: Record<string, FolderRecord> = {};
    const links: Record<string, LinkRecord> = {};

    for (const [id, folder] of Object.entries(raw.folders || {})) {
      if (!folder || typeof folder !== 'object') continue;
      folders[id] = {
        id: folder.id || id,
        title: String(folder.title || 'Folder'),
        parentId: folder.parentId ?? null,
        order: typeof folder.order === 'number' ? folder.order : 0,
        createdAt: typeof folder.createdAt === 'number' ? folder.createdAt : now,
        updatedAt: typeof folder.updatedAt === 'number' ? folder.updatedAt : now,
        isSecret: folder.isSecret ? true : undefined,
        kdf: folder.kdf,
        encryptedPayload: folder.encryptedPayload,
        customMeta: folder.customMeta,
      };
    }

    for (const [id, link] of Object.entries(raw.links || {})) {
      if (!link || typeof link !== 'object') continue;
      links[id] = {
        id: link.id || id,
        title: String(link.title || link.url || 'Bookmark'),
        url: String(link.url || ''),
        favicon: link.favicon,
        parentId: link.parentId ?? null,
        order: typeof link.order === 'number' ? link.order : 0,
        tags: sanitizeTags(link.tags),
        note: link.note,
        noteUpdatedAt: link.noteUpdatedAt,
        favorite: Boolean(link.favorite),
        visitCount: typeof link.visitCount === 'number' ? link.visitCount : 0,
        createdAt: typeof link.createdAt === 'number' ? link.createdAt : now,
        updatedAt: typeof link.updatedAt === 'number' ? link.updatedAt : now,
        customMeta: link.customMeta,
      };
    }

    // Guard against orphaned parent references so every restored item stays reachable
    const fallbackRootFolderId =
      Object.values(folders).find(f => !f.parentId && !f.isSecret)?.id ||
      Object.values(folders)[0]?.id ||
      null;

    for (const folder of Object.values(folders)) {
      if (folder.parentId && (!folders[folder.parentId] || folder.parentId === folder.id)) {
        folder.parentId = null;
      }
    }

    for (const link of Object.values(links)) {
      if (link.parentId && !folders[link.parentId]) {
        link.parentId = fallbackRootFolderId;
      }
    }

    const settings: ExtensionSettings = {
      theme: raw.settings?.theme === 'light' ? 'light' : 'dark',
      autoLockMinutes:
        typeof raw.settings?.autoLockMinutes === 'number' && raw.settings.autoLockMinutes >= 0
          ? raw.settings.autoLockMinutes
          : 5,
      lastSelectedFolderId: raw.settings?.lastSelectedFolderId ?? null,
      storagePreference:
        raw.settings?.storagePreference === 'indexeddb' ? 'indexeddb' : 'auto',
    };

    return {
      schemaVersion: 2,
      createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : now,
      updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : now,
      folders,
      links,
      settings,
    };
  }

  private async persistDatabase(): Promise<void> {
    if (!this.db) return;
    this.db.updatedAt = Date.now();

    const extProvider = this.getPrimaryExtensionProvider();
    const serializedBytes = new Blob([JSON.stringify(this.db)]).size;
    const forceIndexedDB =
      this.db.settings.storagePreference === 'indexeddb' ||
      !extProvider ||
      serializedBytes > EXTENSION_STORAGE_SOFT_LIMIT_BYTES;

    if (forceIndexedDB) {
      await this.indexedDBStorage.set(DATABASE_KEY, this.db);
      this.offloadedToIndexedDB = Boolean(extProvider);

      if (extProvider) {
        const pointer: IndexedDBPointer = {
          __offloadedToIndexedDB: true,
          updatedAt: this.db.updatedAt,
          estimatedBytes: serializedBytes,
        };
        await extProvider.set(DATABASE_KEY, pointer);
      }
      return;
    }

    try {
      await extProvider.set(DATABASE_KEY, this.db);
      this.offloadedToIndexedDB = false;
    } catch (err) {
      // Quota or serialization error -> transparently offload to IndexedDB
      console.warn('Primary extension storage write failed, offloading to IndexedDB:', err);
      await this.indexedDBStorage.set(DATABASE_KEY, this.db);
      this.offloadedToIndexedDB = true;
      const pointer: IndexedDBPointer = {
        __offloadedToIndexedDB: true,
        updatedAt: this.db.updatedAt,
        estimatedBytes: serializedBytes,
      };
      await extProvider.set(DATABASE_KEY, pointer);
    }
  }

  // Locate which store ('public' or secretFolderId) holds a given folder record
  private locateFolderRecord(
    folderId: string
  ): { storeId: 'public' | string; store: RecordStore; record: FolderRecord } | null {
    if (!this.db) return null;

    if (this.db.folders[folderId]) {
      return {
        storeId: 'public',
        store: this.db,
        record: this.db.folders[folderId],
      };
    }

    for (const [secretId, subtree] of this.unlockedSubtrees.entries()) {
      if (subtree.folders[folderId]) {
        return {
          storeId: secretId,
          store: subtree,
          record: subtree.folders[folderId],
        };
      }
    }

    return null;
  }

  private locateLinkRecord(
    linkId: string
  ): { storeId: 'public' | string; store: RecordStore; record: LinkRecord } | null {
    if (!this.db) return null;

    if (this.db.links[linkId]) {
      return {
        storeId: 'public',
        store: this.db,
        record: this.db.links[linkId],
      };
    }

    for (const [secretId, subtree] of this.unlockedSubtrees.entries()) {
      if (subtree.links[linkId]) {
        return {
          storeId: secretId,
          store: subtree,
          record: subtree.links[linkId],
        };
      }
    }

    return null;
  }

  private getStoreById(storeId: 'public' | string): RecordStore {
    if (!this.db) throw new Error('Database not initialized');
    if (storeId === 'public') return this.db;
    const subtree = this.unlockedSubtrees.get(storeId);
    if (!subtree) {
      throw new Error('Secret folder is locked');
    }
    return subtree;
  }

  private resolveTargetStoreForParent(parentId: string | null): 'public' | string {
    if (!parentId || parentId === '__root__' || parentId === 'root') {
      return 'public';
    }
    const found = this.locateFolderRecord(parentId);
    if (!found) {
      return 'public';
    }
    if (found.record.isSecret) {
      if (!this.unlockedSubtrees.has(found.record.id)) {
        throw new Error(`Secret folder "${found.record.title}" is locked`);
      }
      return found.record.id;
    }
    return found.storeId;
  }

  /**
   * Re-encrypts modified secret store and bubbles up through any enclosing unlocked secret parent folders.
   */
  private async reencryptStoreChain(storeIds: Iterable<'public' | string>): Promise<void> {
    const queue: string[] = [];
    const seen = new Set<string>();

    for (const id of storeIds) {
      if (id !== 'public' && !seen.has(id)) {
        seen.add(id);
        queue.push(id);
      }
    }

    // Build bottom-up chain so nested secret folders re-encrypt before their outer secret containers
    const chain: string[] = [];
    for (const id of queue) {
      let current: string | null = id;
      while (current && current !== 'public') {
        if (!chain.includes(current)) {
          chain.push(current);
        }
        const located = this.locateFolderRecord(current);
        current = located && located.storeId !== 'public' ? located.storeId : null;
      }
    }

    for (const secretFolderId of chain) {
      const subtree = this.unlockedSubtrees.get(secretFolderId);
      const aesKey = this.unlockedKeys.get(secretFolderId);
      const located = this.locateFolderRecord(secretFolderId);

      if (subtree && aesKey && located) {
        located.record.encryptedPayload = await encryptPrivateContent(subtree, aesKey);
        located.record.updatedAt = Date.now();
      }
    }
  }

  private getSiblingsSorted(
    store: RecordStore,
    parentId: string | null
  ): Array<{ kind: 'folder' | 'bookmark'; id: string; order: number; createdAt: number }> {
    const siblings: Array<{
      kind: 'folder' | 'bookmark';
      id: string;
      order: number;
      createdAt: number;
    }> = [];

    for (const folder of Object.values(store.folders)) {
      if ((folder.parentId ?? null) === parentId) {
        siblings.push({
          kind: 'folder',
          id: folder.id,
          order: folder.order,
          createdAt: folder.createdAt,
        });
      }
    }

    for (const link of Object.values(store.links)) {
      if ((link.parentId ?? null) === parentId) {
        siblings.push({
          kind: 'bookmark',
          id: link.id,
          order: link.order,
          createdAt: link.createdAt,
        });
      }
    }

    siblings.sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      return a.createdAt - b.createdAt;
    });

    return siblings;
  }

  private reindexSiblings(
    store: RecordStore,
    parentId: string | null,
    inserted?: { kind: 'folder' | 'bookmark'; id: string; index?: number }
  ): void {
    const siblings = this.getSiblingsSorted(store, parentId).filter(
      s => !inserted || s.id !== inserted.id
    );

    if (inserted) {
      const targetIndex =
        typeof inserted.index === 'number' && inserted.index >= 0 && inserted.index <= siblings.length
          ? inserted.index
          : siblings.length;
      siblings.splice(targetIndex, 0, {
        kind: inserted.kind,
        id: inserted.id,
        order: targetIndex,
        createdAt: Date.now(),
      });
    }

    siblings.forEach((entry, idx) => {
      if (entry.kind === 'folder' && store.folders[entry.id]) {
        store.folders[entry.id].order = idx;
      } else if (entry.kind === 'bookmark' && store.links[entry.id]) {
        store.links[entry.id].order = idx;
      }
    });
  }

  private buildTreeChildren(store: RecordStore, parentId: string | null): BookmarkNode[] {
    const siblings = this.getSiblingsSorted(store, parentId);
    const nodes: BookmarkNode[] = [];

    for (const entry of siblings) {
      if (entry.kind === 'folder') {
        const folder = store.folders[entry.id];
        if (!folder) continue;

        let children: BookmarkNode[] = [];
        if (folder.isSecret) {
          const unlockedStore = this.unlockedSubtrees.get(folder.id);
          if (unlockedStore) {
            children = this.buildTreeChildren(unlockedStore, folder.id);
          }
        } else {
          children = this.buildTreeChildren(store, folder.id);
        }

        nodes.push({
          id: folder.id,
          type: 'folder',
          title: folder.title,
          parentId: folder.parentId,
          dateAdded: folder.createdAt,
          dateModified: folder.updatedAt,
          isSecret: folder.isSecret,
          kdf: folder.kdf,
          customMeta: folder.customMeta ? { ...folder.customMeta } : undefined,
          children,
        });
      } else {
        const link = store.links[entry.id];
        if (!link) continue;

        nodes.push({
          id: link.id,
          type: 'bookmark',
          title: link.title,
          url: link.url,
          favicon: link.favicon || getFaviconUrl(link.url) || undefined,
          parentId: link.parentId,
          dateAdded: link.createdAt,
          dateModified: link.updatedAt,
          favorite: link.favorite,
          visitCount: link.visitCount,
          tags: [...link.tags],
          note: link.note,
          noteModified: link.noteUpdatedAt,
          customMeta: link.customMeta ? { ...link.customMeta } : undefined,
        });
      }
    }

    return nodes;
  }

  async getBookmarkTree(): Promise<BookmarkNode[]> {
    const db = await this.ensureDatabaseLoaded();
    return this.buildTreeChildren(db, null);
  }

  async getSettings(): Promise<ExtensionSettings> {
    const db = await this.ensureDatabaseLoaded();
    return { ...db.settings };
  }

  async updateSettings(partial: Partial<ExtensionSettings>): Promise<ExtensionSettings> {
    const db = await this.ensureDatabaseLoaded();
    db.settings = {
      ...db.settings,
      ...partial,
    };
    await this.persistDatabase();
    return { ...db.settings };
  }

  async getStorageStats(): Promise<StorageStats> {
    const db = await this.ensureDatabaseLoaded();
    const activeBackend = this.getActiveStorageBackend();
    const provider =
      activeBackend === 'chrome'
        ? this.chromeStorage
        : activeBackend === 'firefox'
        ? this.firefoxStorage
        : this.indexedDBStorage;

    let estimatedBytes = 0;
    try {
      estimatedBytes = (await provider.estimateSizeBytes?.(DATABASE_KEY)) || 0;
    } catch {
      estimatedBytes = 0;
    }
    if (!estimatedBytes) {
      estimatedBytes = new Blob([JSON.stringify(db)]).size;
    }

    const allFolders = Object.values(db.folders);
    return {
      activeBackend,
      backendLabel: this.getBackendLabel(activeBackend),
      offloadedToIndexedDB: this.offloadedToIndexedDB,
      storagePreference: db.settings.storagePreference || 'auto',
      estimatedBytes,
      totalFolders: allFolders.length,
      totalPublicLinks: Object.keys(db.links).length,
      totalSecretFolders: allFolders.filter(f => f.isSecret).length,
      unlockedSecretFolders: this.unlockedKeys.size,
    };
  }

  async createFolder(
    parentId: string | null,
    title: string,
    index?: number,
    secretConfig?: CreateSecretFolderOptions
  ): Promise<BookmarkNode> {
    await this.ensureDatabaseLoaded();
    const resolvedParentId =
      !parentId || parentId === '__root__' || parentId === 'root' ? null : parentId;
    const targetStoreId = this.resolveTargetStoreForParent(resolvedParentId);
    const targetStore = this.getStoreById(targetStoreId);

    const now = Date.now();
    const id = `folder-${now}-${Math.random().toString(36).substring(2, 7)}`;
    const isRoot = resolvedParentId === null;

    const record: FolderRecord = {
      id,
      title: title.trim() || (isRoot ? 'New Root Folder' : 'New Folder'),
      parentId: resolvedParentId,
      order: 0,
      createdAt: now,
      updatedAt: now,
    };

    if (secretConfig?.isSecret) {
      if (!secretConfig.password) {
        throw new Error('Password is required for a private folder');
      }
      const derived = await deriveFolderCryptoMaterial(secretConfig.password);
      const emptyContent: PrivateFolderDecryptedContent = { folders: {}, links: {} };
      record.isSecret = true;
      record.kdf = derived.kdf;
      record.encryptedPayload = await encryptPrivateContent(emptyContent, derived.aesKey);

      if (secretConfig.unlockAfterCreate) {
        this.unlockedKeys.set(id, derived.aesKey);
        this.unlockedSubtrees.set(id, emptyContent);
      }
    }

    targetStore.folders[id] = record;
    this.reindexSiblings(targetStore, resolvedParentId, {
      kind: 'folder',
      id,
      index,
    });

    await this.reencryptStoreChain([targetStoreId]);
    await this.persistDatabase();

    return {
      id: record.id,
      type: 'folder',
      title: record.title,
      parentId: record.parentId,
      dateAdded: record.createdAt,
      dateModified: record.updatedAt,
      isSecret: record.isSecret,
      kdf: record.kdf,
      children: [],
    };
  }

  async createBookmark(
    parentId: string | null,
    title: string,
    url: string,
    favicon?: string,
    options?: CreateLinkInputOptions
  ): Promise<BookmarkNode> {
    const db = await this.ensureDatabaseLoaded();
    const fallbackRootId = Object.values(db.folders).find(f => !f.parentId && !f.isSecret)?.id || null;
    const resolvedParentId = parentId || fallbackRootId;

    const targetStoreId = this.resolveTargetStoreForParent(resolvedParentId);
    const targetStore = this.getStoreById(targetStoreId);

    const cleanUrl = normalizeBookmarkUrl(url) || url.trim();
    const now = Date.now();
    const id = `bm-${now}-${Math.random().toString(36).substring(2, 7)}`;
    const cleanNote = options?.note?.trim() || undefined;

    const record: LinkRecord = {
      id,
      title: title.trim() || cleanUrl,
      url: cleanUrl,
      favicon: favicon || getFaviconUrl(cleanUrl) || undefined,
      parentId: resolvedParentId,
      order: 0,
      tags: sanitizeTags(options?.tags),
      note: cleanNote,
      noteUpdatedAt: cleanNote ? now : undefined,
      favorite: false,
      visitCount: 0,
      createdAt: now,
      updatedAt: now,
      customMeta: options?.customMeta,
    };

    targetStore.links[id] = record;
    this.reindexSiblings(targetStore, resolvedParentId, {
      kind: 'bookmark',
      id,
      index: options?.index,
    });

    await this.reencryptStoreChain([targetStoreId]);
    await this.persistDatabase();

    return {
      id: record.id,
      type: 'bookmark',
      title: record.title,
      url: record.url,
      favicon: record.favicon,
      parentId: record.parentId,
      dateAdded: record.createdAt,
      dateModified: record.updatedAt,
      favorite: record.favorite,
      visitCount: record.visitCount,
      tags: [...record.tags],
      note: record.note,
      noteModified: record.noteUpdatedAt,
      customMeta: record.customMeta ? { ...record.customMeta } : undefined,
    };
  }

  async updateBookmark(id: string, changes: Partial<BookmarkNode>): Promise<BookmarkNode> {
    await this.ensureDatabaseLoaded();
    const now = Date.now();

    const folderMatch = this.locateFolderRecord(id);
    if (folderMatch) {
      const { storeId, record } = folderMatch;
      if (changes.title !== undefined) {
        record.title = changes.title.trim() || record.title;
      }
      if (changes.customMeta !== undefined) {
        record.customMeta = changes.customMeta;
      }
      record.updatedAt = now;

      await this.reencryptStoreChain([storeId]);
      await this.persistDatabase();

      return {
        id: record.id,
        type: 'folder',
        title: record.title,
        parentId: record.parentId,
        dateAdded: record.createdAt,
        dateModified: record.updatedAt,
        isSecret: record.isSecret,
        kdf: record.kdf,
        customMeta: record.customMeta,
      };
    }

    const linkMatch = this.locateLinkRecord(id);
    if (linkMatch) {
      const { storeId, record } = linkMatch;
      if (changes.title !== undefined) {
        record.title = changes.title.trim() || record.title;
      }
      if (changes.url !== undefined) {
        record.url = normalizeBookmarkUrl(changes.url) || changes.url.trim();
        record.favicon = changes.favicon || getFaviconUrl(record.url) || record.favicon;
      }
      if (changes.favicon !== undefined) {
        record.favicon = changes.favicon;
      }
      if (changes.favorite !== undefined) {
        record.favorite = changes.favorite;
      }
      if (changes.visitCount !== undefined) {
        record.visitCount = changes.visitCount;
      }
      if (changes.tags !== undefined) {
        record.tags = sanitizeTags(changes.tags);
      }
      if (changes.note !== undefined) {
        const cleanNote = changes.note.trim();
        record.note = cleanNote || undefined;
        record.noteUpdatedAt = now;
      }
      if (changes.customMeta !== undefined) {
        record.customMeta = changes.customMeta;
      }
      record.updatedAt = now;

      await this.reencryptStoreChain([storeId]);
      await this.persistDatabase();

      return {
        id: record.id,
        type: 'bookmark',
        title: record.title,
        url: record.url,
        favicon: record.favicon,
        parentId: record.parentId,
        dateAdded: record.createdAt,
        dateModified: record.updatedAt,
        favorite: record.favorite,
        visitCount: record.visitCount,
        tags: [...record.tags],
        note: record.note,
        noteModified: record.noteUpdatedAt,
        customMeta: record.customMeta,
      };
    }

    throw new Error(`Item with ID ${id} not found`);
  }

  async bulkUpdateTags(
    linkIds: string[],
    options: { addTags?: string[]; removeTags?: string[] }
  ): Promise<{ updatedCount: number }> {
    await this.ensureDatabaseLoaded();
    const tagsToAdd = sanitizeTags(options.addTags);
    const removeSet = new Set(
      sanitizeTags(options.removeTags).map(t => t.toLowerCase())
    );

    if (linkIds.length === 0 || (tagsToAdd.length === 0 && removeSet.size === 0)) {
      return { updatedCount: 0 };
    }

    const now = Date.now();
    const touchedStores = new Set<'public' | string>();
    let updatedCount = 0;

    for (const id of new Set(linkIds)) {
      const match = this.locateLinkRecord(id);
      if (!match) continue;

      const { storeId, record } = match;
      const currentTags = Array.isArray(record.tags) ? record.tags : [];

      const nextTags: string[] = [];
      const seen = new Set<string>();

      for (const existing of currentTags) {
        const key = existing.toLowerCase();
        if (removeSet.has(key)) continue;
        if (!seen.has(key)) {
          seen.add(key);
          nextTags.push(existing);
        }
      }

      for (const added of tagsToAdd) {
        const key = added.toLowerCase();
        if (removeSet.has(key)) continue;
        if (!seen.has(key)) {
          seen.add(key);
          nextTags.push(added);
        }
      }

      const changed =
        nextTags.length !== currentTags.length ||
        nextTags.some((val, idx) => val !== currentTags[idx]);

      if (changed) {
        record.tags = nextTags;
        record.updatedAt = now;
        touchedStores.add(storeId);
        updatedCount++;
      }
    }

    if (updatedCount > 0) {
      await this.reencryptStoreChain(touchedStores);
      await this.persistDatabase();
    }

    return { updatedCount };
  }

  async deleteBookmark(id: string): Promise<void> {
    const db = await this.ensureDatabaseLoaded();

    const folderMatch = this.locateFolderRecord(id);
    if (folderMatch) {
      const { storeId, store, record } = folderMatch;

      // Prevent deleting the last remaining root folder
      const rootFolders = Object.values(db.folders).filter(f => !f.parentId);
      if (storeId === 'public' && !record.parentId && rootFolders.length <= 1) {
        throw new Error('Cannot delete the last remaining root folder');
      }

      // If deleting a secret folder, wipe its in-memory keys & subtrees
      const purgeSubtree = (folderId: string, activeStore: RecordStore) => {
        if (this.unlockedSubtrees.has(folderId)) {
          const inner = this.unlockedSubtrees.get(folderId)!;
          for (const innerFolder of Object.values(inner.folders)) {
            purgeSubtree(innerFolder.id, inner);
          }
          this.unlockedSubtrees.delete(folderId);
          this.unlockedKeys.delete(folderId);
        }

        const childFolders = Object.values(activeStore.folders).filter(
          f => f.parentId === folderId
        );
        for (const cf of childFolders) {
          purgeSubtree(cf.id, activeStore);
        }

        for (const link of Object.values(activeStore.links)) {
          if (link.parentId === folderId) {
            delete activeStore.links[link.id];
          }
        }
        delete activeStore.folders[folderId];
      };

      const oldParentId = record.parentId ?? null;
      purgeSubtree(id, store);
      this.reindexSiblings(store, oldParentId);

      await this.reencryptStoreChain([storeId]);
      await this.persistDatabase();
      return;
    }

    const linkMatch = this.locateLinkRecord(id);
    if (linkMatch) {
      const { storeId, store, record } = linkMatch;
      const oldParentId = record.parentId ?? null;
      delete store.links[id];
      this.reindexSiblings(store, oldParentId);

      await this.reencryptStoreChain([storeId]);
      await this.persistDatabase();
      return;
    }

    throw new Error(`Item with ID ${id} not found`);
  }

  async moveBookmark(
    id: string,
    destinationParentId: string | null,
    index?: number
  ): Promise<void> {
    await this.ensureDatabaseLoaded();
    const resolvedDestParentId =
      !destinationParentId || destinationParentId === '__root__' || destinationParentId === 'root'
        ? null
        : destinationParentId;
    const destStoreId = this.resolveTargetStoreForParent(resolvedDestParentId);
    const destStore = this.getStoreById(destStoreId);
    const now = Date.now();

    const linkMatch = this.locateLinkRecord(id);
    if (linkMatch) {
      const { storeId: srcStoreId, store: srcStore, record } = linkMatch;
      const oldParentId = record.parentId ?? null;

      delete srcStore.links[id];
      record.parentId = resolvedDestParentId;
      record.updatedAt = now;
      destStore.links[id] = record;

      this.reindexSiblings(srcStore, oldParentId);
      this.reindexSiblings(destStore, resolvedDestParentId, {
        kind: 'bookmark',
        id,
        index,
      });

      await this.reencryptStoreChain([srcStoreId, destStoreId]);
      await this.persistDatabase();
      return;
    }

    const folderMatch = this.locateFolderRecord(id);
    if (folderMatch) {
      const { storeId: srcStoreId, store: srcStore, record } = folderMatch;
      const oldParentId = record.parentId ?? null;

      if (srcStoreId !== destStoreId) {
        // Move folder + its non-secret-boundary descendants between stores
        const foldersToMove: FolderRecord[] = [];
        const linksToMove: LinkRecord[] = [];

        const collectFromSrc = (currentFolderId: string) => {
          const f = srcStore.folders[currentFolderId];
          if (!f) return;
          foldersToMove.push(f);

          // If f is itself a secret folder, its own descendants live inside f.encryptedPayload / unlockedSubtrees[f.id], NOT in srcStore!
          if (f.isSecret) return;

          for (const childF of Object.values(srcStore.folders)) {
            if (childF.parentId === currentFolderId) {
              collectFromSrc(childF.id);
            }
          }
          for (const childL of Object.values(srcStore.links)) {
            if (childL.parentId === currentFolderId) {
              linksToMove.push(childL);
            }
          }
        };

        collectFromSrc(id);

        for (const f of foldersToMove) {
          delete srcStore.folders[f.id];
          destStore.folders[f.id] = f;
        }
        for (const l of linksToMove) {
          delete srcStore.links[l.id];
          destStore.links[l.id] = l;
        }
      }

      record.parentId = resolvedDestParentId;
      record.updatedAt = now;

      this.reindexSiblings(srcStore, oldParentId);
      this.reindexSiblings(destStore, resolvedDestParentId, {
        kind: 'folder',
        id,
        index,
      });

      await this.reencryptStoreChain([srcStoreId, destStoreId]);
      await this.persistDatabase();
      return;
    }

    throw new Error(`Item with ID ${id} not found`);
  }

  async unlockFolder(folderId: string, password: string): Promise<boolean> {
    await this.ensureDatabaseLoaded();
    const located = this.locateFolderRecord(folderId);
    if (!located) return false;

    const folder = located.record;
    if (!folder.isSecret) return true;

    const aesKey = await verifyAndDeriveFolderKey(password, folder.kdf);
    if (!aesKey) return false;

    try {
      const decrypted = await decryptPrivateContent(folder.encryptedPayload, aesKey);
      this.unlockedKeys.set(folderId, aesKey);
      this.unlockedSubtrees.set(folderId, decrypted);
      return true;
    } catch {
      return false;
    }
  }

  lockFolder(folderId: string): string[] {
    const lockedIds: string[] = [];

    const lockRecursive = (id: string) => {
      lockedIds.push(id);
      const subtree = this.unlockedSubtrees.get(id);
      if (subtree) {
        for (const child of Object.values(subtree.folders)) {
          if (child.isSecret && this.unlockedSubtrees.has(child.id)) {
            lockRecursive(child.id);
          }
        }
      }
      this.unlockedSubtrees.delete(id);
      this.unlockedKeys.delete(id);
    };

    lockRecursive(folderId);
    return lockedIds;
  }

  lockAllSecretFolders(): string[] {
    const ids = Array.from(this.unlockedSubtrees.keys());
    this.unlockedSubtrees.clear();
    this.unlockedKeys.clear();
    return ids;
  }

  getUnlockedSecretFolderIds(): string[] {
    return Array.from(this.unlockedSubtrees.keys());
  }

  async searchBookmarks(query: string): Promise<BookmarkNode[]> {
    const tree = await this.getBookmarkTree();
    const q = query.toLowerCase().trim();
    if (!q) return [];

    const results: BookmarkNode[] = [];
    const traverse = (items: BookmarkNode[]) => {
      for (const item of items) {
        const tagMatch = item.tags?.some(t => t.toLowerCase().includes(q));
        if (
          item.title.toLowerCase().includes(q) ||
          (item.url && item.url.toLowerCase().includes(q)) ||
          (item.note && item.note.toLowerCase().includes(q)) ||
          tagMatch
        ) {
          results.push(item);
        }
        // Locked secret folders have children = [], so encrypted bookmarks are never searched
        if (item.children && item.children.length > 0) {
          traverse(item.children);
        }
      }
    };

    traverse(tree);
    return results;
  }

  async exportBackupJson(): Promise<string> {
    const db = await this.ensureDatabaseLoaded();
    const envelope: BookmarkBackupEnvelope = {
      format: 'independent-bookmark-vault',
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      database: cloneRecord(db),
    };
    return JSON.stringify(envelope, null, 2);
  }

  async importBackupJson(
    rawJson: string,
    mode: 'replace' | 'merge' = 'replace'
  ): Promise<{ foldersImported: number; linksImported: number }> {
    const currentDb = await this.ensureDatabaseLoaded();
    let parsed: any;
    try {
      parsed = JSON.parse(rawJson);
    } catch {
      throw new Error('Invalid JSON backup file');
    }

    const rawDb =
      parsed?.format === 'independent-bookmark-vault' && parsed?.database
        ? parsed.database
        : isValidDatabase(parsed)
        ? parsed
        : null;

    if (!rawDb) {
      throw new Error('Unsupported backup format: missing folders/links database structure');
    }

    const normalizedIncoming = this.normalizeDatabaseStructure(rawDb);
    const incomingFolderCount = Object.keys(normalizedIncoming.folders).length;
    const incomingLinkCount = Object.keys(normalizedIncoming.links).length;

    if (incomingFolderCount === 0 && incomingLinkCount === 0) {
      throw new Error('Backup contains no folders or links');
    }

    if (mode === 'replace') {
      // Lock all in-memory private folders because new DB may have different encrypted payloads
      this.lockAllSecretFolders();
      normalizedIncoming.settings = {
        ...currentDb.settings,
        ...normalizedIncoming.settings,
      };
      this.db = normalizedIncoming;
      await this.persistDatabase();
      return {
        foldersImported: incomingFolderCount,
        linksImported: incomingLinkCount,
      };
    }

    // Merge mode: remap IDs when collisions occur so existing folders & links stay intact
    const idMap = new Map<string, string>();
    for (const oldId of Object.keys(normalizedIncoming.folders)) {
      if (currentDb.folders[oldId]) {
        idMap.set(oldId, `${oldId}-imp-${Math.random().toString(36).substring(2, 6)}`);
      } else {
        idMap.set(oldId, oldId);
      }
    }

    for (const [oldId, folder] of Object.entries(normalizedIncoming.folders)) {
      const newId = idMap.get(oldId)!;
      const mappedParentId = folder.parentId ? idMap.get(folder.parentId) ?? null : null;
      currentDb.folders[newId] = {
        ...cloneRecord(folder),
        id: newId,
        parentId: mappedParentId,
      };
    }

    const fallbackMergeRoot =
      Object.values(currentDb.folders).find(f => !f.parentId && !f.isSecret)?.id || null;

    for (const [oldId, link] of Object.entries(normalizedIncoming.links)) {
      const newId = currentDb.links[oldId]
        ? `${oldId}-imp-${Math.random().toString(36).substring(2, 6)}`
        : oldId;
      const candidateParentId = link.parentId ? idMap.get(link.parentId) ?? link.parentId : null;
      const mappedParentId =
        candidateParentId && currentDb.folders[candidateParentId]
          ? candidateParentId
          : fallbackMergeRoot;
      currentDb.links[newId] = {
        ...cloneRecord(link),
        id: newId,
        parentId: mappedParentId,
      };
    }

    await this.persistDatabase();
    return {
      foldersImported: incomingFolderCount,
      linksImported: incomingLinkCount,
    };
  }

  async getExistingAccessibleNormalizedUrls(): Promise<Set<string>> {
    const db = await this.ensureDatabaseLoaded();
    const urls = new Set<string>();

    for (const link of Object.values(db.links)) {
      const normalized = normalizeBookmarkUrl(link.url);
      if (normalized) urls.add(normalized.toLowerCase());
    }

    for (const subtree of this.unlockedSubtrees.values()) {
      for (const link of Object.values(subtree.links)) {
        const normalized = normalizeBookmarkUrl(link.url);
        if (normalized) urls.add(normalized.toLowerCase());
      }
    }

    return urls;
  }

  async importExternalBookmarks(
    preview: ImportPreviewSummary,
    destination: ImportDestinationConfig,
    onProgress?: (progress: ImportProgressState) => void
  ): Promise<ImportExecutionResult> {
    const db = await this.ensureDatabaseLoaded();
    const now = Date.now();
    const yieldToUi = () => new Promise<void>(resolve => setTimeout(resolve, 0));

    const totalFolders =
      preview.plannedFolders.length + (destination.mode === 'new' ? 1 : 0);
    const totalBookmarks = preview.plannedBookmarks.length;
    const totalUnits = Math.max(1, totalFolders + totalBookmarks);

    let foldersImported = 0;
    let bookmarksImported = 0;
    const duplicatesSkipped = preview.duplicatesSkippedCount;
    const failedEntries: ImportFailedEntry[] = [];

    const emitProgress = (
      phase: ImportProgressState['phase'],
      currentLabel?: string,
      explicitPercent?: number
    ) => {
      if (!onProgress) return;
      const done = foldersImported + bookmarksImported;
      const computed =
        explicitPercent !== undefined
          ? explicitPercent
          : Math.min(92, Math.round((done / totalUnits) * 90));
      onProgress({
        phase,
        percent: computed,
        foldersImported,
        totalFolders,
        bookmarksImported,
        totalBookmarks,
        duplicatesSkipped,
        failedEntries: failedEntries.length,
        currentLabel,
      });
    };

    emitProgress('preparing', 'Preparing independent vault destination...', 2);
    await yieldToUi();

    let destinationFolderId: string | null = null;
    let targetStoreId: 'public' | string = 'public';
    let destinationIsSecret = false;
    let destinationPathLabel = preview.destinationPathLabel;

    if (destination.mode === 'root') {
      destinationFolderId = null;
      targetStoreId = 'public';
      destinationIsSecret = false;
    } else if (destination.mode === 'existing') {
      if (!destination.existingFolderId) {
        destinationFolderId = null;
        targetStoreId = 'public';
      } else {
        const located = this.locateFolderRecord(destination.existingFolderId);
        if (!located) {
          throw new Error('Selected destination folder no longer exists or is inside a locked private folder.');
        }
        if (located.record.isSecret && !this.unlockedKeys.has(located.record.id)) {
          throw new Error(`Private folder "${located.record.title}" must be unlocked before importing.`);
        }
        destinationFolderId = located.record.id;
        targetStoreId = located.record.isSecret ? located.record.id : located.storeId;
        destinationIsSecret = Boolean(located.record.isSecret || targetStoreId !== 'public');
      }
    } else if (destination.mode === 'new') {
      const parentId =
        !destination.newFolderParentId ||
        destination.newFolderParentId === '__root__' ||
        destination.newFolderParentId === 'root'
          ? null
          : destination.newFolderParentId;

      if (destination.newFolderIsSecret && !destination.newFolderPassword.trim()) {
        throw new Error('Password is required to create a private destination folder.');
      }

      const parentStoreId = this.resolveTargetStoreForParent(parentId);
      const parentStore = this.getStoreById(parentStoreId);
      const newFolderId = `folder-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const folderTitle = destination.newFolderTitle.trim() || 'Imported Bookmarks';

      const newFolderRecord: FolderRecord = {
        id: newFolderId,
        title: folderTitle,
        parentId,
        order: 0,
        createdAt: now,
        updatedAt: now,
        customMeta: { importedFrom: preview.source },
      };

      if (destination.newFolderIsSecret) {
        const derived = await deriveFolderCryptoMaterial(destination.newFolderPassword);
        const emptyContent: PrivateFolderDecryptedContent = { folders: {}, links: {} };
        newFolderRecord.isSecret = true;
        newFolderRecord.kdf = derived.kdf;
        newFolderRecord.encryptedPayload = await encryptPrivateContent(emptyContent, derived.aesKey);
        this.unlockedKeys.set(newFolderId, derived.aesKey);
        this.unlockedSubtrees.set(newFolderId, emptyContent);
        targetStoreId = newFolderId;
        destinationIsSecret = true;
      } else {
        targetStoreId = parentStoreId;
        destinationIsSecret = parentStoreId !== 'public';
      }

      parentStore.folders[newFolderId] = newFolderRecord;
      this.reindexSiblings(parentStore, parentId, {
        kind: 'folder',
        id: newFolderId,
      });

      destinationFolderId = newFolderId;
      destinationPathLabel = folderTitle;
      foldersImported++;
      emitProgress('folders', folderTitle);
      await yieldToUi();
    }

    const targetStore = this.getStoreById(targetStoreId);

    // Ensure root-level bookmarks always have a valid folder if importing at top level with no folder wrapper
    const ensureFallbackRootFolderId = (): string | null => {
      if (destinationFolderId) return destinationFolderId;
      const firstRoot = Object.values(db.folders).find(f => !f.parentId && !f.isSecret);
      if (firstRoot) return firstRoot.id;
      return null;
    };

    // Map transient preview folder IDs -> brand-new internal vault FolderRecord IDs
    const tempToInternalFolderId = new Map<string, string>();
    const touchedParentIds = new Set<string | null>([destinationFolderId]);

    for (let i = 0; i < preview.plannedFolders.length; i++) {
      const planned = preview.plannedFolders[i];
      try {
        const resolvedParentId = planned.parentTempId
          ? tempToInternalFolderId.get(planned.parentTempId) ?? destinationFolderId
          : destinationFolderId;

        const internalFolderId = `folder-${Date.now()}-${Math.random()
          .toString(36)
          .substring(2, 7)}-${i}`;

        const folderRecord: FolderRecord = {
          id: internalFolderId,
          title: planned.title.trim() || 'Imported Folder',
          parentId: resolvedParentId,
          order: 0,
          createdAt: planned.createdAt || now,
          updatedAt: planned.updatedAt || now,
          customMeta: {
            importedFrom: preview.source,
            importedAt: now,
          },
        };

        targetStore.folders[internalFolderId] = folderRecord;
        tempToInternalFolderId.set(planned.tempId, internalFolderId);
        touchedParentIds.add(resolvedParentId);
        touchedParentIds.add(internalFolderId);
        foldersImported++;

        if (i % 15 === 0 || i === preview.plannedFolders.length - 1) {
          emitProgress('folders', folderRecord.title);
          await yieldToUi();
        }
      } catch (err: any) {
        failedEntries.push({
          title: planned.title,
          reason: err?.message || 'Failed to create folder',
        });
      }
    }

    // Create normalized LinkRecords with fresh internal IDs (zero native bookmark ID retention)
    for (let i = 0; i < preview.plannedBookmarks.length; i++) {
      const planned = preview.plannedBookmarks[i];
      try {
        const cleanUrl = normalizeBookmarkUrl(planned.url);
        if (!cleanUrl) {
          failedEntries.push({
            title: planned.title,
            url: planned.url,
            reason: 'Unsupported or invalid URL',
          });
          continue;
        }

        const mappedParentId = planned.parentTempId
          ? tempToInternalFolderId.get(planned.parentTempId) ?? ensureFallbackRootFolderId()
          : ensureFallbackRootFolderId();

        const internalBookmarkId = `bm-${Date.now()}-${Math.random()
          .toString(36)
          .substring(2, 7)}-${i}`;

        const cleanNote = planned.note?.trim() || undefined;

        const linkRecord: LinkRecord = {
          id: internalBookmarkId,
          title: planned.title.trim() || cleanUrl,
          url: cleanUrl,
          favicon: planned.favicon || getFaviconUrl(cleanUrl) || undefined,
          parentId: mappedParentId,
          order: 0,
          tags: sanitizeTags(planned.tags),
          note: cleanNote,
          noteUpdatedAt: cleanNote ? now : undefined,
          favorite: false,
          visitCount: 0,
          createdAt: planned.createdAt || now,
          updatedAt: planned.updatedAt || now,
          customMeta: {
            importedFrom: preview.source,
            importedAt: now,
          },
        };

        targetStore.links[internalBookmarkId] = linkRecord;
        touchedParentIds.add(mappedParentId);
        bookmarksImported++;

        if (i % 25 === 0 || i === preview.plannedBookmarks.length - 1) {
          emitProgress('bookmarks', linkRecord.title);
          await yieldToUi();
        }
      } catch (err: any) {
        failedEntries.push({
          title: planned.title,
          url: planned.url,
          reason: err?.message || 'Failed to save bookmark',
        });
      }
    }

    // Reindex all affected sibling orders deterministically
    for (const pid of touchedParentIds) {
      this.reindexSiblings(targetStore, pid);
    }

    // Encrypt secret destination BEFORE writing anything to persistent storage
    if (destinationIsSecret || targetStoreId !== 'public') {
      emitProgress('encrypting', 'Encrypting imported items with AES-256-GCM...', 95);
      await yieldToUi();
      const chainsToReencrypt: Array<'public' | string> = [targetStoreId];
      if (destinationFolderId && destinationFolderId !== targetStoreId) {
        chainsToReencrypt.push(destinationFolderId);
      }
      await this.reencryptStoreChain(chainsToReencrypt);
    }

    emitProgress('saving', 'Writing to independent extension storage...', 98);
    await yieldToUi();
    await this.persistDatabase();

    onProgress?.({
      phase: 'completed',
      percent: 100,
      foldersImported,
      totalFolders,
      bookmarksImported,
      totalBookmarks,
      duplicatesSkipped,
      failedEntries: failedEntries.length,
      currentLabel: 'Import complete',
    });

    return {
      destinationFolderId,
      destinationPathLabel,
      destinationIsSecret,
      foldersImported,
      bookmarksImported,
      duplicatesSkipped,
      failedEntries,
    };
  }

  async resetToDefaultData(): Promise<BookmarkNode[]> {
    const currentTheme = this.db?.settings?.theme || 'dark';
    const currentPref: StorageEngineMode = this.db?.settings?.storagePreference || 'auto';
    this.lockAllSecretFolders();
    const fresh = createInitialDatabase(currentTheme);
    fresh.settings.storagePreference = currentPref;
    this.db = fresh;
    await this.persistDatabase();
    return this.getBookmarkTree();
  }
}

export const bookmarkService = new IndependentBookmarkService();
