import React from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { SidebarFilter } from '../../types/bookmark';
import { flattenBookmarks, isFolderLocked } from '../../utils/treeUtils';
import {
  Bookmark,
  Star,
  Clock,
  Flame,
  FolderPlus,
  Folder,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  Layers,
  Trash2,
  Lock,
  LockOpen,
  Download,
  Upload,
} from 'lucide-react';

export const BookmarkSidebar: React.FC = () => {
  const {
    tree,
    activeFilter,
    setActiveFilter,
    selectedFolderId,
    setSelectedFolderId,
    expandedFolderIds,
    unlockedFolderIds,
    focusedFolderId,
    setFocusedFolderId,
    clearFocusedFolder,
    toggleFolder,
    lockFolder,
    openCreateFolderDialog,
    openDeleteDialog,
    openImportModal,
    openExportModal,
    openContextMenu,
  } = useBookmarks();

  const allBookmarks = flattenBookmarks(tree, unlockedFolderIds);
  const favCount = allBookmarks.filter(b => b.favorite).length;
  const recentCount = allBookmarks.slice(0, 10).length;

  const filters: { id: SidebarFilter; label: string; icon: React.ReactNode; badge?: number }[] = [
    {
      id: 'all',
      label: 'All Bookmarks',
      icon: <Bookmark className="w-4 h-4 text-blue-600 dark:text-blue-400" />,
      badge: allBookmarks.length,
    },
    {
      id: 'favorites',
      label: 'Favorites',
      icon: <Star className="w-4 h-4 text-amber-500 dark:text-amber-400 fill-amber-400/20" />,
      badge: favCount,
    },
    {
      id: 'recent',
      label: 'Recently Added',
      icon: <Clock className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />,
      badge: recentCount,
    },
    {
      id: 'visited',
      label: 'Most Visited',
      icon: <Flame className="w-4 h-4 text-rose-500 dark:text-rose-400" />,
    },
  ];

  // Quick recursive folder navigation for sidebar with aligned tree connector lines
  const renderFolderNav = (folder: any, depth = 0, isLast = true) => {
    if (folder.type !== 'folder') return null;

    const isRoot = depth === 0;
    const isSecret = Boolean(folder.isSecret);
    const isLocked = isFolderLocked(folder, unlockedFolderIds);
    const isUnlockedSecret = isSecret && !isLocked;
    const isExpanded = expandedFolderIds.has(folder.id) && !isLocked;
    const isSelected = selectedFolderId === folder.id && activeFilter === 'all';
    const subfolders = isLocked ? [] : folder.children?.filter((c: any) => c.type === 'folder') || [];

    return (
      <div
        key={folder.id}
        className={`relative w-full ${depth > 0 ? 'pl-3.5 py-[1px]' : 'mb-1'}`}
      >
        {/* Sidebar tree connector lines for nested folders */}
        {depth > 0 && (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 w-3.5 h-[16px] border-l-[1.5px] border-b-[1.5px] rounded-bl-md border-slate-300 dark:border-slate-700/80"
            />
            {!isLast && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-[10px] bottom-0 border-l-[1.5px] border-slate-300 dark:border-slate-700/80"
              />
            )}
          </>
        )}

        <div
          onClick={() => {
            setActiveFilter('all');
            setSelectedFolderId(folder.id);
            if (focusedFolderId) {
              setFocusedFolderId(folder.id);
            }
            toggleFolder(folder.id);
          }}
          onContextMenu={e => openContextMenu(e, folder)}
          className={`flex items-center justify-between pl-2 pr-2 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer group select-none border ${
            isRoot
              ? isSelected
                ? isSecret
                  ? 'bg-violet-50 text-violet-950 border-violet-300 dark:bg-violet-950/60 dark:text-violet-100 dark:border-violet-500/50 dark:shadow-sm dark:shadow-violet-950/40'
                  : 'bg-blue-50 text-blue-950 border-blue-300 dark:bg-cyan-950/50 dark:text-cyan-100 dark:border-cyan-500/50 dark:shadow-sm dark:shadow-cyan-950/40'
                : 'text-slate-800 hover:text-slate-950 bg-slate-50/90 hover:bg-slate-100 border-slate-200/90 hover:border-slate-300 font-semibold dark:text-slate-300 dark:hover:text-white dark:bg-slate-900/40 dark:hover:bg-slate-900/80 dark:border-slate-800/80 dark:hover:border-slate-700/80'
              : isSelected
              ? isSecret
                ? 'bg-violet-50 text-violet-950 border-violet-300 dark:bg-violet-600/20 dark:text-white dark:border-violet-500/30'
                : 'bg-blue-50 text-blue-950 border-blue-300 dark:bg-blue-600/20 dark:text-white dark:border-blue-500/30'
              : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100 border-transparent dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-900'
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            {!isLocked && subfolders.length > 0 ? (
              <span
                onClick={e => {
                  e.stopPropagation();
                  toggleFolder(folder.id);
                }}
                className="w-4 h-4 flex items-center justify-center rounded text-slate-400 hover:text-slate-800 dark:text-slate-500 dark:hover:text-slate-300 shrink-0"
              >
                {isExpanded ? (
                  <ChevronDown className="w-3 h-3 text-blue-600 dark:text-blue-400" />
                ) : (
                  <ChevronRight className="w-3 h-3" />
                )}
              </span>
            ) : (
              <span className="w-4 shrink-0" />
            )}

            {isLocked ? (
              <Lock className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400 shrink-0" />
            ) : isUnlockedSecret ? (
              <LockOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : isRoot ? (
              isExpanded ? (
                <FolderOpen className="w-3.5 h-3.5 text-blue-600 dark:text-cyan-400 shrink-0" />
              ) : (
                <Folder className="w-3.5 h-3.5 text-sky-600 group-hover:text-blue-600 dark:text-cyan-500/80 dark:group-hover:text-cyan-400 shrink-0" />
              )
            ) : isExpanded ? (
              <FolderOpen className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
            ) : (
              <Folder className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-500 dark:text-slate-500 dark:group-hover:text-amber-400 shrink-0" />
            )}

            <span className="truncate">{folder.title}</span>

            {isRoot && (
              <span className="text-[10px] font-semibold text-sky-700 dark:text-cyan-300 shrink-0">
                · Root
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {!isLocked && (
              <div className="hidden group-hover:flex items-center gap-0.5 mr-1">
                {isUnlockedSecret && (
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      lockFolder(folder.id);
                    }}
                    className="p-1 rounded text-emerald-600 hover:text-violet-700 hover:bg-slate-200/80 dark:text-emerald-400 dark:hover:text-violet-300 dark:hover:bg-slate-800 transition-colors"
                    title={`Lock secret folder "${folder.title}"`}
                  >
                    <Lock className="w-3 h-3" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    openCreateFolderDialog(folder.id);
                  }}
                  className="p-1 rounded text-slate-500 hover:text-blue-600 hover:bg-slate-200/80 dark:text-slate-400 dark:hover:text-cyan-300 dark:hover:bg-slate-800 transition-colors"
                  title={`Add subfolder to ${folder.title}`}
                >
                  <FolderPlus className="w-3 h-3" />
                </button>
                {isRoot && (
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      openDeleteDialog(folder);
                    }}
                    className="p-1 rounded text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-400 dark:hover:text-rose-400 dark:hover:bg-slate-800 transition-colors"
                    title={`Delete root folder "${folder.title}"`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}

            {isLocked ? (
              <span className="text-[10px] text-violet-700 dark:text-violet-400 font-medium">
                Locked
              </span>
            ) : (
              folder.children && (
                <span className="text-[10px] tabular-nums text-slate-500 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-400 font-normal">
                  {folder.children.length}
                </span>
              )
            )}
          </div>
        </div>

        {/* Nested Folders in Sidebar with aligned trunk line */}
        {isExpanded && !isLocked && subfolders.length > 0 && (
          <div className="relative ml-[15px] pt-0.5">
            {subfolders.map((sf: any, idx: number) =>
              renderFolderNav(sf, depth + 1, idx === subfolders.length - 1)
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      id="bookmark-sidebar"
      className="w-64 border-r border-slate-200 bg-white dark:border-slate-800/80 dark:bg-slate-950/90 flex flex-col shrink-0 h-[calc(100vh-3.5rem)] select-none"
    >
      {/* Smart Filters (All, Favorites, Recent, Visited) */}
      <div className="p-3 border-b border-slate-200 dark:border-slate-800/80 space-y-1">
        <span className="text-[11px] font-semibold text-slate-500 tracking-wide px-2 block mb-1">
          Quick Views
        </span>
        {filters.map(item => {
          const isActive = activeFilter === item.id;
          return (
            <button
              key={item.id}
              id={`filter-${item.id}`}
              type="button"
              onClick={() => {
                clearFocusedFolder();
                setActiveFilter(item.id);
              }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors border ${
                isActive
                  ? 'bg-blue-50 text-blue-700 border-blue-200 font-semibold dark:bg-blue-600/20 dark:text-blue-300 dark:border-blue-500/30'
                  : 'text-slate-600 hover:text-slate-950 hover:bg-slate-100 border-transparent dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-900'
              }`}
            >
              <div className="flex items-center gap-2">
                {item.icon}
                <span>{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span
                  className={`text-[11px] tabular-nums font-medium ${
                    isActive
                      ? 'text-blue-700 dark:text-blue-300'
                      : 'text-slate-500 dark:text-slate-500'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Folders Section */}
      <div className="flex-1 overflow-y-auto p-3 custom-scrollbar space-y-0.5">
        <div className="flex items-center justify-between px-2 mb-2 pb-1.5 border-b border-slate-200 dark:border-slate-800/60">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tracking-wide">
            Folder Directory
          </span>
          <div className="flex items-center gap-1">
            <button
              id="sidebar-import-bookmarks-btn"
              type="button"
              onClick={() => openImportModal()}
              className="flex items-center gap-1 text-[11px] p-1 rounded-md text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 dark:text-slate-300 dark:hover:text-white dark:bg-slate-800/80 dark:hover:bg-slate-800 dark:border-slate-700 transition-colors font-medium"
              title="Import from Firefox, Chrome, or HTML"
            >
              <Download className="w-3 h-3 text-blue-600 dark:text-blue-400" />
            </button>
            <button
              id="sidebar-export-bookmarks-btn"
              type="button"
              onClick={() => openExportModal(null)}
              className="flex items-center gap-1 text-[11px] p-1 rounded-md text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-200 dark:text-slate-300 dark:hover:text-white dark:bg-slate-800/80 dark:hover:bg-slate-800 dark:border-slate-700 transition-colors font-medium"
              title="Export bookmarks (HTML, JSON, or Encrypted Backup)"
            >
              <Upload className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
            </button>
            <button
              id="sidebar-new-root-folder-btn"
              type="button"
              onClick={() => openCreateFolderDialog(null)}
              className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md text-blue-700 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 dark:text-cyan-400 dark:hover:text-cyan-300 dark:bg-cyan-500/10 dark:hover:bg-cyan-500/20 dark:border-cyan-500/30 transition-colors font-semibold"
              title="Add new root folder"
            >
              <FolderPlus className="w-3.5 h-3.5" />
              <span>+ Root</span>
            </button>
          </div>
        </div>

        {tree.length === 0 ? (
          <div className="p-4 text-center space-y-2">
            <p className="text-xs text-slate-500 dark:text-slate-400 italic">No folders yet</p>
            <button
              id="sidebar-empty-new-root-btn"
              type="button"
              onClick={() => openCreateFolderDialog(null)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 dark:text-cyan-400 dark:bg-cyan-500/10 dark:hover:bg-cyan-500/20 dark:border-cyan-500/30 transition-colors"
            >
              <FolderPlus className="w-3 h-3" />
              <span>Create Root Folder</span>
            </button>
          </div>
        ) : (
          tree.map((rootNode, idx) =>
            renderFolderNav(rootNode, 0, idx === tree.length - 1)
          )
        )}
      </div>

      {/* Footer shortcut info */}
      <div className="p-3 border-t border-slate-200 bg-slate-50/80 dark:border-slate-800/80 dark:bg-slate-950/60 text-[11px] text-slate-500 flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-300 text-[10px] text-slate-700 font-mono shadow-2xs dark:shadow-none dark:bg-slate-900 dark:border-slate-800 dark:text-slate-400">
            ⌘+⇧+D
          </kbd>
          <span>Quick Add</span>
        </span>
        <div className="flex items-center gap-2">
          <button
            id="sidebar-footer-new-root-btn"
            type="button"
            onClick={() => openCreateFolderDialog(null)}
            className="text-sky-700 hover:text-sky-800 dark:text-cyan-400 dark:hover:text-cyan-300 font-medium text-[11px] flex items-center gap-1 hover:underline"
            title="Create root folder"
          >
            <Layers className="w-3 h-3" />
            <span>+ Root</span>
          </button>
          <span className="text-slate-300 dark:text-slate-700">·</span>
          <button
            type="button"
            onClick={() => openCreateFolderDialog(selectedFolderId)}
            className="text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 font-medium text-[11px] flex items-center gap-1 hover:underline"
          >
            <FolderPlus className="w-3 h-3" />
            <span>+ Folder</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
