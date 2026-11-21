import { BookmarkNode, BrowserTarget } from '../types/bookmark';
import { BookmarkProvider, CreateFolderSecretOptions } from './bookmarkProvider';
import { MockBookmarkAdapter } from './mockBookmarkAdapter';
import { ChromeBookmarkAdapter } from './chromeBookmarkAdapter';
import { FirefoxBookmarkAdapter } from './firefoxBookmarkAdapter';

class BookmarkService {
  private activeTarget: BrowserTarget = 'mock';
  private mockAdapter: MockBookmarkAdapter;
  private chromeAdapter: ChromeBookmarkAdapter;
  private firefoxAdapter: FirefoxBookmarkAdapter;

  constructor() {
    this.mockAdapter = new MockBookmarkAdapter();
    this.chromeAdapter = new ChromeBookmarkAdapter();
    this.firefoxAdapter = new FirefoxBookmarkAdapter();

    // Auto-detect extension context if running in browser extension
    if (this.chromeAdapter.isAvailable()) {
      this.activeTarget = 'chrome';
    } else if (this.firefoxAdapter.isAvailable()) {
      this.activeTarget = 'firefox';
    } else {
      this.activeTarget = 'mock';
    }
  }

  getActiveTarget(): BrowserTarget {
    return this.activeTarget;
  }

  setActiveTarget(target: BrowserTarget) {
    this.activeTarget = target;
  }

  getProvider(): BookmarkProvider {
    switch (this.activeTarget) {
      case 'chrome':
        return this.chromeAdapter;
      case 'firefox':
        return this.firefoxAdapter;
      default:
        return this.mockAdapter;
    }
  }

  resetMockData(): BookmarkNode[] {
    return this.mockAdapter.resetToDefault();
  }

  async getBookmarkTree(): Promise<BookmarkNode[]> {
    return this.getProvider().getTree();
  }

  async createFolder(
    parentId: string | null,
    title: string,
    index?: number,
    secretOptions?: CreateFolderSecretOptions
  ): Promise<BookmarkNode> {
    return this.getProvider().createFolder(parentId, title, index, secretOptions);
  }

  async createBookmark(
    parentId: string | null,
    title: string,
    url: string,
    favicon?: string,
    index?: number,
    note?: string
  ): Promise<BookmarkNode> {
    return this.getProvider().createBookmark(parentId, title, url, favicon, index, note);
  }

  async updateBookmark(id: string, changes: Partial<BookmarkNode>): Promise<BookmarkNode> {
    return this.getProvider().update(id, changes);
  }

  async deleteBookmark(id: string): Promise<void> {
    return this.getProvider().remove(id);
  }

  async moveBookmark(id: string, destinationParentId: string | null, index?: number): Promise<void> {
    return this.getProvider().move(id, destinationParentId, index);
  }

  async searchBookmarks(query: string): Promise<BookmarkNode[]> {
    return this.getProvider().search(query);
  }
}

export const bookmarkService = new BookmarkService();
