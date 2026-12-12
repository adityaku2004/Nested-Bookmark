export type BookmarkNodeType = 'folder' | 'bookmark';
export type FolderType = 'normal' | 'secret';
export type StorageEngineMode = 'auto' | 'indexeddb';
export type StorageBackendId = 'chrome' | 'firefox' | 'indexeddb';

export interface FolderKdfMetadata {
  algorithm: 'PBKDF2';
  hash: 'SHA-256';
  iterations: number;
  salt: string;
  verifier: string;
}

export interface EncryptedPayload {
  iv: string;
  ciphertext: string;
  updatedAt: number;
}

export type CustomMetadataMap = Record<string, string | number | boolean>;

export interface FolderRecord {
  id: string;
  title: string;
  parentId: string | null;
  order: number;
  createdAt: number;
  updatedAt: number;
  isSecret?: boolean;
  kdf?: FolderKdfMetadata;
  encryptedPayload?: EncryptedPayload;
  customMeta?: CustomMetadataMap;
}

export interface LinkRecord {
  id: string;
  title: string;
  url: string;
  favicon?: string;
  parentId: string | null;
  order: number;
  tags: string[];
  note?: string;
  noteUpdatedAt?: number;
  favorite: boolean;
  visitCount: number;
  createdAt: number;
  updatedAt: number;
  customMeta?: CustomMetadataMap;
}

export interface ExtensionSettings {
  theme: 'dark' | 'light';
  autoLockMinutes: number;
  lastSelectedFolderId?: string | null;
  storagePreference?: StorageEngineMode;
}

export interface IndependentBookmarkDatabase {
  schemaVersion: 2;
  createdAt: number;
  updatedAt: number;
  folders: Record<string, FolderRecord>;
  links: Record<string, LinkRecord>;
  settings: ExtensionSettings;
}

export interface ExportScopeMetadata {
  type: 'entire_root' | 'selected_folder' | 'selected_subfolder';
  rootFolderId: string | null;
  scopeLabel: string;
  includeSubfolders: boolean;
  includesSecrets: boolean;
  folderCount: number;
  bookmarkCount: number;
}

export interface BookmarkBackupEnvelope {
  format: 'independent-bookmark-vault';
  schemaVersion: 2;
  exportedAt: string;
  exportScope?: ExportScopeMetadata;
  database: IndependentBookmarkDatabase;
}

export interface EncryptedBookmarkBackupEnvelope {
  format: 'independent-bookmark-vault-encrypted';
  version: 1;
  cipher: 'AES-256-GCM';
  kdf: FolderKdfMetadata;
  payload: EncryptedPayload;
  metadata: {
    exportedAt: string;
    scopeLabel: string;
    scopeType: 'entire_root' | 'selected_folder' | 'selected_subfolder';
    includeSubfolders: boolean;
    folderCount: number;
    bookmarkCount: number;
    includesSecrets: boolean;
  };
}

export interface StorageStats {
  activeBackend: StorageBackendId;
  backendLabel: string;
  offloadedToIndexedDB: boolean;
  storagePreference: StorageEngineMode;
  estimatedBytes: number;
  totalFolders: number;
  totalPublicLinks: number;
  totalSecretFolders: number;
  unlockedSecretFolders: number;
}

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
  tags?: string[];
  note?: string;
  noteModified?: number;
  customMeta?: CustomMetadataMap;
  isSecret?: boolean;
  kdf?: FolderKdfMetadata;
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
