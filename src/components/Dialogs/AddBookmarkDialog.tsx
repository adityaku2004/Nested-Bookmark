import React, { useState, useEffect } from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { FolderSelector } from '../FolderSelector/FolderSelector';
import { findDefaultWritableFolderId, getLockingAncestor } from '../../utils/treeUtils';
import { Bookmark, Globe, X } from 'lucide-react';

export const AddBookmarkDialog: React.FC = () => {
  const {
    isAddBookmarkOpen,
    closeAddBookmarkDialog,
    tree,
    addBookmarkParentId,
    createBookmark,
    unlockedFolderIds,
    openUnlockDialog,
  } = useBookmarks();

  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [note, setNote] = useState('');
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAddBookmarkOpen) {
      setTitle('');
      setUrl('');
      setNote('');
      setSelectedFolderId(
        addBookmarkParentId || findDefaultWritableFolderId(tree, unlockedFolderIds)
      );
    }
  }, [isAddBookmarkOpen, addBookmarkParentId, tree, unlockedFolderIds]);

  if (!isAddBookmarkOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    let finalUrl = url.trim();
    if (!/^https?:\/\//i.test(finalUrl)) {
      finalUrl = 'https://' + finalUrl;
    }

    if (selectedFolderId) {
      const locking = getLockingAncestor(tree, selectedFolderId, unlockedFolderIds);
      if (locking) {
        openUnlockDialog(locking);
        return;
      }
    }

    const finalTitle = title.trim() || finalUrl;

    setSubmitting(true);
    const result = await createBookmark(
      selectedFolderId,
      finalTitle,
      finalUrl,
      undefined,
      note.trim() || undefined
    );
    setSubmitting(false);

    if (result) {
      closeAddBookmarkDialog();
    }
  };

  return (
    <div
      id="add-bookmark-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onClick={closeAddBookmarkDialog}
    >
      <div
        id="add-bookmark-dialog"
        className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900/95 p-6 shadow-2xl shadow-blue-950/20 text-slate-100"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-800/80 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Bookmark className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Add Bookmark</h2>
              <p className="text-xs text-slate-400">Save a new link to your bookmark tree</p>
            </div>
          </div>
          <button
            id="close-add-bookmark-btn"
            type="button"
            onClick={closeAddBookmarkDialog}
            className="p-1 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Bookmark Title
            </label>
            <input
              id="bookmark-title-input"
              type="text"
              placeholder="e.g. React Documentation"
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-800 bg-slate-950/80 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              URL <span className="text-rose-400">*</span>
            </label>
            <div className="relative">
              <Globe className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
              <input
                id="bookmark-url-input"
                type="text"
                required
                placeholder="https://react.dev/"
                value={url}
                onChange={e => setUrl(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-800 bg-slate-950/80 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5 flex items-center justify-between">
              <span>Personal Note (optional)</span>
              <span className="text-[11px] text-slate-500 font-normal">Attached to link</span>
            </label>
            <textarea
              id="bookmark-note-input"
              rows={2}
              placeholder="e.g. Reference for authentication docs, chapter 4..."
              value={note}
              onChange={e => setNote(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-800 bg-slate-950/80 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Destination Folder
            </label>
            <FolderSelector
              tree={tree}
              selectedFolderId={selectedFolderId}
              onSelectFolder={setSelectedFolderId}
              allowRootLevel={tree.length === 0}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800/80">
            <button
              id="cancel-add-bookmark-btn"
              type="button"
              onClick={closeAddBookmarkDialog}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              id="submit-add-bookmark-btn"
              type="submit"
              disabled={submitting || !url.trim()}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white transition-colors shadow-sm shadow-blue-900/30"
            >
              {submitting ? 'Adding...' : 'Add Bookmark'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
