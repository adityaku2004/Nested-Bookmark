import React, { useState } from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { SearchBar } from '../BookmarkSearch/SearchBar';
import {
  Bookmark,
  BookmarkPlus,
  FolderPlus,
  SlidersHorizontal,
  ChevronDown,
  RotateCcw,
  Sparkles,
  Layers,
  Chrome,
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
      className="h-14 border-b border-slate-800/90 bg-slate-950/80 backdrop-blur-md px-4 flex items-center justify-between gap-3 sticky top-0 z-30"
    >
      {/* Brand & Target Browser Tag */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-cyan-600 p-0.5 shadow-md shadow-blue-900/30 flex items-center justify-center">
          <Bookmark className="w-4 h-4 text-white fill-white/30" />
        </div>
        <div className="hidden sm:block">
            <div className="flex items-center gap-2">
              <h1 className="text-xs font-bold text-white tracking-tight">
                Bookmark Manager
              </h1>
              {isIncognito ? (
                <span className="text-[10px] font-semibold text-violet-400 flex items-center gap-1">
                  <Shield className="w-2.5 h-2.5" />
                  Incognito
                </span>
              ) : (
                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-500/15 text-blue-400 border border-blue-500/30 flex items-center gap-1">
                  <Layers className="w-2.5 h-2.5" />
                  Cross-Browser
                </span>
              )}
            </div>
            <p className="text-[10px] text-slate-400">Firefox & Chrome Extension</p>
          </div>
        </div>

        {/* Global Search Bar */}
        <div className="flex-1 max-w-lg mx-2">
          <SearchBar />
        </div>

        {/* Action Buttons & View Toggles */}
        <div className="flex items-center gap-2 shrink-0">
          {/* View Toggle: Manager vs Popup Simulator */}
          <div className="hidden sm:flex items-center bg-slate-900 border border-slate-800 rounded-lg p-0.5 text-[11px]">
          <button
            id="view-mode-manager-btn"
            type="button"
            onClick={() => setViewMode('manager')}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
              viewMode === 'manager'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Manager View
          </button>
          <button
            id="view-mode-popup-btn"
            type="button"
            onClick={() => setViewMode('popup')}
            className={`px-2.5 py-1 rounded-md font-medium transition-colors flex items-center gap-1 ${
              viewMode === 'popup'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3 h-3 text-cyan-300" />
            Extension Popup
          </button>
        </div>

        {/* Add Bookmark */}
        <button
          id="header-add-bookmark-btn"
          type="button"
          onClick={() => openAddBookmarkDialog(null)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white transition-colors shadow-sm shadow-blue-900/30"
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
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800 hover:text-white transition-colors"
          title="Create new folder"
        >
          <FolderPlus className="w-3.5 h-3.5 text-cyan-400" />
          <span className="hidden md:inline">Folder</span>
        </button>

        {/* Theme Toggle Button */}
        <button
          id="header-theme-toggle-btn"
          type="button"
          onClick={toggleTheme}
          className={`p-1.5 rounded-lg border transition-colors flex items-center justify-center ${
            theme === 'light'
              ? 'bg-amber-50 border-amber-200 text-amber-600 hover:bg-amber-100'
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
                ? 'bg-slate-800 border-slate-700 text-white'
                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200 hover:bg-slate-800'
            }`}
            title="Settings and Adapters"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          {settingsOpen && (
            <div
              id="settings-dropdown"
              className="absolute right-0 mt-2 w-64 rounded-xl border border-slate-700/80 bg-slate-900/95 backdrop-blur-md p-3 shadow-2xl shadow-black text-xs text-slate-200 z-50 animate-in fade-in zoom-in-95 duration-100"
            >
              <div className="pb-2 border-b border-slate-800 mb-2.5">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Extension Target
                </span>
                <p className="text-[11px] text-slate-400 mt-0.5">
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
                          ? 'bg-blue-600/30 border-blue-500 text-blue-300'
                          : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:bg-slate-800'
                      }`}
                    >
                      {target}
                    </button>
                  ))}
                </div>
              </div>

              {/* View switch on mobile */}
              <div className="pb-2 border-b border-slate-800 mb-2.5 sm:hidden">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1.5">
                  Active View
                </span>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setViewMode('manager');
                      setSettingsOpen(false);
                    }}
                    className={`flex-1 py-1 rounded text-center text-[11px] ${
                      viewMode === 'manager' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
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
                    className={`flex-1 py-1 rounded text-center text-[11px] ${
                      viewMode === 'popup' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    Popup View
                  </button>
                </div>
              </div>

              {/* Tree Expansion Controls */}
              <div className="space-y-1 pb-2 border-b border-slate-800 mb-2.5">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                  Tree Controls
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      expandAll();
                      setSettingsOpen(false);
                    }}
                    className="flex-1 py-1 px-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] transition-colors text-center"
                  >
                    Expand All
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      collapseAll();
                      setSettingsOpen(false);
                    }}
                    className="flex-1 py-1 px-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] transition-colors text-center"
                  >
                    Collapse All
                  </button>
                </div>
              </div>

              {/* Appearance / Theme Selector */}
              <div className="space-y-1 pb-2 border-b border-slate-800 mb-2.5">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                  Appearance
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setTheme('light');
                      setSettingsOpen(false);
                    }}
                    className={`flex items-center justify-center gap-1.5 py-1 px-2 rounded text-[11px] font-medium border transition-colors ${
                      theme === 'light'
                        ? 'bg-blue-600/25 border-blue-500 text-blue-300'
                        : 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <Sun className="w-3 h-3 text-amber-400" />
                    <span>Light Mode</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTheme('dark');
                      setSettingsOpen(false);
                    }}
                    className={`flex items-center justify-center gap-1.5 py-1 px-2 rounded text-[11px] font-medium border transition-colors ${
                      theme === 'dark'
                        ? 'bg-blue-600/25 border-blue-500 text-blue-300'
                        : 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <Moon className="w-3 h-3 text-slate-300" />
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
                className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 text-[11px] transition-colors"
              >
                <RotateCcw className="w-3 h-3 text-cyan-400" />
                <span>Reset Demo Bookmarks</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
