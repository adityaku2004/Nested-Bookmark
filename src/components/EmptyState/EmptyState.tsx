import React from 'react';
import { BookmarkPlus, Download, FolderOpen, FolderPlus, SearchX, Star } from 'lucide-react';
import { useBookmarks } from '../../contexts/BookmarkContext';

interface EmptyStateProps {
  type: 'empty-library' | 'empty-folder' | 'empty-search' | 'empty-favorites';
  folderName?: string;
  folderId?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ type, folderName, folderId }) => {
  const { openAddBookmarkDialog, openCreateFolderDialog, openImportModal, setSearchQuery } =
    useBookmarks();

  if (type === 'empty-search') {
    return (
      <div id="empty-search-state" className="flex flex-col items-center justify-center p-12 text-center">
        <div className="w-12 h-12 rounded-2xl bg-slate-100 border border-slate-200 text-slate-500 dark:bg-slate-800/80 dark:border-slate-700 dark:text-slate-400 flex items-center justify-center mb-3.5">
          <SearchX className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-200 mb-1">
          No matching bookmarks found
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mb-4">
          Try searching with different keywords, URL domains, or folder names.
        </p>
        <button
          id="clear-search-btn"
          type="button"
          onClick={() => setSearchQuery('')}
          className="px-3.5 py-1.5 text-xs font-medium rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 dark:border-slate-700 transition-colors"
        >
          Clear Search
        </button>
      </div>
    );
  }

  if (type === 'empty-folder') {
    return (
      <div
        id="empty-folder-state"
        className="flex flex-col items-center justify-center p-10 text-center border border-dashed border-slate-300 rounded-xl bg-white dark:border-slate-800 dark:bg-slate-900/40 my-4"
      >
        <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 dark:bg-amber-500/10 dark:border-amber-500/20 dark:text-amber-400 flex items-center justify-center mb-3">
          <FolderOpen className="w-5 h-5" />
        </div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-200 mb-1">
          {folderName ? `"${folderName}" is empty` : 'This folder is empty'}
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mb-4">
          Drag bookmarks here or add a new bookmark to get started.
        </p>
        <button
          id="empty-folder-add-bm-btn"
          type="button"
          onClick={() => openAddBookmarkDialog(folderId)}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white transition-colors shadow-xs"
        >
          <BookmarkPlus className="w-3.5 h-3.5" />
          <span>Add Bookmark</span>
        </button>
      </div>
    );
  }

  if (type === 'empty-favorites') {
    return (
      <div id="empty-favorites-state" className="flex flex-col items-center justify-center p-12 text-center">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 dark:bg-amber-500/10 dark:border-amber-500/20 dark:text-amber-400 flex items-center justify-center mb-3.5">
          <Star className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-200 mb-1">
          No favorite bookmarks yet
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mb-4">
          Star your most visited and important bookmarks to access them instantly from this view.
        </p>
      </div>
    );
  }

  return (
    <div id="empty-library-state" className="flex flex-col items-center justify-center p-12 text-center">
      <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 text-blue-600 dark:bg-blue-500/10 dark:border-blue-500/20 dark:text-blue-400 flex items-center justify-center mb-3.5">
        <BookmarkPlus className="w-6 h-6" />
      </div>
      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-200 mb-1">
        Your Bookmark Vault is empty
      </h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mb-5 leading-relaxed">
        Create your first folder, add a bookmark, or import existing bookmarks from Firefox, Chrome, or an HTML file.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <button
          id="empty-library-add-folder-btn"
          type="button"
          onClick={() => openCreateFolderDialog(null)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-200 transition-colors"
        >
          <FolderPlus className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400" />
          <span>New Root Folder</span>
        </button>
        <button
          id="empty-library-add-btn"
          type="button"
          onClick={() => openAddBookmarkDialog(null)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white transition-colors shadow-xs"
        >
          <BookmarkPlus className="w-3.5 h-3.5" />
          <span>Add Bookmark</span>
        </button>
        <button
          id="empty-library-import-btn"
          type="button"
          onClick={() => openImportModal(null)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-200 transition-colors"
        >
          <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
          <span>Import Bookmarks</span>
        </button>
      </div>
    </div>
  );
};
