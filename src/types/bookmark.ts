export type BookmarkNodeType = 'folder' | 'bookmark';
export type FolderType = 'normal' | 'secret';

export interface BookmarkNode {
  id: string;
  type: BookmarkNodeType;
  title: string;
  url?: string;
  favicon?: string;
  parentId?: string | null;
  children?: BookmarkNode[];
  dateAdded?: number;
  dateModified?: number;
  favorite?: boolean;
  visitCount?: number;
  note?: string;
  noteModified?: number;
  isSecret?: boolean;
  passwordHash?: string;
  passwordSalt?: string;
}

export type SidebarFilter = 'all' | 'favorites' | 'recent' | 'visited';

export interface FolderOption {
  id: string;
  title: string;
  path: string;
  depth: number;
  bookmarkCount?: number;
  totalBookmarkCount?: number;
  isSecret?: boolean;
}

export interface ToastInfo {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
  action?: {
    label: string;
    onClick: () => void;
  };
}

export interface ContextMenuState {
  isOpen: boolean;
  x: number;
  y: number;
  node: BookmarkNode | null;
  isBackground?: boolean;
}

export interface DragItem {
  id: string;
  type: BookmarkNodeType;
  title: string;
  parentId?: string | null;
}

export type DropPosition = 'inside' | 'before' | 'after';

export interface DropTarget {
  id: string;
  position: DropPosition;
}

export type ExtensionViewMode = 'manager' | 'popup';

export type BrowserTarget = 'chrome' | 'firefox' | 'mock';
