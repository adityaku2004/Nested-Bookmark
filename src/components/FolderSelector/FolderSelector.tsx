import React, { useMemo, useState } from 'react';
import { BookmarkNode } from '../../types/bookmark';
import { getAllFolders } from '../../utils/treeUtils';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { Folder, ChevronRight, Check, Layers, Search, X, Lock, LockOpen } from 'lucide-react';

interface FolderSelectorProps {
  tree: BookmarkNode[];
  selectedFolderId: string | null;
  onSelectFolder: (folderId: string | null) => void;
  excludeNodeId?: string; // e.g. when moving, cannot move inside this folder or its subfolders
  allowRootLevel?: boolean;
  searchable?: boolean;
  showSubfolderCount?: boolean;
}

export const FolderSelector: React.FC<FolderSelectorProps> = ({
  tree,
  selectedFolderId,
  onSelectFolder,
  excludeNodeId,
  allowRootLevel = true,
  searchable = true,
  showSubfolderCount = false,
}) => {
  const { theme, unlockedFolderIds } = useBookmarks();
  const [filterQuery, setFilterQuery] = useState('');

  const folders = useMemo(() => {
    return getAllFolders(tree, excludeNodeId, '', 0, unlockedFolderIds);
  }, [tree, excludeNodeId, unlockedFolderIds]);

  const trimmedQuery = filterQuery.trim().toLowerCase();
  const filteredFolders = useMemo(() => {
    if (!trimmedQuery) return folders;
    return folders.filter(
      f =>
        f.title.toLowerCase().includes(trimmedQuery) ||
        f.path.toLowerCase().includes(trimmedQuery)
    );
  }, [folders, trimmedQuery]);

  if (folders.length === 0 && !allowRootLevel) {
    return (
      <div
        className={`p-3 text-center text-xs rounded-lg border ${
          theme === 'light'
            ? 'text-slate-500 bg-slate-50 border-slate-200'
            : 'text-slate-400 bg-slate-900/50 border-slate-800'
        }`}
      >
        No destination folders available
      </div>
    );
  }

  const showSearchInput = searchable && folders.length > 3;

  return (
    <div
      id="folder-selector-wrapper"
      className={`rounded-lg border overflow-hidden ${
        theme === 'light'
          ? 'border-slate-200 bg-slate-50/90'
          : 'border-slate-800/80 bg-slate-950/70'
      }`}
    >
      {showSearchInput && (
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1.5 border-b ${
            theme === 'light'
              ? 'border-slate-200 bg-white'
              : 'border-slate-800/80 bg-slate-900/60'
          }`}
        >
          <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <input
            id="folder-selector-search"
            type="text"
            value={filterQuery}
            onChange={e => setFilterQuery(e.target.value)}
            placeholder="Filter folders..."
            className={`flex-1 text-xs bg-transparent focus:outline-none ${
              theme === 'light'
                ? 'text-slate-800 placeholder-slate-400'
                : 'text-slate-100 placeholder-slate-500'
            }`}
          />
          {filterQuery && (
            <button
              type="button"
              onClick={() => setFilterQuery('')}
              className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
              aria-label="Clear folder filter"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      )}

      <div
        id="folder-selector-container"
        className="max-h-48 overflow-y-auto p-1.5 space-y-0.5 custom-scrollbar"
      >
        {allowRootLevel && !trimmedQuery && (
          <button
            id="folder-option-root-level"
            type="button"
            onClick={() => onSelectFolder(null)}
            className={`w-full group flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium transition-all text-left mb-1 ${
              selectedFolderId === null
                ? theme === 'light'
                  ? 'bg-sky-50 text-sky-800 border border-sky-300 font-semibold shadow-2xs'
                  : 'bg-cyan-600/20 text-cyan-300 border border-cyan-500/40 font-semibold shadow-sm'
                : theme === 'light'
                ? 'text-sky-700 hover:bg-slate-100 border border-dashed border-sky-300 bg-sky-50/40'
                : 'text-cyan-400/90 hover:bg-slate-800/60 hover:text-cyan-300 border border-dashed border-cyan-500/30 bg-cyan-950/20'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Layers className="w-3.5 h-3.5 text-sky-600 dark:text-cyan-500 shrink-0" />
              <span className="truncate">Top Level / Root Directory</span>
            </div>
            {selectedFolderId === null && (
              <span className="flex items-center gap-1 text-[11px] text-sky-700 dark:text-cyan-400 shrink-0 font-semibold">
                <Check className="w-3.5 h-3.5" />
                Selected
              </span>
            )}
          </button>
        )}

        {filteredFolders.length === 0 ? (
          <div className="py-4 px-2 text-center text-xs text-slate-500 dark:text-slate-400">
            No folders match &ldquo;{filterQuery}&rdquo;
          </div>
        ) : (
          filteredFolders.map(folder => {
            const isSelected = folder.id === selectedFolderId;
            const indentPadding = trimmedQuery ? 10 : folder.depth * 14 + 8;
            const linkCount = showSubfolderCount
              ? folder.totalBookmarkCount ?? 0
              : folder.bookmarkCount ?? 0;
            const isLockedSecret = Boolean(folder.isSecret && !unlockedFolderIds.has(folder.id));
            const isUnlockedSecret = Boolean(folder.isSecret && unlockedFolderIds.has(folder.id));

            return (
              <button
                key={folder.id}
                id={`folder-option-${folder.id}`}
                type="button"
                onClick={() => onSelectFolder(folder.id)}
                style={{ paddingLeft: `${indentPadding}px` }}
                className={`w-full group flex items-center justify-between pr-2.5 py-1.5 rounded-md text-xs font-medium transition-all text-left ${
                  isSelected
                    ? isLockedSecret || isUnlockedSecret
                      ? theme === 'light'
                        ? 'bg-violet-50 text-violet-800 border border-violet-300'
                        : 'bg-violet-600/20 text-violet-300 border border-violet-500/40'
                      : theme === 'light'
                      ? 'bg-blue-50 text-blue-800 border border-blue-300'
                      : 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                    : theme === 'light'
                    ? 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 border border-transparent'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-slate-100 border border-transparent'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0 flex-1 mr-2">
                  {!trimmedQuery && folder.depth > 0 ? (
                    <ChevronRight className="w-3 h-3 text-slate-400 dark:text-slate-500 shrink-0" />
                  ) : null}
                  {isLockedSecret ? (
                    <Lock className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
                  ) : isUnlockedSecret ? (
                    <LockOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  ) : (
                    <Folder
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isSelected
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400'
                      }`}
                    />
                  )}
                  <span className="truncate">
                    {trimmedQuery ? folder.path : folder.title}
                  </span>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-[10px] tabular-nums ${
                      isLockedSecret
                        ? 'text-violet-700 dark:text-violet-400 font-medium'
                        : theme === 'light'
                        ? 'text-slate-500'
                        : 'text-slate-500'
                    }`}
                  >
                    {isLockedSecret ? 'Locked' : `${linkCount} ${linkCount === 1 ? 'tab' : 'tabs'}`}
                  </span>
                  {isSelected && (
                    <Check
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isLockedSecret || isUnlockedSecret
                          ? 'text-violet-600 dark:text-violet-400'
                          : 'text-blue-600 dark:text-blue-400'
                      }`}
                    />
                  )}
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
