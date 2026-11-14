import React, { useState, useMemo, useEffect } from 'react';
import { BookmarkNode } from '../../types/bookmark';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { FolderSelector } from '../FolderSelector/FolderSelector';
import { getNodePath, getFaviconUrl } from '../../utils/treeUtils';
import {
  Bookmark,
  FolderPlus,
  CheckCircle2,
  AlertCircle,
  Globe,
  ExternalLink,
  ChevronRight,
  Sparkles,
  ArrowLeft,
  Sun,
  Moon,
  FileText,
} from 'lucide-react';

interface CurrentPageBookmarkPopupProps {
  pageTitle?: string;
  pageUrl?: string;
  favicon?: string;
  onClose?: () => void;
  onOpenFolder?: (folderId: string) => void;
}

// Pre-configured popular simulator pages for user to test extension behavior
const PRESET_PAGES = [
  {
    title: 'React – The library for web and native user interfaces',
    url: 'https://react.dev/',
    favicon: 'https://react.dev/favicon.ico',
  },
  {
    title: 'TypeScript: The starting point for learning TypeScript',
    url: 'https://www.typescriptlang.org/',
    favicon: 'https://www.typescriptlang.org/favicon-32x32.png',
  },
  {
    title: 'Vite | Next Generation Frontend Tooling',
    url: 'https://vite.dev/',
    favicon: 'https://vite.dev/logo.svg',
  },
  {
    title: 'Tailwind CSS - Rapidly build modern websites without ever leaving your HTML',
    url: 'https://tailwindcss.com/',
    favicon: 'https://tailwindcss.com/favicons/favicon.ico',
  },
];

export const CurrentPageBookmarkPopup: React.FC<CurrentPageBookmarkPopupProps> = ({
  pageTitle: propTitle,
  pageUrl: propUrl,
  favicon: propFavicon,
  onClose,
  onOpenFolder,
}) => {
  const {
    tree,
    createBookmark,
    createFolder,
    updateBookmarkNote,
    setSelectedFolderId,
    setViewMode,
    addToast,
    theme,
    toggleTheme,
  } = useBookmarks();

  // Active page state (defaults to prop or first preset)
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);
  const activePreset = PRESET_PAGES[selectedPresetIdx];

  const [title, setTitle] = useState(propTitle || activePreset.title);
  const [url, setUrl] = useState(propUrl || activePreset.url);
  const [note, setNote] = useState('');
  const [targetFolderId, setTargetFolderId] = useState<string>('folder-react');

  // Query actual browser tab if running as loaded extension
  useEffect(() => {
    const fetchActiveTab = async () => {
      try {
        const chromeApi = (window as any).chrome?.tabs;
        const browserApi = (window as any).browser?.tabs;
        if (chromeApi?.query) {
          chromeApi.query({ active: true, currentWindow: true }, (tabs: any[]) => {
            if (tabs && tabs[0]) {
              const active = tabs[0];
              if (active.title) setTitle(active.title);
              if (active.url) setUrl(active.url);
            }
          });
        } else if (browserApi?.query) {
          const tabs = await browserApi.query({ active: true, currentWindow: true });
          if (tabs && tabs[0]) {
            const active = tabs[0];
            if (active.title) setTitle(active.title);
            if (active.url) setUrl(active.url);
          }
        }
      } catch (e) {
        console.warn('Active tab query not available:', e);
      }
    };
    fetchActiveTab();
  }, []);

  const handleReturnToManager = () => {
    if (typeof window !== 'undefined') {
      const runtimeApi = (window as any).chrome?.runtime || (window as any).browser?.runtime;
      const tabsApi = (window as any).chrome?.tabs || (window as any).browser?.tabs;
      if (runtimeApi?.getURL && tabsApi?.create) {
        tabsApi.create({ url: runtimeApi.getURL('index.html') });
        return;
      }
    }
    setViewMode('manager');
  };

  // Inline Quick Folder Creation
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolderLoading, setCreatingFolderLoading] = useState(false);

  // Status
  const [isSaved, setIsSaved] = useState(false);
  const [savedFolderPath, setSavedFolderPath] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  // Check for duplicate URL
  const existingBookmark = useMemo(() => {
    let found: BookmarkNode | null = null;
    const cleanCurrent = url.trim().toLowerCase();
    const searchRecursive = (items: BookmarkNode[]) => {
      for (const item of items) {
        if (item.type === 'bookmark' && item.url?.toLowerCase() === cleanCurrent) {
          found = item;
          return;
        }
        if (item.children) searchRecursive(item.children);
      }
    };
    searchRecursive(tree);
    return found;
  }, [tree, url]);

  useEffect(() => {
    if (existingBookmark?.note) {
      setNote(existingBookmark.note);
    }
  }, [existingBookmark]);

  const handleSelectPreset = (idx: number) => {
    setSelectedPresetIdx(idx);
    const p = PRESET_PAGES[idx];
    setTitle(p.title);
    setUrl(p.url);
    setNote('');
    setIsSaved(false);
  };

  const handleQuickCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;

    setCreatingFolderLoading(true);
    const created = await createFolder(targetFolderId, newFolderName.trim());
    setCreatingFolderLoading(false);

    if (created) {
      setTargetFolderId(created.id);
      setIsCreatingFolder(false);
      setNewFolderName('');
    }
  };

  const handleSaveBookmark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;

    setSubmitting(true);
    let created: BookmarkNode | null = null;
    if (existingBookmark) {
      await updateBookmarkNote(existingBookmark.id, note.trim());
      created = existingBookmark;
    } else {
      created = await createBookmark(
        targetFolderId,
        title.trim() || url,
        url.trim(),
        undefined,
        note.trim() || undefined
      );
    }
    setSubmitting(false);

    if (created) {
      const pathNodes = getNodePath(tree, targetFolderId);
      const pathStr = pathNodes.map(n => n.title).join(' / ') || 'Bookmarks';
      setSavedFolderPath(pathStr);
      setIsSaved(true);
    }
  };

  const handleOpenDestinationFolder = () => {
    setSelectedFolderId(targetFolderId);
    setViewMode('manager');
    if (onOpenFolder) onOpenFolder(targetFolderId);
    if (onClose) onClose();
  };

  const currentFavicon = getFaviconUrl(url, propFavicon);

  return (
    <div
      id="current-page-popup-card"
      className={`w-full max-w-[380px] mx-auto rounded-2xl border ${
        theme === 'light'
          ? 'border-slate-200 bg-white/95 shadow-xl shadow-slate-300/40 text-slate-800'
          : 'border-slate-700/80 bg-slate-900/95 shadow-2xl shadow-blue-950/40 text-slate-100'
      } backdrop-blur-md p-4 select-none animate-in fade-in zoom-in-95 duration-150 transition-colors`}
    >
      {/* Extension Header */}
      <div className={`flex items-center justify-between pb-3 border-b ${
        theme === 'light' ? 'border-slate-200' : 'border-slate-800/80'
      } mb-3`}>
        <div className="flex items-center gap-2">
          <div className={`w-7 h-7 rounded-lg ${
            theme === 'light' ? 'bg-blue-50 border border-blue-200 text-blue-600' : 'bg-blue-600/20 border border-blue-500/40 text-blue-400'
          } flex items-center justify-center`}>
            <Bookmark className="w-4 h-4" />
          </div>
          <div>
            <h2 className={`text-xs font-bold ${theme === 'light' ? 'text-slate-900' : 'text-white'} tracking-tight`}>Add Bookmark</h2>
            <p className={`text-[10px] ${theme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>Extension Quick Save</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {/* Quick Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className={`p-1 rounded transition-colors flex items-center justify-center ${
              theme === 'light'
                ? 'bg-amber-50 text-amber-600 hover:bg-amber-100 border border-amber-200'
                : 'bg-slate-800 text-amber-400 hover:bg-slate-700 border border-slate-700'
            }`}
            title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            aria-label="Toggle theme"
          >
            {theme === 'light' ? <Moon className="w-3.5 h-3.5 text-slate-700" /> : <Sun className="w-3.5 h-3.5 text-amber-400" />}
          </button>

          <button
            type="button"
            onClick={handleReturnToManager}
            className={`text-[11px] font-medium px-2 py-1 rounded transition-colors flex items-center gap-1 ${
              theme === 'light'
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
            }`}
            title="Open full bookmark manager dashboard"
          >
            <ArrowLeft className="w-3 h-3" />
            <span>Dashboard</span>
          </button>
        </div>
      </div>

      {/* Simulator: Test Page Quick Switcher */}
      <div className="mb-3 p-2 rounded-lg bg-slate-950/60 border border-slate-800/80 text-[11px]">
        <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider block mb-1">
          Simulate Current Browser Tab
        </span>
        <div className="flex flex-wrap gap-1">
          {PRESET_PAGES.map((p, idx) => (
            <button
              key={p.url}
              type="button"
              onClick={() => handleSelectPreset(idx)}
              className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                selectedPresetIdx === idx && !isSaved
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {p.title.split(' ')[0]}
            </button>
          ))}
        </div>
      </div>

      {/* SUCCESS STATE */}
      {isSaved ? (
        <div
          id="popup-success-banner"
          className="py-4 px-3 rounded-xl bg-emerald-950/30 border border-emerald-500/40 text-center space-y-3 animate-in zoom-in-95 duration-150"
        >
          <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xs font-semibold text-white">Bookmark Saved!</h3>
            <p className="text-[11px] text-emerald-300/90 mt-1">
              ✓ Bookmark added to <span className="font-semibold text-white">{savedFolderPath}</span>
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 pt-2">
            <button
              id="popup-open-folder-btn"
              type="button"
              onClick={handleOpenDestinationFolder}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors flex items-center gap-1.5 shadow-sm shadow-blue-900/30"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Open Folder</span>
            </button>
            <button
              id="popup-add-another-btn"
              type="button"
              onClick={() => setIsSaved(false)}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
            >
              Add Another
            </button>
          </div>
        </div>
      ) : (
        /* FORM STATE */
        <form onSubmit={handleSaveBookmark} className="space-y-3">
          {/* Current Page Card */}
          <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start gap-2.5">
            <div className="w-6 h-6 rounded bg-slate-800 flex items-center justify-center shrink-0 mt-0.5 overflow-hidden">
              {currentFavicon ? (
                <img
                  src={currentFavicon}
                  alt=""
                  className="w-4 h-4 object-contain"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <Globe className="w-4 h-4 text-blue-400" />
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <input
                id="popup-page-title-input"
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="Page Title"
                className="w-full text-xs font-semibold text-white bg-transparent border-b border-transparent hover:border-slate-700 focus:border-blue-500 focus:outline-none transition-colors"
                title="Click to edit title"
              />
              <input
                id="popup-page-url-input"
                type="text"
                value={url}
                onChange={e => setUrl(e.target.value)}
                placeholder="Page URL"
                className="w-full text-[11px] text-blue-400 truncate bg-transparent border-b border-transparent hover:border-slate-700 focus:border-blue-500 focus:outline-none transition-colors font-mono"
                title="Click to edit URL"
              />
            </div>
          </div>

          {/* Duplicate Warning */}
          {existingBookmark && (
            <div className="flex items-center gap-1.5 p-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px]">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">This page is already in your bookmarks</span>
            </div>
          )}

          {/* Note Input */}
          <div>
            <label className="text-[11px] font-semibold text-slate-300 mb-1 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <FileText className="w-3 h-3 text-amber-400" />
                <span>Note (optional)</span>
              </span>
              <span className="text-[10px] text-slate-500 font-normal">Add personal context</span>
            </label>
            <textarea
              id="popup-note-input"
              rows={2}
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="e.g. Recommended docs for project research, check chapter 4..."
              className={`w-full px-2.5 py-1.5 text-xs rounded-lg border transition-colors resize-none ${
                theme === 'light'
                  ? 'border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-500'
                  : 'border-slate-700 bg-slate-950/80 text-white placeholder-slate-500 focus:border-blue-500'
              }`}
            />
          </div>

          {/* Destination Folder Selector */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] font-semibold text-slate-300">
                Destination Folder
              </label>
              <button
                id="popup-toggle-create-folder-btn"
                type="button"
                onClick={() => setIsCreatingFolder(!isCreatingFolder)}
                className="text-[11px] font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1 transition-colors"
              >
                <FolderPlus className="w-3 h-3" />
                <span>{isCreatingFolder ? 'Cancel' : 'New Folder'}</span>
              </button>
            </div>

            {/* Inline Folder Creation Form */}
            {isCreatingFolder && (
              <div className="p-2 mb-2 rounded-lg bg-slate-950/80 border border-blue-500/40 space-y-2 animate-in fade-in duration-100">
                <span className="text-[10px] text-slate-400 block font-medium">
                  Create new subfolder in selected folder:
                </span>
                <div className="flex gap-1.5">
                  <input
                    id="popup-new-folder-name-input"
                    type="text"
                    placeholder="Folder name (e.g. Hooks)"
                    value={newFolderName}
                    onChange={e => setNewFolderName(e.target.value)}
                    className="flex-1 px-2 py-1 text-xs rounded bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                    autoFocus
                  />
                  <button
                    id="popup-confirm-create-folder-btn"
                    type="button"
                    onClick={handleQuickCreateFolder}
                    disabled={creatingFolderLoading || !newFolderName.trim()}
                    className="px-2.5 py-1 text-xs font-semibold rounded bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white transition-colors"
                  >
                    {creatingFolderLoading ? '...' : 'Create'}
                  </button>
                </div>
              </div>
            )}

            <FolderSelector
              tree={tree}
              selectedFolderId={targetFolderId}
              onSelectFolder={setTargetFolderId}
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800/80">
            {onClose && (
              <button
                id="popup-cancel-btn"
                type="button"
                onClick={onClose}
                className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
              >
                Cancel
              </button>
            )}
            <button
              id="popup-submit-btn"
              type="submit"
              disabled={submitting || !url.trim()}
              className="w-full sm:w-auto px-4 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white transition-colors shadow-sm shadow-blue-900/30 flex items-center justify-center gap-1.5"
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{submitting ? 'Saving...' : existingBookmark ? 'Update Bookmark / Note' : 'Add Bookmark'}</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
