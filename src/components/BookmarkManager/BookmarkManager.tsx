import React from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { BookmarkTree } from '../BookmarkTree/BookmarkTree';
import { BookmarkFolder } from '../BookmarkTree/BookmarkFolder';
import { BookmarkSidebar } from '../BookmarkSidebar/BookmarkSidebar';
import { BookmarkHeader } from '../BookmarkHeader/BookmarkHeader';
import { SearchResults } from '../BookmarkSearch/SearchResults';
import { BookmarkDetailsPanel } from '../BookmarkDetails/BookmarkDetailsPanel';
import { AddBookmarkDialog } from '../Dialogs/AddBookmarkDialog';
import { CreateFolderDialog } from '../Dialogs/CreateFolderDialog';
import { MoveDialog } from '../Dialogs/MoveDialog';
import { ConfirmDeleteDialog } from '../Dialogs/ConfirmDeleteDialog';
import { RenameDialog } from '../Dialogs/RenameDialog';
import { NoteDialog } from '../Dialogs/NoteDialog';
import { UnlockFolderDialog } from '../Dialogs/UnlockFolderDialog';
import { BulkTagDialog } from '../Dialogs/BulkTagDialog';
import { VaultSettingsDialog } from '../Dialogs/VaultSettingsDialog';
import { ImportBookmarksDialog } from '../Import/ImportBookmarksDialog';
import { ExportBookmarksDialog } from '../Export/ExportBookmarksDialog';
import { ContextMenu } from '../ContextMenu/ContextMenu';
import { ToastContainer } from '../Toast/ToastContainer';
import {
  findNodeById,
  getNodePath,
  collectFolderBookmarks,
  getLockingAncestor,
} from '../../utils/treeUtils';
import {
  Folder,
  FolderOpen,
  FolderPlus,
  BookmarkPlus,
  ChevronRight,
  Loader2,
  ExternalLink,
  Lock,
  LockOpen,
  ArrowLeft,
  Hash,
  CheckSquare,
  X,
  Download,
  Upload,
} from 'lucide-react';

export const BookmarkManager: React.FC = () => {
  const {
    tree,
    loading,
    searchQuery,
    selectedFolderId,
    selectedNodeId,
    focusedFolderId,
    clearFocusedFolder,
    expandFolder,
    unlockedFolderIds,
    openUnlockDialog,
    lockFolder,
    setSelectedFolderId,
    openAddBookmarkDialog,
    openCreateFolderDialog,
    openBulkTagDialog,
    openImportModal,
    openExportModal,
    selectedBookmarkIds,
    selectBookmarks,
    clearBookmarkSelection,
    openContextMenu,
    openAllFolderTabs,
    theme,
  } = useBookmarks();

  // Find the currently active folder node to display as breadcrumb header
  const activeFolderNode = selectedFolderId ? findNodeById(tree, selectedFolderId) : null;
  const activeFolderLocking = activeFolderNode
    ? getLockingAncestor(tree, activeFolderNode.id, unlockedFolderIds)
    : null;
  const path = selectedFolderId ? getNodePath(tree, selectedFolderId) : [];
  const activeFolderDirectCount =
    activeFolderNode && !activeFolderLocking
      ? collectFolderBookmarks(activeFolderNode, false, unlockedFolderIds).length
      : 0;
  const activeFolderTotalCount =
    activeFolderNode && !activeFolderLocking
      ? collectFolderBookmarks(activeFolderNode, true, unlockedFolderIds).length
      : 0;

  const focusedFolderNode =
    focusedFolderId ? findNodeById(tree, focusedFolderId) : null;
  const focusedFolderLocking =
    focusedFolderNode && focusedFolderNode.type === 'folder'
      ? getLockingAncestor(tree, focusedFolderNode.id, unlockedFolderIds)
      : null;

  return (
    <div
      id="bookmark-manager-root"
      className={`min-h-screen ${
        theme === 'light'
          ? 'bg-slate-50 text-slate-900 light'
          : 'bg-[#090d16] text-slate-100 dark'
      } flex flex-col font-sans antialiased selection:bg-blue-600 selection:text-white transition-colors duration-150`}
    >
      {/* Top Header */}
      <BookmarkHeader />

      {/* Main Container */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        <div className="hidden md:block">
          <BookmarkSidebar />
        </div>

        {/* Central Work Area */}
        <main
          id="bookmark-main-content"
          onContextMenu={e => openContextMenu(e, null, true)}
          className="flex-1 flex flex-col h-[calc(100vh-3.5rem)] overflow-hidden bg-slate-50/70 dark:bg-[#0d121d]"
        >
          {/* Folder Breadcrumb & Action Sub-header */}
          <div className="h-12 border-b border-slate-200 bg-white/80 dark:border-slate-800/80 dark:bg-slate-950/40 px-4 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <div
                className={`w-5 h-5 rounded flex items-center justify-center shrink-0 ${
                  activeFolderLocking
                    ? 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-400'
                    : activeFolderNode?.isSecret
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                    : 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400'
                }`}
              >
                {activeFolderLocking ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : activeFolderNode?.isSecret ? (
                  <LockOpen className="w-3.5 h-3.5" />
                ) : (
                  <Folder className="w-3.5 h-3.5" />
                )}
              </div>

              {/* Breadcrumb Path */}
              <div className="flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400 min-w-0 truncate">
                {path.map((item, index) => (
                  <React.Fragment key={item.id}>
                    {index > 0 && (
                      <ChevronRight className="w-3 h-3 text-slate-400 dark:text-slate-600 shrink-0" />
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedFolderId(item.id)}
                      className={`hover:text-blue-600 dark:hover:text-blue-400 transition-colors truncate ${
                        index === path.length - 1
                          ? 'text-slate-900 dark:text-white font-semibold'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {item.title}
                    </button>
                  </React.Fragment>
                ))}
                {path.length === 0 && (
                  <span className="text-slate-900 dark:text-white font-semibold">
                    Bookmarks
                  </span>
                )}
              </div>
            </div>

            {/* Subheader Quick Actions */}
            <div className="flex items-center gap-2 shrink-0">
              {activeFolderLocking ? (
                <div className="flex items-center gap-2">
                  <button
                    id="subheader-export-locked-folder-btn"
                    type="button"
                    onClick={() => openExportModal(activeFolderNode?.id || activeFolderLocking.id)}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 hover:text-slate-950 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
                    title="Export locked secret folder (requires password)"
                  >
                    <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className="hidden sm:inline">Export</span>
                  </button>
                  <button
                    id="subheader-unlock-folder-btn"
                    type="button"
                    onClick={() => openUnlockDialog(activeFolderLocking)}
                    className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md bg-violet-100 text-violet-800 border border-violet-300 hover:bg-violet-200 dark:bg-violet-600/25 dark:text-violet-200 dark:border-violet-500/40 dark:hover:bg-violet-600/40 dark:hover:text-white transition-colors"
                  >
                    <LockOpen className="w-3.5 h-3.5" />
                    <span>Unlock Secret Folder</span>
                  </button>
                </div>
              ) : (
                <>
                  {activeFolderNode?.isSecret && (
                    <button
                      id="subheader-lock-folder-btn"
                      type="button"
                      onClick={() => lockFolder(activeFolderNode.id)}
                      className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30 dark:hover:bg-violet-500/25 transition-colors"
                      title={`Lock "${activeFolderNode.title}"`}
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Lock</span>
                    </button>
                  )}

                  {activeFolderNode && activeFolderTotalCount > 0 && (
                    <button
                      id="subheader-open-all-tabs-btn"
                      type="button"
                      onClick={() =>
                        openAllFolderTabs(activeFolderNode.id, {
                          includeSubfolders: activeFolderDirectCount === 0,
                        })
                      }
                      className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 hover:text-slate-950 dark:bg-slate-900 dark:text-slate-200 dark:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
                      title={`Open all ${
                        activeFolderDirectCount > 0
                          ? activeFolderDirectCount
                          : activeFolderTotalCount
                      } tab(s) from "${activeFolderNode.title}"`}
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400" />
                      <span className="hidden sm:inline tabular-nums">
                        Open All (
                        {activeFolderDirectCount > 0
                          ? activeFolderDirectCount
                          : activeFolderTotalCount}
                        )
                      </span>
                    </button>
                  )}

                  <button
                    id="subheader-import-bookmarks-btn"
                    type="button"
                    onClick={() => openImportModal()}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 hover:text-slate-950 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800 dark:hover:bg-slate-800 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
                    title="Import bookmarks from Firefox, Chrome, or HTML file"
                  >
                    <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                    <span className="hidden lg:inline">Import</span>
                  </button>

                  <button
                    id="subheader-export-bookmarks-btn"
                    type="button"
                    onClick={() => openExportModal(activeFolderNode ? activeFolderNode.id : null)}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 hover:text-slate-950 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800 dark:hover:bg-slate-800 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
                    title="Export bookmarks from current folder or root"
                  >
                    <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span className="hidden lg:inline">Export</span>
                  </button>

                  <button
                    id="subheader-bulk-tags-btn"
                    type="button"
                    onClick={() => openBulkTagDialog()}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 hover:text-slate-950 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
                    title="Add or remove tags across multiple bookmarks"
                  >
                    <Hash className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                    <span className="hidden lg:inline">Bulk Tags</span>
                  </button>

                  <button
                    id="subheader-add-bookmark-btn"
                    type="button"
                    onClick={() => openAddBookmarkDialog(selectedFolderId)}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 dark:bg-blue-600/20 dark:text-blue-300 dark:border-blue-500/30 dark:hover:bg-blue-600/30 dark:hover:text-white transition-colors"
                  >
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    <span>Add to folder</span>
                  </button>

                  <button
                    id="subheader-add-subfolder-btn"
                    type="button"
                    onClick={() => openCreateFolderDialog(selectedFolderId)}
                    className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-white text-slate-700 border border-slate-300 hover:bg-slate-100 hover:text-slate-950 dark:bg-slate-900 dark:text-slate-300 dark:border-slate-800 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
                  >
                    <FolderPlus className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400" />
                    <span className="hidden sm:inline">New Subfolder</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Multi-Bookmark Selection Action Bar */}
          {selectedBookmarkIds.size > 0 && (
            <div
              id="multi-select-action-bar"
              className="border-b border-cyan-200 bg-cyan-50/90 dark:border-cyan-500/30 dark:bg-cyan-950/35 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 animate-in fade-in duration-100"
            >
              <div className="flex items-center gap-2.5">
                <CheckSquare className="w-4 h-4 text-cyan-700 dark:text-cyan-400 shrink-0" />
                <span className="font-semibold text-slate-900 dark:text-white tabular-nums">
                  {selectedBookmarkIds.size} bookmark{selectedBookmarkIds.size === 1 ? '' : 's'} selected
                </span>
                {activeFolderNode && !activeFolderLocking && activeFolderTotalCount > 0 && (
                  <button
                    id="selection-bar-select-folder-btn"
                    type="button"
                    onClick={() => {
                      const folderLinks = collectFolderBookmarks(
                        activeFolderNode,
                        true,
                        unlockedFolderIds
                      ).map(b => b.id);
                      selectBookmarks(folderLinks);
                    }}
                    className="text-[11px] font-medium text-cyan-800 hover:underline dark:text-cyan-300"
                  >
                    + Select all in &ldquo;{activeFolderNode.title}&rdquo; ({activeFolderTotalCount})
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  id="selection-bar-manage-tags-btn"
                  type="button"
                  onClick={() => openBulkTagDialog()}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white font-semibold transition-colors shadow-xs"
                >
                  <Hash className="w-3.5 h-3.5" />
                  <span className="tabular-nums">Manage Tags ({selectedBookmarkIds.size})</span>
                </button>
                <button
                  id="selection-bar-clear-btn"
                  type="button"
                  onClick={clearBookmarkSelection}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 font-medium transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              </div>
            </div>
          )}

          {/* Scrollable Tree, Focused Folder Contents, or Search Results */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
            {loading ? (
              <div className="flex flex-col items-center justify-center p-16 text-slate-500 dark:text-slate-400 gap-3">
                <Loader2 className="w-6 h-6 animate-spin text-blue-600 dark:text-blue-500" />
                <span className="text-xs">Loading bookmark hierarchy...</span>
              </div>
            ) : searchQuery.trim() ? (
              <SearchResults />
            ) : focusedFolderNode && focusedFolderNode.type === 'folder' ? (
              <div id="focused-folder-view" className="p-2 space-y-3">
                <div className="flex items-center justify-between gap-3 px-3 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xs dark:shadow-none dark:border-slate-800/80 dark:bg-slate-900/60 dark:text-slate-100">
                  <div className="flex items-center gap-2 min-w-0">
                    {focusedFolderLocking ? (
                      <Lock className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
                    ) : focusedFolderNode.isSecret ? (
                      <LockOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    ) : (
                      <FolderOpen className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    )}
                    <span className="text-xs font-semibold truncate text-slate-900 dark:text-white">
                      {focusedFolderNode.title}
                    </span>
                    <span className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                      {focusedFolderLocking
                        ? '· Secret Folder (Locked)'
                        : `· ${focusedFolderNode.children?.length || 0} item${
                            (focusedFolderNode.children?.length || 0) === 1 ? '' : 's'
                          }`}
                    </span>
                  </div>

                  <button
                    id="focused-folder-show-all-btn"
                    type="button"
                    onClick={clearFocusedFolder}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-800/90 dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white transition-colors shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Show All Folders</span>
                  </button>
                </div>

                {focusedFolderLocking ? (
                  <div className="flex flex-col items-center justify-center text-center p-10 rounded-xl border border-violet-200 bg-violet-50/70 dark:border-violet-500/30 dark:bg-violet-950/15 space-y-4">
                    <div className="w-12 h-12 rounded-2xl bg-violet-100 border border-violet-200 text-violet-600 dark:bg-violet-500/15 dark:border-violet-500/30 dark:text-violet-400 flex items-center justify-center">
                      <Lock className="w-6 h-6" />
                    </div>
                    <div className="space-y-1 max-w-sm">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        &ldquo;{focusedFolderLocking.title}&rdquo; is Locked
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400">
                        Enter the password for this secret folder to view its bookmarks and subfolders.
                      </p>
                    </div>
                    <button
                      id="focused-folder-unlock-btn"
                      type="button"
                      onClick={() =>
                        openUnlockDialog(focusedFolderLocking, () =>
                          expandFolder(focusedFolderNode.id)
                        )
                      }
                      className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors flex items-center gap-1.5"
                    >
                      <LockOpen className="w-3.5 h-3.5" />
                      <span>Unlock Secret Folder</span>
                    </button>
                  </div>
                ) : (
                  <BookmarkFolder node={focusedFolderNode} depth={0} />
                )}
              </div>
            ) : (
              <BookmarkTree nodes={tree} />
            )}
          </div>
        </main>

        {/* Optional Right Details Panel */}
        {selectedNodeId && <BookmarkDetailsPanel />}
      </div>

      {/* Global Modals & Dialogs */}
      <AddBookmarkDialog />
      <CreateFolderDialog />
      <MoveDialog />
      <ConfirmDeleteDialog />
      <RenameDialog />
      <NoteDialog />
      <BulkTagDialog />
      <UnlockFolderDialog />
      <VaultSettingsDialog />
      <ImportBookmarksDialog />
      <ExportBookmarksDialog />

      {/* Global Right Click Context Menu */}
      <ContextMenu />

      {/* Global Toasts */}
      <ToastContainer />
    </div>
  );
};
