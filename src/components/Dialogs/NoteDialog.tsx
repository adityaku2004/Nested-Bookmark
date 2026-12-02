import React, { useState, useEffect, useRef } from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { getFaviconUrl, formatUrlPreview } from '../../utils/treeUtils';
import { FileText, X, Globe, Save, Trash2, Calendar } from 'lucide-react';

export const NoteDialog: React.FC = () => {
  const {
    nodeToEditNote,
    closeNoteDialog,
    updateBookmarkNote,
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 dark:bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onClick={closeNoteDialog}
    >
      <div
        id="note-dialog"
        role="dialog"
        aria-labelledby="note-dialog-title"
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl shadow-slate-900/15 dark:border-slate-800 dark:bg-slate-900/95 dark:shadow-blue-950/40 dark:text-slate-100 p-5 sm:p-6 backdrop-blur-md select-none animate-in zoom-in-95 duration-150 transition-colors"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between pb-3.5 border-b border-slate-200 dark:border-slate-800/80 mb-4">
          <div className="flex items-center gap-3 min-w-0 pr-2">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-400 dark:border-amber-500/30">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  id="note-dialog-title"
                  className="text-sm font-bold text-slate-900 dark:text-white"
                >
                  {hasExistingNote ? 'Edit Bookmark Note' : 'Add Note to Link'}
                </h2>
                <span
                  className={`text-[11px] font-medium ${
                    hasExistingNote
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-blue-600 dark:text-blue-400'
                  }`}
                >
                  · {hasExistingNote ? 'Saved' : 'New'}
                </span>
              </div>
              <p className="text-xs mt-0.5 truncate text-slate-500 dark:text-slate-400">
                Personal thoughts, tags, or references for this bookmark
              </p>
            </div>
          </div>

          <button
            id="close-note-dialog-btn"
            type="button"
            onClick={closeNoteDialog}
            className="p-1.5 rounded-lg transition-colors text-slate-400 hover:text-slate-800 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800"
            title="Close dialog (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Bookmark reference card */}
        <div className="flex items-center gap-2.5 p-2.5 rounded-xl border bg-slate-50 border-slate-200 text-slate-800 dark:bg-slate-950/70 dark:border-slate-800/80 dark:text-slate-200 mb-3.5">
          <div className="w-6 h-6 rounded overflow-hidden shrink-0 flex items-center justify-center bg-white border border-slate-200 dark:bg-slate-800/60 dark:border-transparent">
            {faviconSrc ? (
              <img
                src={faviconSrc}
                alt=""
                className="w-4 h-4 object-contain"
                referrerPolicy="no-referrer"
              />
            ) : (
              <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold truncate">{nodeToEditNote.title}</p>
            {cleanUrl && (
              <p className="text-[11px] truncate font-mono text-blue-600 dark:text-blue-400">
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
              className="w-full p-3 text-xs rounded-xl border border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 dark:border-slate-800 dark:bg-slate-950/90 dark:text-slate-100 dark:placeholder-slate-500 dark:focus:bg-slate-950 dark:focus:ring-blue-500/30 resize-y focus:outline-none transition-all leading-relaxed"
            />
          </div>

          {/* Note stats & shortcut tip */}
          <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 px-1 tabular-nums">
            <div className="flex items-center gap-3">
              <span>{charCount} characters</span>
              <span>·</span>
              <span>{wordCount} words</span>
              {formattedModified && (
                <>
                  <span className="hidden sm:inline">·</span>
                  <span className="hidden sm:flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                    Updated {formattedModified}
                  </span>
                </>
              )}
            </div>
            <span className="hidden md:inline text-[10px] text-slate-400 dark:text-slate-500 font-mono">
              Ctrl+Enter to save
            </span>
          </div>

          {/* Dialog Action Buttons */}
          <div className="flex items-center justify-between pt-3.5 border-t border-slate-200 dark:border-slate-800/80">
            <div>
              {hasExistingNote && (
                <button
                  id="delete-note-btn"
                  type="button"
                  onClick={handleDeleteNote}
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:text-rose-400 dark:hover:text-rose-300 dark:hover:bg-rose-950/30 transition-colors"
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
                className="px-3.5 py-1.5 rounded-lg text-xs font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                id="save-note-btn"
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white transition-all shadow-xs disabled:opacity-50"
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
