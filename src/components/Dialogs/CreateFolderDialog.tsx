import React, { useState, useEffect } from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { FolderSelector } from '../FolderSelector/FolderSelector';
import { findNodeById } from '../../utils/treeUtils';
import { FolderPlus, X, Bookmark, Layers } from 'lucide-react';

export const CreateFolderDialog: React.FC = () => {
  const {
    isCreateFolderOpen,
    closeCreateFolderDialog,
    tree,
    createFolderParentId,
    createFolderInsertAfterId,
    createFolder,
  } = useBookmarks();

  const [folderName, setFolderName] = useState('');
  const [parentFolderId, setParentFolderId] = useState<string | null>(null);
  const [placeAfterBookmark, setPlaceAfterBookmark] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const afterNode = createFolderInsertAfterId ? findNodeById(tree, createFolderInsertAfterId) : null;
  const isRootTarget = parentFolderId === null;

  useEffect(() => {
    if (isCreateFolderOpen) {
      setFolderName('');
      setParentFolderId(createFolderParentId !== undefined ? createFolderParentId : null);
      setPlaceAfterBookmark(true);
    }
  }, [isCreateFolderOpen, createFolderParentId, createFolderInsertAfterId]);

  if (!isCreateFolderOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderName.trim()) return;

    setSubmitting(true);
    const insertAfter =
      placeAfterBookmark && parentFolderId === (afterNode?.parentId ?? null)
        ? createFolderInsertAfterId
        : null;

    const result = await createFolder(parentFolderId, folderName.trim(), insertAfter);
    setSubmitting(false);

    if (result) {
      closeCreateFolderDialog();
    }
  };

  return (
    <div
      id="create-folder-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onClick={closeCreateFolderDialog}
    >
      <div
        id="create-folder-dialog"
        className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900/95 p-6 shadow-2xl shadow-blue-950/20 text-slate-100"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-800/80 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
              {isRootTarget && !afterNode ? (
                <Layers className="w-4 h-4" />
              ) : (
                <FolderPlus className="w-4 h-4" />
              )}
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">
                {afterNode
                  ? 'Add Folder After Bookmark'
                  : isRootTarget
                  ? 'New Root Folder'
                  : 'New Subfolder'}
              </h2>
              <p className="text-xs text-slate-400">
                {afterNode
                  ? `Insert folder directly after "${afterNode.title}"`
                  : isRootTarget
                  ? 'Create a top-level root bookmark folder'
                  : 'Create a nested folder in your tree'}
              </p>
            </div>
          </div>
          <button
            id="close-create-folder-btn"
            type="button"
            onClick={closeCreateFolderDialog}
            className="p-1 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {afterNode && (
            <div className="p-2.5 rounded-lg border border-cyan-500/30 bg-cyan-950/40 flex items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Bookmark className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <span className="text-slate-300 truncate">
                  Placing after <strong className="text-white font-medium">"{afterNode.title}"</strong>
                </span>
              </div>
              <label className="flex items-center gap-1.5 cursor-pointer shrink-0 text-[11px] text-cyan-300 select-none">
                <input
                  type="checkbox"
                  id="toggle-place-after-bookmark"
                  checked={placeAfterBookmark}
                  onChange={e => setPlaceAfterBookmark(e.target.checked)}
                  className="rounded border-slate-700 bg-slate-900 text-cyan-500 focus:ring-0"
                />
                <span>Keep order</span>
              </label>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Folder Name <span className="text-rose-400">*</span>
            </label>
            <input
              id="folder-name-input"
              type="text"
              required
              placeholder={isRootTarget ? "e.g. Work, Personal, Reading List" : "e.g. Tutorials, Design, Archive"}
              value={folderName}
              onChange={e => setFolderName(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-800 bg-slate-950/80 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
              autoFocus
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-medium text-slate-300">
                Placement Location
              </label>
              <button
                type="button"
                onClick={() => setParentFolderId(isRootTarget ? (tree[0]?.id || null) : null)}
                className={`text-[11px] px-2 py-0.5 rounded transition-all font-medium flex items-center gap-1 ${
                  isRootTarget
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                    : 'text-slate-400 hover:text-cyan-400 hover:bg-slate-800'
                }`}
              >
                <Layers className="w-3 h-3" />
                <span>{isRootTarget ? 'Root Folder (Active)' : 'Make Root Folder'}</span>
              </button>
            </div>
            <FolderSelector
              tree={tree}
              selectedFolderId={parentFolderId}
              onSelectFolder={setParentFolderId}
              allowRootLevel={true}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800/80">
            <button
              id="cancel-create-folder-btn"
              type="button"
              onClick={closeCreateFolderDialog}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              id="submit-create-folder-btn"
              type="submit"
              disabled={submitting || !folderName.trim()}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white transition-colors shadow-sm shadow-blue-900/30"
            >
              {submitting ? 'Creating...' : isRootTarget ? 'Create Root Folder' : 'Create Folder'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
