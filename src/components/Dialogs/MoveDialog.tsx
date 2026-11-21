import React, { useState, useEffect } from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { FolderSelector } from '../FolderSelector/FolderSelector';
import { findDefaultWritableFolderId, getLockingAncestor } from '../../utils/treeUtils';
import { Folder, Bookmark, CornerUpRight, X } from 'lucide-react';

export const MoveDialog: React.FC = () => {
  const {
    nodeToMove,
    closeMoveDialog,
    tree,
    moveNode,
    unlockedFolderIds,
    openUnlockDialog,
  } = useBookmarks();

  const [destinationFolderId, setDestinationFolderId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (nodeToMove) {
      setDestinationFolderId(
        nodeToMove.parentId ?? findDefaultWritableFolderId(tree, unlockedFolderIds)
      );
    }
  }, [nodeToMove, tree, unlockedFolderIds]);

  if (!nodeToMove) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (destinationFolderId) {
      const locking = getLockingAncestor(tree, destinationFolderId, unlockedFolderIds);
      if (locking) {
        openUnlockDialog(locking);
        return;
      }
    }

    setSubmitting(true);
    const success = await moveNode(nodeToMove.id, destinationFolderId);
    setSubmitting(false);

    if (success) {
      closeMoveDialog();
    }
  };

  return (
    <div
      id="move-dialog-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onClick={closeMoveDialog}
    >
      <div
        id="move-dialog-content"
        className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900/95 p-6 shadow-2xl shadow-blue-950/20 text-slate-100"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-800/80 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <CornerUpRight className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Move Item</h2>
              <p className="text-xs text-slate-400">Select destination folder</p>
            </div>
          </div>
          <button
            id="close-move-dialog-btn"
            type="button"
            onClick={closeMoveDialog}
            className="p-1 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-3 rounded-lg bg-slate-950/70 border border-slate-800/80 flex items-center gap-2.5">
            {nodeToMove.type === 'folder' ? (
              <Folder className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <Bookmark className="w-4 h-4 text-blue-400 shrink-0" />
            )}
            <div className="min-w-0">
              <span className="text-[11px] uppercase tracking-wider text-slate-500 block font-semibold">
                Moving {nodeToMove.type}
              </span>
              <p className="text-xs font-semibold text-white truncate">{nodeToMove.title}</p>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Select Destination Folder:
            </label>
            <FolderSelector
              tree={tree}
              selectedFolderId={destinationFolderId}
              onSelectFolder={setDestinationFolderId}
              // Prevent selecting this folder or any of its subfolders if it is a folder!
              excludeNodeId={nodeToMove.type === 'folder' ? nodeToMove.id : undefined}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800/80">
            <button
              id="cancel-move-btn"
              type="button"
              onClick={closeMoveDialog}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              id="confirm-move-btn"
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white transition-colors shadow-sm shadow-blue-900/30"
            >
              {submitting ? 'Moving...' : 'Move'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
