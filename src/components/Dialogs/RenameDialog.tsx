import React, { useState, useEffect } from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { Edit3, X } from 'lucide-react';

export const RenameDialog: React.FC = () => {
  const { nodeToRename, closeRenameDialog, renameNode } = useBookmarks();
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (nodeToRename) {
      setTitle(nodeToRename.title);
    }
  }, [nodeToRename]);

  if (!nodeToRename) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setSaving(true);
    await renameNode(nodeToRename.id, title.trim());
    setSaving(false);
    closeRenameDialog();
  };

  return (
    <div
      id="rename-dialog-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onClick={closeRenameDialog}
    >
      <div
        id="rename-dialog-content"
        className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900/95 p-6 shadow-2xl shadow-blue-950/20 text-slate-100"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-slate-800/80 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Edit3 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">
                Rename {nodeToRename.type === 'folder' ? 'Folder' : 'Bookmark'}
              </h2>
              <p className="text-xs text-slate-400">Enter a new name for this item</p>
            </div>
          </div>
          <button
            id="close-rename-btn"
            type="button"
            onClick={closeRenameDialog}
            className="p-1 rounded-md text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              Title / Name
            </label>
            <input
              id="rename-title-input"
              type="text"
              required
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-800 bg-slate-950/80 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
              autoFocus
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800/80">
            <button
              id="cancel-rename-btn"
              type="button"
              onClick={closeRenameDialog}
              className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              id="confirm-rename-btn"
              type="submit"
              disabled={saving || !title.trim()}
              className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white transition-colors shadow-sm shadow-blue-900/30"
            >
              {saving ? 'Saving...' : 'Rename'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
