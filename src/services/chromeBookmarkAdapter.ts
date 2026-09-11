import { BookmarkNode } from '../types/bookmark';
import { BookmarkProvider } from './bookmarkProvider';
import { MockBookmarkAdapter } from './mockBookmarkAdapter';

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

  private transformChromeNode(node: any): BookmarkNode {
    const isFolder = !node.url;
    return {
      id: node.id,
      type: isFolder ? 'folder' : 'bookmark',
      title: node.title || (isFolder ? 'Folder' : 'Bookmark'),
      url: node.url,
      parentId: node.parentId || null,
      dateAdded: node.dateAdded || Date.now(),
      children: node.children ? node.children.map((c: any) => this.transformChromeNode(c)) : undefined,
      favicon: node.url ? `https://www.google.com/s2/favicons?domain=${new URL(node.url).hostname}&sz=32` : undefined,
    };
  }

  async getTree(): Promise<BookmarkNode[]> {
    if (!this.isAvailable()) {
      return this.fallbackAdapter.getTree();
    }
    const tree = await window.chrome!.bookmarks!.getTree();
    return tree.map((n: any) => this.transformChromeNode(n));
  }

  async createFolder(parentId: string | null, title: string, index?: number): Promise<BookmarkNode> {
    if (!this.isAvailable()) {
      return this.fallbackAdapter.createFolder(parentId, title, index);
    }
    const created = await window.chrome!.bookmarks!.create({
      parentId: parentId || undefined,
      title,
      index,
    });
    return this.transformChromeNode(created);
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
    const created = await window.chrome!.bookmarks!.create({
      parentId: parentId || undefined,
      title,
      url,
      index,
    });
    const transformed = this.transformChromeNode(created);
    if (favicon) transformed.favicon = favicon;
    return transformed;
  }

  async update(id: string, changes: Partial<BookmarkNode>): Promise<BookmarkNode> {
    if (!this.isAvailable()) {
      return this.fallbackAdapter.update(id, changes);
    }
    const updated = await window.chrome!.bookmarks!.update(id, {
      title: changes.title,
      url: changes.url,
    });
    return this.transformChromeNode(updated);
  }

  async remove(id: string): Promise<void> {
    if (!this.isAvailable()) {
      return this.fallbackAdapter.remove(id);
    }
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
