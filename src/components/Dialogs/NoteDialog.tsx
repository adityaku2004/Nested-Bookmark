import React, { useState, useEffect, useRef } from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { getFaviconUrl, formatUrlPreview } from '../../utils/treeUtils';
import { FileText, X, Globe, Save, Trash2, Calendar, Sparkles } from 'lucide-react';

export const NoteDialog: React.FC = () => {
  const {
    nodeToEditNote,
    closeNoteDialog,
    updateBookmarkNote,
    theme,
  } = useBookmarks();

  const [noteContent, setNoteContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (nodeToEditNote) {
      setNoteContent(nodeToEditNote.note || '');
      // Focus textarea after opening
      setTimeout(() => {
        textareaRef.current?.focus();
        if (nodeToEditNote.note) {
          textareaRef.current?.setSelectionRange(
            nodeToEditNote.note.length,
            nodeToEditNote.note.length
          );
        }
      }, 50);
    }
  }, [nodeToEditNote]);

  if (!nodeToEditNote) return null;

  const hasExistingNote = !!nodeToEditNote.note?.trim();
  const faviconSrc = getFaviconUrl(nodeToEditNote.url, nodeToEditNote.favicon);
  const cleanUrl = formatUrlPreview(nodeToEditNote.url);

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!nodeToEditNote) return;

    setIsSubmitting(true);
    await updateBookmarkNote(nodeToEditNote.id, noteContent);
    setIsSubmitting(false);
    closeNoteDialog();
  };

  const handleDeleteNote = async () => {
    if (!nodeToEditNote) return;
    setIsSubmitting(true);
    await updateBookmarkNote(nodeToEditNote.id, '');
    setIsSubmitting(false);
    closeNoteDialog();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeNoteDialog();
    }
  };

  const charCount = noteContent.length;
  const wordCount = noteContent.trim() ? noteContent.trim().split(/\s+/).length : 0;

  const formattedModified = nodeToEditNote.noteModified
    ? new Date(nodeToEditNote.noteModified).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null;

  return (
    <div
      id="note-dialog-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onClick={closeNoteDialog}
    >
      <div
        id="note-dialog"
        role="dialog"
        aria-labelledby="note-dialog-title"
        className={`w-full max-w-lg rounded-2xl border ${
          theme === 'light'
            ? 'border-slate-300 bg-white shadow-2xl shadow-slate-400/30 text-slate-900'
            : 'border-slate-800 bg-slate-900/95 shadow-2xl shadow-blue-950/40 text-slate-100'
        } p-5 sm:p-6 backdrop-blur-md select-none animate-in zoom-in-95 duration-150 transition-colors`}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className={`flex items-start justify-between pb-3.5 border-b ${
            theme === 'light' ? 'border-slate-200' : 'border-slate-800/80'
          } mb-4`}
        >
          <div className="flex items-center gap-3 min-w-0 pr-2">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                theme === 'light'
                  ? 'bg-amber-100 text-amber-700 border border-amber-300'
                  : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
              }`}
            >
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  id="note-dialog-title"
                  className={`text-sm font-bold ${
                    theme === 'light' ? 'text-slate-900' : 'text-white'
                  }`}
                >
                  {hasExistingNote ? 'Edit Bookmark Note' : 'Add Note to Link'}
                </h2>
                <span
                  className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                    hasExistingNote
                      ? theme === 'light'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      : theme === 'light'
                      ? 'bg-blue-100 text-blue-800 border border-blue-300'
                      : 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
                  }`}
                >
                  {hasExistingNote ? 'Saved Note' : 'New Note'}
                </span>
              </div>
              <p
                className={`text-xs mt-0.5 truncate ${
                  theme === 'light' ? 'text-slate-500' : 'text-slate-400'
                }`}
              >
                Personal thoughts, tags, or references for this bookmark
              </p>
            </div>
          </div>

          <button
            id="close-note-dialog-btn"
            type="button"
            onClick={closeNoteDialog}
            className={`p-1.5 rounded-lg transition-colors ${
              theme === 'light'
                ? 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
            title="Close dialog (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Bookmark reference badge */}
        <div
          className={`flex items-center gap-2.5 p-2.5 rounded-xl border mb-3.5 ${
            theme === 'light'
              ? 'bg-slate-50 border-slate-200 text-slate-800'
              : 'bg-slate-950/70 border-slate-800/80 text-slate-200'
          }`}
        >
          <div className="w-5 h-5 rounded overflow-hidden shrink-0 flex items-center justify-center bg-slate-800/60">
            {faviconSrc ? (
              <img
                src={faviconSrc}
                alt=""
                className="w-4 h-4 object-contain"
                referrerPolicy="no-referrer"
              />
            ) : (
              <Globe className="w-4 h-4 text-blue-400" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold truncate">{nodeToEditNote.title}</p>
            {cleanUrl && (
              <p
                className={`text-[11px] truncate font-mono ${
                  theme === 'light' ? 'text-blue-600' : 'text-blue-400'
                }`}
              >
                {nodeToEditNote.url}
              </p>
            )}
          </div>
        </div>

        {/* Note Textarea form */}
        <form onSubmit={handleSave} className="space-y-3">
          <div className="relative">
            <textarea
              ref={textareaRef}
              id="bookmark-note-textarea"
              rows={5}
              value={noteContent}
              onChange={e => setNoteContent(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="e.g. Need this for project research. Section 3 covers SSR setup. Remember to check auth flows..."
              className={`w-full p-3 text-xs rounded-xl border resize-y focus:outline-none focus:ring-2 transition-all leading-relaxed ${
                theme === 'light'
                  ? 'border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-500 focus:ring-blue-500/20'
                  : 'border-slate-800 bg-slate-950/90 text-slate-100 placeholder-slate-500 focus:bg-slate-950 focus:border-blue-500 focus:ring-blue-500/30'
              }`}
            />
          </div>

          {/* Note stats & shortcut tip */}
          <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
            <div className="flex items-center gap-3">
              <span>{charCount} characters</span>
              <span>•</span>
              <span>{wordCount} words</span>
              {formattedModified && (
                <>
                  <span className="hidden sm:inline">•</span>
                  <span className="hidden sm:flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-slate-500" />
                    Updated {formattedModified}
                  </span>
                </>
              )}
            </div>
            <span className="hidden md:inline text-[10px] text-slate-500 font-mono">
              Ctrl+Enter to save
            </span>
          </div>

          {/* Dialog Action Buttons */}
          <div
            className={`flex items-center justify-between pt-3.5 border-t ${
              theme === 'light' ? 'border-slate-200' : 'border-slate-800/80'
            }`}
          >
            <div>
              {hasExistingNote && (
                <button
                  id="delete-note-btn"
                  type="button"
                  onClick={handleDeleteNote}
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                  title="Remove this note from the bookmark"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Note</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                id="cancel-note-btn"
                type="button"
                onClick={closeNoteDialog}
                disabled={isSubmitting}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  theme === 'light'
                    ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                    : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-750 hover:text-white'
                }`}
              >
                Cancel
              </button>
              <button
                id="save-note-btn"
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-all shadow-md shadow-blue-900/30 disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Saving...' : 'Save Note'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
