import { BookmarkNode } from '../types/bookmark';
import { BookmarkProvider, CreateFolderSecretOptions } from './bookmarkProvider';
import { MockBookmarkAdapter } from './mockBookmarkAdapter';
import { bookmarkMetadataService } from './bookmarkMetadataService';
import { getFaviconUrl } from '../utils/treeUtils';

declare global {
  interface Window {
    chrome?: {
      bookmarks?: {
        getTree(callback?: (results: any[]) => void): Promise<any[]>;
        create(bookmark: { parentId?: string; title: string; url?: string; index?: number }): Promise<any>;
        update(id: string, changes: { title?: string; url?: string }): Promise<any>;
        remove(id: string): Promise<void>;
        removeTree(id: string): Promise<void>;
        move(id: string, destination: { parentId?: string; index?: number }): Promise<any>;
        search(query: string | object): Promise<any[]>;
      };
      tabs?: {
        query(queryInfo: { active?: boolean; currentWindow?: boolean }, callback?: (tabs: any[]) => void): Promise<any[]>;
        create(createProperties: { url: string; windowId?: number; active?: boolean }, callback?: (tab: any) => void): Promise<any>;
      };
      windows?: {
        getCurrent(callback?: (win: any) => void): Promise<any>;
        create(createData: { url?: string | string[]; incognito?: boolean; focused?: boolean }, callback?: (win: any) => void): Promise<any>;
      };
      runtime?: {
        getURL(path: string): string;
        lastError?: { message?: string };
      };
      extension?: {
        inIncognitoContext?: boolean;
      };
      storage?: {
        local?: {
          get(keys: string | string[], callback: (result: any) => void): void;
          set(items: Record<string, any>, callback?: () => void): void;
        };
      };
    };
  }
}

/**
 * Chrome Bookmark API Adapter
 * Connects to chrome.bookmarks in a Google Chrome extension background or popup context.
 * Falls back to mock storage in browser dev preview.
 */
export class ChromeBookmarkAdapter implements BookmarkProvider {
  name = 'Google Chrome Extension Adapter (chrome.bookmarks)';
  private fallbackAdapter = new MockBookmarkAdapter();

  isAvailable(): boolean {
    return typeof window !== 'undefined' && !!window.chrome?.bookmarks;
  }

  private transformChromeNode(node: any, metadataMap?: Record<string, any>): BookmarkNode {
    const isFolder = !node.url;
    const meta = metadataMap ? metadataMap[node.id] : undefined;

    return {
      id: node.id,
      type: isFolder ? 'folder' : 'bookmark',
      title: node.title || (isFolder ? 'Folder' : 'Bookmark'),
      url: node.url,
      parentId: node.parentId || null,
      dateAdded: node.dateAdded || Date.now(),
      children: node.children ? node.children.map((c: any) => this.transformChromeNode(c, metadataMap)) : undefined,
      favicon: node.url ? getFaviconUrl(node.url) || undefined : undefined,
      note: meta?.note,
      noteModified: meta?.noteModified,
      favorite: meta?.favorite || false,
      visitCount: meta?.visitCount || 0,
      isSecret: meta?.isSecret || false,
      passwordHash: meta?.passwordHash,
      passwordSalt: meta?.passwordSalt,
    };
  }

  async getTree(): Promise<BookmarkNode[]> {
    if (!this.isAvailable()) {
      return this.fallbackAdapter.getTree();
    }
    const [tree, metadataMap] = await Promise.all([
      window.chrome!.bookmarks!.getTree(),
      bookmarkMetadataService.loadAll(),
    ]);
    const transformed = tree.map((n: any) => this.transformChromeNode(n, metadataMap));
    // Chrome returns an invisible root container node ('0') that cannot directly hold bookmarks.
    // Unwrap its children ('Bookmarks bar', 'Other bookmarks', etc.) as top-level root folders.
    if (transformed.length === 1 && transformed[0].id === '0' && transformed[0].children) {
      return transformed[0].children.map(child => ({
        ...child,
        parentId: null,
      }));
    }
    return transformed;
  }

  async createFolder(
    parentId: string | null,
    title: string,
    index?: number,
    secretOptions?: CreateFolderSecretOptions
  ): Promise<BookmarkNode> {
    if (!this.isAvailable()) {
      return this.fallbackAdapter.createFolder(parentId, title, index, secretOptions);
    }
    const created = await window.chrome!.bookmarks!.create({
      parentId: parentId || undefined,
      title,
      index,
    });

    if (secretOptions?.isSecret && secretOptions.passwordHash && secretOptions.passwordSalt) {
      await bookmarkMetadataService.setMetadata(created.id, {
        isSecret: true,
        passwordHash: secretOptions.passwordHash,
        passwordSalt: secretOptions.passwordSalt,
      });
    }

    const transformed = this.transformChromeNode(created);
    if (secretOptions?.isSecret) {
      transformed.isSecret = true;
      transformed.passwordHash = secretOptions.passwordHash;
      transformed.passwordSalt = secretOptions.passwordSalt;
    }
    return transformed;
  }

  async createBookmark(
    parentId: string | null,
    title: string,
    url: string,
    favicon?: string,
    index?: number,
    note?: string
  ): Promise<BookmarkNode> {
    if (!this.isAvailable()) {
      return this.fallbackAdapter.createBookmark(parentId, title, url, favicon, index, note);
    }
    const created = await window.chrome!.bookmarks!.create({
      parentId: parentId || undefined,
      title,
      url,
      index,
    });

    if (note) {
      await bookmarkMetadataService.setMetadata(created.id, {
        note: note.trim(),
        noteModified: Date.now(),
      });
    }

    const transformed = this.transformChromeNode(created);
    if (favicon) transformed.favicon = favicon;
    if (note) {
      transformed.note = note.trim();
      transformed.noteModified = Date.now();
    }
    return transformed;
  }

  async update(id: string, changes: Partial<BookmarkNode>): Promise<BookmarkNode> {
    if (!this.isAvailable()) {
      return this.fallbackAdapter.update(id, changes);
    }

    // Update Chrome native properties if title or url changed
    let updatedNode: any = null;
    if (changes.title !== undefined || changes.url !== undefined) {
      updatedNode = await window.chrome!.bookmarks!.update(id, {
        title: changes.title,
        url: changes.url,
      });
    }

    // Persist custom metadata (note, favorite, visitCount)
    if (changes.note !== undefined || changes.favorite !== undefined || changes.visitCount !== undefined) {
      const metaUpdates: any = {};
      if (changes.note !== undefined) {
        metaUpdates.note = changes.note;
        metaUpdates.noteModified = Date.now();
      }
      if (changes.favorite !== undefined) metaUpdates.favorite = changes.favorite;
      if (changes.visitCount !== undefined) metaUpdates.visitCount = changes.visitCount;

      await bookmarkMetadataService.setMetadata(id, metaUpdates);
    }

    const meta = await bookmarkMetadataService.getMetadata(id);
    const transformed = updatedNode
      ? this.transformChromeNode(updatedNode)
      : { id, type: 'bookmark' as const, title: changes.title || '' };

    return {
      ...transformed,
      ...changes,
      note: meta?.note,
      noteModified: meta?.noteModified,
      favorite: meta?.favorite ?? changes.favorite,
    };
  }

  async remove(id: string): Promise<void> {
    if (!this.isAvailable()) {
      return this.fallbackAdapter.remove(id);
    }
    await bookmarkMetadataService.deleteMetadata(id);
    // Check if folder to use removeTree
    try {
      await window.chrome!.bookmarks!.removeTree(id);
    } catch {
      await window.chrome!.bookmarks!.remove(id);
    }
  }

  async move(id: string, destinationParentId: string | null, index?: number): Promise<void> {
    if (!this.isAvailable()) {
      return this.fallbackAdapter.move(id, destinationParentId, index);
    }
    await window.chrome!.bookmarks!.move(id, {
      parentId: destinationParentId || undefined,
      index,
    });
  }

  async search(query: string): Promise<BookmarkNode[]> {
    if (!this.isAvailable()) {
      return this.fallbackAdapter.search(query);
    }
    const results = await window.chrome!.bookmarks!.search(query);
    return results.map((n: any) => this.transformChromeNode(n));
  }
}
