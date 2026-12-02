import React, { useState } from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { SearchBar } from '../BookmarkSearch/SearchBar';
import {
  Bookmark,
  BookmarkPlus,
  FolderPlus,
  SlidersHorizontal,
  RotateCcw,
  Sun,
  Moon,
  Shield,
} from 'lucide-react';
import { BrowserTarget } from '../../types/bookmark';

export const BookmarkHeader: React.FC = () => {
  const {
    openAddBookmarkDialog,
    openCreateFolderDialog,
    viewMode,
    setViewMode,
    browserTarget,
    setBrowserTarget,
    resetToMockDefaults,
    expandAll,
    collapseAll,
    theme,
    setTheme,
    toggleTheme,
    isIncognito,
  } = useBookmarks();

  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <header
      id="app-header"
      className="h-14 border-b border-slate-200 bg-white/95 dark:border-slate-800/90 dark:bg-slate-950/85 backdrop-blur-md px-4 flex items-center justify-between gap-3 sticky top-0 z-30 transition-colors"
    >
      {/* Brand & Target Browser */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-600 p-0.5 shadow-sm shadow-blue-600/20 flex items-center justify-center shrink-0">
          <Bookmark className="w-4 h-4 text-white fill-white/30" />
        </div>
        <div className="hidden sm:block">
          <div className="flex items-center gap-2">
            <h1 className="text-xs font-bold text-slate-900 dark:text-white tracking-tight whitespace-nowrap">
              Bookmark Manager
            </h1>
            {isIncognito && (
              <span className="text-[10px] font-semibold text-violet-700 dark:text-violet-400 flex items-center gap-1 whitespace-nowrap">
                <Shield className="w-2.5 h-2.5" />
                Incognito
              </span>
            )}
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Firefox &amp; Chrome Extension
          </p>
        </div>
      </div>

      {/* Global Search Bar */}
      <div className="flex-1 max-w-lg mx-2">
        <SearchBar />
      </div>

      {/* Action Buttons & View Toggles */}
      <div className="flex items-center gap-2 shrink-0">
        {/* View Toggle: Manager vs Popup Simulator */}
        <div className="hidden sm:flex items-center bg-slate-100 border border-slate-200 dark:bg-slate-900 dark:border-slate-800 rounded-lg p-0.5 text-[11px]">
          <button
            id="view-mode-manager-btn"
            type="button"
            onClick={() => setViewMode('manager')}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'manager'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-blue-600 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Manager View
          </button>
          <button
            id="view-mode-popup-btn"
            type="button"
            onClick={() => setViewMode('popup')}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap shrink-0 ${
              viewMode === 'popup'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-blue-600 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            Extension Popup
          </button>
        </div>

        {/* Add Bookmark */}
        <button
          id="header-add-bookmark-btn"
          type="button"
          onClick={() => openAddBookmarkDialog(null)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white transition-colors shadow-xs whitespace-nowrap shrink-0"
          title="Add bookmark (Ctrl+Shift+D)"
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
            onClick={() => setSettingsOpen(!settingsOpen)}
            className={`p-1.5 rounded-lg border transition-colors ${
              settingsOpen
                ? 'bg-slate-100 border-slate-300 text-slate-900 dark:bg-slate-800 dark:border-slate-700 dark:text-white'
                : 'bg-white border-slate-300 text-slate-600 hover:text-slate-950 hover:bg-slate-100 dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800'
            }`}
            title="Settings and Adapters"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          {settingsOpen && (
            <div
              id="settings-dropdown"
              className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-200 bg-white text-slate-800 shadow-xl shadow-slate-300/40 dark:border-slate-700/80 dark:bg-slate-900/95 dark:shadow-2xl dark:shadow-black dark:text-slate-200 backdrop-blur-md p-3 text-xs z-50 animate-in fade-in zoom-in-95 duration-100"
            >
              <div className="pb-2 border-b border-slate-200 dark:border-slate-800 mb-2.5">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tracking-wide block">
                  Extension Target
                </span>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Select browser adapter API layer
                </p>
                <div className="grid grid-cols-3 gap-1 mt-2">
                  {(['mock', 'chrome', 'firefox'] as BrowserTarget[]).map(target => (
                    <button
                      key={target}
                      type="button"
                      onClick={() => {
                        setBrowserTarget(target);
                        setSettingsOpen(false);
                      }}
                      className={`px-2 py-1.5 rounded-md font-medium text-[11px] capitalize border transition-colors ${
                        browserTarget === target
                          ? 'bg-blue-50 border-blue-400 text-blue-700 dark:bg-blue-600/30 dark:border-blue-500 dark:text-blue-300'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:bg-slate-950/60 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800'
                      }`}
                    >
                      {target}
                    </button>
                  ))}
                </div>
              </div>

              {/* View switch on mobile */}
              <div className="pb-2 border-b border-slate-200 dark:border-slate-800 mb-2.5 sm:hidden">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tracking-wide block mb-1.5">
                  Active View
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('manager');
                      setSettingsOpen(false);
                    }}
                    className={`flex-1 py-1 rounded text-center text-[11px] font-medium ${
                      viewMode === 'manager'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    Manager View
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('popup');
                      setSettingsOpen(false);
                    }}
                    className={`flex-1 py-1 rounded text-center text-[11px] font-medium ${
                      viewMode === 'popup'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    Popup View
                  </button>
                </div>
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

              {/* Reset Mock Data */}
              <button
                id="reset-mock-data-btn"
                type="button"
                onClick={() => {
                  resetToMockDefaults();
                  setSettingsOpen(false);
                }}
                className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 dark:border-slate-700/80 dark:bg-slate-800/80 dark:hover:bg-slate-700 dark:text-slate-300 text-[11px] font-medium transition-colors"
              >
                <RotateCcw className="w-3 h-3 text-sky-600 dark:text-cyan-400" />
                <span>Reset Demo Bookmarks</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
