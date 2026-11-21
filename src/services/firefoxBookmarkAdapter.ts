import { BookmarkNode } from '../types/bookmark';
import { BookmarkProvider, CreateFolderSecretOptions } from './bookmarkProvider';
import { MockBookmarkAdapter } from './mockBookmarkAdapter';
import { bookmarkMetadataService } from './bookmarkMetadataService';
import { getFaviconUrl } from '../utils/treeUtils';

declare global {
  interface Window {
    browser?: {
      bookmarks?: {
        getTree(): Promise<any[]>;
        create(bookmark: { parentId?: string; title: string; url?: string; type?: string; index?: number }): Promise<any>;
        update(id: string, changes: { title?: string; url?: string }): Promise<any>;
        remove(id: string): Promise<void>;
        removeTree(id: string): Promise<void>;
        move(id: string, destination: { parentId?: string; index?: number }): Promise<any>;
        search(query: string | object): Promise<any[]>;
      };
      tabs?: {
        query(queryInfo: { active?: boolean; currentWindow?: boolean }): Promise<any[]>;
        create(createProperties: { url: string; windowId?: number; active?: boolean }): Promise<any>;
      };
      windows?: {
        getCurrent(): Promise<any>;
        create(createData: { url?: string | string[]; incognito?: boolean; focused?: boolean }): Promise<any>;
      };
      runtime?: {
        getURL(path: string): string;
      };
      extension?: {
        inIncognitoContext?: boolean;
      };
      storage?: {
        local?: {
          get(keys: string | string[]): Promise<any>;
          set(items: Record<string, any>): Promise<void>;
        };
      };
    };
  }
}

/**
 * Firefox WebExtensions Bookmark API Adapter
 * Connects to browser.bookmarks in Mozilla Firefox extensions.
 * Falls back to mock adapter in preview environments.
 */
export class FirefoxBookmarkAdapter implements BookmarkProvider {
  name = 'Mozilla Firefox WebExtension Adapter (browser.bookmarks)';
  private fallbackAdapter = new MockBookmarkAdapter();

  isAvailable(): boolean {
    return typeof window !== 'undefined' && !!window.browser?.bookmarks;
  }

  private transformFirefoxNode(node: any, metadataMap?: Record<string, any>): BookmarkNode {
    const isFolder = node.type === 'folder' || (!node.url && node.children);
    const meta = metadataMap ? metadataMap[node.id] : undefined;

    return {
      id: node.id,
      type: isFolder ? 'folder' : 'bookmark',
      title: node.title || (isFolder ? 'Folder' : 'Bookmark'),
      url: node.url,
      parentId: node.parentId || null,
      dateAdded: node.dateAdded || Date.now(),
      children: node.children ? node.children.map((c: any) => this.transformFirefoxNode(c, metadataMap)) : undefined,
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
      window.browser!.bookmarks!.getTree(),
      bookmarkMetadataService.loadAll(),
    ]);
    const transformed = tree.map((n: any) => this.transformFirefoxNode(n, metadataMap));
    // Firefox returns an invisible root container ('root________') that cannot directly hold bookmarks.
    if (transformed.length === 1 && transformed[0].id === 'root________' && transformed[0].children) {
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
    const created = await window.browser!.bookmarks!.create({
      parentId: parentId || undefined,
      title,
      type: 'folder',
      index,
    });

    if (secretOptions?.isSecret && secretOptions.passwordHash && secretOptions.passwordSalt) {
      await bookmarkMetadataService.setMetadata(created.id, {
        isSecret: true,
        passwordHash: secretOptions.passwordHash,
        passwordSalt: secretOptions.passwordSalt,
      });
    }

    const transformed = this.transformFirefoxNode(created);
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
    const created = await window.browser!.bookmarks!.create({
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

    const transformed = this.transformFirefoxNode(created);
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

    let updatedNode: any = null;
    if (changes.title !== undefined || changes.url !== undefined) {
      updatedNode = await window.browser!.bookmarks!.update(id, {
        title: changes.title,
        url: changes.url,
      });
    }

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
      ? this.transformFirefoxNode(updatedNode)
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
    try {
      await window.browser!.bookmarks!.removeTree(id);
    } catch {
      await window.browser!.bookmarks!.remove(id);
    }
  }

  async move(id: string, destinationParentId: string | null, index?: number): Promise<void> {
    if (!this.isAvailable()) {
      return this.fallbackAdapter.move(id, destinationParentId, index);
    }
    await window.browser!.bookmarks!.move(id, {
      parentId: destinationParentId || undefined,
      index,
    });
  }

  async search(query: string): Promise<BookmarkNode[]> {
    if (!this.isAvailable()) {
      return this.fallbackAdapter.search(query);
    }
    const results = await window.browser!.bookmarks!.search(query);
    return results.map((n: any) => this.transformFirefoxNode(n));
  }
}
