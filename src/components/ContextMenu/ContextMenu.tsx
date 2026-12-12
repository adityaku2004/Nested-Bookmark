import React, { useEffect, useRef } from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { collectFolderBookmarks, isFolderLocked } from '../../utils/treeUtils';
import {
  ExternalLink,
  FolderPlus,
  BookmarkPlus,
  Edit3,
  CornerUpRight,
  Trash2,
  Copy,
  Globe,
  Star,
  Layers,
  FileText,
  Shield,
  Lock,
  LockOpen,
  Folder,
  Hash,
  Download,
  Upload,
} from 'lucide-react';

export const ContextMenu: React.FC = () => {
  const {
    contextMenu,
    closeContextMenu,
    openAddBookmarkDialog,
    openCreateFolderDialog,
    openMoveDialog,
    openDeleteDialog,
    openRenameDialog,
    openNoteDialog,
    openBulkTagDialog,
    openImportModal,
    openExportModal,
    selectedBookmarkIds,
    openBookmark,
    openAllFolderTabs,
    unlockedFolderIds,
    openUnlockDialog,
    lockFolder,
    isIncognito,
    toggleFavorite,
    addToast,
  } = useBookmarks();

  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        closeContextMenu();
      }
    };

    if (contextMenu.isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [contextMenu.isOpen, closeContextMenu]);

  if (!contextMenu.isOpen) return null;

  const { node, isBackground } = contextMenu;
  const isFolder = node?.type === 'folder';
  const isLocked = isFolder && node ? isFolderLocked(node, unlockedFolderIds) : false;
  const directFolderCount =
    isFolder && node && !isLocked
      ? collectFolderBookmarks(node, false, unlockedFolderIds).length
      : 0;
  const totalFolderCount =
    isFolder && node && !isLocked
      ? collectFolderBookmarks(node, true, unlockedFolderIds).length
      : 0;

  // Calculate position constrained within viewport
  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 800;
  const menuWidth = 224;
  const menuHeight = isLocked ? 140 : isFolder ? 410 : 300;

  const left = Math.min(contextMenu.x, viewportWidth - menuWidth - 10);
  const top = Math.min(contextMenu.y, viewportHeight - menuHeight - 10);

  const handleCopyUrl = () => {
    if (node?.url) {
      navigator.clipboard.writeText(node.url);
      addToast('URL copied to clipboard', 'info');
    }
    closeContextMenu();
  };

  return (
    <div
      ref={menuRef}
      id="bookmark-context-menu"
      style={{ left: `${left}px`, top: `${top}px` }}
      className="fixed z-50 w-56 rounded-xl border border-slate-200 bg-white/98 text-slate-800 shadow-xl shadow-slate-300/50 dark:border-slate-700/80 dark:bg-slate-900/95 dark:shadow-2xl dark:shadow-black/80 dark:text-slate-200 backdrop-blur-md p-1.5 text-xs animate-in fade-in zoom-in-95 duration-100 select-none"
    >
      {/* Background or Empty Area Menu */}
      {isBackground && (
        <>
          <button
            id="ctx-bg-new-root-folder"
            type="button"
            onClick={() => openCreateFolderDialog(null)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-blue-50 hover:text-sky-700 dark:hover:bg-blue-600/20 dark:hover:text-cyan-300 transition-colors text-left"
          >
            <Layers className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400" />
            <span>New Root Folder</span>
          </button>
          <button
            id="ctx-bg-add-bookmark"
            type="button"
            onClick={() => openAddBookmarkDialog(null)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-600/20 dark:hover:text-blue-400 transition-colors text-left"
          >
            <BookmarkPlus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Add Bookmark</span>
          </button>
          <div className="h-px bg-slate-200 dark:bg-slate-800 my-1" />
          <button
            id="ctx-bg-import"
            type="button"
            onClick={() => openImportModal(null)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-600/20 dark:hover:text-blue-400 transition-colors text-left"
          >
            <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Import Bookmarks</span>
          </button>
          <button
            id="ctx-bg-export"
            type="button"
            onClick={() => openExportModal(null)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-600/20 dark:hover:text-emerald-300 transition-colors text-left"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Export Root Bookmarks</span>
          </button>
        </>
      )}

      {/* Locked Secret Folder Context Menu */}
      {!isBackground && node && isFolder && isLocked && (
        <>
          <div className="px-2 py-1 mb-1 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-violet-700 dark:text-violet-300 truncate flex items-center gap-1.5">
            <Lock className="w-3 h-3 shrink-0" />
            <span className="truncate">{node.title}</span>
          </div>
          <button
            id="ctx-folder-unlock"
            type="button"
            onClick={() => {
              openUnlockDialog(node);
              closeContextMenu();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-violet-50 text-violet-700 hover:text-violet-900 dark:hover:bg-violet-600/20 dark:text-violet-300 dark:hover:text-violet-200 transition-colors text-left font-medium"
          >
            <LockOpen className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
            <span>Unlock Secret Folder</span>
          </button>
          <button
            id="ctx-folder-export-locked"
            type="button"
            onClick={() => openExportModal(node.id)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-emerald-50 text-emerald-700 hover:text-emerald-900 dark:hover:bg-emerald-600/20 dark:text-emerald-300 dark:hover:text-emerald-200 transition-colors text-left font-medium"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>Export Folder</span>
          </button>
        </>
      )}

      {/* Unlocked / Normal Folder Context Menu */}
      {!isBackground && node && isFolder && !isLocked && (
        <>
          <div className="px-2 py-1 mb-1 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate flex items-center gap-1.5">
            {node.isSecret ? (
              <LockOpen className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : (
              <Folder className="w-3 h-3 text-amber-500 dark:text-amber-400 shrink-0" />
            )}
            <span className="truncate">{node.title}</span>
          </div>
          {node.isSecret && (
            <>
              <button
                id="ctx-folder-lock"
                type="button"
                onClick={() => {
                  lockFolder(node.id);
                  closeContextMenu();
                }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-violet-50 text-violet-700 hover:text-violet-900 dark:hover:bg-violet-600/20 dark:text-violet-300 dark:hover:text-violet-200 transition-colors text-left font-medium"
              >
                <Lock className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
                <span>Lock Secret Folder</span>
              </button>
              <div className="h-px bg-slate-200 dark:bg-slate-800 my-1" />
            </>
          )}
          {directFolderCount > 0 && (
            <button
              id="ctx-folder-open-all"
              type="button"
              onClick={() => {
                openAllFolderTabs(node.id, { includeSubfolders: false });
                closeContextMenu();
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-600/20 dark:hover:text-blue-400 transition-colors text-left font-medium"
            >
              <ExternalLink className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="truncate tabular-nums">Open All Tabs ({directFolderCount})</span>
            </button>
          )}
          {totalFolderCount > directFolderCount && (
            <button
              id="ctx-folder-open-all-recursive"
              type="button"
              onClick={() => {
                openAllFolderTabs(node.id, { includeSubfolders: true });
                closeContextMenu();
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-sky-50 hover:text-sky-800 dark:hover:bg-cyan-600/20 dark:hover:text-cyan-300 transition-colors text-left"
            >
              <Layers className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400 shrink-0" />
              <span className="truncate tabular-nums">Open All + Subfolders ({totalFolderCount})</span>
            </button>
          )}
          {!isIncognito && totalFolderCount > 0 && (
            <button
              id="ctx-folder-open-incognito"
              type="button"
              onClick={() => {
                openAllFolderTabs(node.id, {
                  includeSubfolders: directFolderCount === 0,
                  incognito: true,
                });
                closeContextMenu();
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-violet-50 hover:text-violet-800 dark:hover:bg-violet-600/20 dark:hover:text-violet-300 transition-colors text-left"
            >
              <Shield className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
              <span className="truncate">Open All in Incognito</span>
            </button>
          )}
          {totalFolderCount > 0 && <div className="h-px bg-slate-200 dark:bg-slate-800 my-1" />}
          <button
            id="ctx-folder-add-bookmark"
            type="button"
            onClick={() => openAddBookmarkDialog(node.id)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-600/20 dark:hover:text-blue-400 transition-colors text-left"
          >
            <BookmarkPlus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Add Bookmark</span>
          </button>
          <button
            id="ctx-folder-new-subfolder"
            type="button"
            onClick={() => openCreateFolderDialog(node.id)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-600/20 dark:hover:text-blue-400 transition-colors text-left"
          >
            <FolderPlus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Add Subfolder</span>
          </button>
          <button
            id="ctx-folder-new-root-folder"
            type="button"
            onClick={() => openCreateFolderDialog(null)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-sky-50 hover:text-sky-800 dark:hover:bg-blue-600/20 dark:hover:text-cyan-300 transition-colors text-left"
          >
            <Layers className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400" />
            <span>New Root Folder</span>
          </button>
          {totalFolderCount > 0 && (
            <button
              id="ctx-folder-bulk-tags"
              type="button"
              onClick={() => {
                const ids = collectFolderBookmarks(node, true, unlockedFolderIds).map(b => b.id);
                openBulkTagDialog(ids);
              }}
              className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-cyan-50 hover:text-cyan-800 dark:hover:bg-cyan-500/20 dark:hover:text-cyan-300 transition-colors text-left"
            >
              <Hash className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
              <span className="truncate tabular-nums">Bulk Manage Tags ({totalFolderCount})</span>
            </button>
          )}
          <div className="h-px bg-slate-200 dark:bg-slate-800 my-1" />
          <button
            id="ctx-folder-rename"
            type="button"
            onClick={() => openRenameDialog(node)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 hover:text-slate-950 dark:hover:bg-slate-800 dark:hover:text-white transition-colors text-left"
          >
            <Edit3 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span>Rename Folder</span>
          </button>
          <button
            id="ctx-folder-move"
            type="button"
            onClick={() => openMoveDialog(node)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 hover:text-slate-950 dark:hover:bg-slate-800 dark:hover:text-white transition-colors text-left"
          >
            <CornerUpRight className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Move Folder</span>
          </button>
          <button
            id="ctx-folder-import"
            type="button"
            onClick={() => openImportModal(node.id)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-600/20 dark:hover:text-blue-400 transition-colors text-left"
          >
            <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Import Bookmarks</span>
          </button>
          <button
            id="ctx-folder-export"
            type="button"
            onClick={() => openExportModal(node.id)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-emerald-50 hover:text-emerald-700 dark:hover:bg-emerald-600/20 dark:hover:text-emerald-300 transition-colors text-left font-medium"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Export Folder</span>
          </button>
          <div className="h-px bg-slate-200 dark:bg-slate-800 my-1" />
          <button
            id="ctx-folder-delete"
            type="button"
            onClick={() => openDeleteDialog(node)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-rose-50 text-rose-600 hover:text-rose-700 dark:hover:bg-red-500/20 dark:text-red-400 dark:hover:text-red-300 transition-colors text-left font-medium"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Folder</span>
          </button>
        </>
      )}

      {/* Bookmark Context Menu */}
      {!isBackground && node && !isFolder && (
        <>
          <div className="px-2 py-1 mb-1 border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate flex items-center gap-1.5">
            <Globe className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
            <span className="truncate">{node.title}</span>
          </div>
          <button
            id="ctx-bm-open"
            type="button"
            onClick={() => {
              openBookmark(node.url, false);
              closeContextMenu();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-600/20 dark:hover:text-blue-400 transition-colors text-left"
          >
            <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>Open</span>
          </button>
          <button
            id="ctx-bm-open-new-tab"
            type="button"
            onClick={() => {
              openBookmark(node.url, true);
              closeContextMenu();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-600/20 dark:hover:text-blue-400 transition-colors text-left"
          >
            <ExternalLink className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400" />
            <span>Open in New Tab</span>
          </button>
          <button
            id="ctx-bm-add-folder-after"
            type="button"
            onClick={() => openCreateFolderDialog(node.parentId, node.id)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-sky-50 hover:text-sky-800 dark:hover:bg-cyan-500/20 dark:hover:text-cyan-300 transition-colors text-left"
          >
            <FolderPlus className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400" />
            <span>Add Folder After</span>
          </button>
          <button
            id="ctx-bm-copy-url"
            type="button"
            onClick={handleCopyUrl}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 hover:text-slate-950 dark:hover:bg-slate-800 dark:hover:text-white transition-colors text-left"
          >
            <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span>Copy URL</span>
          </button>
          <button
            id="ctx-bm-toggle-favorite"
            type="button"
            onClick={() => {
              toggleFavorite(node.id);
              closeContextMenu();
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 hover:text-slate-950 dark:hover:bg-slate-800 dark:hover:text-white transition-colors text-left"
          >
            <Star
              className={`w-3.5 h-3.5 ${
                node.favorite
                  ? 'text-amber-500 fill-amber-500 dark:text-amber-400 dark:fill-amber-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            />
            <span>{node.favorite ? 'Unfavorite' : 'Favorite'}</span>
          </button>
          <button
            id="ctx-bm-note"
            type="button"
            onClick={() => openNoteDialog(node)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-amber-50 hover:text-amber-800 text-amber-700 dark:hover:bg-amber-500/20 dark:hover:text-amber-300 dark:text-amber-400 transition-colors text-left"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>{node.note ? 'Edit Note' : 'Add Note'}</span>
          </button>
          <button
            id="ctx-bm-bulk-tags"
            type="button"
            onClick={() => {
              if (selectedBookmarkIds.has(node.id) && selectedBookmarkIds.size > 1) {
                openBulkTagDialog();
              } else {
                openBulkTagDialog([node.id]);
              }
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-cyan-50 hover:text-cyan-800 dark:hover:bg-cyan-500/20 dark:hover:text-cyan-300 transition-colors text-left"
          >
            <Hash className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span className="truncate tabular-nums">
              {selectedBookmarkIds.has(node.id) && selectedBookmarkIds.size > 1
                ? `Bulk Tags (${selectedBookmarkIds.size} selected)`
                : 'Manage Tags...'}
            </span>
          </button>
          <div className="h-px bg-slate-200 dark:bg-slate-800 my-1" />
          <button
            id="ctx-bm-move"
            type="button"
            onClick={() => openMoveDialog(node)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 hover:text-slate-950 dark:hover:bg-slate-800 dark:hover:text-white transition-colors text-left"
          >
            <CornerUpRight className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Move</span>
          </button>
          <button
            id="ctx-bm-rename"
            type="button"
            onClick={() => openRenameDialog(node)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 hover:text-slate-950 dark:hover:bg-slate-800 dark:hover:text-white transition-colors text-left"
          >
            <Edit3 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span>Rename</span>
          </button>
          <div className="h-px bg-slate-200 dark:bg-slate-800 my-1" />
          <button
            id="ctx-bm-delete"
            type="button"
            onClick={() => openDeleteDialog(node)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-rose-50 text-rose-600 hover:text-rose-700 dark:hover:bg-red-500/20 dark:text-red-400 dark:hover:text-red-300 transition-colors text-left"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </>
      )}
    </div>
  );
};
