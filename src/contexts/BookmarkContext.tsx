import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import {
  BookmarkNode,
  CustomMetadataMap,
  SidebarFilter,
  ToastInfo,
  ContextMenuState,
  DragItem,
  DropTarget,
  StorageEngineMode,
  StorageStats,
} from '../types/bookmark';
import { bookmarkService } from '../services/bookmarkService';
import { browserTabService } from '../services/browserTabService';
import {
  ImportDestinationConfig,
  ImportExecutionResult,
  ImportPreviewSummary,
  ImportProgressState,
} from '../services/import/importTypes';
import {
  BackupInspectionResult,
  ExportExecutionResult,
  ExportProgressState,
  ExportRequest,
  ExportScopeInspection,
  ExportScopeType,
} from '../services/export/bookmarkExportService';
import {
  findNodeById,
  searchTree,
  isDescendant,
  collectFolderBookmarks,
  normalizeBookmarkUrl,
  findDefaultWritableFolderId,
  isFolderLocked,
  getLockingAncestor,
  getNodePath,
  flattenBookmarks,
} from '../utils/treeUtils';

interface BookmarkContextType {
  tree: BookmarkNode[];
  loading: boolean;
  error: string | null;
  refreshTree: () => Promise<void>;

  // Selection & Navigation
  selectedFolderId: string | null;
  setSelectedFolderId: (id: string | null) => void;
  selectedNodeId: string | null;
  setSelectedNodeId: (id: string | null) => void;
  selectedNode: BookmarkNode | null;
  lastPopupFolderId: string | null;
  setLastPopupFolderId: (folderId: string | null) => void;

  // Folder Expansion
  expandedFolderIds: Set<string>;
  toggleFolder: (id: string) => void;
  expandFolder: (id: string) => void;
  expandAll: () => void;
  collapseAll: () => void;

  // Search & Filter
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  searchResults: { node: BookmarkNode; path: string }[];
  activeFilter: SidebarFilter;
  setActiveFilter: (filter: SidebarFilter) => void;
  focusedFolderId: string | null;
  setFocusedFolderId: (id: string | null) => void;
  clearFocusedFolder: () => void;

  // Extension & Independent Storage Context
  isIncognito: boolean;
  storageStats: StorageStats | null;
  refreshStorageStats: () => Promise<void>;
  storagePreference: StorageEngineMode;
  setStoragePreference: (mode: StorageEngineMode) => Promise<void>;
  resetToDefaultDatabase: () => Promise<void>;
  exportDatabaseBackup: () => Promise<string>;
  inspectBackupFile: (rawJson: string) => BackupInspectionResult;
  importDatabaseBackup: (
    rawJson: string,
    mode: 'replace' | 'merge'
  ) => Promise<{ foldersImported: number; linksImported: number }>;
  importEncryptedDatabaseBackup: (
    rawJson: string,
    password: string,
    mode: 'replace' | 'merge'
  ) => Promise<{ foldersImported: number; linksImported: number }>;
  inspectExportScope: (params: {
    scopeType: ExportScopeType;
    targetFolderId: string | null;
    includeSubfolders: boolean;
    verifiedSecretPasswords?: Record<string, string>;
    format?: ExportRequest['format'];
  }) => Promise<ExportScopeInspection>;
  verifyExportFolderPassword: (
    folderId: string,
    password: string,
    alreadyVerifiedPasswords?: Record<string, string>
  ) => Promise<boolean>;
  executeBookmarkExport: (
    request: ExportRequest,
    onProgress?: (progress: ExportProgressState) => void
  ) => Promise<ExportExecutionResult>;
  getVaultNormalizedUrls: () => Promise<Set<string>>;
  executeBrowserBookmarkImport: (
    preview: ImportPreviewSummary,
    destination: ImportDestinationConfig,
    onProgress?: (progress: ImportProgressState) => void
  ) => Promise<ImportExecutionResult>;

  // CRUD Operations
  createBookmark: (
    parentId: string | null,
    title: string,
    url: string,
    favicon?: string,
    note?: string,
    tags?: string[],
    customMeta?: CustomMetadataMap
  ) => Promise<BookmarkNode | null>;
  createFolder: (
    parentId: string | null,
    title: string,
    insertAfterId?: string | null,
    targetIndex?: number,
    secretConfig?: { isSecret: boolean; password?: string; unlockAfterCreate?: boolean }
  ) => Promise<BookmarkNode | null>;
  renameNode: (id: string, newTitle: string) => Promise<void>;
  deleteNode: (id: string) => Promise<void>;
  moveNode: (id: string, destParentId: string | null, index?: number) => Promise<boolean>;
  toggleFavorite: (id: string) => Promise<void>;
  updateBookmarkTags: (id: string, tags: string[]) => Promise<void>;
  bulkUpdateBookmarkTags: (
    ids: string[],
    tagsToAdd: string[],
    tagsToRemove: string[]
  ) => Promise<number>;
  updateNodeCustomMeta: (id: string, customMeta: CustomMetadataMap) => Promise<void>;
  openBookmark: (url?: string, newTab?: boolean, nodeId?: string) => void;
  openAllFolderTabs: (
    folderId: string,
    options?: {
      includeSubfolders?: boolean;
      incognito?: boolean;
      newWindow?: boolean;
      windowId?: number;
    }
  ) => Promise<number>;

  // Multi-Select Bookmark Controls
  selectedBookmarkIds: Set<string>;
  toggleBookmarkSelection: (
    id: string,
    shiftKey?: boolean,
    orderedVisibleIds?: string[]
  ) => void;
  selectBookmarks: (ids: string[]) => void;
  clearBookmarkSelection: () => void;

  // Drag and Drop
  dragItem: DragItem | null;
  setDragItem: (item: DragItem | null) => void;
  dropTarget: DropTarget | null;
  setDropTarget: (target: DropTarget | null) => void;
  handleDrop: (
    sourceId: string,
    targetId: string,
    position: 'inside' | 'before' | 'after'
  ) => Promise<void>;

  // Context Menu
  contextMenu: ContextMenuState;
  openContextMenu: (e: React.MouseEvent, node: BookmarkNode | null, isBackground?: boolean) => void;
  closeContextMenu: () => void;

  // Dialog Controls
  isAddBookmarkOpen: boolean;
  addBookmarkParentId: string | null;
  addBookmarkPrefill: { title?: string; url?: string } | null;
  openAddBookmarkDialog: (
    parentId?: string | null,
    prefill?: { title?: string; url?: string }
  ) => void;
  closeAddBookmarkDialog: () => void;

  isCreateFolderOpen: boolean;
  createFolderParentId: string | null;
  createFolderInsertAfterId: string | null;
  openCreateFolderDialog: (parentId?: string | null, insertAfterId?: string | null) => void;
  closeCreateFolderDialog: () => void;

  nodeToMove: BookmarkNode | null;
  openMoveDialog: (node: BookmarkNode) => void;
  closeMoveDialog: () => void;

  nodeToDelete: BookmarkNode | null;
  openDeleteDialog: (node: BookmarkNode) => void;
  closeDeleteDialog: () => void;

  nodeToRename: BookmarkNode | null;
  openRenameDialog: (node: BookmarkNode) => void;
  closeRenameDialog: () => void;

  // Note Dialog
  nodeToEditNote: BookmarkNode | null;
  openNoteDialog: (node: BookmarkNode) => void;
  closeNoteDialog: () => void;
  updateBookmarkNote: (id: string, note: string) => Promise<void>;

  // Bulk Tag Management Dialog
  isBulkTagOpen: boolean;
  openBulkTagDialog: (initialIds?: string[]) => void;
  closeBulkTagDialog: () => void;

  // Vault / Backup / Auto-lock Settings Dialog
  isVaultSettingsOpen: boolean;
  openVaultSettingsDialog: () => void;
  closeVaultSettingsDialog: () => void;

  // Browser Bookmark Import Wizard Dialog
  isImportModalOpen: boolean;
  importDefaultDestinationId: string | null;
  openImportModal: (defaultDestinationId?: string | null) => void;
  closeImportModal: () => void;

  // Bookmark Export Dialog (Root, Folders, Subfolders & Secret Folders)
  isExportModalOpen: boolean;
  exportInitialFolderId: string | null;
  openExportModal: (folderId?: string | null) => void;
  closeExportModal: () => void;

  // Private Folder Lock / Unlock & Auto-Lock
  unlockedFolderIds: Set<string>;
  autoLockMinutes: number;
  setAutoLockMinutes: (minutes: number) => Promise<void>;
  folderToUnlock: BookmarkNode | null;
  openUnlockDialog: (folder: BookmarkNode, onUnlocked?: () => void) => void;
  closeUnlockDialog: () => void;
  unlockFolder: (folderId: string, password: string) => Promise<boolean>;
  lockFolder: (folderId: string) => Promise<void>;
  lockAllSecretFolders: (silent?: boolean) => Promise<void>;

  isDetailsOpen: boolean;
  setIsDetailsOpen: (open: boolean) => void;

  // Theme
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
  toggleTheme: () => void;

  // Toasts
  toasts: ToastInfo[];
  addToast: (
    message: string,
    type?: 'success' | 'error' | 'info',
    action?: { label: string; onClick: () => void }
  ) => void;
  removeToast: (id: string) => void;
}

const BookmarkContext = createContext<BookmarkContextType | undefined>(undefined);

function findFirstBookmarkByUrl(nodes: BookmarkNode[], url: string): BookmarkNode | null {
  for (const node of nodes) {
    if (node.type === 'bookmark' && node.url === url) return node;
    if (node.children) {
      const found = findFirstBookmarkByUrl(node.children, url);
      if (found) return found;
    }
  }
  return null;
}

export const BookmarkProviderComponent: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tree, setTree] = useState<BookmarkNode[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedFolderId, setSelectedFolderId] = useState<string | null>('root-bookmarks');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [lastPopupFolderId, setLastPopupFolderIdState] = useState<string | null>(null);
  const [expandedFolderIds, setExpandedFolderIds] = useState<Set<string>>(
    new Set(['root-bookmarks', 'folder-dev', 'folder-react', 'folder-projects'])
  );

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeFilter, setActiveFilter] = useState<SidebarFilter>('all');
  const [focusedFolderId, setFocusedFolderId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('folderId');
    }
    return null;
  });
  const appliedInitialUrlRef = useRef<boolean>(false);

  const clearFocusedFolder = useCallback(() => {
    setFocusedFolderId(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('folderId');
      url.searchParams.delete('view');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);

  const [isIncognito, setIsIncognito] = useState<boolean>(() =>
    browserTabService.isIncognitoSync()
  );

  useEffect(() => {
    let cancelled = false;
    browserTabService.detectIncognitoContext().then(incognito => {
      if (!cancelled && incognito) {
        setIsIncognito(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Settings & Storage Stats managed through bookmarkService (never direct browser storage in React)
  const [theme, setThemeState] = useState<'dark' | 'light'>(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: light)').matches
    ) {
      return 'light';
    }
    return 'dark';
  });
  const [autoLockMinutes, setAutoLockMinutesState] = useState<number>(5);
  const [storagePreference, setStoragePreferenceState] = useState<StorageEngineMode>('auto');
  const [storageStats, setStorageStats] = useState<StorageStats | null>(null);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (theme === 'light') {
      root.classList.remove('dark');
      root.classList.add('light');
      root.setAttribute('data-theme', 'light');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
      root.setAttribute('data-theme', 'dark');
    }
  }, [theme]);

  // Drag & Drop
  const [dragItem, setDragItem] = useState<DragItem | null>(null);
  const [dropTarget, setDropTarget] = useState<DropTarget | null>(null);

  // Context Menu
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({
    isOpen: false,
    x: 0,
    y: 0,
    node: null,
    isBackground: false,
  });

  // Dialogs
  const [isAddBookmarkOpen, setIsAddBookmarkOpen] = useState<boolean>(false);
  const [addBookmarkParentId, setAddBookmarkParentId] = useState<string | null>(null);
  const [addBookmarkPrefill, setAddBookmarkPrefill] = useState<{
    title?: string;
    url?: string;
  } | null>(null);

  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState<boolean>(false);
  const [createFolderParentId, setCreateFolderParentId] = useState<string | null>(null);
  const [createFolderInsertAfterId, setCreateFolderInsertAfterId] = useState<string | null>(null);

  const [nodeToMove, setNodeToMove] = useState<BookmarkNode | null>(null);
  const [nodeToDelete, setNodeToDelete] = useState<BookmarkNode | null>(null);
  const [nodeToRename, setNodeToRename] = useState<BookmarkNode | null>(null);
  const [nodeToEditNote, setNodeToEditNote] = useState<BookmarkNode | null>(null);
  const [isBulkTagOpen, setIsBulkTagOpen] = useState<boolean>(false);
  const [isVaultSettingsOpen, setIsVaultSettingsOpen] = useState<boolean>(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState<boolean>(false);
  const [importDefaultDestinationId, setImportDefaultDestinationId] = useState<string | null>(null);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [exportInitialFolderId, setExportInitialFolderId] = useState<string | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState<boolean>(false);

  // Multi-select bookmark state
  const [selectedBookmarkIds, setSelectedBookmarkIds] = useState<Set<string>>(() => new Set());
  const lastSelectedBookmarkIdRef = useRef<string | null>(null);

  // Private folder unlock state (session-only in memory)
  const [unlockedFolderIds, setUnlockedFolderIds] = useState<Set<string>>(() => new Set());
  const [folderToUnlock, setFolderToUnlock] = useState<BookmarkNode | null>(null);
  const pendingUnlockCallbackRef = useRef<(() => void) | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<ToastInfo[]>([]);

  const addToast = useCallback(
    (
      message: string,
      type: 'success' | 'error' | 'info' = 'success',
      action?: { label: string; onClick: () => void }
    ) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      setToasts(prev => [...prev, { id, message, type, action }]);

      setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id));
      }, 3600);
    },
    []
  );

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const refreshStorageStats = useCallback(async () => {
    try {
      const stats = await bookmarkService.getStorageStats();
      setStorageStats(stats);
    } catch {
      // Ignore stats failure
    }
  }, []);

  const refreshTree = useCallback(async () => {
    try {
      setLoading(true);
      const [data, settings] = await Promise.all([
        bookmarkService.getBookmarkTree(),
        bookmarkService.getSettings(),
      ]);
      const unlockedNow = new Set(bookmarkService.getUnlockedSecretFolderIds());
      setTree(data);
      setThemeState(settings.theme);
      setAutoLockMinutesState(settings.autoLockMinutes);
      setStoragePreferenceState(settings.storagePreference || 'auto');
      setLastPopupFolderIdState(settings.lastSelectedFolderId ?? null);
      setUnlockedFolderIds(unlockedNow);

      const accessibleBookmarkIds = new Set(
        flattenBookmarks(data, unlockedNow).map(bm => bm.id)
      );
      setSelectedBookmarkIds(prev => {
        if (prev.size === 0) return prev;
        let changed = false;
        const next = new Set<string>();
        for (const id of prev) {
          if (accessibleBookmarkIds.has(id)) {
            next.add(id);
          } else {
            changed = true;
          }
        }
        return changed ? next : prev;
      });

      if (!appliedInitialUrlRef.current && typeof window !== 'undefined') {
        appliedInitialUrlRef.current = true;
        const params = new URLSearchParams(window.location.search);
        const urlFolderId = params.get('folderId');
        const quickAddUrl = params.get('quickAddUrl');
        const quickAddTitle = params.get('quickAddTitle');

        if (quickAddUrl) {
          setAddBookmarkPrefill({
            url: quickAddUrl,
            title: quickAddTitle || undefined,
          });
          setAddBookmarkParentId(
            settings.lastSelectedFolderId ||
              findDefaultWritableFolderId(
                data,
                new Set(bookmarkService.getUnlockedSecretFolderIds())
              )
          );
          setIsAddBookmarkOpen(true);

          const cleanUrl = new URL(window.location.href);
          cleanUrl.searchParams.delete('quickAddUrl');
          cleanUrl.searchParams.delete('quickAddTitle');
          window.history.replaceState({}, '', cleanUrl.toString());
        }

        if (urlFolderId) {
          const targetNode = findNodeById(data, urlFolderId);
          if (targetNode && targetNode.type === 'folder') {
            setSelectedFolderId(urlFolderId);
            setSelectedNodeId(urlFolderId);
            setFocusedFolderId(urlFolderId);
            setActiveFilter('all');

            const pathNodes = getNodePath(data, urlFolderId);
            setExpandedFolderIds(prev => {
              const next = new Set(prev);
              for (const p of pathNodes) {
                if (p.type === 'folder' && !p.isSecret) {
                  next.add(p.id);
                }
              }
              return next;
            });
          } else {
            setFocusedFolderId(null);
          }
        }
      } else {
        setSelectedFolderId(prev => {
          if (prev && findNodeById(data, prev)) return prev;
          return findDefaultWritableFolderId(
            data,
            new Set(bookmarkService.getUnlockedSecretFolderIds())
          );
        });
      }

      setError(null);
      refreshStorageStats();
    } catch (err: any) {
      setError(err.message || 'Failed to load bookmark database');
      addToast('Failed to load bookmark database', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast, refreshStorageStats]);

  useEffect(() => {
    refreshTree();
  }, [refreshTree]);

  const setTheme = useCallback(
    (newTheme: 'dark' | 'light') => {
      setThemeState(newTheme);
      bookmarkService.updateSettings({ theme: newTheme }).catch(() => {});
    },
    []
  );

  const toggleTheme = useCallback(() => {
    setThemeState(prev => {
      const next = prev === 'dark' ? 'light' : 'dark';
      bookmarkService.updateSettings({ theme: next }).catch(() => {});
      return next;
    });
  }, []);

  const setLastPopupFolderId = useCallback((folderId: string | null) => {
    setLastPopupFolderIdState(folderId);
    bookmarkService.updateSettings({ lastSelectedFolderId: folderId }).catch(() => {});
  }, []);

  const setAutoLockMinutes = useCallback(
    async (minutes: number) => {
      const sanitized = Math.max(0, Math.round(minutes));
      setAutoLockMinutesState(sanitized);
      await bookmarkService.updateSettings({ autoLockMinutes: sanitized });
      addToast(
        sanitized === 0
          ? 'Automatic private folder inactivity lock disabled'
          : `Private folders will auto-lock after ${sanitized} min of inactivity`,
        'info'
      );
    },
    [addToast]
  );

  const setStoragePreference = useCallback(
    async (mode: StorageEngineMode) => {
      setStoragePreferenceState(mode);
      await bookmarkService.updateSettings({ storagePreference: mode });
      await refreshStorageStats();
      addToast(
        mode === 'indexeddb'
          ? 'Switched database storage preference to IndexedDB'
          : 'Switched database storage preference to Auto (Extension Storage + IndexedDB)',
        'info'
      );
    },
    [refreshStorageStats, addToast]
  );

  const resetToDefaultDatabase = useCallback(async () => {
    const freshTree = await bookmarkService.resetToDefaultData();
    setTree(freshTree);
    setUnlockedFolderIds(new Set());
    setExpandedFolderIds(new Set(['root-bookmarks', 'folder-dev', 'folder-react', 'folder-projects']));
    setSelectedFolderId('root-bookmarks');
    setSelectedNodeId(null);
    await refreshStorageStats();
    addToast('Restored default bookmark database', 'success');
  }, [refreshStorageStats, addToast]);

  const exportDatabaseBackup = useCallback(async () => {
    return bookmarkService.exportBackupJson();
  }, []);

  const inspectBackupFile = useCallback((rawJson: string) => {
    return bookmarkService.inspectBackupJson(rawJson);
  }, []);

  const importDatabaseBackup = useCallback(
    async (rawJson: string, mode: 'replace' | 'merge') => {
      const result = await bookmarkService.importBackupJson(rawJson, mode);
      await refreshTree();
      addToast(
        `Imported ${result.foldersImported} folder${result.foldersImported === 1 ? '' : 's'} and ${result.linksImported} link${result.linksImported === 1 ? '' : 's'}`,
        'success'
      );
      return result;
    },
    [refreshTree, addToast]
  );

  const importEncryptedDatabaseBackup = useCallback(
    async (rawJson: string, password: string, mode: 'replace' | 'merge') => {
      const result = await bookmarkService.importEncryptedBackupJson(rawJson, password, mode);
      await refreshTree();
      addToast(
        `Decrypted & restored ${result.foldersImported} folder${
          result.foldersImported === 1 ? '' : 's'
        } and ${result.linksImported} link${result.linksImported === 1 ? '' : 's'}`,
        'success'
      );
      return result;
    },
    [refreshTree, addToast]
  );

  const inspectExportScope = useCallback(
    (params: {
      scopeType: ExportScopeType;
      targetFolderId: string | null;
      includeSubfolders: boolean;
      verifiedSecretPasswords?: Record<string, string>;
      format?: ExportRequest['format'];
    }) => {
      return bookmarkService.inspectExportScope(params);
    },
    []
  );

  const verifyExportFolderPassword = useCallback(
    (
      folderId: string,
      password: string,
      alreadyVerifiedPasswords?: Record<string, string>
    ) => {
      return bookmarkService.verifySecretFolderPassword(
        folderId,
        password,
        alreadyVerifiedPasswords
      );
    },
    []
  );

  const executeBookmarkExport = useCallback(
    async (
      request: ExportRequest,
      onProgress?: (progress: ExportProgressState) => void
    ): Promise<ExportExecutionResult> => {
      const result = await bookmarkService.executeBookmarkExport(request, onProgress);
      addToast(
        `Exported ${result.bookmarkCount} bookmark${
          result.bookmarkCount === 1 ? '' : 's'
        } across ${result.folderCount} folder${
          result.folderCount === 1 ? '' : 's'
        } (${result.fileName})`,
        'success'
      );
      return result;
    },
    [addToast]
  );

  const getVaultNormalizedUrls = useCallback(async () => {
    return bookmarkService.getExistingAccessibleNormalizedUrls();
  }, []);

  const executeBrowserBookmarkImport = useCallback(
    async (
      preview: ImportPreviewSummary,
      destination: ImportDestinationConfig,
      onProgress?: (progress: ImportProgressState) => void
    ): Promise<ImportExecutionResult> => {
      const result = await bookmarkService.importExternalBookmarks(
        preview,
        destination,
        onProgress
      );
      await refreshTree();
      if (result.destinationFolderId) {
        const destId = result.destinationFolderId;
        setSelectedFolderId(destId);
        setExpandedFolderIds(prev => {
          if (prev.has(destId)) return prev;
          const next = new Set(prev);
          next.add(destId);
          return next;
        });
      }
      addToast(
        `Imported ${result.bookmarksImported} bookmark${
          result.bookmarksImported === 1 ? '' : 's'
        } into ${result.destinationPathLabel}`,
        'success'
      );
      return result;
    },
    [refreshTree, addToast]
  );

  // Selected node memo
  const selectedNode = useMemo(() => {
    if (!selectedNodeId) return null;
    return findNodeById(tree, selectedNodeId);
  }, [tree, selectedNodeId]);

  // Folder Expansion
  const toggleFolder = useCallback(
    (id: string) => {
      const node = findNodeById(tree, id);
      if (node && isFolderLocked(node, unlockedFolderIds)) {
        pendingUnlockCallbackRef.current = () => {
          setSelectedFolderId(id);
          setSelectedNodeId(id);
          setExpandedFolderIds(prev => {
            const next = new Set(prev);
            next.add(id);
            return next;
          });
        };
        setFolderToUnlock(node);
        return;
      }
      setExpandedFolderIds(prev => {
        const next = new Set(prev);
        if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        return next;
      });
    },
    [tree, unlockedFolderIds]
  );

  const expandFolder = useCallback(
    (id: string) => {
      const node = findNodeById(tree, id);
      if (node && isFolderLocked(node, unlockedFolderIds)) return;
      setExpandedFolderIds(prev => {
        if (prev.has(id)) return prev;
        const next = new Set(prev);
        next.add(id);
        return next;
      });
    },
    [tree, unlockedFolderIds]
  );

  const expandAll = useCallback(() => {
    const allIds = new Set<string>();
    const collectFolderIds = (nodes: BookmarkNode[]) => {
      for (const node of nodes) {
        if (node.type === 'folder') {
          if (isFolderLocked(node, unlockedFolderIds)) continue;
          allIds.add(node.id);
          if (node.children) collectFolderIds(node.children);
        }
      }
    };
    collectFolderIds(tree);
    setExpandedFolderIds(allIds);
    addToast('Expanded all accessible folders', 'info');
  }, [tree, unlockedFolderIds, addToast]);

  const collapseAll = useCallback(() => {
    const rootIds = tree.filter(n => n.type === 'folder').map(n => n.id);
    setExpandedFolderIds(new Set(rootIds.slice(0, 1)));
    addToast('Collapsed all folders', 'info');
  }, [tree, addToast]);

  // Search Results memo (never exposes contents of locked secret folders)
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchTree(tree, searchQuery, unlockedFolderIds);
  }, [tree, searchQuery, unlockedFolderIds]);

  // Context Menu
  const openContextMenu = useCallback(
    (e: React.MouseEvent, node: BookmarkNode | null, isBackground = false) => {
      e.preventDefault();
      e.stopPropagation();
      setContextMenu({
        isOpen: true,
        x: e.clientX,
        y: e.clientY,
        node,
        isBackground,
      });
    },
    []
  );

  const closeContextMenu = useCallback(() => {
    setContextMenu(prev => ({ ...prev, isOpen: false }));
  }, []);

  // Unlock / Lock private folder controls
  const openUnlockDialog = useCallback(
    (folder: BookmarkNode, onUnlocked?: () => void) => {
      pendingUnlockCallbackRef.current = onUnlocked || null;
      setFolderToUnlock(folder);
      closeContextMenu();
    },
    [closeContextMenu]
  );

  const closeUnlockDialog = useCallback(() => {
    setFolderToUnlock(null);
    pendingUnlockCallbackRef.current = null;
  }, []);

  const unlockFolder = useCallback(
    async (folderId: string, password: string): Promise<boolean> => {
      const folder = findNodeById(tree, folderId);
      if (!folder || folder.type !== 'folder') return false;

      const ok = await bookmarkService.unlockFolder(folderId, password);
      if (!ok) {
        return false;
      }

      await refreshTree();
      setExpandedFolderIds(prev => {
        const next = new Set(prev);
        next.add(folderId);
        return next;
      });
      setSelectedFolderId(folderId);
      addToast(`Private folder "${folder.title}" unlocked`, 'success');

      const callback = pendingUnlockCallbackRef.current;
      pendingUnlockCallbackRef.current = null;
      if (callback) {
        callback();
      }
      return true;
    },
    [tree, refreshTree, addToast]
  );

  const lockFolder = useCallback(
    async (folderId: string) => {
      const folder = findNodeById(tree, folderId);
      if (!folder) return;

      const lockedIds = bookmarkService.lockFolder(folderId);
      setExpandedFolderIds(prev => {
        const next = new Set(prev);
        lockedIds.forEach(id => next.delete(id));
        return next;
      });

      if (
        selectedNodeId &&
        isDescendant(tree, folderId, selectedNodeId) &&
        selectedNodeId !== folderId
      ) {
        setSelectedNodeId(folderId);
      }

      await refreshTree();
      closeContextMenu();
      addToast(`Private folder "${folder.title}" locked & encrypted`, 'info');
    },
    [tree, selectedNodeId, refreshTree, closeContextMenu, addToast]
  );

  const lockAllSecretFolders = useCallback(
    async (silent = false) => {
      const lockedIds = bookmarkService.lockAllSecretFolders();
      if (lockedIds.length === 0) return;

      setExpandedFolderIds(prev => {
        const next = new Set(prev);
        lockedIds.forEach(id => next.delete(id));
        return next;
      });

      if (selectedNodeId) {
        const locking = getLockingAncestor(tree, selectedNodeId, new Set());
        if (locking && selectedNodeId !== locking.id) {
          setSelectedNodeId(locking.id);
        }
      }

      await refreshTree();
      if (!silent) {
        addToast(
          `Locked ${lockedIds.length} private folder${lockedIds.length === 1 ? '' : 's'}`,
          'info'
        );
      }
    },
    [tree, selectedNodeId, refreshTree, addToast]
  );

  // Automatic Inactivity Lock for Private Folders
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (unlockedFolderIds.size === 0 || autoLockMinutes <= 0) return;

    const timeoutMs = autoLockMinutes * 60 * 1000;
    let timerId: number | undefined;

    const resetTimer = () => {
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
      timerId = window.setTimeout(() => {
        lockAllSecretFolders(true).then(() => {
          addToast(
            `Private folders auto-locked after ${autoLockMinutes} min of inactivity`,
            'info'
          );
        });
      }, timeoutMs);
    };

    const events: Array<keyof WindowEventMap> = [
      'mousedown',
      'keydown',
      'mousemove',
      'scroll',
      'touchstart',
      'pointerdown',
    ];

    resetTimer();
    for (const evt of events) {
      window.addEventListener(evt, resetTimer, { passive: true });
    }

    return () => {
      if (timerId !== undefined) {
        window.clearTimeout(timerId);
      }
      for (const evt of events) {
        window.removeEventListener(evt, resetTimer);
      }
    };
  }, [unlockedFolderIds.size, autoLockMinutes, lockAllSecretFolders, addToast]);

  // Dialog helper functions
  const openAddBookmarkDialog = useCallback(
    (parentId?: string | null, prefill?: { title?: string; url?: string }) => {
      const targetParent =
        parentId !== undefined
          ? parentId
          : selectedFolderId || findDefaultWritableFolderId(tree, unlockedFolderIds);
      if (targetParent) {
        const locking = getLockingAncestor(tree, targetParent, unlockedFolderIds);
        if (locking) {
          openUnlockDialog(locking, () => {
            setAddBookmarkPrefill(prefill || null);
            setAddBookmarkParentId(targetParent);
            setIsAddBookmarkOpen(true);
          });
          return;
        }
      }
      setAddBookmarkPrefill(prefill || null);
      setAddBookmarkParentId(targetParent);
      setIsAddBookmarkOpen(true);
      closeContextMenu();
    },
    [tree, selectedFolderId, unlockedFolderIds, openUnlockDialog, closeContextMenu]
  );

  const closeAddBookmarkDialog = useCallback(() => {
    setIsAddBookmarkOpen(false);
    setAddBookmarkParentId(null);
    setAddBookmarkPrefill(null);
  }, []);

  const openCreateFolderDialog = useCallback(
    (parentId?: string | null, insertAfterId?: string | null) => {
      let resolvedParentId = parentId;
      if (resolvedParentId === undefined && insertAfterId) {
        const itemNode = findNodeById(tree, insertAfterId);
        resolvedParentId = itemNode?.parentId ?? null;
      }
      const finalParentId =
        resolvedParentId !== undefined ? resolvedParentId : selectedFolderId || null;

      if (finalParentId) {
        const locking = getLockingAncestor(tree, finalParentId, unlockedFolderIds);
        if (locking) {
          openUnlockDialog(locking, () => {
            setCreateFolderParentId(finalParentId);
            setCreateFolderInsertAfterId(insertAfterId || null);
            setIsCreateFolderOpen(true);
          });
          return;
        }
      }

      setCreateFolderParentId(finalParentId);
      setCreateFolderInsertAfterId(insertAfterId || null);
      setIsCreateFolderOpen(true);
      closeContextMenu();
    },
    [tree, selectedFolderId, unlockedFolderIds, openUnlockDialog, closeContextMenu]
  );

  const closeCreateFolderDialog = useCallback(() => {
    setIsCreateFolderOpen(false);
    setCreateFolderParentId(null);
    setCreateFolderInsertAfterId(null);
  }, []);

  const openMoveDialog = useCallback(
    (node: BookmarkNode) => {
      const locking = getLockingAncestor(tree, node.id, unlockedFolderIds);
      if (locking) {
        openUnlockDialog(locking, () => setNodeToMove(node));
        return;
      }
      setNodeToMove(node);
      closeContextMenu();
    },
    [tree, unlockedFolderIds, openUnlockDialog, closeContextMenu]
  );

  const closeMoveDialog = useCallback(() => {
    setNodeToMove(null);
  }, []);

  const openDeleteDialog = useCallback(
    (node: BookmarkNode) => {
      const locking = getLockingAncestor(tree, node.id, unlockedFolderIds);
      if (locking) {
        openUnlockDialog(locking, () => setNodeToDelete(node));
        return;
      }
      setNodeToDelete(node);
      closeContextMenu();
    },
    [tree, unlockedFolderIds, openUnlockDialog, closeContextMenu]
  );

  const closeDeleteDialog = useCallback(() => {
    setNodeToDelete(null);
  }, []);

  const openRenameDialog = useCallback(
    (node: BookmarkNode) => {
      const locking = getLockingAncestor(tree, node.id, unlockedFolderIds);
      if (locking) {
        openUnlockDialog(locking, () => setNodeToRename(node));
        return;
      }
      setNodeToRename(node);
      closeContextMenu();
    },
    [tree, unlockedFolderIds, openUnlockDialog, closeContextMenu]
  );

  const closeRenameDialog = useCallback(() => {
    setNodeToRename(null);
  }, []);

  const openNoteDialog = useCallback(
    (node: BookmarkNode) => {
      setNodeToEditNote(node);
      closeContextMenu();
    },
    [closeContextMenu]
  );

  const closeNoteDialog = useCallback(() => {
    setNodeToEditNote(null);
  }, []);

  const toggleBookmarkSelection = useCallback(
    (id: string, shiftKey = false, orderedVisibleIds?: string[]) => {
      setSelectedBookmarkIds(prev => {
        const next = new Set(prev);
        if (
          shiftKey &&
          lastSelectedBookmarkIdRef.current &&
          orderedVisibleIds &&
          orderedVisibleIds.includes(lastSelectedBookmarkIdRef.current) &&
          orderedVisibleIds.includes(id)
        ) {
          const startIdx = orderedVisibleIds.indexOf(lastSelectedBookmarkIdRef.current);
          const endIdx = orderedVisibleIds.indexOf(id);
          const [from, to] = startIdx < endIdx ? [startIdx, endIdx] : [endIdx, startIdx];
          for (let i = from; i <= to; i++) {
            next.add(orderedVisibleIds[i]);
          }
        } else if (next.has(id)) {
          next.delete(id);
        } else {
          next.add(id);
        }
        return next;
      });
      lastSelectedBookmarkIdRef.current = id;
    },
    []
  );

  const selectBookmarks = useCallback((ids: string[]) => {
    setSelectedBookmarkIds(prev => {
      const next = new Set(prev);
      for (const id of ids) {
        next.add(id);
      }
      return next;
    });
  }, []);

  const clearBookmarkSelection = useCallback(() => {
    setSelectedBookmarkIds(new Set());
    lastSelectedBookmarkIdRef.current = null;
  }, []);

  const openBulkTagDialog = useCallback(
    (initialIds?: string[]) => {
      if (initialIds && initialIds.length > 0) {
        setSelectedBookmarkIds(new Set(initialIds));
      }
      setIsBulkTagOpen(true);
      closeContextMenu();
    },
    [closeContextMenu]
  );

  const closeBulkTagDialog = useCallback(() => {
    setIsBulkTagOpen(false);
  }, []);

  const openVaultSettingsDialog = useCallback(() => {
    refreshStorageStats();
    setIsVaultSettingsOpen(true);
  }, [refreshStorageStats]);

  const closeVaultSettingsDialog = useCallback(() => {
    setIsVaultSettingsOpen(false);
  }, []);

  const openImportModal = useCallback(
    (defaultDestinationId?: string | null) => {
      setIsVaultSettingsOpen(false);
      closeContextMenu();
      setImportDefaultDestinationId(
        defaultDestinationId !== undefined ? defaultDestinationId : selectedFolderId
      );
      setIsImportModalOpen(true);
    },
    [closeContextMenu, selectedFolderId]
  );

  const closeImportModal = useCallback(() => {
    setIsImportModalOpen(false);
  }, []);

  const openExportModal = useCallback(
    (folderId?: string | null) => {
      setIsVaultSettingsOpen(false);
      closeContextMenu();
      setExportInitialFolderId(folderId !== undefined ? folderId : null);
      setIsExportModalOpen(true);
    },
    [closeContextMenu]
  );

  const closeExportModal = useCallback(() => {
    setIsExportModalOpen(false);
  }, []);

  // CRUD Implementations
  const createBookmark = useCallback(
    async (
      parentId: string | null,
      title: string,
      url: string,
      favicon?: string,
      note?: string,
      tags?: string[],
      customMeta?: CustomMetadataMap
    ) => {
      if (parentId) {
        const locking = getLockingAncestor(tree, parentId, unlockedFolderIds);
        if (locking) {
          addToast(`Unlock private folder "${locking.title}" before adding links`, 'error');
          openUnlockDialog(locking);
          return null;
        }
      }
      try {
        const created = await bookmarkService.createBookmark(parentId, title, url, favicon, {
          note,
          tags,
          customMeta,
        });
        await refreshTree();
        if (parentId) expandFolder(parentId);
        addToast(`Saved "${created.title}"`, 'success');
        return created;
      } catch (err: any) {
        addToast(err.message || 'Unable to save bookmark', 'error');
        return null;
      }
    },
    [tree, unlockedFolderIds, refreshTree, expandFolder, openUnlockDialog, addToast]
  );

  const createFolder = useCallback(
    async (
      parentId: string | null,
      title: string,
      insertAfterId?: string | null,
      targetIndex?: number,
      secretConfig?: { isSecret: boolean; password?: string; unlockAfterCreate?: boolean }
    ) => {
      if (parentId) {
        const locking = getLockingAncestor(tree, parentId, unlockedFolderIds);
        if (locking) {
          addToast(`Unlock private folder "${locking.title}" first`, 'error');
          openUnlockDialog(locking);
          return null;
        }
      }

      if (secretConfig?.isSecret && !secretConfig.password?.trim()) {
        addToast('Password is required for a private folder', 'error');
        return null;
      }

      try {
        let indexToUse = targetIndex;
        if (insertAfterId) {
          if (parentId) {
            const parentNode = findNodeById(tree, parentId);
            if (parentNode && parentNode.children) {
              const afterIdx = parentNode.children.findIndex(c => c.id === insertAfterId);
              if (afterIdx !== -1) {
                indexToUse = afterIdx + 1;
              }
            }
          } else {
            const afterIdx = tree.findIndex(c => c.id === insertAfterId);
            if (afterIdx !== -1) {
              indexToUse = afterIdx + 1;
            }
          }
        }

        const created = await bookmarkService.createFolder(parentId, title, indexToUse, secretConfig);
        await refreshTree();
        if (parentId) expandFolder(parentId);

        if (secretConfig?.isSecret) {
          if (secretConfig.unlockAfterCreate) {
            expandFolder(created.id);
            setSelectedFolderId(created.id);
          }
          addToast(`Private folder "${created.title}" created (AES-GCM encrypted)`, 'success');
        } else {
          expandFolder(created.id);
          setSelectedFolderId(created.id);

          const afterItem = insertAfterId ? findNodeById(tree, insertAfterId) : null;
          if (afterItem) {
            addToast(`Folder "${created.title}" added after "${afterItem.title}"`, 'success');
          } else if (!parentId) {
            addToast(`Root folder "${created.title}" created`, 'success');
          } else {
            addToast(`Folder "${created.title}" created`, 'success');
          }
        }
        return created;
      } catch (err: any) {
        addToast(err.message || 'Unable to create folder', 'error');
        return null;
      }
    },
    [tree, unlockedFolderIds, refreshTree, expandFolder, openUnlockDialog, addToast]
  );

  const renameNode = useCallback(
    async (id: string, newTitle: string) => {
      try {
        await bookmarkService.updateBookmark(id, { title: newTitle.trim() });
        await refreshTree();
        addToast(`Renamed to "${newTitle.trim()}"`, 'success');
      } catch (err: any) {
        addToast(err.message || 'Failed to rename', 'error');
      }
    },
    [refreshTree, addToast]
  );

  const updateBookmarkNote = useCallback(
    async (id: string, note: string) => {
      try {
        const trimmed = note.trim();
        await bookmarkService.updateBookmark(id, { note: trimmed });
        await refreshTree();
        addToast(trimmed ? 'Note saved for bookmark' : 'Note cleared', 'success');
      } catch (err: any) {
        addToast(err.message || 'Failed to save note', 'error');
      }
    },
    [refreshTree, addToast]
  );

  const updateBookmarkTags = useCallback(
    async (id: string, tags: string[]) => {
      try {
        await bookmarkService.updateBookmark(id, { tags });
        await refreshTree();
        addToast('Tags updated', 'success');
      } catch (err: any) {
        addToast(err.message || 'Failed to update tags', 'error');
      }
    },
    [refreshTree, addToast]
  );

  const bulkUpdateBookmarkTags = useCallback(
    async (ids: string[], tagsToAdd: string[], tagsToRemove: string[]): Promise<number> => {
      try {
        const result = await bookmarkService.bulkUpdateTags(ids, {
          addTags: tagsToAdd,
          removeTags: tagsToRemove,
        });
        await refreshTree();
        if (result.updatedCount > 0) {
          addToast(
            `Updated tags on ${result.updatedCount} bookmark${
              result.updatedCount === 1 ? '' : 's'
            }`,
            'success'
          );
        } else {
          addToast('No tag changes were needed for the selected bookmarks', 'info');
        }
        return result.updatedCount;
      } catch (err: any) {
        addToast(err.message || 'Failed to update tags in bulk', 'error');
        return 0;
      }
    },
    [refreshTree, addToast]
  );

  const updateNodeCustomMeta = useCallback(
    async (id: string, customMeta: CustomMetadataMap) => {
      try {
        await bookmarkService.updateBookmark(id, { customMeta });
        await refreshTree();
        addToast('Custom metadata updated', 'success');
      } catch (err: any) {
        addToast(err.message || 'Failed to update metadata', 'error');
      }
    },
    [refreshTree, addToast]
  );

  const deleteNode = useCallback(
    async (id: string) => {
      try {
        const node = findNodeById(tree, id);
        const name = node?.title || 'Item';
        await bookmarkService.deleteBookmark(id);
        await refreshTree();
        if (selectedNodeId === id) setSelectedNodeId(null);
        if (selectedFolderId === id) {
          setSelectedFolderId(findDefaultWritableFolderId(tree, unlockedFolderIds));
        }
        addToast(`${node?.type === 'folder' ? 'Folder' : 'Bookmark'} "${name}" deleted`, 'success');
      } catch (err: any) {
        addToast(err.message || 'Failed to delete item', 'error');
      }
    },
    [tree, unlockedFolderIds, refreshTree, selectedNodeId, selectedFolderId, addToast]
  );

  const moveNode = useCallback(
    async (id: string, destParentId: string | null, index?: number): Promise<boolean> => {
      if (id === destParentId) {
        addToast('Cannot move an item into itself', 'error');
        return false;
      }

      const sourceLocking = getLockingAncestor(tree, id, unlockedFolderIds);
      if (sourceLocking) {
        addToast(`Unlock private folder "${sourceLocking.title}" first`, 'error');
        openUnlockDialog(sourceLocking);
        return false;
      }

      if (destParentId) {
        const destLocking = getLockingAncestor(tree, destParentId, unlockedFolderIds);
        if (destLocking) {
          addToast(
            `Unlock private folder "${destLocking.title}" before moving items into it`,
            'error'
          );
          openUnlockDialog(destLocking);
          return false;
        }
      }

      if (isDescendant(tree, id, destParentId || '')) {
        addToast('Cannot move a folder into its own subfolder', 'error');
        return false;
      }

      try {
        await bookmarkService.moveBookmark(id, destParentId, index);
        await refreshTree();
        if (destParentId) expandFolder(destParentId);
        addToast('Item moved successfully', 'success');
        return true;
      } catch (err: any) {
        addToast(err.message || 'Failed to move item', 'error');
        return false;
      }
    },
    [tree, unlockedFolderIds, refreshTree, expandFolder, openUnlockDialog, addToast]
  );

  const toggleFavorite = useCallback(
    async (id: string) => {
      const node = findNodeById(tree, id);
      if (!node) return;
      const nextFav = !node.favorite;
      try {
        await bookmarkService.updateBookmark(id, { favorite: nextFav });
        await refreshTree();
        addToast(nextFav ? 'Added to favorites' : 'Removed from favorites', 'info');
      } catch (err: any) {
        addToast(err.message || 'Failed to update favorite', 'error');
      }
    },
    [tree, refreshTree, addToast]
  );

  const openBookmark = useCallback(
    (url?: string, newTab = true, nodeId?: string) => {
      const targetUrl = normalizeBookmarkUrl(url);
      if (!targetUrl) return;

      const node = nodeId
        ? findNodeById(tree, nodeId)
        : url
        ? findFirstBookmarkByUrl(tree, url)
        : null;

      if (node && node.type === 'bookmark') {
        bookmarkService
          .updateBookmark(node.id, { visitCount: (node.visitCount || 0) + 1 })
          .then(() => refreshTree())
          .catch(() => {});
      }

      browserTabService.openUrl(targetUrl, newTab);
    },
    [tree, refreshTree]
  );

  const openAllFolderTabs = useCallback(
    async (
      folderId: string,
      options?: {
        includeSubfolders?: boolean;
        incognito?: boolean;
        newWindow?: boolean;
        windowId?: number;
      }
    ): Promise<number> => {
      const folder = findNodeById(tree, folderId);
      if (!folder || folder.type !== 'folder') {
        addToast('Folder not found', 'error');
        return 0;
      }

      const locking = getLockingAncestor(tree, folderId, unlockedFolderIds);
      if (locking) {
        addToast(`Unlock private folder "${locking.title}" first`, 'info');
        openUnlockDialog(locking);
        return 0;
      }

      const bookmarks = collectFolderBookmarks(
        folder,
        Boolean(options?.includeSubfolders),
        unlockedFolderIds
      );
      const validUrls = bookmarks
        .map(b => normalizeBookmarkUrl(b.url))
        .filter((u): u is string => Boolean(u));

      if (validUrls.length === 0) {
        addToast(`No openable links in "${folder.title}"`, 'info');
        return 0;
      }

      try {
        const openedCount = await browserTabService.openMultipleUrls(validUrls, options);

        if (options?.incognito && !browserTabService.isExtensionTabsAvailable()) {
          addToast(
            `Launched ${openedCount} link${openedCount === 1 ? '' : 's'} from "${folder.title}". Opening a dedicated Incognito window requires the compiled browser extension.`,
            'info'
          );
        } else if (options?.incognito) {
          addToast(
            `Opened ${openedCount} tab${openedCount === 1 ? '' : 's'} from "${folder.title}" in a Private window`,
            'success'
          );
        } else {
          addToast(
            `Opened ${openedCount} tab${openedCount === 1 ? '' : 's'} from "${folder.title}"${
              isIncognito ? ' in Private window' : ''
            }`,
            'success'
          );
        }
        return openedCount;
      } catch (err: any) {
        const msg = String(err?.message || err || '');
        if (msg.toLowerCase().includes('incognito') || msg.toLowerCase().includes('private')) {
          addToast(
            'Private/Incognito access is disabled in extension settings.',
            'error'
          );
        } else {
          addToast(msg || 'Failed to open folder tabs', 'error');
        }
        return 0;
      }
    },
    [tree, isIncognito, unlockedFolderIds, openUnlockDialog, addToast]
  );

  // Drag and drop handler
  const handleDrop = useCallback(
    async (sourceId: string, targetId: string, position: 'inside' | 'before' | 'after') => {
      if (sourceId === targetId) return;

      const targetNode = findNodeById(tree, targetId);
      const sourceNode = findNodeById(tree, sourceId);
      if (!targetNode || !sourceNode) return;

      if (sourceNode.type === 'folder' && isDescendant(tree, sourceId, targetId)) {
        addToast('Cannot drop a folder into its own descendant', 'error');
        return;
      }

      if (position === 'inside') {
        if (targetNode.type !== 'folder') return;
        await moveNode(sourceId, targetNode.id);
      } else {
        const destParentId = targetNode.parentId || null;
        const parentNode = destParentId ? findNodeById(tree, destParentId) : null;
        const children = parentNode?.children || tree;
        const targetIdx = children.findIndex(c => c.id === targetId);
        const sourceIdx = children.findIndex(c => c.id === sourceId);

        let newIdx = targetIdx;
        const isSameParent = sourceNode.parentId === destParentId;

        if (position === 'after') {
          if (isSameParent && sourceIdx !== -1 && sourceIdx < targetIdx) {
            newIdx = targetIdx;
          } else {
            newIdx = targetIdx + 1;
          }
        } else if (position === 'before') {
          if (isSameParent && sourceIdx !== -1 && sourceIdx < targetIdx) {
            newIdx = Math.max(0, targetIdx - 1);
          } else {
            newIdx = targetIdx;
          }
        }

        await moveNode(sourceId, destParentId, newIdx);
      }
    },
    [tree, moveNode, addToast]
  );

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeContextMenu();
        closeAddBookmarkDialog();
        closeCreateFolderDialog();
        closeMoveDialog();
        closeDeleteDialog();
        closeRenameDialog();
        closeNoteDialog();
        closeBulkTagDialog();
        closeUnlockDialog();
        closeVaultSettingsDialog();
        closeImportModal();
        closeExportModal();
      }

      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        openAddBookmarkDialog();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    closeContextMenu,
    closeAddBookmarkDialog,
    closeCreateFolderDialog,
    closeMoveDialog,
    closeDeleteDialog,
    closeRenameDialog,
    closeNoteDialog,
    closeBulkTagDialog,
    closeUnlockDialog,
    closeVaultSettingsDialog,
    closeImportModal,
    closeExportModal,
    openAddBookmarkDialog,
  ]);

  const value = useMemo(
    () => ({
      tree,
      loading,
      error,
      refreshTree,
      selectedFolderId,
      setSelectedFolderId,
      selectedNodeId,
      setSelectedNodeId,
      selectedNode,
      lastPopupFolderId,
      setLastPopupFolderId,
      expandedFolderIds,
      toggleFolder,
      expandFolder,
      expandAll,
      collapseAll,
      searchQuery,
      setSearchQuery,
      searchResults,
      activeFilter,
      setActiveFilter,
      focusedFolderId,
      setFocusedFolderId,
      clearFocusedFolder,
      isIncognito,
      storageStats,
      refreshStorageStats,
      storagePreference,
      setStoragePreference,
      resetToDefaultDatabase,
      exportDatabaseBackup,
      inspectBackupFile,
      importDatabaseBackup,
      importEncryptedDatabaseBackup,
      inspectExportScope,
      verifyExportFolderPassword,
      executeBookmarkExport,
      getVaultNormalizedUrls,
      executeBrowserBookmarkImport,
      createBookmark,
      createFolder,
      renameNode,
      deleteNode,
      moveNode,
      toggleFavorite,
      updateBookmarkTags,
      bulkUpdateBookmarkTags,
      updateNodeCustomMeta,
      openBookmark,
      openAllFolderTabs,
      selectedBookmarkIds,
      toggleBookmarkSelection,
      selectBookmarks,
      clearBookmarkSelection,
      dragItem,
      setDragItem,
      dropTarget,
      setDropTarget,
      handleDrop,
      contextMenu,
      openContextMenu,
      closeContextMenu,
      isAddBookmarkOpen,
      addBookmarkParentId,
      addBookmarkPrefill,
      openAddBookmarkDialog,
      closeAddBookmarkDialog,
      isCreateFolderOpen,
      createFolderParentId,
      createFolderInsertAfterId,
      openCreateFolderDialog,
      closeCreateFolderDialog,
      nodeToMove,
      openMoveDialog,
      closeMoveDialog,
      nodeToDelete,
      openDeleteDialog,
      closeDeleteDialog,
      nodeToRename,
      openRenameDialog,
      closeRenameDialog,
      nodeToEditNote,
      openNoteDialog,
      closeNoteDialog,
      updateBookmarkNote,
      isBulkTagOpen,
      openBulkTagDialog,
      closeBulkTagDialog,
      isVaultSettingsOpen,
      openVaultSettingsDialog,
      closeVaultSettingsDialog,
      isImportModalOpen,
      importDefaultDestinationId,
      openImportModal,
      closeImportModal,
      isExportModalOpen,
      exportInitialFolderId,
      openExportModal,
      closeExportModal,
      unlockedFolderIds,
      autoLockMinutes,
      setAutoLockMinutes,
      folderToUnlock,
      openUnlockDialog,
      closeUnlockDialog,
      unlockFolder,
      lockFolder,
      lockAllSecretFolders,
      isDetailsOpen,
      setIsDetailsOpen,
      theme,
      setTheme,
      toggleTheme,
      toasts,
      addToast,
      removeToast,
    }),
    [
      tree,
      loading,
      error,
      refreshTree,
      selectedFolderId,
      selectedNodeId,
      selectedNode,
      lastPopupFolderId,
      setLastPopupFolderId,
      expandedFolderIds,
      toggleFolder,
      expandFolder,
      expandAll,
      collapseAll,
      searchQuery,
      searchResults,
      activeFilter,
      focusedFolderId,
      clearFocusedFolder,
      isIncognito,
      storageStats,
      refreshStorageStats,
      storagePreference,
      setStoragePreference,
      resetToDefaultDatabase,
      exportDatabaseBackup,
      inspectBackupFile,
      importDatabaseBackup,
      importEncryptedDatabaseBackup,
      inspectExportScope,
      verifyExportFolderPassword,
      executeBookmarkExport,
      getVaultNormalizedUrls,
      executeBrowserBookmarkImport,
      createBookmark,
      createFolder,
      renameNode,
      deleteNode,
      moveNode,
      toggleFavorite,
      updateBookmarkTags,
      bulkUpdateBookmarkTags,
      updateNodeCustomMeta,
      openBookmark,
      openAllFolderTabs,
      selectedBookmarkIds,
      toggleBookmarkSelection,
      selectBookmarks,
      clearBookmarkSelection,
      dragItem,
      dropTarget,
      handleDrop,
      contextMenu,
      openContextMenu,
      closeContextMenu,
      isAddBookmarkOpen,
      addBookmarkParentId,
      addBookmarkPrefill,
      openAddBookmarkDialog,
      closeAddBookmarkDialog,
      isCreateFolderOpen,
      createFolderParentId,
      createFolderInsertAfterId,
      openCreateFolderDialog,
      closeCreateFolderDialog,
      nodeToMove,
      openMoveDialog,
      closeMoveDialog,
      nodeToDelete,
      openDeleteDialog,
      closeDeleteDialog,
      nodeToRename,
      openRenameDialog,
      closeRenameDialog,
      nodeToEditNote,
      openNoteDialog,
      closeNoteDialog,
      updateBookmarkNote,
      isBulkTagOpen,
      openBulkTagDialog,
      closeBulkTagDialog,
      isVaultSettingsOpen,
      openVaultSettingsDialog,
      closeVaultSettingsDialog,
      isImportModalOpen,
      importDefaultDestinationId,
      openImportModal,
      closeImportModal,
      isExportModalOpen,
      exportInitialFolderId,
      openExportModal,
      closeExportModal,
      unlockedFolderIds,
      autoLockMinutes,
      setAutoLockMinutes,
      folderToUnlock,
      openUnlockDialog,
      closeUnlockDialog,
      unlockFolder,
      lockFolder,
      lockAllSecretFolders,
      isDetailsOpen,
      theme,
      setTheme,
      toggleTheme,
      toasts,
      addToast,
      removeToast,
    ]
  );

  return <BookmarkContext.Provider value={value}>{children}</BookmarkContext.Provider>;
};

export const useBookmarks = () => {
  const context = useContext(BookmarkContext);
  if (!context) {
    throw new Error('useBookmarks must be used within a BookmarkProviderComponent');
  }
  return context;
};
