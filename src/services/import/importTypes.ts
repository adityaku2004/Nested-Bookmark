export type ImportSourceType = 'firefox' | 'chrome' | 'html';

export interface UnsupportedImportEntry {
  sourceId: string;
  title: string;
  reason: string;
  path: string;
  rawUrl?: string;
}

export interface ImportSourceNode {
  /** Transient adapter ID used only during UI selection — never stored as a DB dependency */
  sourceId: string;
  type: 'folder' | 'bookmark';
  title: string;
  url?: string;
  favicon?: string;
  description?: string;
  tags?: string[];
  dateAdded?: number;
  dateModified?: number;
  path: string;
  directBookmarkCount: number;
  totalBookmarkCount: number;
  unsupportedCount: number;
  children: ImportSourceNode[];
}

export interface ImportAdapterResult {
  source: ImportSourceType;
  sourceLabel: string;
  roots: ImportSourceNode[];
  totalFolders: number;
  totalBookmarks: number;
  unsupportedEntries: UnsupportedImportEntry[];
  supportsTags: boolean;
  supportsDescriptions: boolean;
  fileName?: string;
}

export type DuplicateHandlingMode = 'skip' | 'allow';

export interface ImportOptions {
  preserveFolderStructure: boolean;
  preserveTitlesAndUrls: boolean;
  importDescriptions: boolean;
  importTags: boolean;
  detectDuplicates: boolean;
  duplicateHandling: DuplicateHandlingMode;
  preserveFolderNames: boolean;
  customFolderNameTemplate: string;
  customWrapperFolderName: string;
}

export type ImportDestinationMode = 'root' | 'existing' | 'new';

export interface ImportDestinationConfig {
  mode: ImportDestinationMode;
  existingFolderId: string | null;
  newFolderTitle: string;
  newFolderParentId: string | null;
  newFolderIsSecret: boolean;
  newFolderPassword: string;
}

export interface ImportPreviewFolderNode {
  previewId: string;
  title: string;
  depth: number;
  directBookmarkCount: number;
  duplicateCount: number;
  children: ImportPreviewFolderNode[];
}

export interface PlannedImportFolder {
  tempId: string;
  parentTempId: string | null;
  title: string;
  createdAt?: number;
  updatedAt?: number;
  depth: number;
}

export interface PlannedImportBookmark {
  parentTempId: string | null;
  title: string;
  url: string;
  favicon?: string;
  note?: string;
  tags: string[];
  createdAt?: number;
  updatedAt?: number;
  isDuplicate: boolean;
  sourcePath: string;
}

export interface ImportPreviewSummary {
  source: ImportSourceType;
  sourceLabel: string;
  destinationPathLabel: string;
  destinationIsSecret: boolean;
  totalFoldersToCreate: number;
  nestedFoldersCount: number;
  totalBookmarksSelected: number;
  bookmarksToImportCount: number;
  duplicateUrlsCount: number;
  duplicatesSkippedCount: number;
  unsupportedEntriesCount: number;
  unsupportedEntries: UnsupportedImportEntry[];
  previewTree: ImportPreviewFolderNode[];
  plannedFolders: PlannedImportFolder[];
  plannedBookmarks: PlannedImportBookmark[];
}

export interface ImportProgressState {
  phase: 'preparing' | 'folders' | 'bookmarks' | 'encrypting' | 'saving' | 'completed' | 'error';
  percent: number;
  foldersImported: number;
  totalFolders: number;
  bookmarksImported: number;
  totalBookmarks: number;
  duplicatesSkipped: number;
  failedEntries: number;
  currentLabel?: string;
}

export interface ImportFailedEntry {
  title: string;
  url?: string;
  reason: string;
}

export interface ImportExecutionResult {
  destinationFolderId: string | null;
  destinationPathLabel: string;
  destinationIsSecret: boolean;
  foldersImported: number;
  bookmarksImported: number;
  duplicatesSkipped: number;
  failedEntries: ImportFailedEntry[];
}
