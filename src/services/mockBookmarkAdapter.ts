import { BookmarkNode } from '../types/bookmark';
import { BookmarkProvider, CreateFolderSecretOptions } from './bookmarkProvider';
import { findNodeById, findParentNode } from '../utils/treeUtils';

const STORAGE_KEY = 'cross_browser_bookmarks_v1';

export const INITIAL_BOOKMARK_DATA: BookmarkNode[] = [
  {
    id: 'root-bookmarks',
    type: 'folder',
    title: 'Bookmarks',
    parentId: null,
    dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 30,
    children: [
      {
        id: 'folder-dev',
        type: 'folder',
        title: 'Development',
        parentId: 'root-bookmarks',
        dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 25,
        children: [
          {
            id: 'folder-react',
            type: 'folder',
            title: 'React',
            parentId: 'folder-dev',
            dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 20,
            children: [
              {
                id: 'bm-react-docs',
                type: 'bookmark',
                title: 'React Documentation',
                url: 'https://react.dev/',
                favicon: 'https://react.dev/favicon.ico',
                parentId: 'folder-react',
                dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 18,
                favorite: true,
                visitCount: 42,
                note: 'Official docs for React 19, hooks, Suspense and Server Components.',
                noteModified: Date.now() - 1000 * 60 * 60 * 24 * 18,
              },
              {
                id: 'bm-react-tut',
                type: 'bookmark',
                title: 'React Tutorials & Guides',
                url: 'https://react.dev/learn',
                favicon: 'https://react.dev/favicon.ico',
                parentId: 'folder-react',
                dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 15,
                favorite: false,
                visitCount: 19,
                note: 'Interactive tutorials for state management, effects, and custom hooks.',
                noteModified: Date.now() - 1000 * 60 * 60 * 24 * 15,
              },
            ],
          },
          {
            id: 'folder-js',
            type: 'folder',
            title: 'JavaScript',
            parentId: 'folder-dev',
            dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 22,
            children: [
              {
                id: 'bm-mdn-js',
                type: 'bookmark',
                title: 'MDN Web Docs - JavaScript Reference',
                url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript',
                favicon: 'https://developer.mozilla.org/favicon.ico',
                parentId: 'folder-js',
                dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 14,
                favorite: true,
                visitCount: 33,
                note: 'The ultimate standard reference for modern JavaScript ECMAScript APIs and Web APIs.',
                noteModified: Date.now() - 1000 * 60 * 60 * 24 * 14,
              },
              {
                id: 'bm-javascript-info',
                type: 'bookmark',
                title: 'Modern JavaScript Tutorial',
                url: 'https://javascript.info/',
                favicon: 'https://javascript.info/img/favicon/favicon.png',
                parentId: 'folder-js',
                dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 12,
                favorite: false,
                visitCount: 15,
              },
            ],
          },
          {
            id: 'folder-css',
            type: 'folder',
            title: 'CSS',
            parentId: 'folder-dev',
            dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 21,
            children: [
              {
                id: 'bm-tailwind',
                type: 'bookmark',
                title: 'Tailwind CSS Documentation',
                url: 'https://tailwindcss.com/docs',
                favicon: 'https://tailwindcss.com/favicons/favicon.ico',
                parentId: 'folder-css',
                dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 10,
                favorite: true,
                visitCount: 28,
                note: 'Tailwind v4 utility classes, color palettes, and flexbox cheatsheets.',
                noteModified: Date.now() - 1000 * 60 * 60 * 24 * 10,
              },
              {
                id: 'bm-css-tricks',
                type: 'bookmark',
                title: 'CSS-Tricks Guides',
                url: 'https://css-tricks.com/',
                favicon: 'https://css-tricks.com/favicon.ico',
                parentId: 'folder-css',
                dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 8,
                favorite: false,
                visitCount: 7,
              },
            ],
          },
        ],
      },
      {
        id: 'folder-youtube',
        type: 'folder',
        title: 'YouTube',
        parentId: 'root-bookmarks',
        dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 20,
        children: [
          {
            id: 'folder-yt-prog',
            type: 'folder',
            title: 'Programming',
            parentId: 'folder-youtube',
            dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 16,
            children: [
              {
                id: 'bm-yt-fireship',
                type: 'bookmark',
                title: 'Fireship - 100 Seconds of Code',
                url: 'https://www.youtube.com/@Fireship',
                favicon: 'https://www.youtube.com/favicon.ico',
                parentId: 'folder-yt-prog',
                dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 12,
                favorite: true,
                visitCount: 51,
              },
            ],
          },
          {
            id: 'folder-yt-ent',
            type: 'folder',
            title: 'Entertainment',
            parentId: 'folder-youtube',
            dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 15,
            children: [
              {
                id: 'bm-yt-veritasium',
                type: 'bookmark',
                title: 'Veritasium - Science & Curiosity',
                url: 'https://www.youtube.com/@veritasium',
                favicon: 'https://www.youtube.com/favicon.ico',
                parentId: 'folder-yt-ent',
                dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 6,
                favorite: false,
                visitCount: 12,
              },
            ],
          },
        ],
      },
      {
        id: 'folder-projects',
        type: 'folder',
        title: 'Projects',
        parentId: 'root-bookmarks',
        dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 19,
        children: [
          {
            id: 'folder-proj-a',
            type: 'folder',
            title: 'Project A',
            parentId: 'folder-projects',
            dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 14,
            children: [
              {
                id: 'bm-proj-a-doc',
                type: 'bookmark',
                title: 'Documentation & Architecture',
                url: 'https://github.com/features/actions',
                favicon: 'https://github.githubassets.com/favicons/favicon.png',
                parentId: 'folder-proj-a',
                dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 11,
                favorite: true,
                visitCount: 22,
              },
              {
                id: 'bm-proj-a-ref',
                type: 'bookmark',
                title: 'References & API Specs',
                url: 'https://swagger.io/specification/',
                favicon: 'https://swagger.io/favicon-32x32.png',
                parentId: 'folder-proj-a',
                dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 9,
                favorite: false,
                visitCount: 8,
              },
            ],
          },
          {
            id: 'folder-proj-b',
            type: 'folder',
            title: 'Project B',
            parentId: 'folder-projects',
            dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 12,
            children: [
              {
                id: 'bm-proj-b-kanban',
                type: 'bookmark',
                title: 'Project Roadmap & Issues',
                url: 'https://github.com/',
                favicon: 'https://github.githubassets.com/favicons/favicon.png',
                parentId: 'folder-proj-b',
                dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 7,
                favorite: false,
                visitCount: 14,
              },
            ],
          },
        ],
      },
      {
        id: 'folder-misc',
        type: 'folder',
        title: 'Miscellaneous',
        parentId: 'root-bookmarks',
        dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 18,
        children: [
          {
            id: 'bm-hacker-news',
            type: 'bookmark',
            title: 'Hacker News',
            url: 'https://news.ycombinator.com/',
            favicon: 'https://news.ycombinator.com/favicon.ico',
            parentId: 'folder-misc',
            dateAdded: Date.now() - 1000 * 60 * 60 * 24 * 5,
            favorite: true,
            visitCount: 65,
          },
        ],
      },
    ],
  },
];

export class MockBookmarkAdapter implements BookmarkProvider {
  name = 'Mock In-Memory Provider';
  private tree: BookmarkNode[];

  constructor() {
    this.tree = this.loadFromStorage();
  }

  isAvailable(): boolean {
    return true;
  }

  private loadFromStorage(): BookmarkNode[] {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch {
      // Fallback
    }
    return JSON.parse(JSON.stringify(INITIAL_BOOKMARK_DATA));
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.tree));
    } catch {
      // Ignore quota errors
    }
  }

  resetToDefault(): BookmarkNode[] {
    this.tree = JSON.parse(JSON.stringify(INITIAL_BOOKMARK_DATA));
    this.saveToStorage();
    return this.tree;
  }

  async getTree(): Promise<BookmarkNode[]> {
    return JSON.parse(JSON.stringify(this.tree));
  }

  async createFolder(
    parentId: string | null,
    title: string,
    index?: number,
    secretOptions?: CreateFolderSecretOptions
  ): Promise<BookmarkNode> {
    const isRoot = !parentId || parentId === '__root__' || parentId === 'root';
    const newFolder: BookmarkNode = {
      id: `folder-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      type: 'folder',
      title: title.trim() || (isRoot ? 'New Root Folder' : 'New Folder'),
      parentId: isRoot ? null : parentId,
      children: [],
      dateAdded: Date.now(),
      dateModified: Date.now(),
      isSecret: secretOptions?.isSecret ? true : undefined,
      passwordHash: secretOptions?.isSecret ? secretOptions.passwordHash : undefined,
      passwordSalt: secretOptions?.isSecret ? secretOptions.passwordSalt : undefined,
    };

    if (newFolder.parentId) {
      const parent = findNodeById(this.tree, newFolder.parentId);
      if (parent) {
        if (!parent.children) parent.children = [];
        if (typeof index === 'number' && index >= 0 && index <= parent.children.length) {
          parent.children.splice(index, 0, newFolder);
        } else {
          parent.children.push(newFolder);
        }
      } else {
        this.tree.push(newFolder);
      }
    } else {
      if (typeof index === 'number' && index >= 0 && index <= this.tree.length) {
        this.tree.splice(index, 0, newFolder);
      } else {
        this.tree.push(newFolder);
      }
    }

    this.saveToStorage();
    return newFolder;
  }

  async createBookmark(
    parentId: string | null,
    title: string,
    url: string,
    favicon?: string,
    index?: number,
    note?: string
  ): Promise<BookmarkNode> {
    const newBookmark: BookmarkNode = {
      id: `bm-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      type: 'bookmark',
      title: title.trim() || url,
      url: url.trim(),
      favicon: favicon || `https://www.google.com/s2/favicons?domain=${new URL(url.startsWith('http') ? url : 'https://' + url).hostname}&sz=32`,
      parentId: parentId || this.tree[0]?.id || null,
      dateAdded: Date.now(),
      dateModified: Date.now(),
      favorite: false,
      visitCount: 0,
      note: note ? note.trim() : undefined,
      noteModified: note ? Date.now() : undefined,
    };

    const targetParentId = newBookmark.parentId;
    if (targetParentId) {
      const parent = findNodeById(this.tree, targetParentId);
      if (parent) {
        if (!parent.children) parent.children = [];
        if (typeof index === 'number' && index >= 0 && index <= parent.children.length) {
          parent.children.splice(index, 0, newBookmark);
        } else {
          parent.children.push(newBookmark);
        }
      } else {
        this.tree[0].children = this.tree[0].children || [];
        this.tree[0].children.push(newBookmark);
      }
    } else {
      this.tree[0].children = this.tree[0].children || [];
      this.tree[0].children.push(newBookmark);
    }

    this.saveToStorage();
    return newBookmark;
  }

  async update(id: string, changes: Partial<BookmarkNode>): Promise<BookmarkNode> {
    const node = findNodeById(this.tree, id);
    if (!node) {
      throw new Error(`Node with ID ${id} not found`);
    }

    const noteModifiedChanges =
      changes.note !== undefined ? { noteModified: Date.now() } : {};

    Object.assign(node, {
      ...changes,
      ...noteModifiedChanges,
      dateModified: Date.now(),
    });

    this.saveToStorage();
    return node;
  }

  async remove(id: string): Promise<void> {
    // Cannot delete if it is the only root folder remaining
    if (this.tree.length <= 1 && id === this.tree[0]?.id) {
      throw new Error('Cannot delete the last remaining root folder');
    }

    const parent = findParentNode(this.tree, id);
    if (parent && parent.children) {
      parent.children = parent.children.filter(c => c.id !== id);
    } else {
      this.tree = this.tree.filter(n => n.id !== id);
    }

    this.saveToStorage();
  }

  async move(id: string, destinationParentId: string | null, index?: number): Promise<void> {
    const node = findNodeById(this.tree, id);
    if (!node) {
      throw new Error(`Node with id ${id} not found`);
    }

    // Remove from old parent
    const oldParent = findParentNode(this.tree, id);
    if (oldParent && oldParent.children) {
      oldParent.children = oldParent.children.filter(c => c.id !== id);
    } else {
      this.tree = this.tree.filter(n => n.id !== id);
    }

    // Update parentId
    node.parentId = destinationParentId;
    node.dateModified = Date.now();

    // Attach to destination
    if (destinationParentId) {
      const destParent = findNodeById(this.tree, destinationParentId);
      if (destParent) {
        if (!destParent.children) destParent.children = [];
        if (typeof index === 'number' && index >= 0 && index <= destParent.children.length) {
          destParent.children.splice(index, 0, node);
        } else {
          destParent.children.push(node);
        }
      } else {
        this.tree.push(node);
      }
    } else {
      if (typeof index === 'number') {
        this.tree.splice(index, 0, node);
      } else {
        this.tree.push(node);
      }
    }

    this.saveToStorage();
  }

  async search(query: string): Promise<BookmarkNode[]> {
    const q = query.toLowerCase().trim();
    if (!q) return [];

    const results: BookmarkNode[] = [];
    const traverse = (items: BookmarkNode[]) => {
      for (const item of items) {
        if (
          item.title.toLowerCase().includes(q) ||
          (item.url && item.url.toLowerCase().includes(q)) ||
          (item.note && item.note.toLowerCase().includes(q))
        ) {
          results.push(item);
        }
        if (item.children) {
          traverse(item.children);
        }
      }
    };

    traverse(this.tree);
    return results;
  }
}
