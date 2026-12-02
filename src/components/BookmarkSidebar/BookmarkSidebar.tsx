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
    openContextMenu,
  } = useBookmarks();

  const allBookmarks = flattenBookmarks(tree, unlockedFolderIds);
  const favCount = allBookmarks.filter(b => b.favorite).length;
  const recentCount = allBookmarks.slice(0, 10).length;

  const filters: { id: SidebarFilter; label: string; icon: React.ReactNode; badge?: number }[] = [
    {
      id: 'all',
      label: 'All Bookmarks',
      icon: <Bookmark className="w-4 h-4 text-blue-400" />,
      badge: allBookmarks.length,
    },
    {
      id: 'favorites',
      label: 'Favorites',
      icon: <Star className="w-4 h-4 text-amber-400 fill-amber-400/20" />,
      badge: favCount,
    },
    {
      id: 'recent',
      label: 'Recently Added',
      icon: <Clock className="w-4 h-4 text-cyan-400" />,
      badge: recentCount,
    },
    {
      id: 'visited',
      label: 'Most Visited',
      icon: <Flame className="w-4 h-4 text-rose-400" />,
    },
  ];

  // Quick recursive folder navigation for sidebar
  const renderFolderNav = (folder: any, depth = 0) => {
    if (folder.type !== 'folder') return null;

    const isRoot = depth === 0;
    const isSecret = Boolean(folder.isSecret);
    const isLocked = isFolderLocked(folder, unlockedFolderIds);
    const isUnlockedSecret = isSecret && !isLocked;
    const isExpanded = expandedFolderIds.has(folder.id) && !isLocked;
    const isSelected = selectedFolderId === folder.id && activeFilter === 'all';
    const subfolders = isLocked ? [] : folder.children?.filter((c: any) => c.type === 'folder') || [];
    const indentPadding = isRoot ? 8 : depth * 14 + 8;

    return (
      <div key={folder.id} className="w-full">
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
          style={{ paddingLeft: `${indentPadding}px` }}
          className={`flex items-center justify-between pr-2 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer group select-none ${
            isRoot
              ? isSelected
                ? isSecret
                  ? 'bg-violet-950/60 text-violet-100 border border-violet-500/50 shadow-sm shadow-violet-950/40 mb-1'
                  : 'bg-cyan-950/50 text-cyan-100 border border-cyan-500/50 shadow-sm shadow-cyan-950/40 mb-1'
                : 'text-slate-300 hover:text-white bg-slate-900/40 hover:bg-slate-900/80 border border-slate-800/80 hover:border-slate-700/80 mb-1 font-semibold'
              : isSelected
              ? isSecret
                ? 'bg-violet-600/20 text-white border border-violet-500/30 my-0.5'
                : 'bg-blue-600/20 text-white border border-blue-500/30 my-0.5'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent my-0.5'
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            {!isLocked && subfolders.length > 0 ? (
              <span
                onClick={e => {
                  e.stopPropagation();
                  toggleFolder(folder.id);
                }}
                className="p-0.5 text-slate-500 hover:text-slate-300"
              >
                {isExpanded ? (
                  <ChevronDown className="w-3 h-3 text-blue-400" />
                ) : (
                  <ChevronRight className="w-3 h-3" />
                )}
              </span>
            ) : (
              <span className="w-4" />
            )}

            {isLocked ? (
              <Lock className="w-3.5 h-3.5 text-violet-400 shrink-0" />
            ) : isUnlockedSecret ? (
              <LockOpen className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            ) : isRoot ? (
              isExpanded ? (
                <FolderOpen className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              ) : (
                <Folder className="w-3.5 h-3.5 text-cyan-500/80 group-hover:text-cyan-400 shrink-0" />
              )
            ) : isExpanded ? (
              <FolderOpen className="w-3.5 h-3.5 text-blue-400 shrink-0" />
            ) : (
              <Folder className="w-3.5 h-3.5 text-slate-500 group-hover:text-amber-400 shrink-0" />
            )}

            <span className="truncate">{folder.title}</span>

            {isRoot && (
              <span className="text-[9px] uppercase px-1 py-0.2 rounded font-bold tracking-wider bg-cyan-500/15 text-cyan-300 border border-cyan-500/25 shrink-0">
                Root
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
                    className="p-1 rounded text-emerald-400 hover:text-violet-300 hover:bg-slate-800 transition-colors"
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
                  className="p-1 rounded text-slate-400 hover:text-cyan-300 hover:bg-slate-800 transition-colors"
                  title={`Add subfolder to ${folder.title}`}
                >
                  <FolderPlus className="w-3 h-3" />
                </button>
                {isRoot && tree.length > 1 && (
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      openDeleteDialog(folder);
                    }}
                    className="p-1 rounded text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                    title={`Delete root folder "${folder.title}"`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}

            {isLocked ? (
              <span className="text-[10px] text-violet-400 font-medium">Locked</span>
            ) : (
              folder.children && (
                <span className="text-[10px] text-slate-500 group-hover:text-slate-400 font-normal">
                  {folder.children.length}
                </span>
              )
            )}
          </div>
        </div>

        {/* Nested Folders in Sidebar */}
        {isExpanded && !isLocked && subfolders.length > 0 && (
          <div className="space-y-0.5 ml-1 border-l border-slate-800/60 pl-1 mb-1">
            {subfolders.map((sf: any) => renderFolderNav(sf, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <aside
      id="bookmark-sidebar"
      className="w-64 border-r border-slate-800/80 bg-slate-950/90 flex flex-col shrink-0 h-[calc(100vh-3.5rem)] select-none"
    >
      {/* Smart Filters (All, Favorites, Recent, Visited) */}
      <div className="p-3 border-b border-slate-800/80 space-y-1">
        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-2 block mb-1">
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
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-blue-600/20 text-blue-300 border border-blue-500/30 font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-2">
                {item.icon}
                <span>{item.label}</span>
              </div>
              {item.badge !== undefined && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isActive ? 'bg-blue-500/30 text-blue-300' : 'bg-slate-900 text-slate-500'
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
      <div className="flex-1 overflow-y-auto p-3 custom-scrollbar space-y-1">
        <div className="flex items-center justify-between px-2 mb-2 pb-1 border-b border-slate-800/60">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
            Folder Directory
          </span>
          <button
            id="sidebar-new-root-folder-btn"
            type="button"
            onClick={() => openCreateFolderDialog(null)}
            className="flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md text-cyan-400 hover:text-cyan-300 bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 transition-all font-semibold"
            title="Add new root folder"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>+ Root</span>
          </button>
        </div>

        {tree.length === 0 ? (
          <div className="p-4 text-center text-xs text-slate-500 italic">No folders created</div>
        ) : (
          tree.map(rootNode => renderFolderNav(rootNode, 0))
        )}
      </div>

      {/* Footer shortcut info */}
      <div className="p-3 border-t border-slate-800/80 bg-slate-950/60 text-[11px] text-slate-500 flex items-center justify-between">
        <span className="flex items-center gap-1">
          <kbd className="px-1 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] text-slate-400 font-mono">
            ⌘+⇧+B
          </kbd>
          <span>Popup mode</span>
        </span>
        <div className="flex items-center gap-2">
          <button
            id="sidebar-footer-new-root-btn"
            type="button"
            onClick={() => openCreateFolderDialog(null)}
            className="text-cyan-400 hover:text-cyan-300 font-medium text-[11px] flex items-center gap-1 hover:underline"
            title="Create root folder"
          >
            <Layers className="w-3 h-3" />
            <span>+ Root</span>
          </button>
          <span className="text-slate-700">•</span>
          <button
            type="button"
            onClick={() => openCreateFolderDialog(selectedFolderId)}
            className="text-blue-400 hover:text-blue-300 font-medium text-[11px] flex items-center gap-1 hover:underline"
          >
            <FolderPlus className="w-3 h-3" />
            <span>+ Folder</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
