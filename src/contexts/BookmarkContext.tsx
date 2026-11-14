import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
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
import { findNodeById, searchTree, isDescendant } from '../utils/treeUtils';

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

  // Extension Context & Views
  viewMode: ExtensionViewMode;
  setViewMode: (mode: ExtensionViewMode) => void;
  browserTarget: BrowserTarget;
  setBrowserTarget: (target: BrowserTarget) => void;
  resetToMockDefaults: () => void;

  // CRUD Operations
  createBookmark: (parentId: string | null, title: string, url: string, favicon?: string, note?: string) => Promise<BookmarkNode | null>;
  createFolder: (
    parentId: string | null,
    title: string,
    insertAfterId?: string | null,
    targetIndex?: number
  ) => Promise<BookmarkNode | null>;
  renameNode: (id: string, newTitle: string) => Promise<void>;
  deleteNode: (id: string) => Promise<void>;
  moveNode: (id: string, destParentId: string | null, index?: number) => Promise<boolean>;
  toggleFavorite: (id: string) => Promise<void>;
  openBookmark: (url?: string, newTab?: boolean) => void;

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
  const [viewMode, setViewMode] = useState<ExtensionViewMode>('manager');
  const [browserTarget, setBrowserTargetState] = useState<BrowserTarget>(bookmarkService.getActiveTarget());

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
  const toggleFolder = useCallback((id: string) => {
    setExpandedFolderIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const expandFolder = useCallback((id: string) => {
    setExpandedFolderIds(prev => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }, []);

  const expandAll = useCallback(() => {
    const allIds = new Set<string>();
    const collectFolderIds = (nodes: BookmarkNode[]) => {
      for (const node of nodes) {
        if (node.type === 'folder') {
          allIds.add(node.id);
          if (node.children) collectFolderIds(node.children);
        }
      }
    };
    collectFolderIds(tree);
    setExpandedFolderIds(allIds);
    addToast('Expanded all folders', 'info');
  }, [tree, addToast]);

  const collapseAll = useCallback(() => {
    setExpandedFolderIds(new Set(['root-bookmarks']));
    addToast('Collapsed all folders', 'info');
  }, [addToast]);

  // Search Results memo
  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return searchTree(tree, searchQuery);
  }, [tree, searchQuery]);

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

  // Dialog helper functions
  const openAddBookmarkDialog = useCallback((parentId?: string | null) => {
    setAddBookmarkParentId(parentId !== undefined ? parentId : selectedFolderId || 'root-bookmarks');
    setIsAddBookmarkOpen(true);
    closeContextMenu();
  }, [selectedFolderId, closeContextMenu]);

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
      // If parentId is explicitly null, it means root level
      setCreateFolderParentId(
        resolvedParentId !== undefined ? resolvedParentId : selectedFolderId || null
      );
      setCreateFolderInsertAfterId(insertAfterId || null);
      setIsCreateFolderOpen(true);
      closeContextMenu();
    },
    [tree, selectedFolderId, closeContextMenu]
  );

  const closeCreateFolderDialog = useCallback(() => {
    setIsCreateFolderOpen(false);
    setCreateFolderParentId(null);
    setCreateFolderInsertAfterId(null);
  }, []);

  const openMoveDialog = useCallback((node: BookmarkNode) => {
    setNodeToMove(node);
    closeContextMenu();
  }, [closeContextMenu]);

  const closeMoveDialog = useCallback(() => {
    setNodeToMove(null);
  }, []);

  const openDeleteDialog = useCallback((node: BookmarkNode) => {
    setNodeToDelete(node);
    closeContextMenu();
  }, [closeContextMenu]);

  const closeDeleteDialog = useCallback(() => {
    setNodeToDelete(null);
  }, []);

  const openRenameDialog = useCallback((node: BookmarkNode) => {
    setNodeToRename(node);
    closeContextMenu();
  }, [closeContextMenu]);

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
    [refreshTree, expandFolder, addToast]
  );

  const createFolder = useCallback(
    async (
      parentId: string | null,
      title: string,
      insertAfterId?: string | null,
      targetIndex?: number
    ) => {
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

        const created = await bookmarkService.createFolder(parentId, title, indexToUse);
        await refreshTree();
        if (parentId) expandFolder(parentId);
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
        return created;
      } catch (err: any) {
        addToast(err.message || 'Unable to create folder', 'error');
        return null;
      }
    },
    [tree, refreshTree, expandFolder, addToast]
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
    [tree, refreshTree, expandFolder, addToast]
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
      if (!url) return;
      let targetUrl = url.startsWith('http://') || url.startsWith('https://') ? url : `https://${url}`;
      
      // Update visit count optimistically
      const node = tree.find(n => n.url === url);
      if (node) {
        bookmarkService.updateBookmark(node.id, { visitCount: (node.visitCount || 0) + 1 });
      }

      if (newTab) {
        window.open(targetUrl, '_blank', 'noopener,noreferrer');
      } else {
        window.location.href = targetUrl;
      }
    },
    [tree]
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
      viewMode,
      setViewMode,
      browserTarget,
      setBrowserTarget,
      resetToMockDefaults,
      createBookmark,
      createFolder,
      renameNode,
      deleteNode,
      moveNode,
      toggleFavorite,
      openBookmark,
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
      viewMode,
      browserTarget,
      setBrowserTarget,
      resetToMockDefaults,
      createBookmark,
      createFolder,
      renameNode,
      deleteNode,
      moveNode,
      toggleFavorite,
      openBookmark,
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
