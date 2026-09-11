import { BookmarkNode } from '../types/bookmark';
import { BookmarkProvider } from './bookmarkProvider';
import { MockBookmarkAdapter } from './mockBookmarkAdapter';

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

  private transformFirefoxNode(node: any): BookmarkNode {
    const isFolder = node.type === 'folder' || (!node.url && node.children);
    return {
      id: node.id,
      type: isFolder ? 'folder' : 'bookmark',
      title: node.title || (isFolder ? 'Folder' : 'Bookmark'),
      url: node.url,
      parentId: node.parentId || null,
      dateAdded: node.dateAdded || Date.now(),
      children: node.children ? node.children.map((c: any) => this.transformFirefoxNode(c)) : undefined,
      favicon: node.url ? `https://www.google.com/s2/favicons?domain=${new URL(node.url).hostname}&sz=32` : undefined,
    };
  }

  async getTree(): Promise<BookmarkNode[]> {
    if (!this.isAvailable()) {
      return this.fallbackAdapter.getTree();
    }
    const tree = await window.browser!.bookmarks!.getTree();
    return tree.map((n: any) => this.transformFirefoxNode(n));
  }

  async createFolder(parentId: string | null, title: string, index?: number): Promise<BookmarkNode> {
    if (!this.isAvailable()) {
      return this.fallbackAdapter.createFolder(parentId, title, index);
    }
    const created = await window.browser!.bookmarks!.create({
      parentId: parentId || undefined,
      title,
      type: 'folder',
      index,
    });
    return this.transformFirefoxNode(created);
  }

  async createBookmark(
    parentId: string | null,
    title: string,
    url: string,
    favicon?: string,
    index?: number
  ): Promise<BookmarkNode> {
    if (!this.isAvailable()) {
      return this.fallbackAdapter.createBookmark(parentId, title, url, favicon, index);
    }
    const created = await window.browser!.bookmarks!.create({
      parentId: parentId || undefined,
      title,
      url,
      index,
    });
    const transformed = this.transformFirefoxNode(created);
    if (favicon) transformed.favicon = favicon;
    return transformed;
  }

  async update(id: string, changes: Partial<BookmarkNode>): Promise<BookmarkNode> {
    if (!this.isAvailable()) {
      return this.fallbackAdapter.update(id, changes);
    }
    const updated = await window.browser!.bookmarks!.update(id, {
      title: changes.title,
      url: changes.url,
    });
    return this.transformFirefoxNode(updated);
  }

  async remove(id: string): Promise<void> {
    if (!this.isAvailable()) {
      return this.fallbackAdapter.remove(id);
    }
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
