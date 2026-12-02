import React, { useState, useMemo, useEffect } from 'react';
import { BookmarkNode, FolderType } from '../../types/bookmark';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { FolderSelector } from '../FolderSelector/FolderSelector';
import {
  getNodePath,
  getFaviconUrl,
  findNodeById,
  findDefaultWritableFolderId,
  collectFolderBookmarks,
  formatUrlPreview,
  getLockingAncestor,
  flattenBookmarks,
} from '../../utils/treeUtils';
import {
  Bookmark,
  FolderPlus,
  CheckCircle2,
  AlertCircle,
  Globe,
  ExternalLink,
  ArrowLeft,
  Sun,
  Moon,
  FileText,
  Layers,
  Shield,
  FolderOpen,
  Lock,
  LockOpen,
  Eye,
  EyeOff,
  Folder,
} from 'lucide-react';

interface CurrentPageBookmarkPopupProps {
  pageTitle?: string;
  pageUrl?: string;
  favicon?: string;
  onClose?: () => void;
  onOpenFolder?: (folderId: string) => void;
}

type PopupTab = 'save' | 'open';

const LAST_FOLDER_STORAGE_KEY = 'bookmark_manager_last_folder_id';

// Pre-configured popular simulator pages for user to test extension behavior in web preview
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
    unlockedFolderIds,
    unlockFolder,
    lockFolder,
    createBookmark,
    createFolder,
    updateBookmarkNote,
    moveNode,
    setSelectedFolderId,
    setViewMode,
    theme,
    toggleTheme,
    isIncognito,
    simulatedIncognito,
    setSimulatedIncognito,
    openAllFolderTabs,
  } = useBookmarks();

  const hasExtensionTabsApi =
    typeof window !== 'undefined' &&
    Boolean(window.chrome?.tabs?.query || window.browser?.tabs?.query);

  // Popup sub-view: Save current tab OR Open all tabs in a folder
  const [activeTab, setActiveTab] = useState<PopupTab>('save');
  const [includeSubfolders, setIncludeSubfolders] = useState<boolean>(false);

  // Active page state (defaults to prop or first preset when not inside extension)
  const [selectedPresetIdx, setSelectedPresetIdx] = useState(0);
  const activePreset = PRESET_PAGES[selectedPresetIdx];

  const [title, setTitle] = useState(propTitle || activePreset.title);
  const [url, setUrl] = useState(propUrl || activePreset.url);
  const [activeFavicon, setActiveFavicon] = useState<string | undefined>(
    propFavicon || (!hasExtensionTabsApi ? activePreset.favicon : undefined)
  );
  const [activeWindowId, setActiveWindowId] = useState<number | undefined>(undefined);
  const [note, setNote] = useState('');

  // Target folder state (validated against active tree across Mock / Chrome / Firefox)
  const [targetFolderId, setTargetFolderId] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(LAST_FOLDER_STORAGE_KEY);
        if (saved) return saved;
      } catch {
        // Ignore storage error
      }
    }
    return null;
  });

  // Ensure targetFolderId always points to an existing folder in the loaded tree
  useEffect(() => {
    if (tree.length === 0) return;
    const valid = targetFolderId ? findNodeById(tree, targetFolderId) : null;
    if (!valid || valid.type !== 'folder') {
      const fallback = findDefaultWritableFolderId(tree, unlockedFolderIds);
      if (fallback) {
        setTargetFolderId(fallback);
      }
    }
  }, [tree, targetFolderId, unlockedFolderIds]);

  const handleSelectTargetFolder = (folderId: string | null) => {
    setTargetFolderId(folderId);
    if (folderId) {
      try {
        localStorage.setItem(LAST_FOLDER_STORAGE_KEY, folderId);
      } catch {
        // Ignore storage error
      }
    }
  };

  // Query actual browser tab if running as loaded extension (works in both Normal and Incognito windows)
  useEffect(() => {
    const fetchActiveTab = async () => {
      try {
        const browserApi = window.browser?.tabs;
        const chromeApi = window.chrome?.tabs;

        if (browserApi?.query) {
          const tabs = await browserApi.query({ active: true, currentWindow: true });
          const active = tabs?.[0];
          if (active) {
            if (active.title) setTitle(active.title);
            if (active.url) setUrl(active.url);
            if (active.favIconUrl) setActiveFavicon(active.favIconUrl);
            if (typeof active.windowId === 'number') setActiveWindowId(active.windowId);
          }
        } else if (chromeApi?.query) {
          chromeApi.query({ active: true, currentWindow: true }, tabs => {
            if (window.chrome?.runtime?.lastError) return;
            const active = tabs?.[0];
            if (active) {
              if (active.title) setTitle(active.title);
              if (active.url) setUrl(active.url);
              if (active.favIconUrl) setActiveFavicon(active.favIconUrl);
              if (typeof active.windowId === 'number') setActiveWindowId(active.windowId);
            }
          });
        }
      } catch (e) {
        console.warn('Active tab query not available:', e);
      }
    };
    fetchActiveTab();
  }, []);

  const handleReturnToManager = () => {
    if (typeof window !== 'undefined') {
      const runtimeApi = window.chrome?.runtime || window.browser?.runtime;
      const tabsApi = window.chrome?.tabs || window.browser?.tabs;
      if (runtimeApi?.getURL && tabsApi?.create) {
        tabsApi.create({
          url: runtimeApi.getURL('index.html'),
          windowId: activeWindowId,
        });
        return;
      }
    }
    setViewMode('manager');
  };

  // Inline Quick Folder Creation (Normal or Secret)
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderType, setNewFolderType] = useState<FolderType>('normal');
  const [newFolderPassword, setNewFolderPassword] = useState('');
  const [showNewFolderPassword, setShowNewFolderPassword] = useState(false);
  const [newFolderError, setNewFolderError] = useState<string | null>(null);
  const [creatingFolderLoading, setCreatingFolderLoading] = useState(false);

  // Inline Secret Folder Unlock Gate
  const [popupUnlockPassword, setPopupUnlockPassword] = useState('');
  const [showPopupUnlockPassword, setShowPopupUnlockPassword] = useState(false);
  const [popupUnlockError, setPopupUnlockError] = useState<string | null>(null);
  const [popupVerifying, setPopupVerifying] = useState(false);

  useEffect(() => {
    setPopupUnlockPassword('');
    setPopupUnlockError(null);
    setShowPopupUnlockPassword(false);
  }, [targetFolderId]);

  // Status
  const [isSaved, setIsSaved] = useState(false);
  const [savedFolderPath, setSavedFolderPath] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [launchingTabs, setLaunchingTabs] = useState(false);

  // Check for duplicate URL only across accessible (unlocked) folders so locked secrets are never leaked
  const existingBookmark = useMemo(() => {
    const cleanCurrent = url.trim().toLowerCase();
    if (!cleanCurrent) return null;
    const accessibleBookmarks = flattenBookmarks(tree, unlockedFolderIds);
    return accessibleBookmarks.find(b => b.url?.toLowerCase() === cleanCurrent) || null;
  }, [tree, url, unlockedFolderIds]);

  useEffect(() => {
    if (existingBookmark?.note) {
      setNote(existingBookmark.note);
    }
  }, [existingBookmark]);

  // Selected folder details & lock status
  const selectedFolderNode = useMemo(() => {
    if (!targetFolderId) return null;
    const node = findNodeById(tree, targetFolderId);
    return node?.type === 'folder' ? node : null;
  }, [tree, targetFolderId]);

  const targetLockingFolder = useMemo(() => {
    if (!targetFolderId) return null;
    return getLockingAncestor(tree, targetFolderId, unlockedFolderIds);
  }, [tree, targetFolderId, unlockedFolderIds]);

  const directFolderBookmarks = useMemo(() => {
    if (targetLockingFolder) return [];
    return collectFolderBookmarks(selectedFolderNode, false, unlockedFolderIds);
  }, [selectedFolderNode, targetLockingFolder, unlockedFolderIds]);

  const selectedFolderBookmarks = useMemo(() => {
    if (targetLockingFolder) return [];
    return collectFolderBookmarks(selectedFolderNode, includeSubfolders, unlockedFolderIds);
  }, [selectedFolderNode, includeSubfolders, targetLockingFolder, unlockedFolderIds]);

  const handleSelectPreset = (idx: number) => {
    setSelectedPresetIdx(idx);
    const p = PRESET_PAGES[idx];
    setTitle(p.title);
    setUrl(p.url);
    setActiveFavicon(p.favicon);
    setNote('');
    setIsSaved(false);
  };

  const handleQuickCreateFolder = async () => {
    if (!newFolderName.trim()) {
      setNewFolderError('Folder name is required');
      return;
    }
    if (newFolderType === 'secret' && !newFolderPassword) {
      setNewFolderError('A password is required for secret folders');
      return;
    }

    setNewFolderError(null);
    setCreatingFolderLoading(true);
    const created = await createFolder(
      targetLockingFolder ? null : targetFolderId,
      newFolderName.trim(),
      null,
      undefined,
      {
        isSecret: newFolderType === 'secret',
        password: newFolderType === 'secret' ? newFolderPassword : undefined,
        unlockAfterCreate: newFolderType === 'secret',
      }
    );
    setCreatingFolderLoading(false);

    if (created) {
      handleSelectTargetFolder(created.id);
      setIsCreatingFolder(false);
      setNewFolderName('');
      setNewFolderType('normal');
      setNewFolderPassword('');
      setShowNewFolderPassword(false);
      setNewFolderError(null);
    }
  };

  const handlePopupInlineUnlock = async () => {
    if (!targetLockingFolder) return;
    if (!popupUnlockPassword) {
      setPopupUnlockError('Please enter the folder password');
      return;
    }

    setPopupVerifying(true);
    setPopupUnlockError(null);
    const ok = await unlockFolder(targetLockingFolder.id, popupUnlockPassword);
    setPopupVerifying(false);

    if (ok) {
      setPopupUnlockPassword('');
      setPopupUnlockError(null);
    } else {
      setPopupUnlockError('Incorrect password');
    }
  };

  const handleSaveBookmark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || targetLockingFolder) return;

    const resolvedFolderId = targetFolderId || findDefaultWritableFolderId(tree, unlockedFolderIds);
    if (!resolvedFolderId) return;

    setSubmitting(true);
    let savedNode: BookmarkNode | null = null;

    if (existingBookmark) {
      await updateBookmarkNote(existingBookmark.id, note.trim());
      if (existingBookmark.parentId !== resolvedFolderId) {
        await moveNode(existingBookmark.id, resolvedFolderId);
      }
      savedNode = existingBookmark;
    } else {
      savedNode = await createBookmark(
        resolvedFolderId,
        title.trim() || url,
        url.trim(),
        activeFavicon,
        note.trim() || undefined
      );
    }
    setSubmitting(false);

    if (savedNode) {
      const pathNodes = getNodePath(tree, resolvedFolderId);
      const pathStr = pathNodes.map(n => n.title).join(' / ') || 'Bookmarks';
      setSavedFolderPath(pathStr);
      setIsSaved(true);
    }
  };

  const handleOpenDestinationFolder = (folderIdOverride?: string) => {
    const destFolderId = folderIdOverride ?? targetFolderId;
    if (destFolderId) {
      setSelectedFolderId(destFolderId);
    }

    if (typeof window !== 'undefined') {
      const runtimeApi = window.chrome?.runtime || window.browser?.runtime;
      const tabsApi = window.chrome?.tabs || window.browser?.tabs;
      const query = destFolderId
        ? `?folderId=${encodeURIComponent(destFolderId)}&view=folder`
        : '';

      if (runtimeApi?.getURL && tabsApi?.create) {
        tabsApi.create({
          url: runtimeApi.getURL(`index.html${query}`),
          windowId: activeWindowId,
        });
        if (onOpenFolder && destFolderId) onOpenFolder(destFolderId);
        if (onClose) onClose();
        return;
      }

      // Standalone Web / Simulator: open the folder contents view in a new browser tab
      const targetUrl = new URL(window.location.href);
      if (targetUrl.pathname.endsWith('popup.html')) {
        targetUrl.pathname = targetUrl.pathname.replace(/popup\.html$/, 'index.html');
      }
      targetUrl.hash = '';
      targetUrl.searchParams.delete('mode');
      if (destFolderId) {
        targetUrl.searchParams.set('folderId', destFolderId);
        targetUrl.searchParams.set('view', 'folder');
      }

      const anchor = document.createElement('a');
      anchor.href = targetUrl.toString();
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    }

    if (onOpenFolder && destFolderId) onOpenFolder(destFolderId);
    if (onClose) onClose();
  };

  const handleLaunchFolderTabs = async (options?: { incognito?: boolean; useSubfolders?: boolean }) => {
    if (!targetFolderId || targetLockingFolder) return;
    setLaunchingTabs(true);
    await openAllFolderTabs(targetFolderId, {
      includeSubfolders: options?.useSubfolders ?? includeSubfolders,
      incognito: options?.incognito,
      windowId: options?.incognito ? undefined : activeWindowId,
    });
    setLaunchingTabs(false);
  };

  const currentFavicon = getFaviconUrl(url, activeFavicon || propFavicon);
  const isLight = theme === 'light';
  const existingInDifferentFolder =
    Boolean(existingBookmark) && Boolean(targetFolderId) && existingBookmark?.parentId !== targetFolderId;

  return (
    <div
      id="current-page-popup-card"
      className={`w-full max-w-[380px] mx-auto rounded-2xl border ${
        isLight
          ? 'border-slate-200 bg-white/95 shadow-xl shadow-slate-300/40 text-slate-800'
          : isIncognito
          ? 'border-violet-500/40 bg-[#121024]/95 shadow-2xl shadow-violet-950/50 text-slate-100'
          : 'border-slate-700/80 bg-slate-900/95 shadow-2xl shadow-blue-950/40 text-slate-100'
      } backdrop-blur-md p-4 select-none animate-in fade-in zoom-in-95 duration-150 transition-colors`}
    >
      {/* Extension Header */}
      <div
        className={`flex items-center justify-between pb-3 border-b ${
          isLight ? 'border-slate-200' : isIncognito ? 'border-violet-500/20' : 'border-slate-800/80'
        } mb-3`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
              isIncognito
                ? isLight
                  ? 'bg-violet-50 border border-violet-200 text-violet-600'
                  : 'bg-violet-500/20 border border-violet-500/40 text-violet-300'
                : isLight
                ? 'bg-blue-50 border border-blue-200 text-blue-600'
                : 'bg-blue-600/20 border border-blue-500/40 text-blue-400'
            }`}
          >
            {isIncognito ? <Shield className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <h2
                className={`text-xs font-bold tracking-tight truncate ${
                  isLight ? 'text-slate-900' : 'text-white'
                }`}
              >
                Bookmark Extension
              </h2>
              {isIncognito && (
                <span
                  id="popup-incognito-indicator"
                  className={`text-[10px] font-semibold tracking-tight ${
                    isLight ? 'text-violet-700' : 'text-violet-300'
                  }`}
                >
                  · Incognito
                </span>
              )}
            </div>
            <p className={`text-[10px] truncate ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
              {isIncognito ? 'Private window active' : 'Quick save & folder launcher'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Quick Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className={`p-1 rounded transition-colors flex items-center justify-center ${
              isLight
                ? 'bg-amber-50 text-amber-600 hover:bg-amber-100 border border-amber-200'
                : 'bg-slate-800 text-amber-400 hover:bg-slate-700 border border-slate-700'
            }`}
            title={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
            aria-label="Toggle theme"
          >
            {isLight ? (
              <Moon className="w-3.5 h-3.5 text-slate-700" />
            ) : (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            )}
          </button>

          <button
            id="popup-dashboard-btn"
            type="button"
            onClick={handleReturnToManager}
            className={`text-[11px] font-medium px-2 py-1 rounded transition-colors flex items-center gap-1 ${
              isLight
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700/80'
            }`}
            title="Open full bookmark manager dashboard"
          >
            <ArrowLeft className="w-3 h-3" />
            <span>Dashboard</span>
          </button>
        </div>
      </div>

      {/* Mode Switcher: Save Current Tab vs Open Folder Tabs */}
      <div
        className={`grid grid-cols-2 gap-1 p-1 rounded-xl border mb-3 ${
          isLight
            ? 'bg-slate-100 border-slate-200'
            : isIncognito
            ? 'bg-slate-950/70 border-violet-500/20'
            : 'bg-slate-950/70 border-slate-800'
        }`}
      >
        <button
          id="popup-tab-save"
          type="button"
          onClick={() => {
            setActiveTab('save');
            setIsSaved(false);
          }}
          className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all ${
            activeTab === 'save'
              ? isIncognito
                ? 'bg-violet-600 text-white shadow-sm'
                : 'bg-blue-600 text-white shadow-sm'
              : isLight
              ? 'text-slate-600 hover:text-slate-900'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5" />
          <span>Save Current Tab</span>
        </button>
        <button
          id="popup-tab-open"
          type="button"
          onClick={() => setActiveTab('open')}
          className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all ${
            activeTab === 'open'
              ? isIncognito
                ? 'bg-violet-600 text-white shadow-sm'
                : 'bg-blue-600 text-white shadow-sm'
              : isLight
              ? 'text-slate-600 hover:text-slate-900'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Open Folder Tabs</span>
        </button>
      </div>

      {/* Simulator Toolbar (Only visible in web preview mode outside real browser extension) */}
      {!hasExtensionTabsApi && (
        <div
          className={`mb-3 p-2 rounded-lg border text-[11px] ${
            isLight
              ? 'bg-slate-50 border-slate-200'
              : 'bg-slate-950/60 border-slate-800/80'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span
              className={`text-[10px] font-semibold uppercase tracking-wider ${
                isLight ? 'text-slate-500' : 'text-slate-400'
              }`}
            >
              Simulate Browser Tab
            </span>
            <button
              id="popup-sim-incognito-toggle"
              type="button"
              onClick={() => setSimulatedIncognito(!simulatedIncognito)}
              className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors ${
                simulatedIncognito
                  ? isLight
                    ? 'bg-violet-600 text-white border-violet-600'
                    : 'bg-violet-600/30 text-violet-200 border-violet-500/50'
                  : isLight
                  ? 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                  : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
              }`}
              title="Toggle simulated Incognito / Private browsing mode"
            >
              <Shield className="w-3 h-3" />
              <span>{simulatedIncognito ? 'Incognito On' : 'Incognito Off'}</span>
            </button>
          </div>
          {activeTab === 'save' && (
            <div className="flex flex-wrap gap-1">
              {PRESET_PAGES.map((p, idx) => (
                <button
                  key={p.url}
                  type="button"
                  onClick={() => handleSelectPreset(idx)}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                    selectedPresetIdx === idx && !isSaved
                      ? 'bg-blue-600 text-white'
                      : isLight
                      ? 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {p.title.split(' ')[0]}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'open' ? (
        /* OPEN ALL FOLDER TABS VIEW */
        <div id="popup-open-folder-view" className="space-y-3">
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                className={`text-[11px] font-semibold ${
                  isLight ? 'text-slate-700' : 'text-slate-300'
                }`}
              >
                Choose Folder to Launch
              </label>
              <label
                className={`flex items-center gap-1.5 text-[11px] cursor-pointer ${
                  isLight ? 'text-slate-600' : 'text-slate-400'
                }`}
              >
                <input
                  id="popup-include-subfolders-checkbox"
                  type="checkbox"
                  checked={includeSubfolders}
                  onChange={e => setIncludeSubfolders(e.target.checked)}
                  className="rounded border-slate-400 text-blue-600 focus:ring-blue-500"
                />
                <span>Include subfolders</span>
              </label>
            </div>

            <FolderSelector
              tree={tree}
              selectedFolderId={targetFolderId}
              onSelectFolder={handleSelectTargetFolder}
              allowRootLevel={false}
              showSubfolderCount={includeSubfolders}
            />
          </div>

          {/* Preview of tabs in selected folder */}
          <div
            className={`rounded-xl border p-2.5 ${
              targetLockingFolder
                ? isLight
                  ? 'bg-violet-50/70 border-violet-200'
                  : 'bg-violet-950/20 border-violet-500/30'
                : isLight
                ? 'bg-slate-50 border-slate-200'
                : 'bg-slate-950/70 border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <span
                className={`text-[11px] font-semibold flex items-center gap-1.5 truncate ${
                  isLight ? 'text-slate-800' : 'text-slate-200'
                }`}
              >
                {targetLockingFolder ? (
                  <Lock className="w-3.5 h-3.5 text-violet-400 shrink-0" />
                ) : selectedFolderNode?.isSecret ? (
                  <LockOpen className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <FolderOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                )}
                <span className="truncate">{selectedFolderNode?.title || 'Select a folder'}</span>
              </span>

              <div className="flex items-center gap-2 shrink-0">
                {selectedFolderNode && (
                  <button
                    id="popup-open-view-folder-btn"
                    type="button"
                    onClick={() => handleOpenDestinationFolder(selectedFolderNode.id)}
                    className={`text-[10px] font-medium flex items-center gap-1 transition-colors ${
                      isLight
                        ? 'text-blue-600 hover:text-blue-700'
                        : 'text-blue-400 hover:text-blue-300'
                    }`}
                    title="Open folder contents in a new tab"
                  >
                    <ExternalLink className="w-3 h-3" />
                    <span>View Folder</span>
                  </button>
                )}
                {selectedFolderNode?.isSecret && !targetLockingFolder && (
                  <button
                    id="popup-open-lock-folder-btn"
                    type="button"
                    onClick={() => lockFolder(selectedFolderNode.id)}
                    className={`text-[10px] font-medium flex items-center gap-1 ${
                      isLight
                        ? 'text-violet-700 hover:text-violet-900'
                        : 'text-violet-400 hover:text-violet-300'
                    }`}
                    title="Lock secret folder"
                  >
                    <Lock className="w-3 h-3" />
                    <span>Lock</span>
                  </button>
                )}
                <span
                  className={`text-[11px] tabular-nums ${
                    targetLockingFolder
                      ? isLight
                        ? 'text-violet-700 font-medium'
                        : 'text-violet-400 font-medium'
                      : isLight
                      ? 'text-slate-500'
                      : 'text-slate-400'
                  }`}
                >
                  {targetLockingFolder
                    ? 'Locked'
                    : `${selectedFolderBookmarks.length} ${
                        selectedFolderBookmarks.length === 1 ? 'tab' : 'tabs'
                      }`}
                </span>
              </div>
            </div>

            {targetLockingFolder ? (
              <div id="popup-open-inline-unlock" className="space-y-2 py-1">
                <p className={`text-[11px] ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
                  Enter password for <strong className={isLight ? 'text-slate-900' : 'text-white'}>{targetLockingFolder.title}</strong> to view and launch its tabs.
                </p>
                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <input
                      id="popup-open-unlock-password-input"
                      type={showPopupUnlockPassword ? 'text' : 'password'}
                      value={popupUnlockPassword}
                      onChange={e => {
                        setPopupUnlockPassword(e.target.value);
                        if (popupUnlockError) setPopupUnlockError(null);
                      }}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handlePopupInlineUnlock();
                        }
                      }}
                      placeholder="Folder password"
                      className={`w-full pl-2.5 pr-7 py-1.5 text-xs rounded-lg border focus:outline-none focus:border-violet-500 ${
                        popupUnlockError
                          ? 'border-rose-500'
                          : isLight
                          ? 'bg-white border-slate-300 text-slate-900'
                          : 'bg-slate-900 border-slate-700 text-white placeholder-slate-500'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPopupUnlockPassword(p => !p)}
                      className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-200"
                      aria-label={showPopupUnlockPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPopupUnlockPassword ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <button
                    id="popup-open-unlock-submit-btn"
                    type="button"
                    disabled={popupVerifying || !popupUnlockPassword}
                    onClick={handlePopupInlineUnlock}
                    className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white transition-colors"
                  >
                    {popupVerifying ? '...' : 'Unlock'}
                  </button>
                </div>
                {popupUnlockError && (
                  <p className="text-[10px] text-rose-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{popupUnlockError}</span>
                  </p>
                )}
              </div>
            ) : selectedFolderBookmarks.length === 0 ? (
              <p className="text-[11px] text-slate-400 italic py-2 text-center">
                No bookmarks inside this folder{includeSubfolders ? ' tree' : ''}.
              </p>
            ) : (
              <ul className="max-h-32 overflow-y-auto space-y-1 custom-scrollbar pr-1">
                {selectedFolderBookmarks.map(bm => {
                  const bmFav = getFaviconUrl(bm.url, bm.favicon);
                  return (
                    <li
                      key={bm.id}
                      className={`flex items-center gap-2 px-2 py-1 rounded-md text-[11px] ${
                        isLight
                          ? 'bg-white border border-slate-200/80 text-slate-700'
                          : 'bg-slate-900/70 border border-slate-800/70 text-slate-300'
                      }`}
                    >
                      {bmFav ? (
                        <img
                          src={bmFav}
                          alt=""
                          className="w-3.5 h-3.5 shrink-0 object-contain"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <Globe className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                      )}
                      <span className="truncate flex-1 font-medium">{bm.title}</span>
                      <span className="text-[10px] text-slate-400 truncate max-w-[110px]">
                        {formatUrlPreview(bm.url)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Launch Buttons */}
          <div className="flex flex-col sm:flex-row items-stretch gap-2 pt-1">
            <button
              id="popup-launch-all-tabs-btn"
              type="button"
              disabled={launchingTabs || Boolean(targetLockingFolder) || selectedFolderBookmarks.length === 0}
              onClick={() => handleLaunchFolderTabs({ incognito: false })}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-semibold text-white transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 ${
                isIncognito
                  ? 'bg-violet-600 hover:bg-violet-500 shadow-sm shadow-violet-900/30'
                  : 'bg-blue-600 hover:bg-blue-500 shadow-sm shadow-blue-900/30'
              }`}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>
                {isIncognito
                  ? `Open All in Incognito (${selectedFolderBookmarks.length})`
                  : `Open All Tabs (${selectedFolderBookmarks.length})`}
              </span>
            </button>

            {!isIncognito && (
              <button
                id="popup-launch-incognito-btn"
                type="button"
                disabled={launchingTabs || Boolean(targetLockingFolder) || selectedFolderBookmarks.length === 0}
                onClick={() => handleLaunchFolderTabs({ incognito: true })}
                className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 ${
                  isLight
                    ? 'border-violet-300 bg-violet-50 text-violet-700 hover:bg-violet-100'
                    : 'border-violet-500/40 bg-violet-500/15 text-violet-300 hover:bg-violet-500/25'
                }`}
                title="Open all folder bookmarks inside a new Incognito / Private browser window"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>In Incognito</span>
              </button>
            )}
          </div>
        </div>
      ) : isSaved ? (
        /* SUCCESS STATE */
        <div
          id="popup-success-banner"
          className={`py-4 px-3 rounded-xl border text-center space-y-3 animate-in zoom-in-95 duration-150 ${
            isLight
              ? 'bg-emerald-50 border-emerald-200 text-slate-800'
              : 'bg-emerald-950/30 border-emerald-500/40 text-white'
          }`}
        >
          <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-500 mx-auto">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className={`text-xs font-semibold ${isLight ? 'text-slate-900' : 'text-white'}`}>
              Bookmark Saved!
            </h3>
            <p
              className={`text-[11px] mt-1 ${
                isLight ? 'text-emerald-700' : 'text-emerald-300/90'
              }`}
            >
              ✓ Added to{' '}
              <span className={`font-semibold ${isLight ? 'text-slate-900' : 'text-white'}`}>
                {savedFolderPath}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <button
              id="popup-open-folder-btn"
              type="button"
              onClick={() => handleOpenDestinationFolder()}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors flex items-center gap-1.5 shadow-sm shadow-blue-900/30"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>View Folder</span>
            </button>
            {directFolderBookmarks.length > 0 && (
              <button
                id="popup-success-open-tabs-btn"
                type="button"
                onClick={() => handleLaunchFolderTabs({ useSubfolders: false })}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 border ${
                  isLight
                    ? 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                    : 'bg-slate-800 border-slate-700 text-slate-200 hover:bg-slate-700'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Open All ({directFolderBookmarks.length})</span>
              </button>
            )}
            <button
              id="popup-add-another-btn"
              type="button"
              onClick={() => setIsSaved(false)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                isLight
                  ? 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
              }`}
            >
              Add Another
            </button>
          </div>
        </div>
      ) : (
        /* SAVE CURRENT TAB FORM */
        <form onSubmit={handleSaveBookmark} className="space-y-3">
          {/* Current Page Card */}
          <div
            className={`p-2.5 rounded-xl border flex items-start gap-2.5 ${
              isLight
                ? 'bg-slate-50 border-slate-200'
                : 'bg-slate-950/70 border-slate-800'
            }`}
          >
            <div
              className={`w-6 h-6 rounded flex items-center justify-center shrink-0 mt-0.5 overflow-hidden ${
                isLight ? 'bg-white border border-slate-200' : 'bg-slate-800'
              }`}
            >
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
                className={`w-full text-xs font-semibold bg-transparent border-b border-transparent focus:border-blue-500 focus:outline-none transition-colors ${
                  isLight
                    ? 'text-slate-900 hover:border-slate-300'
                    : 'text-white hover:border-slate-700'
                }`}
                title="Click to edit title"
              />
              <input
                id="popup-page-url-input"
                type="text"
                value={url}
                onChange={e => setUrl(e.target.value)}
                placeholder="Page URL"
                className={`w-full text-[11px] truncate bg-transparent border-b border-transparent focus:border-blue-500 focus:outline-none transition-colors font-mono ${
                  isLight
                    ? 'text-blue-600 hover:border-slate-300'
                    : 'text-blue-400 hover:border-slate-700'
                }`}
                title="Click to edit URL"
              />
            </div>
          </div>

          {/* Duplicate Warning */}
          {existingBookmark && (
            <div
              className={`flex items-center gap-1.5 p-2 rounded-lg border text-[11px] ${
                isLight
                  ? 'bg-amber-50 border-amber-200 text-amber-800'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
              }`}
            >
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {existingInDifferentFolder
                  ? 'Already saved — saving will update & move to selected folder'
                  : 'This page is already in your bookmarks'}
              </span>
            </div>
          )}

          {/* Note Input */}
          <div>
            <label
              className={`text-[11px] font-semibold mb-1 flex items-center justify-between ${
                isLight ? 'text-slate-700' : 'text-slate-300'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <FileText className="w-3 h-3 text-amber-400" />
                <span>Note (optional)</span>
              </span>
              <span className={`text-[10px] font-normal ${isLight ? 'text-slate-500' : 'text-slate-500'}`}>
                Personal context
              </span>
            </label>
            <textarea
              id="popup-note-input"
              rows={2}
              value={note}
              onChange={e => setNote(e.target.value)}
              placeholder="e.g. Recommended docs for project research, check chapter 4..."
              className={`w-full px-2.5 py-1.5 text-xs rounded-lg border transition-colors resize-none ${
                isLight
                  ? 'border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-blue-500'
                  : 'border-slate-700 bg-slate-950/80 text-white placeholder-slate-500 focus:border-blue-500'
              }`}
            />
          </div>

          {/* Destination Folder Selector */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                className={`text-[11px] font-semibold flex items-center gap-1.5 ${
                  isLight ? 'text-slate-700' : 'text-slate-300'
                }`}
              >
                <span>Destination Folder</span>
                {selectedFolderNode?.isSecret && !targetLockingFolder && (
                  <button
                    id="popup-save-lock-folder-btn"
                    type="button"
                    onClick={() => lockFolder(selectedFolderNode.id)}
                    className={`text-[10px] font-medium flex items-center gap-0.5 ${
                      isLight
                        ? 'text-violet-700 hover:text-violet-900'
                        : 'text-violet-400 hover:text-violet-300'
                    }`}
                    title="Lock secret folder"
                  >
                    <Lock className="w-2.5 h-2.5" />
                    <span>Lock</span>
                  </button>
                )}
              </label>
              <button
                id="popup-toggle-create-folder-btn"
                type="button"
                onClick={() => {
                  setIsCreatingFolder(!isCreatingFolder);
                  setNewFolderError(null);
                }}
                className={`text-[11px] font-semibold flex items-center gap-1 transition-colors ${
                  isLight
                    ? 'text-blue-600 hover:text-blue-700'
                    : 'text-blue-400 hover:text-blue-300'
                }`}
              >
                <FolderPlus className="w-3 h-3" />
                <span>{isCreatingFolder ? 'Cancel' : 'New Folder'}</span>
              </button>
            </div>

            {/* Inline Folder Creation Form (Normal or Secret) */}
            {isCreatingFolder && (
              <div
                id="popup-inline-create-folder-panel"
                className={`p-2.5 mb-2 rounded-lg border space-y-2 animate-in fade-in duration-100 ${
                  newFolderType === 'secret'
                    ? isLight
                      ? 'bg-violet-50/70 border-violet-300'
                      : 'bg-violet-950/20 border-violet-500/40'
                    : isLight
                    ? 'bg-slate-50 border-blue-300'
                    : 'bg-slate-950/80 border-blue-500/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`text-[10px] font-medium ${
                      isLight ? 'text-slate-600' : 'text-slate-400'
                    }`}
                  >
                    {targetLockingFolder ? 'New root folder:' : 'New subfolder:'}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      id="popup-folder-type-normal"
                      type="button"
                      onClick={() => {
                        setNewFolderType('normal');
                        setNewFolderPassword('');
                        setNewFolderError(null);
                      }}
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 border transition-colors ${
                        newFolderType === 'normal'
                          ? 'bg-blue-600 text-white border-blue-600'
                          : isLight
                          ? 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                          : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                      }`}
                    >
                      <Folder className="w-2.5 h-2.5" />
                      <span>Normal</span>
                    </button>
                    <button
                      id="popup-folder-type-secret"
                      type="button"
                      onClick={() => {
                        setNewFolderType('secret');
                        setNewFolderError(null);
                      }}
                      className={`px-2 py-0.5 rounded text-[10px] font-semibold flex items-center gap-1 border transition-colors ${
                        newFolderType === 'secret'
                          ? 'bg-violet-600 text-white border-violet-600'
                          : isLight
                          ? 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                          : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                      }`}
                    >
                      <Lock className="w-2.5 h-2.5" />
                      <span>Secret</span>
                    </button>
                  </div>
                </div>

                <div className="flex gap-1.5">
                  <input
                    id="popup-new-folder-name-input"
                    type="text"
                    placeholder={
                      newFolderType === 'secret' ? 'Secret folder name' : 'Folder name (e.g. Hooks)'
                    }
                    value={newFolderName}
                    onChange={e => {
                      setNewFolderName(e.target.value);
                      if (newFolderError) setNewFolderError(null);
                    }}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleQuickCreateFolder();
                      }
                    }}
                    className={`flex-1 px-2 py-1 text-xs rounded border focus:outline-none focus:border-blue-500 ${
                      isLight
                        ? 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                        : 'bg-slate-900 border-slate-700 text-white placeholder-slate-500'
                    }`}
                    autoFocus
                  />
                  <button
                    id="popup-confirm-create-folder-btn"
                    type="button"
                    onClick={handleQuickCreateFolder}
                    disabled={
                      creatingFolderLoading ||
                      !newFolderName.trim() ||
                      (newFolderType === 'secret' && !newFolderPassword)
                    }
                    className={`px-2.5 py-1 text-xs font-semibold rounded disabled:opacity-50 text-white transition-colors ${
                      newFolderType === 'secret'
                        ? 'bg-violet-600 hover:bg-violet-500'
                        : 'bg-cyan-600 hover:bg-cyan-500'
                    }`}
                  >
                    {creatingFolderLoading ? '...' : 'Create'}
                  </button>
                </div>

                {newFolderType === 'secret' && (
                  <div className="relative">
                    <input
                      id="popup-new-folder-password-input"
                      type={showNewFolderPassword ? 'text' : 'password'}
                      placeholder="Required password for secret folder"
                      value={newFolderPassword}
                      onChange={e => {
                        setNewFolderPassword(e.target.value);
                        if (newFolderError) setNewFolderError(null);
                      }}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleQuickCreateFolder();
                        }
                      }}
                      className={`w-full pl-2.5 pr-7 py-1 text-xs rounded border focus:outline-none focus:border-violet-500 ${
                        isLight
                          ? 'bg-white border-slate-300 text-slate-900 placeholder-slate-400'
                          : 'bg-slate-900 border-slate-700 text-white placeholder-slate-500'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewFolderPassword(p => !p)}
                      className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-200"
                      aria-label={showNewFolderPassword ? 'Hide password' : 'Show password'}
                    >
                      {showNewFolderPassword ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                )}

                {newFolderError && (
                  <p className="text-[10px] text-rose-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{newFolderError}</span>
                  </p>
                )}
              </div>
            )}

            <FolderSelector
              tree={tree}
              selectedFolderId={targetFolderId}
              onSelectFolder={handleSelectTargetFolder}
              allowRootLevel={tree.length === 0}
            />

            {/* Inline Unlock Prompt when a Locked Secret Folder is Selected */}
            {targetLockingFolder && (
              <div
                id="popup-save-inline-unlock"
                className={`mt-2 p-2.5 rounded-lg border space-y-2 ${
                  isLight
                    ? 'bg-violet-50 border-violet-200'
                    : 'bg-violet-950/25 border-violet-500/40'
                }`}
              >
                <div
                  className={`flex items-center gap-1.5 text-[11px] font-semibold ${
                    isLight ? 'text-violet-700' : 'text-violet-400'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    &ldquo;{targetLockingFolder.title}&rdquo; is locked — enter password to save here
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <input
                      id="popup-save-unlock-password-input"
                      type={showPopupUnlockPassword ? 'text' : 'password'}
                      value={popupUnlockPassword}
                      onChange={e => {
                        setPopupUnlockPassword(e.target.value);
                        if (popupUnlockError) setPopupUnlockError(null);
                      }}
                      onKeyDown={e => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handlePopupInlineUnlock();
                        }
                      }}
                      placeholder="Folder password"
                      className={`w-full pl-2.5 pr-7 py-1.5 text-xs rounded-lg border focus:outline-none focus:border-violet-500 ${
                        popupUnlockError
                          ? 'border-rose-500'
                          : isLight
                          ? 'bg-white border-slate-300 text-slate-900'
                          : 'bg-slate-900 border-slate-700 text-white placeholder-slate-500'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPopupUnlockPassword(p => !p)}
                      className="absolute right-2 top-1.5 text-slate-400 hover:text-slate-200"
                      aria-label={showPopupUnlockPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPopupUnlockPassword ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <button
                    id="popup-save-unlock-submit-btn"
                    type="button"
                    disabled={popupVerifying || !popupUnlockPassword}
                    onClick={handlePopupInlineUnlock}
                    className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white transition-colors"
                  >
                    {popupVerifying ? '...' : 'Unlock'}
                  </button>
                </div>
                {popupUnlockError && (
                  <p className="text-[10px] text-rose-400 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{popupUnlockError}</span>
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Actions */}
          <div
            className={`flex items-center justify-between gap-2 pt-2 border-t ${
              isLight ? 'border-slate-200' : 'border-slate-800/80'
            }`}
          >
            <button
              id="popup-quick-open-folder-tabs-btn"
              type="button"
              disabled={launchingTabs || Boolean(targetLockingFolder) || directFolderBookmarks.length === 0}
              onClick={() => handleLaunchFolderTabs({ useSubfolders: false })}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors flex items-center gap-1.5 disabled:opacity-40 ${
                isLight
                  ? 'border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200'
                  : 'border-slate-700 bg-slate-800/90 text-slate-200 hover:bg-slate-700'
              }`}
              title={`Open all ${directFolderBookmarks.length} tabs in ${selectedFolderNode?.title || 'selected folder'}`}
            >
              <ExternalLink className="w-3.5 h-3.5 text-cyan-400" />
              <span>Open All ({directFolderBookmarks.length})</span>
            </button>

            <div className="flex items-center gap-1.5">
              {onClose && (
                <button
                  id="popup-cancel-btn"
                  type="button"
                  onClick={onClose}
                  className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    isLight
                      ? 'border-slate-300 bg-white text-slate-600 hover:bg-slate-100'
                      : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`}
                >
                  Cancel
                </button>
              )}
              <button
                id="popup-submit-btn"
                type="submit"
                disabled={submitting || Boolean(targetLockingFolder) || !url.trim() || !targetFolderId}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg disabled:opacity-50 text-white transition-colors shadow-sm flex items-center justify-center gap-1.5 ${
                  isIncognito
                    ? 'bg-violet-600 hover:bg-violet-500 shadow-violet-900/30'
                    : 'bg-blue-600 hover:bg-blue-500 shadow-blue-900/30'
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>
                  {submitting
                    ? 'Saving...'
                    : existingInDifferentFolder
                    ? 'Move & Update'
                    : existingBookmark
                    ? 'Update Note'
                    : 'Save to Folder'}
                </span>
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
