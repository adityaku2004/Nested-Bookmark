import React, { useState, useEffect } from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { FolderSelector } from '../FolderSelector/FolderSelector';
import { findDefaultWritableFolderId, getLockingAncestor } from '../../utils/treeUtils';
import { Bookmark, Globe, Hash, X } from 'lucide-react';

function parseTagsInput(raw: string): string[] {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const part of raw.split(',')) {
    const clean = part.trim().replace(/^#/, '');
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      tags.push(clean);
    }
  }
  return tags;
}

export const AddBookmarkDialog: React.FC = () => {
  const {
    isAddBookmarkOpen,
    closeAddBookmarkDialog,
    tree,
    addBookmarkParentId,
    addBookmarkPrefill,
    createBookmark,
    unlockedFolderIds,
    openUnlockDialog,
  } = useBookmarks();

  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [note, setNote] = useState('');
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAddBookmarkOpen) {
      setTitle(addBookmarkPrefill?.title || '');
      setUrl(addBookmarkPrefill?.url || '');
      setTagsInput('');
      setNote('');
      setSelectedFolderId(
        addBookmarkParentId || findDefaultWritableFolderId(tree, unlockedFolderIds)
      );
    }
  }, [isAddBookmarkOpen, addBookmarkParentId, addBookmarkPrefill, tree, unlockedFolderIds]);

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
    const parsedTags = parseTagsInput(tagsInput);

    setSubmitting(true);
    const result = await createBookmark(
      selectedFolderId,
      finalTitle,
      finalUrl,
      undefined,
      note.trim() || undefined,
      parsedTags.length > 0 ? parsedTags : undefined
    );
    setSubmitting(false);

    if (result) {
      closeAddBookmarkDialog();
    }
  };

  return (
    <div
      id="add-bookmark-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 dark:bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onClick={closeAddBookmarkDialog}
    >
      <div
        id="add-bookmark-dialog"
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl shadow-slate-900/15 dark:border-slate-800 dark:bg-slate-900/95 dark:shadow-blue-950/20 dark:text-slate-100 p-6"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800/80 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 text-blue-600 dark:bg-blue-500/15 dark:border-blue-500/30 dark:text-blue-400 flex items-center justify-center">
              <Bookmark className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Add Bookmark
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Save a new link to your independent vault
              </p>
            </div>
          </div>
          <button
            id="close-add-bookmark-btn"
            type="button"
            onClick={closeAddBookmarkDialog}
            className="p-1 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Bookmark Title
            </label>
            <input
              id="bookmark-title-input"
              type="text"
              placeholder="e.g. React Documentation"
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-800 dark:bg-slate-950/80 dark:text-white dark:placeholder-slate-500 dark:focus:bg-slate-950 transition-colors"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              URL <span className="text-rose-500 dark:text-rose-400">*</span>
            </label>
            <div className="relative">
              <Globe className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400 dark:text-slate-500" />
              <input
                id="bookmark-url-input"
                type="text"
                required
                placeholder="https://react.dev/"
                value={url}
                onChange={e => setUrl(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-800 dark:bg-slate-950/80 dark:text-white dark:placeholder-slate-500 dark:focus:bg-slate-950 transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Hash className="w-3 h-3 text-cyan-600 dark:text-cyan-400" />
                <span>Tags (optional)</span>
              </span>
              <span className="text-[11px] text-slate-500 font-normal">Comma-separated</span>
            </label>
            <input
              id="bookmark-tags-input"
              type="text"
              placeholder="e.g. react, docs, frontend"
              value={tagsInput}
              onChange={e => setTagsInput(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-800 dark:bg-slate-950/80 dark:text-white dark:placeholder-slate-500 dark:focus:bg-slate-950 transition-colors"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5 flex items-center justify-between">
              <span>Personal Note (optional)</span>
              <span className="text-[11px] text-slate-500 font-normal">Attached to link</span>
            </label>
            <textarea
              id="bookmark-note-input"
              rows={2}
              placeholder="e.g. Reference for authentication docs, chapter 4..."
              value={note}
              onChange={e => setNote(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 dark:border-slate-800 dark:bg-slate-950/80 dark:text-white dark:placeholder-slate-500 dark:focus:bg-slate-950 transition-colors resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Destination Folder
            </label>
            <FolderSelector
              tree={tree}
              selectedFolderId={selectedFolderId}
              onSelectFolder={setSelectedFolderId}
              allowRootLevel={tree.length === 0}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800/80">
            <button
              id="cancel-add-bookmark-btn"
              type="button"
              onClick={closeAddBookmarkDialog}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              id="submit-add-bookmark-btn"
              type="submit"
              disabled={submitting || !url.trim()}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 disabled:opacity-50 text-white transition-colors shadow-xs"
            >
              {submitting ? 'Adding...' : 'Add Bookmark'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
