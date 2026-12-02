import React, { useState } from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { countDescendants } from '../../utils/treeUtils';
import { AlertTriangle, X } from 'lucide-react';

export const ConfirmDeleteDialog: React.FC = () => {
  const { nodeToDelete, closeDeleteDialog, deleteNode } = useBookmarks();
  const [deleting, setDeleting] = useState(false);

  if (!nodeToDelete) return null;

  const isFolder = nodeToDelete.type === 'folder';
  const { bookmarks, folders } = isFolder
    ? countDescendants(nodeToDelete)
    : { bookmarks: 0, folders: 0 };

  const handleDelete = async () => {
    setDeleting(true);
    await deleteNode(nodeToDelete.id);
    setDeleting(false);
    closeDeleteDialog();
  };

  return (
    <div
      id="confirm-delete-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 dark:bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onClick={closeDeleteDialog}
    >
      <div
        id="confirm-delete-dialog"
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-xl border border-rose-200 bg-white text-slate-900 shadow-2xl shadow-slate-900/15 dark:border-red-900/40 dark:bg-slate-900/95 dark:shadow-red-950/20 dark:text-slate-100 p-6"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 dark:bg-red-500/15 dark:border-red-500/30 dark:text-red-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Delete {isFolder ? 'Folder' : 'Bookmark'}?
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                This action cannot be undone
              </p>
            </div>
          </div>
          <button
            id="close-delete-modal-btn"
            type="button"
            onClick={closeDeleteDialog}
            className="p-1 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="py-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {isFolder ? (
            <p>
              Are you sure you want to delete folder{' '}
              <strong className="text-slate-900 dark:text-white font-semibold">
                &ldquo;{nodeToDelete.title}&rdquo;
              </strong>
              ?
              {bookmarks > 0 || folders > 0 ? (
                <span className="block mt-1 text-slate-500 dark:text-slate-400">
                  It contains{' '}
                  <span className="text-amber-700 dark:text-amber-400 font-semibold tabular-nums">
                    {bookmarks} bookmarks
                  </span>{' '}
                  and{' '}
                  <span className="text-amber-700 dark:text-amber-400 font-semibold tabular-nums">
                    {folders} subfolders
                  </span>{' '}
                  which will also be permanently removed.
                </span>
              ) : (
                <span className="block mt-1 text-slate-500 dark:text-slate-400">
                  This folder is currently empty.
                </span>
              )}
            </p>
          ) : (
            <p>
              Are you sure you want to remove bookmark{' '}
              <strong className="text-slate-900 dark:text-white font-semibold">
                &ldquo;{nodeToDelete.title}&rdquo;
              </strong>
              ?
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-4 mt-2 border-t border-slate-200 dark:border-slate-800/80">
          <button
            id="cancel-delete-btn"
            type="button"
            onClick={closeDeleteDialog}
            className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            id="confirm-delete-btn"
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="px-4 py-2 text-xs font-medium rounded-lg bg-rose-600 hover:bg-rose-700 dark:bg-red-600 dark:hover:bg-red-500 disabled:opacity-50 text-white transition-colors shadow-xs"
          >
            {deleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
};
