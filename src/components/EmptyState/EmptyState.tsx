import React from 'react';
import { BookmarkPlus, FolderOpen, SearchX } from 'lucide-react';
import { useBookmarks } from '../../contexts/BookmarkContext';

interface EmptyStateProps {
  type: 'empty-library' | 'empty-folder' | 'empty-search' | 'empty-favorites';
  folderName?: string;
  folderId?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ type, folderName, folderId }) => {
  const { openAddBookmarkDialog, setSearchQuery } = useBookmarks();

  if (type === 'empty-search') {
    return (
      <div id="empty-search-state" className="flex flex-col items-center justify-center p-12 text-center">
        <div className="w-12 h-12 rounded-2xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-400 mb-3.5">
          <SearchX className="w-6 h-6" />
        </div>
        <h3 className="text-sm font-semibold text-slate-200 mb-1">No matching bookmarks found</h3>
        <p className="text-xs text-slate-400 max-w-sm mb-4">
          Try searching with different keywords, URL domains, or folder names.
        </p>
        <button
          id="clear-search-btn"
          type="button"
          onClick={() => setSearchQuery('')}
          className="px-3.5 py-1.5 text-xs font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700"
        >
          Clear Search
        </button>
      </div>
    );
  }

  if (type === 'empty-folder') {
    return (
      <div id="empty-folder-state" className="flex flex-col items-center justify-center p-10 text-center border border-dashed border-slate-800 rounded-xl bg-slate-900/40 my-4">
        <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-3">
          <FolderOpen className="w-5 h-5" />
        </div>
        <h3 className="text-sm font-semibold text-slate-200 mb-1">
          {folderName ? `"${folderName}" is empty` : 'This folder is empty'}
        </h3>
        <p className="text-xs text-slate-400 max-w-xs mb-4">
          Drag bookmarks here or add a new bookmark to get started.
        </p>
        <button
          id="empty-folder-add-bm-btn"
          type="button"
          onClick={() => openAddBookmarkDialog(folderId)}
          className="inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors shadow-sm shadow-blue-900/30"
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
        <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-3.5">
          <span className="text-xl">⭐</span>
        </div>
        <h3 className="text-sm font-semibold text-slate-200 mb-1">No favorite bookmarks yet</h3>
        <p className="text-xs text-slate-400 max-w-sm mb-4">
          Star your most visited and important bookmarks to access them instantly from this view.
        </p>
      </div>
    );
  }

  return (
    <div id="empty-library-state" className="flex flex-col items-center justify-center p-12 text-center">
      <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 mb-3.5">
        <BookmarkPlus className="w-6 h-6" />
      </div>
      <h3 className="text-sm font-semibold text-slate-200 mb-1">No bookmarks yet</h3>
      <p className="text-xs text-slate-400 max-w-sm mb-4">
        Save your first webpage to start building your bookmark library.
      </p>
      <button
        id="empty-library-add-btn"
        type="button"
        onClick={() => openAddBookmarkDialog(null)}
        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-500 text-white transition-colors shadow-sm shadow-blue-900/30"
      >
        <BookmarkPlus className="w-4 h-4" />
        <span>Add Bookmark</span>
      </button>
    </div>
  );
};
