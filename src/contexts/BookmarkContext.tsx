import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  BookmarkNode,
  SidebarFilter,
  ToastInfo,
  ContextMenuState,
  DragItem,
  DropTarget,
  ExtensionViewMode,
  BrowserTarget,
} from '../types/bookmark';
import { bookmarkService } from '../services/bookmarkService';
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
} from '../utils/treeUtils';
import { hashPassword, verifyPassword } from '../utils/passwordUtils';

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

  // Extension Context & Views
  viewMode: ExtensionViewMode;
  setViewMode: (mode: ExtensionViewMode) => void;
  browserTarget: BrowserTarget;
  setBrowserTarget: (target: BrowserTarget) => void;
  resetToMockDefaults: () => void;
  isIncognito: boolean;
  simulatedIncognito: boolean;
  setSimulatedIncognito: (val: boolean) => void;

  // CRUD Operations
  createBookmark: (parentId: string | null, title: string, url: string, favicon?: string, note?: string) => Promise<BookmarkNode | null>;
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
  openBookmark: (url?: string, newTab?: boolean) => void;
  openAllFolderTabs: (
    folderId: string,
    options?: {
      includeSubfolders?: boolean;
      incognito?: boolean;
      newWindow?: boolean;
      windowId?: number;
    }
  ) => Promise<number>;

  // Drag and Drop
  dragItem: DragItem | null;
  setDragItem: (item: DragItem | null) => void;
  dropTarget: DropTarget | null;
  setDropTarget: (target: DropTarget | null) => void;
  handleDrop: (sourceId: string, targetId: string, position: 'inside' | 'before' | 'after') => Promise<void>;

  // Context Menu
  contextMenu: ContextMenuState;
  openContextMenu: (e: React.MouseEvent, node: BookmarkNode | null, isBackground?: boolean) => void;
  closeContextMenu: () => void;

  // Dialog Controls
  isAddBookmarkOpen: boolean;
  addBookmarkParentId: string | null;
  openAddBookmarkDialog: (parentId?: string | null) => void;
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

  // Secret Folder Lock / Unlock
  unlockedFolderIds: Set<string>;
  folderToUnlock: BookmarkNode | null;
  openUnlockDialog: (folder: BookmarkNode, onUnlocked?: () => void) => void;
  closeUnlockDialog: () => void;
  unlockFolder: (folderId: string, password: string) => Promise<boolean>;
  lockFolder: (folderId: string) => void;

  isDetailsOpen: boolean;
  setIsDetailsOpen: (open: boolean) => void;

  // Theme
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
  toggleTheme: () => void;

  // Toasts
  toasts: ToastInfo[];
  addToast: (message: string, type?: 'success' | 'error' | 'info', action?: { label: string; onClick: () => void }) => void;
  removeToast: (id: string) => void;
}

const BookmarkContext = createContext<BookmarkContextType | undefined>(undefined);

export const BookmarkProviderComponent: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [tree, setTree] = useState<BookmarkNode[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedFolderId, setSelectedFolderId] = useState<string | null>('root-bookmarks');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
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
  const appliedInitialUrlFolderRef = useRef<boolean>(false);
  const clearFocusedFolder = useCallback(() => {
    setFocusedFolderId(null);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.delete('folderId');
      url.searchParams.delete('view');
      window.history.replaceState({}, '', url.toString());
    }
  }, []);
  const [viewMode, setViewMode] = useState<ExtensionViewMode>('manager');
  const [browserTarget, setBrowserTargetState] = useState<BrowserTarget>(bookmarkService.getActiveTarget());
  const [extensionIncognito, setExtensionIncognito] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      return Boolean(
        window.chrome?.extension?.inIncognitoContext ||
          window.browser?.extension?.inIncognitoContext
      );
    }
    return false;
  });
  const [simulatedIncognito, setSimulatedIncognito] = useState<boolean>(false);
  const isIncognito = extensionIncognito || simulatedIncognito;

  // Detect Incognito / Private Window context accurately even in spanning mode
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let cancelled = false;

    const detectIncognito = async () => {
      try {
        if (
          window.chrome?.extension?.inIncognitoContext ||
          window.browser?.extension?.inIncognitoContext
        ) {
          if (!cancelled) setExtensionIncognito(true);
          return;
        }

        const browserApi = window.browser;
        if (browserApi?.tabs?.query) {
          const tabs = await browserApi.tabs.query({ active: true, currentWindow: true });
          if (!cancelled && tabs?.[0]?.incognito) {
            setExtensionIncognito(true);
            return;
          }
        }
        if (browserApi?.windows?.getCurrent) {
          const win = await browserApi.windows.getCurrent();
          if (!cancelled && win?.incognito) {
            setExtensionIncognito(true);
            return;
          }
        }

        const chromeApi = window.chrome;
        if (chromeApi?.tabs?.query) {
          chromeApi.tabs.query({ active: true, currentWindow: true }, (tabs) => {
            if (!cancelled && !chromeApi.runtime?.lastError && tabs?.[0]?.incognito) {
              setExtensionIncognito(true);
            }
          });
        }
        if (chromeApi?.windows?.getCurrent) {
          chromeApi.windows.getCurrent((win) => {
            if (!cancelled && !chromeApi.runtime?.lastError && win?.incognito) {
              setExtensionIncognito(true);
            }
          });
        }
      } catch {
        // Ignore outside extension context
      }
    };

    detectIncognito();
    return () => {
      cancelled = true;
    };
  }, []);

  // Theme (Dark / Light)
  const [theme, setThemeState] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('bookmark_manager_theme');
      if (saved === 'light' || saved === 'dark') return saved;
      if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
        return 'light';
      }
    }
    return 'dark';
  });

  const setTheme = useCallback((newTheme: 'dark' | 'light') => {
    setThemeState(newTheme);
    try {
      localStorage.setItem('bookmark_manager_theme', newTheme);
    } catch {}
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState(prev => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('bookmark_manager_theme', next);
      } catch {}
      return next;
    });
  }, []);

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

  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState<boolean>(false);
  const [createFolderParentId, setCreateFolderParentId] = useState<string | null>(null);
  const [createFolderInsertAfterId, setCreateFolderInsertAfterId] = useState<string | null>(null);

  const [nodeToMove, setNodeToMove] = useState<BookmarkNode | null>(null);
  const [nodeToDelete, setNodeToDelete] = useState<BookmarkNode | null>(null);
  const [nodeToRename, setNodeToRename] = useState<BookmarkNode | null>(null);
  const [nodeToEditNote, setNodeToEditNote] = useState<BookmarkNode | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState<boolean>(false);

  // Secret folder unlock state (session-only in memory)
  const [unlockedFolderIds, setUnlockedFolderIds] = useState<Set<string>>(() => new Set());
  const [folderToUnlock, setFolderToUnlock] = useState<BookmarkNode | null>(null);
  const pendingUnlockCallbackRef = useRef<(() => void) | null>(null);

  // Toasts
  const [toasts, setToasts] = useState<ToastInfo[]>([]);

  const addToast = useCallback(
    (message: string, type: 'success' | 'error' | 'info' = 'success', action?: { label: string; onClick: () => void }) => {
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

  const refreshTree = useCallback(async () => {
    try {
      setLoading(true);
      const data = await bookmarkService.getBookmarkTree();
      setTree(data);

      const urlFolderId =
        !appliedInitialUrlFolderRef.current && typeof window !== 'undefined'
          ? new URLSearchParams(window.location.search).get('folderId')
          : null;

      if (urlFolderId) {
        appliedInitialUrlFolderRef.current = true;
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
      } else {
        appliedInitialUrlFolderRef.current = true;
        setSelectedFolderId(prev => {
          if (prev && findNodeById(data, prev)) return prev;
          return findDefaultWritableFolderId(data, unlockedFolderIds);
        });
      }

      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to load bookmark tree');
      addToast('Failed to load bookmarks', 'error');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    refreshTree();
  }, [refreshTree]);

  const setBrowserTarget = useCallback(
    (target: BrowserTarget) => {
      bookmarkService.setActiveTarget(target);
      setBrowserTargetState(target);
      refreshTree();
      addToast(`Switched active provider to ${target.toUpperCase()}`, 'info');
    },
    [refreshTree, addToast]
  );

  const resetToMockDefaults = useCallback(() => {
    const defaultData = bookmarkService.resetMockData();
    setTree(defaultData);
    setUnlockedFolderIds(new Set());
    setExpandedFolderIds(new Set(['root-bookmarks', 'folder-dev', 'folder-react', 'folder-projects']));
    setSelectedFolderId('root-bookmarks');
    addToast('Restored sample bookmark hierarchy', 'success');
  }, [addToast]);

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
    setExpandedFolderIds(new Set(['root-bookmarks']));
    addToast('Collapsed all folders', 'info');
  }, [addToast]);

  // Search Results memo (never exposes contents of locked secret folders)
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchTree(tree, searchQuery, unlockedFolderIds);
  }, [tree, searchQuery, unlockedFolderIds]);

  // Context Menu
  const openContextMenu = useCallback((e: React.MouseEvent, node: BookmarkNode | null, isBackground = false) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({
      isOpen: true,
      x: e.clientX,
      y: e.clientY,
      node,
      isBackground,
    });
  }, []);

  const closeContextMenu = useCallback(() => {
    setContextMenu(prev => ({ ...prev, isOpen: false }));
  }, []);

  // Unlock / Lock secret folder controls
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
      if (!folder.isSecret) {
        setUnlockedFolderIds(prev => new Set(prev).add(folderId));
        return true;
      }

      const valid = await verifyPassword(password, folder.passwordHash, folder.passwordSalt);
      if (!valid) {
        return false;
      }

      setUnlockedFolderIds(prev => {
        const next = new Set(prev);
        next.add(folderId);
        return next;
      });
      setExpandedFolderIds(prev => {
        const next = new Set(prev);
        next.add(folderId);
        return next;
      });
      setSelectedFolderId(folderId);
      addToast(`Secret folder "${folder.title}" unlocked`, 'success');

      const callback = pendingUnlockCallbackRef.current;
      pendingUnlockCallbackRef.current = null;
      if (callback) {
        callback();
      }
      return true;
    },
    [tree, addToast]
  );

  const lockFolder = useCallback(
    (folderId: string) => {
      const folder = findNodeById(tree, folderId);
      if (!folder) return;

      // Also lock & collapse any descendant folders inside this secret folder
      const idsToLock = new Set<string>();
      const collectIds = (node: BookmarkNode) => {
        if (node.type === 'folder') {
          idsToLock.add(node.id);
          node.children?.forEach(collectIds);
        }
      };
      collectIds(folder);

      setUnlockedFolderIds(prev => {
        const next = new Set(prev);
        idsToLock.forEach(id => next.delete(id));
        return next;
      });

      setExpandedFolderIds(prev => {
        const next = new Set(prev);
        idsToLock.forEach(id => next.delete(id));
        return next;
      });

      if (selectedNodeId && isDescendant(tree, folderId, selectedNodeId) && selectedNodeId !== folderId) {
        setSelectedNodeId(folderId);
      }

      closeContextMenu();
      addToast(`Secret folder "${folder.title}" locked`, 'info');
    },
    [tree, selectedNodeId, closeContextMenu, addToast]
  );

  // Dialog helper functions
  const openAddBookmarkDialog = useCallback(
    (parentId?: string | null) => {
      const targetParent = parentId !== undefined ? parentId : selectedFolderId || 'root-bookmarks';
      if (targetParent) {
        const locking = getLockingAncestor(tree, targetParent, unlockedFolderIds);
        if (locking) {
          openUnlockDialog(locking, () => {
            setAddBookmarkParentId(targetParent);
            setIsAddBookmarkOpen(true);
          });
          return;
        }
      }
      setAddBookmarkParentId(targetParent);
      setIsAddBookmarkOpen(true);
      closeContextMenu();
    },
    [tree, selectedFolderId, unlockedFolderIds, openUnlockDialog, closeContextMenu]
  );

  const closeAddBookmarkDialog = useCallback(() => {
    setIsAddBookmarkOpen(false);
    setAddBookmarkParentId(null);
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

  const openNoteDialog = useCallback((node: BookmarkNode) => {
    setNodeToEditNote(node);
    closeContextMenu();
  }, [closeContextMenu]);

  const closeNoteDialog = useCallback(() => {
    setNodeToEditNote(null);
  }, []);

  // CRUD Implementations
  const createBookmark = useCallback(
    async (parentId: string | null, title: string, url: string, favicon?: string, note?: string) => {
      if (parentId) {
        const locking = getLockingAncestor(tree, parentId, unlockedFolderIds);
        if (locking) {
          addToast(`Unlock secret folder "${locking.title}" before adding bookmarks`, 'error');
          openUnlockDialog(locking);
          return null;
        }
      }
      try {
        const created = await bookmarkService.createBookmark(parentId, title, url, favicon, undefined, note);
        await refreshTree();
        if (parentId) expandFolder(parentId);
        addToast(`Bookmark "${created.title}" added`, 'success');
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
          addToast(`Unlock secret folder "${locking.title}" first`, 'error');
          openUnlockDialog(locking);
          return null;
        }
      }

      if (secretConfig?.isSecret && !secretConfig.password?.trim()) {
        addToast('Password is required for a secret folder', 'error');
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

        let secretOptions: { isSecret?: boolean; passwordHash?: string; passwordSalt?: string } | undefined;
        if (secretConfig?.isSecret && secretConfig.password) {
          const { hash, salt } = await hashPassword(secretConfig.password);
          secretOptions = {
            isSecret: true,
            passwordHash: hash,
            passwordSalt: salt,
          };
        }

        const created = await bookmarkService.createFolder(parentId, title, indexToUse, secretOptions);
        await refreshTree();
        if (parentId) expandFolder(parentId);

        if (secretConfig?.isSecret) {
          if (secretConfig.unlockAfterCreate) {
            setUnlockedFolderIds(prev => new Set(prev).add(created.id));
            expandFolder(created.id);
            setSelectedFolderId(created.id);
          }
          addToast(`Secret folder "${created.title}" created (password-protected)`, 'success');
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

  const deleteNode = useCallback(
    async (id: string) => {
      try {
        const node = findNodeById(tree, id);
        const name = node?.title || 'Item';
        await bookmarkService.deleteBookmark(id);
        await refreshTree();
        if (selectedNodeId === id) setSelectedNodeId(null);
        if (selectedFolderId === id) setSelectedFolderId('root-bookmarks');
        addToast(`${node?.type === 'folder' ? 'Folder' : 'Bookmark'} "${name}" deleted`, 'success');
      } catch (err: any) {
        addToast(err.message || 'Failed to delete item', 'error');
      }
    },
    [tree, refreshTree, selectedNodeId, selectedFolderId, addToast]
  );

  const moveNode = useCallback(
    async (id: string, destParentId: string | null, index?: number): Promise<boolean> => {
      if (id === destParentId) {
        addToast('Cannot move an item into itself', 'error');
        return false;
      }

      const sourceLocking = getLockingAncestor(tree, id, unlockedFolderIds);
      if (sourceLocking) {
        addToast(`Unlock secret folder "${sourceLocking.title}" first`, 'error');
        openUnlockDialog(sourceLocking);
        return false;
      }

      if (destParentId) {
        const destLocking = getLockingAncestor(tree, destParentId, unlockedFolderIds);
        if (destLocking) {
          addToast(`Unlock secret folder "${destLocking.title}" before moving items into it`, 'error');
          openUnlockDialog(destLocking);
          return false;
        }
      }

      // Check if moving a folder into its descendant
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
    (url?: string, newTab = true) => {
      const targetUrl = normalizeBookmarkUrl(url);
      if (!targetUrl) return;

      // Update visit count optimistically
      const node = tree.find(n => n.url === url);
      if (node) {
        bookmarkService.updateBookmark(node.id, { visitCount: (node.visitCount || 0) + 1 });
      }

      const browserTabs = typeof window !== 'undefined' ? window.browser?.tabs : undefined;
      const chromeTabs = typeof window !== 'undefined' ? window.chrome?.tabs : undefined;

      if (newTab) {
        if (browserTabs?.create) {
          const browserWindows = window.browser?.windows;
          if (browserWindows?.getCurrent) {
            browserWindows
              .getCurrent()
              .then(win => browserTabs.create({ url: targetUrl, windowId: win?.id }))
              .catch(() => browserTabs.create({ url: targetUrl }));
          } else {
            browserTabs.create({ url: targetUrl });
          }
          return;
        }
        if (chromeTabs?.create) {
          const chromeWindows = window.chrome?.windows;
          if (chromeWindows?.getCurrent) {
            chromeWindows.getCurrent(win => {
              chromeTabs.create({ url: targetUrl, windowId: win?.id });
            });
          } else {
            chromeTabs.create({ url: targetUrl });
          }
          return;
        }

        const anchor = document.createElement('a');
        anchor.href = targetUrl;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
      } else {
        window.location.href = targetUrl;
      }
    },
    [tree]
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
        addToast(`Unlock secret folder "${locking.title}" first`, 'info');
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
        addToast(`No openable bookmarks in "${folder.title}"`, 'info');
        return 0;
      }

      const browserApi = typeof window !== 'undefined' ? window.browser : undefined;
      const chromeApi = typeof window !== 'undefined' ? window.chrome : undefined;

      // 1. Firefox WebExtension API
      if (browserApi?.tabs?.create) {
        try {
          if (options?.incognito || options?.newWindow) {
            if (!browserApi.windows?.create) {
              addToast('Window API unavailable in this browser context', 'error');
              return 0;
            }
            await browserApi.windows.create({
              url: validUrls,
              incognito: Boolean(options?.incognito),
            });
            addToast(
              `Opened ${validUrls.length} tab${validUrls.length === 1 ? '' : 's'} from "${folder.title}" in ${
                options?.incognito ? 'a Private window' : 'a new window'
              }`,
              'success'
            );
            return validUrls.length;
          }

          let targetWindowId = options?.windowId;
          if (targetWindowId === undefined && browserApi.windows?.getCurrent) {
            const currentWin = await browserApi.windows.getCurrent();
            targetWindowId = currentWin?.id;
          }

          let openedCount = 0;
          for (const tabUrl of validUrls) {
            await browserApi.tabs.create({
              url: tabUrl,
              windowId: targetWindowId,
              active: false,
            });
            openedCount++;
          }

          addToast(
            `Opened ${openedCount} tab${openedCount === 1 ? '' : 's'} from "${folder.title}"${
              isIncognito ? ' in Private window' : ''
            }`,
            'success'
          );
          return openedCount;
        } catch (err: any) {
          const msg = String(err?.message || err || '');
          if (msg.toLowerCase().includes('private') || msg.toLowerCase().includes('incognito')) {
            addToast(
              'Private Window access is disabled. Enable "Run in Private Windows" for this extension in about:addons.',
              'error'
            );
          } else {
            addToast(msg || 'Failed to open folder tabs in Firefox', 'error');
          }
          return 0;
        }
      }

      // 2. Chrome / Chromium Extension API
      if (chromeApi?.tabs?.create) {
        const getCurrentWin = (): Promise<{ id?: number; incognito?: boolean } | undefined> =>
          new Promise((resolve) => {
            if (!chromeApi.windows?.getCurrent) return resolve(undefined);
            chromeApi.windows.getCurrent((win) => {
              if (chromeApi.runtime?.lastError) return resolve(undefined);
              resolve(win);
            });
          });

        const createChromeWindow = (createData: { url: string | string[]; incognito?: boolean }) =>
          new Promise<void>((resolve, reject) => {
            if (!chromeApi.windows?.create) {
              return reject(new Error('Window API unavailable'));
            }
            chromeApi.windows.create(createData, () => {
              if (chromeApi.runtime?.lastError) {
                return reject(new Error(chromeApi.runtime.lastError.message));
              }
              resolve();
            });
          });

        const createChromeTab = (createData: { url: string; windowId?: number; active?: boolean }) =>
          new Promise<void>((resolve, reject) => {
            chromeApi.tabs.create(createData, () => {
              if (chromeApi.runtime?.lastError) {
                return reject(new Error(chromeApi.runtime.lastError.message));
              }
              resolve();
            });
          });

        try {
          if (options?.incognito || options?.newWindow) {
            await createChromeWindow({
              url: validUrls,
              incognito: Boolean(options?.incognito),
            });
            addToast(
              `Opened ${validUrls.length} tab${validUrls.length === 1 ? '' : 's'} from "${folder.title}" in ${
                options?.incognito ? 'an Incognito window' : 'a new window'
              }`,
              'success'
            );
            return validUrls.length;
          }

          let targetWindowId = options?.windowId;
          if (targetWindowId === undefined) {
            const currentWin = await getCurrentWin();
            targetWindowId = currentWin?.id;
          }

          let openedCount = 0;
          for (const tabUrl of validUrls) {
            await createChromeTab({
              url: tabUrl,
              windowId: targetWindowId,
              active: false,
            });
            openedCount++;
          }

          addToast(
            `Opened ${openedCount} tab${openedCount === 1 ? '' : 's'} from "${folder.title}"${
              isIncognito ? ' in Incognito window' : ''
            }`,
            'success'
          );
          return openedCount;
        } catch (err: any) {
          const msg = String(err?.message || err || '');
          if (msg.toLowerCase().includes('incognito') || msg.toLowerCase().includes('permission')) {
            addToast(
              'Incognito access is disabled. Enable "Allow in Incognito" for this extension in chrome://extensions.',
              'error'
            );
          } else {
            addToast(msg || 'Failed to open folder tabs in Chrome', 'error');
          }
          return 0;
        }
      }

      // 3. Standalone Web / Simulator fallback
      let openedCount = 0;
      for (const tabUrl of validUrls) {
        const anchor = document.createElement('a');
        anchor.href = tabUrl;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);
        openedCount++;
      }

      if (options?.incognito) {
        addToast(
          `Launched ${openedCount} link${openedCount === 1 ? '' : 's'} from "${folder.title}". Opening a dedicated Incognito window requires the compiled browser extension.`,
          'info'
        );
      } else {
        addToast(
          `Opened ${openedCount} link${openedCount === 1 ? '' : 's'} from "${folder.title}"`,
          'success'
        );
      }
      return openedCount;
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
        // Target's parent is destination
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
      // Escape closes dialogs and menus
      if (e.key === 'Escape') {
        closeContextMenu();
        closeAddBookmarkDialog();
        closeCreateFolderDialog();
        closeMoveDialog();
        closeDeleteDialog();
        closeRenameDialog();
        closeUnlockDialog();
      }

      // Ctrl/Cmd + Shift + B -> Toggle view mode or open manager
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setViewMode(prev => (prev === 'manager' ? 'popup' : 'manager'));
        addToast('Toggled Bookmark Manager / Extension Popup preview', 'info');
      }

      // Ctrl/Cmd + Shift + D -> Quick Add Bookmark Dialog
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
    closeUnlockDialog,
    openAddBookmarkDialog,
    addToast,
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
      viewMode,
      setViewMode,
      browserTarget,
      setBrowserTarget,
      resetToMockDefaults,
      isIncognito,
      simulatedIncognito,
      setSimulatedIncognito,
      createBookmark,
      createFolder,
      renameNode,
      deleteNode,
      moveNode,
      toggleFavorite,
      openBookmark,
      openAllFolderTabs,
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
      unlockedFolderIds,
      folderToUnlock,
      openUnlockDialog,
      closeUnlockDialog,
      unlockFolder,
      lockFolder,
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
      viewMode,
      browserTarget,
      setBrowserTarget,
      resetToMockDefaults,
      isIncognito,
      simulatedIncognito,
      setSimulatedIncognito,
      createBookmark,
      createFolder,
      renameNode,
      deleteNode,
      moveNode,
      toggleFavorite,
      openBookmark,
      openAllFolderTabs,
      dragItem,
      dropTarget,
      handleDrop,
      contextMenu,
      openContextMenu,
      closeContextMenu,
      isAddBookmarkOpen,
      addBookmarkParentId,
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
      unlockedFolderIds,
      folderToUnlock,
      openUnlockDialog,
      closeUnlockDialog,
      unlockFolder,
      lockFolder,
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
