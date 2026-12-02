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
import { ContextMenu } from '../ContextMenu/ContextMenu';
import { ToastContainer } from '../Toast/ToastContainer';
import { CurrentPageBookmarkPopup } from '../CurrentPagePopup/CurrentPageBookmarkPopup';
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
    openContextMenu,
    openAllFolderTabs,
    viewMode,
    setViewMode,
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
        theme === 'light' ? 'bg-slate-50 text-slate-900 light' : 'bg-[#090d16] text-slate-100 dark'
      } flex flex-col font-sans antialiased selection:bg-blue-600 selection:text-white transition-colors duration-150`}
    >
      {/* Top Header */}
      <BookmarkHeader />

      {/* Main Container */}
      <div className="flex-1 flex overflow-hidden">
        {/* If in extension popup preview mode, show the popup view centered on a nice canvas with backdrop */}
        {viewMode === 'popup' ? (
          <div
            id="extension-popup-view"
            className={`flex-1 flex flex-col items-center justify-center p-6 ${
              theme === 'light' ? 'bg-slate-200/70' : 'bg-radial from-slate-900 to-[#090d16]'
            }`}
          >
            <div className="mb-4 text-center max-w-sm">
              <span className="text-[11px] font-semibold text-blue-500 uppercase tracking-wider">
                Interactive Preview
              </span>
              <h2
                className={`text-base font-bold mt-0.5 ${
                  theme === 'light' ? 'text-slate-900' : 'text-white'
                }`}
              >
                Browser Extension Popup Mode
              </h2>
              <p
                className={`text-xs mt-1 ${
                  theme === 'light' ? 'text-slate-600' : 'text-slate-400'
                }`}
              >
                Save the current tab to any folder, launch all folder tabs, and test Incognito mode directly inside the extension popup.
              </p>
            </div>

            <CurrentPageBookmarkPopup />

            <div className="mt-6 flex items-center gap-3 text-xs text-slate-400">
              <button
                type="button"
                onClick={() => setViewMode('manager')}
                className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:text-white transition-colors"
              >
                Switch to Full Desktop Manager
              </button>
            </div>
          </div>
        ) : (
          /* Full Desktop Manager View */
          <>
            {/* Left Sidebar */}
            <div className="hidden md:block">
              <BookmarkSidebar />
            </div>

            {/* Central Work Area */}
            <main
              id="bookmark-main-content"
              onContextMenu={e => openContextMenu(e, null, true)}
              className="flex-1 flex flex-col h-[calc(100vh-3.5rem)] overflow-hidden bg-[#0d121d]"
            >
              {/* Folder Breadcrumb & Action Sub-header */}
              <div className="h-12 border-b border-slate-800/80 px-4 flex items-center justify-between shrink-0 bg-slate-950/40">
                <div className="flex items-center gap-2 min-w-0">
                  <div
                    className={`w-5 h-5 rounded flex items-center justify-center shrink-0 ${
                      activeFolderLocking
                        ? 'bg-violet-500/15 text-violet-400'
                        : activeFolderNode?.isSecret
                        ? 'bg-emerald-500/15 text-emerald-400'
                        : 'bg-blue-500/15 text-blue-400'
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
                  <div className="flex items-center gap-1 text-xs text-slate-400 min-w-0 truncate">
                    {path.map((item, index) => (
                      <React.Fragment key={item.id}>
                        {index > 0 && <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />}
                        <button
                          type="button"
                          onClick={() => setSelectedFolderId(item.id)}
                          className={`hover:text-blue-400 transition-colors truncate ${
                            index === path.length - 1
                              ? 'text-white font-semibold'
                              : 'text-slate-400'
                          }`}
                        >
                          {item.title}
                        </button>
                      </React.Fragment>
                    ))}
                    {path.length === 0 && (
                      <span className="text-white font-semibold">Bookmarks</span>
                    )}
                  </div>
                </div>

                {/* Subheader Quick Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  {activeFolderLocking ? (
                    <button
                      id="subheader-unlock-folder-btn"
                      type="button"
                      onClick={() => openUnlockDialog(activeFolderLocking)}
                      className="flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-md bg-violet-600/25 text-violet-200 border border-violet-500/40 hover:bg-violet-600/40 hover:text-white transition-colors"
                    >
                      <LockOpen className="w-3.5 h-3.5" />
                      <span>Unlock Secret Folder</span>
                    </button>
                  ) : (
                    <>
                      {activeFolderNode?.isSecret && (
                        <button
                          id="subheader-lock-folder-btn"
                          type="button"
                          onClick={() => lockFolder(activeFolderNode.id)}
                          className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-violet-500/15 text-violet-300 border border-violet-500/30 hover:bg-violet-500/25 transition-colors"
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
                          className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-slate-900 text-slate-200 border border-slate-700 hover:bg-slate-800 hover:text-white transition-colors"
                          title={`Open all ${
                            activeFolderDirectCount > 0
                              ? activeFolderDirectCount
                              : activeFolderTotalCount
                          } tab(s) from "${activeFolderNode.title}"`}
                        >
                          <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
                          <span className="hidden sm:inline">
                            Open All ({activeFolderDirectCount > 0 ? activeFolderDirectCount : activeFolderTotalCount})
                          </span>
                        </button>
                      )}

                      <button
                        id="subheader-add-bookmark-btn"
                        type="button"
                        onClick={() => openAddBookmarkDialog(selectedFolderId)}
                        className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-blue-600/20 text-blue-300 border border-blue-500/30 hover:bg-blue-600/30 hover:text-white transition-colors"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        <span>Add to folder</span>
                      </button>

                      <button
                        id="subheader-add-subfolder-btn"
                        type="button"
                        onClick={() => openCreateFolderDialog(selectedFolderId)}
                        className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800 hover:text-white transition-colors"
                      >
                        <FolderPlus className="w-3.5 h-3.5 text-cyan-400" />
                        <span className="hidden sm:inline">New Subfolder</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Scrollable Tree, Focused Folder Contents, or Search Results */}
              <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
                {loading ? (
                  <div className="flex flex-col items-center justify-center p-16 text-slate-400 gap-3">
                    <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                    <span className="text-xs">Loading bookmark hierarchy...</span>
                  </div>
                ) : searchQuery.trim() ? (
                  <SearchResults />
                ) : focusedFolderNode && focusedFolderNode.type === 'folder' ? (
                  <div id="focused-folder-view" className="p-2 space-y-3">
                    <div
                      className={`flex items-center justify-between gap-3 px-3 py-2 rounded-xl border ${
                        theme === 'light'
                          ? 'border-slate-200 bg-white text-slate-900'
                          : 'border-slate-800/80 bg-slate-900/60 text-slate-100'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        {focusedFolderLocking ? (
                          <Lock className="w-4 h-4 text-violet-400 shrink-0" />
                        ) : focusedFolderNode.isSecret ? (
                          <LockOpen className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <FolderOpen className="w-4 h-4 text-blue-400 shrink-0" />
                        )}
                        <span
                          className={`text-xs font-semibold truncate ${
                            theme === 'light' ? 'text-slate-900' : 'text-white'
                          }`}
                        >
                          {focusedFolderNode.title}
                        </span>
                        <span className="text-[11px] text-slate-400 shrink-0">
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
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors shrink-0 ${
                          theme === 'light'
                            ? 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900'
                            : 'border-slate-700 bg-slate-800/90 text-slate-200 hover:bg-slate-700 hover:text-white'
                        }`}
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Show All Folders</span>
                      </button>
                    </div>

                    {focusedFolderLocking ? (
                      <div
                        className={`flex flex-col items-center justify-center text-center p-10 rounded-xl border space-y-4 ${
                          theme === 'light'
                            ? 'border-violet-200 bg-violet-50/70'
                            : 'border-violet-500/30 bg-violet-950/15'
                        }`}
                      >
                        <div className="w-12 h-12 rounded-2xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-400">
                          <Lock className="w-6 h-6" />
                        </div>
                        <div className="space-y-1 max-w-sm">
                          <h3
                            className={`text-sm font-semibold ${
                              theme === 'light' ? 'text-slate-900' : 'text-white'
                            }`}
                          >
                            &ldquo;{focusedFolderLocking.title}&rdquo; is Locked
                          </h3>
                          <p className="text-xs text-slate-400">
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
          </>
        )}
      </div>

      {/* Global Modals & Dialogs */}
      <AddBookmarkDialog />
      <CreateFolderDialog />
      <MoveDialog />
      <ConfirmDeleteDialog />
      <RenameDialog />
      <NoteDialog />
      <UnlockFolderDialog />

      {/* Global Right Click Context Menu */}
      <ContextMenu />

      {/* Global Toasts */}
      <ToastContainer />
    </div>
  );
};
