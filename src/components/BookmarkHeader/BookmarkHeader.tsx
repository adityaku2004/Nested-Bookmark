import React, { useState } from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { SearchBar } from '../BookmarkSearch/SearchBar';
import {
  BookmarkPlus,
  FolderPlus,
  SlidersHorizontal,
  Trash2,
  Sun,
  Moon,
  Shield,
  Database,
  Lock,
  Download,
  Upload,
} from 'lucide-react';

export const BookmarkHeader: React.FC = () => {
  const {
    openAddBookmarkDialog,
    openCreateFolderDialog,
    openVaultSettingsDialog,
    openImportModal,
    openExportModal,
    storageStats,
    unlockedFolderIds,
    lockAllSecretFolders,
    clearVaultDatabase,
    expandAll,
    collapseAll,
    theme,
    setTheme,
    toggleTheme,
    isIncognito,
  } = useBookmarks();

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <header
      id="app-header"
      className="h-14 border-b border-slate-200 bg-white/95 dark:border-slate-800/90 dark:bg-slate-950/85 backdrop-blur-md px-4 flex items-center justify-between gap-3 sticky top-0 z-30 transition-colors"
    >
      {/* Brand & Storage Context */}
      <div className="flex items-center gap-3 shrink-0">
        <img
          src="./icons/Icon.png"
          alt="Bookmark Manager"
          className="w-8 h-8 rounded-lg object-cover shadow-sm shadow-blue-600/20 border border-slate-200 dark:border-slate-700/80 shrink-0"
        />
        <div className="hidden sm:block">
          <div className="flex items-center gap-2">
            <h1 className="text-xs font-bold text-slate-900 dark:text-white tracking-tight whitespace-nowrap">
              Bookmark Vault
            </h1>
            {isIncognito && (
              <span className="text-[10px] font-semibold text-violet-700 dark:text-violet-400 flex items-center gap-1 whitespace-nowrap">
                <Shield className="w-2.5 h-2.5" />
                Incognito
              </span>
            )}
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
            {storageStats ? storageStats.backendLabel : 'Independent Extension Storage'}
          </p>
        </div>
      </div>

      {/* Global Search Bar */}
      <div className="flex-1 max-w-lg mx-2">
        <SearchBar />
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Quick Lock All when private folders are open */}
        {unlockedFolderIds.size > 0 && (
          <button
            id="header-lock-all-private-btn"
            type="button"
            onClick={() => lockAllSecretFolders(false)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-violet-300 bg-violet-50 text-violet-800 hover:bg-violet-100 dark:border-violet-500/40 dark:bg-violet-500/15 dark:text-violet-300 dark:hover:bg-violet-500/25 transition-colors whitespace-nowrap shrink-0"
            title="Lock all unlocked private folders"
          >
            <Lock className="w-3.5 h-3.5" />
            <span className="hidden lg:inline tabular-nums">
              Lock ({unlockedFolderIds.size})
            </span>
          </button>
        )}

        {/* Add Bookmark */}
        <button
          id="header-add-bookmark-btn"
          type="button"
          onClick={() => openAddBookmarkDialog(null)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white transition-colors shadow-xs whitespace-nowrap shrink-0"
          title="Add link (Ctrl+Shift+D)"
        >
          <BookmarkPlus className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Bookmark</span>
        </button>

        {/* Add Folder */}
        <button
          id="header-add-folder-btn"
          type="button"
          onClick={() => openCreateFolderDialog(null)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          title="Create new folder"
        >
          <FolderPlus className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-400" />
          <span className="hidden md:inline">Folder</span>
        </button>

        {/* Export Bookmarks */}
        <button
          id="header-export-bookmarks-btn"
          type="button"
          onClick={() => openExportModal(null)}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          title="Export bookmarks (HTML, JSON, or Encrypted Backup)"
        >
          <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
          <span className="hidden lg:inline">Export</span>
        </button>

        {/* Theme Toggle Button */}
        <button
          id="header-theme-toggle-btn"
          type="button"
          onClick={toggleTheme}
          className={`p-1.5 rounded-lg border transition-colors flex items-center justify-center shrink-0 ${
            theme === 'light'
              ? 'bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200 hover:text-slate-950'
              : 'bg-slate-900 border-slate-800 text-amber-400 hover:text-amber-300 hover:bg-slate-800'
          }`}
          title={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
          aria-label={theme === 'light' ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
        >
          {theme === 'light' ? (
            <Moon className="w-4 h-4 text-slate-700" />
          ) : (
            <Sun className="w-4 h-4 text-amber-400" />
          )}
        </button>

        {/* Settings Dropdown */}
        <div className="relative">
          <button
            id="header-settings-btn"
            type="button"
            onClick={() => {
              setSettingsOpen(!settingsOpen);
              setConfirmClear(false);
            }}
            className={`p-1.5 rounded-lg border transition-colors ${
              settingsOpen
                ? 'bg-slate-100 border-slate-300 text-slate-900 dark:bg-slate-800 dark:border-slate-700 dark:text-white'
                : 'bg-white border-slate-300 text-slate-600 hover:text-slate-950 hover:bg-slate-100 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800'
            }`}
            title="Storage, Backup & Settings"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          {settingsOpen && (
            <div
              id="settings-dropdown"
              className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white text-slate-800 shadow-xl shadow-slate-300/40 dark:border-slate-700/80 dark:bg-slate-900/95 dark:shadow-2xl dark:shadow-black dark:text-slate-200 backdrop-blur-md p-3 text-xs z-50 animate-in fade-in zoom-in-95 duration-100"
            >
              {/* Storage & Backup Settings Trigger */}
              <div className="pb-2.5 border-b border-slate-200 dark:border-slate-800 mb-2.5 space-y-2">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tracking-wide block">
                  Independent Database
                </span>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {storageStats?.backendLabel || 'Independent Storage'}
                </p>
                <button
                  id="open-vault-settings-btn"
                  type="button"
                  onClick={() => {
                    setSettingsOpen(false);
                    openVaultSettingsDialog();
                  }}
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white font-semibold text-[11px] transition-colors"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>Storage, Auto-Lock &amp; Backup</span>
                </button>
                <button
                  id="header-settings-import-btn"
                  type="button"
                  onClick={() => {
                    setSettingsOpen(false);
                    openImportModal();
                  }}
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 dark:border-slate-700/80 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 font-semibold text-[11px] transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Import Browser Bookmarks...</span>
                </button>
                <button
                  id="header-settings-export-btn"
                  type="button"
                  onClick={() => {
                    setSettingsOpen(false);
                    openExportModal(null);
                  }}
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 dark:border-slate-700/80 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-200 font-semibold text-[11px] transition-colors"
                >
                  <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Export Bookmarks...</span>
                </button>
              </div>

              {/* Tree Expansion Controls */}
              <div className="space-y-1 pb-2 border-b border-slate-200 dark:border-slate-800 mb-2.5">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tracking-wide block mb-1">
                  Tree Controls
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      expandAll();
                      setSettingsOpen(false);
                    }}
                    className="flex-1 py-1.5 px-2 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 dark:border-slate-700/80 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 text-[11px] font-medium transition-colors text-center"
                  >
                    Expand All
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      collapseAll();
                      setSettingsOpen(false);
                    }}
                    className="flex-1 py-1.5 px-2 rounded border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 dark:border-slate-700/80 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 text-[11px] font-medium transition-colors text-center"
                  >
                    Collapse All
                  </button>
                </div>
              </div>

              {/* Appearance / Theme Selector */}
              <div className="space-y-1 pb-2 border-b border-slate-200 dark:border-slate-800 mb-2.5">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tracking-wide block mb-1">
                  Appearance
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setTheme('light');
                      setSettingsOpen(false);
                    }}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded text-[11px] font-medium border transition-colors ${
                      theme === 'light'
                        ? 'bg-blue-50 border-blue-400 text-blue-700 dark:bg-blue-600/25 dark:border-blue-500 dark:text-blue-300'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 dark:bg-slate-800/80 dark:border-slate-700/80 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Sun className="w-3 h-3 text-amber-500 dark:text-amber-400" />
                    <span>Light Mode</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTheme('dark');
                      setSettingsOpen(false);
                    }}
                    className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded text-[11px] font-medium border transition-colors ${
                      theme === 'dark'
                        ? 'bg-blue-50 border-blue-400 text-blue-700 dark:bg-blue-600/25 dark:border-blue-500 dark:text-blue-300'
                        : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 dark:bg-slate-800/80 dark:border-slate-700/80 dark:text-slate-300 dark:hover:bg-slate-700'
                    }`}
                  >
                    <Moon className="w-3 h-3 text-slate-600 dark:text-slate-300" />
                    <span>Dark Mode</span>
                  </button>
                </div>
              </div>

              {/* Clear Vault Data */}
              {confirmClear ? (
                <div className="flex items-center gap-1.5">
                  <button
                    id="confirm-clear-vault-btn"
                    type="button"
                    onClick={async () => {
                      await clearVaultDatabase();
                      setConfirmClear(false);
                      setSettingsOpen(false);
                    }}
                    className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-rose-300 bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Confirm Clear All</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 text-[11px] font-medium transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  id="clear-vault-data-btn"
                  type="button"
                  onClick={() => setConfirmClear(true)}
                  className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 dark:border-rose-900/40 dark:bg-rose-950/20 dark:hover:bg-rose-900/30 dark:text-rose-400 text-[11px] font-medium transition-colors"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Clear Vault Data</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
