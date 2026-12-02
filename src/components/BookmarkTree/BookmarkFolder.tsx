import React, { useState } from 'react';
import { BookmarkNode, DropPosition } from '../../types/bookmark';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { BookmarkItem } from './BookmarkItem';
import { countDescendants, isFolderLocked } from '../../utils/treeUtils';
import {
  Folder,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  MoreVertical,
  GripVertical,
  Plus,
  FolderPlus,
  Trash2,
  ExternalLink,
  Lock,
  LockOpen,
} from 'lucide-react';

interface BookmarkFolderProps {
  node: BookmarkNode;
  depth?: number;
  isLast?: boolean;
}

export const BookmarkFolder: React.FC<BookmarkFolderProps> = ({
  node,
  depth = 0,
  isLast = true,
}) => {
  const {
    tree,
    expandedFolderIds,
    unlockedFolderIds,
    toggleFolder,
    openUnlockDialog,
    lockFolder,
    selectedFolderId,
    setSelectedFolderId,
    setSelectedNodeId,
    openContextMenu,
    openAddBookmarkDialog,
    openCreateFolderDialog,
    openDeleteDialog,
    openAllFolderTabs,
    setDragItem,
    handleDrop,
  } = useBookmarks();

  const isRoot = !node.parentId || depth === 0;
  const canDelete = !isRoot || tree.length > 1;
  const isSecret = Boolean(node.isSecret);
  const isLocked = isFolderLocked(node, unlockedFolderIds);
  const isExpanded = expandedFolderIds.has(node.id) && !isLocked;
  const isSelected = selectedFolderId === node.id;
  const [dropPosition, setDropPosition] = useState<DropPosition | null>(null);

  const children = node.children || [];
  const bookmarkCount = isLocked ? 0 : children.filter(c => c.type === 'bookmark').length;
  const folderCount = isLocked ? 0 : children.filter(c => c.type === 'folder').length;
  const { bookmarks: totalBookmarkCount } = isLocked ? { bookmarks: 0 } : countDescendants(node);

  // Drag & Drop (disabled when locked so contents/order cannot be manipulated blindly)
  const handleDragStart = (e: React.DragEvent) => {
    if (isLocked) return;
    if (isRoot && tree.length <= 1) return;
    e.stopPropagation();
    e.dataTransfer.setData('text/plain', node.id);
    e.dataTransfer.effectAllowed = 'move';
    setDragItem({
      id: node.id,
      type: 'folder',
      title: node.title,
      parentId: node.parentId,
    });
  };

  const handleDragOver = (e: React.DragEvent) => {
    if (isLocked) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';

    const rect = e.currentTarget.getBoundingClientRect();
    const offsetY = e.clientY - rect.top;
    const height = rect.height;

    if (offsetY < height * 0.25) {
      setDropPosition('before');
    } else if (offsetY > height * 0.75) {
      setDropPosition('after');
    } else {
      setDropPosition('inside');
    }
  };

  const handleDragLeave = () => {
    setDropPosition(null);
  };

  const handleOnDrop = async (e: React.DragEvent) => {
    if (isLocked) {
      setDropPosition(null);
      setDragItem(null);
      return;
    }
    e.preventDefault();
    e.stopPropagation();
    const sourceId = e.dataTransfer.getData('text/plain');
    if (sourceId && dropPosition) {
      await handleDrop(sourceId, node.id, dropPosition);
    }
    setDropPosition(null);
    setDragItem(null);
  };

  const handleFolderClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedFolderId(node.id);
    setSelectedNodeId(node.id);
    toggleFolder(node.id);
  };

  return (
    <div
      id={`folder-container-${node.id}`}
      className={`relative w-full select-none ${
        depth > 0 ? 'pl-4 py-[1px]' : 'mb-1'
      }`}
    >
      {/* Tree guide connectors for nested folders */}
      {depth > 0 && (
        <>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 w-4 h-[17px] border-l-[1.5px] border-b-[1.5px] rounded-bl-md border-slate-300 dark:border-slate-700/80"
          />
          {!isLast && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-[11px] bottom-0 border-l-[1.5px] border-slate-300 dark:border-slate-700/80"
            />
          )}
        </>
      )}

      {/* Folder Row Header */}
      <div
        id={`folder-row-${node.id}`}
        draggable={!isLocked && (!isRoot || tree.length > 1)}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleOnDrop}
        onClick={handleFolderClick}
        onContextMenu={e => openContextMenu(e, node)}
        className={`group relative flex items-center justify-between pl-5 pr-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
          isSelected
            ? isSecret
              ? 'bg-violet-50 border-violet-300 text-violet-950 dark:bg-violet-600/20 dark:border-violet-500/40 dark:text-white'
              : 'bg-blue-50 border-blue-300 text-blue-950 dark:bg-blue-600/20 dark:border-blue-500/40 dark:text-white'
            : isSecret
            ? 'border-violet-200 bg-violet-50/60 text-slate-800 hover:bg-violet-100/70 hover:text-violet-950 dark:border-violet-500/20 dark:bg-violet-950/15 dark:text-slate-200 dark:hover:bg-violet-900/25 dark:hover:text-white'
            : isRoot
            ? 'border-slate-200 bg-white text-slate-900 hover:bg-slate-100/80 shadow-2xs dark:shadow-none dark:border-slate-800/60 dark:bg-slate-900/35 dark:text-slate-200 dark:hover:bg-slate-800/80 dark:hover:text-white'
            : 'border-transparent text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-200 dark:hover:bg-slate-800/70 dark:hover:text-white'
        } ${
          dropPosition === 'inside'
            ? 'bg-blue-100/80 border-blue-500 ring-1 ring-blue-500/40 dark:bg-blue-500/25 dark:border-blue-400'
            : dropPosition === 'before'
            ? 'border-t-2 border-t-blue-500'
            : dropPosition === 'after'
            ? 'border-b-2 border-b-blue-500'
            : ''
        }`}
      >
        {/* Hover Drag handle positioned in left gutter so icons always align cleanly */}
        {!isLocked && (!isRoot || tree.length > 1) && (
          <span
            className="absolute left-1 top-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing text-slate-400 hover:text-slate-600 dark:text-slate-600 dark:hover:text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
            title="Drag folder"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </span>
        )}

        <div className="flex items-center gap-2 min-w-0 flex-1 mr-2">
          {/* Chevron expand/collapse toggle */}
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              toggleFolder(node.id);
            }}
            className="w-4 h-4 flex items-center justify-center rounded text-slate-500 hover:text-slate-900 hover:bg-slate-200/80 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-700/60 transition-colors shrink-0"
            title={isLocked ? 'Unlock secret folder' : isExpanded ? 'Collapse' : 'Expand'}
          >
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            ) : (
              <ChevronRight
                className={`w-3.5 h-3.5 ${
                  isLocked
                    ? 'text-violet-600 dark:text-violet-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              />
            )}
          </button>

          {/* Folder Icon */}
          {isLocked ? (
            <Lock className="w-4 h-4 text-violet-600 dark:text-violet-400 shrink-0" />
          ) : isSecret ? (
            <LockOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          ) : isExpanded ? (
            <FolderOpen className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
          ) : (
            <Folder className="w-4 h-4 text-amber-500 dark:text-amber-400/90 shrink-0" />
          )}

          {/* Folder Name */}
          <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
            {node.title}
          </span>

          {isRoot && (
            <span className="text-[10px] font-semibold text-sky-700 dark:text-cyan-300 shrink-0">
              · Root
            </span>
          )}

          {/* Status / Child counts */}
          {isLocked ? (
            <span className="text-[11px] text-violet-700 dark:text-violet-400 font-medium shrink-0">
              · Secret · Locked
            </span>
          ) : (
            <>
              {isSecret && (
                <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium shrink-0">
                  · Unlocked
                </span>
              )}
              <span className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400 font-normal shrink-0">
                ({bookmarkCount + folderCount})
              </span>
            </>
          )}
        </div>

        {/* Right side actions */}
        <div className="flex items-center gap-1 shrink-0">
          {isLocked ? (
            <button
              id={`quick-unlock-folder-${node.id}`}
              type="button"
              onClick={e => {
                e.stopPropagation();
                openUnlockDialog(node);
              }}
              className="px-2 py-0.5 rounded text-[11px] font-medium text-violet-700 bg-violet-100 hover:bg-violet-200 border border-violet-300 dark:text-violet-300 dark:bg-violet-500/15 dark:hover:bg-violet-500/30 dark:border-violet-500/30 transition-all flex items-center gap-1"
              title="Unlock secret folder with password"
            >
              <LockOpen className="w-3 h-3" />
              <span>Unlock</span>
            </button>
          ) : (
            <>
              {isSecret && (
                <button
                  id={`quick-lock-folder-${node.id}`}
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    lockFolder(node.id);
                  }}
                  className="p-1 rounded text-emerald-600 hover:text-violet-700 hover:bg-slate-200/80 dark:text-emerald-400 dark:hover:text-violet-300 dark:hover:bg-slate-700/60 opacity-0 group-hover:opacity-100 transition-all"
                  title="Lock secret folder"
                >
                  <Lock className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Quick open all tabs in this folder */}
              {totalBookmarkCount > 0 && (
                <button
                  id={`quick-open-folder-tabs-${node.id}`}
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    openAllFolderTabs(node.id, { includeSubfolders: bookmarkCount === 0 });
                  }}
                  className="p-1 rounded text-slate-500 hover:text-blue-600 hover:bg-slate-200/80 dark:text-slate-400 dark:hover:text-blue-400 dark:hover:bg-slate-700/60 opacity-0 group-hover:opacity-100 transition-all"
                  title={
                    bookmarkCount > 0
                      ? `Open all ${bookmarkCount} tab${bookmarkCount === 1 ? '' : 's'} in this folder`
                      : `Open all ${totalBookmarkCount} tab${totalBookmarkCount === 1 ? '' : 's'} (including subfolders)`
                  }
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              )}

              {/* Quick add bookmark inside this folder */}
              <button
                id={`quick-add-to-folder-${node.id}`}
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  openAddBookmarkDialog(node.id);
                }}
                className="p-1 rounded text-slate-500 hover:text-blue-600 hover:bg-slate-200/80 dark:text-slate-400 dark:hover:text-cyan-300 dark:hover:bg-slate-700/60 opacity-0 group-hover:opacity-100 transition-all"
                title="Add bookmark to this folder"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>

              {/* Quick add subfolder inside this folder */}
              <button
                id={`quick-add-subfolder-${node.id}`}
                type="button"
                onClick={e => {
                  e.stopPropagation();
                  openCreateFolderDialog(node.id);
                }}
                className="p-1 rounded text-slate-500 hover:text-sky-700 hover:bg-slate-200/80 dark:text-slate-400 dark:hover:text-cyan-400 dark:hover:bg-slate-700/60 opacity-0 group-hover:opacity-100 transition-all"
                title="Add subfolder to this folder"
              >
                <FolderPlus className="w-3.5 h-3.5" />
              </button>

              {/* Quick delete folder */}
              {canDelete && (
                <button
                  id={`quick-delete-folder-${node.id}`}
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    openDeleteDialog(node);
                  }}
                  className="p-1 rounded text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:text-slate-400 dark:hover:text-red-400 dark:hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-all"
                  title="Delete folder"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </>
          )}

          {/* Context menu */}
          <button
            id={`folder-menu-${node.id}`}
            type="button"
            onClick={e => openContextMenu(e, node)}
            className="p-1 rounded text-slate-400 hover:text-slate-800 hover:bg-slate-200/80 dark:text-slate-500 dark:hover:text-slate-200 dark:hover:bg-slate-700/60 transition-colors"
            title="Folder options"
          >
            <MoreVertical className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Recursive Children Rendering with aligned tree trunk (never shown while locked) */}
      {isExpanded && !isLocked && (
        <div
          id={`folder-children-${node.id}`}
          className="relative ml-[27px] pt-0.5"
        >
          {children.length === 0 ? (
            <div className="relative pl-4 py-[1px]">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 w-4 h-[15px] border-l-[1.5px] border-b-[1.5px] rounded-bl-md border-slate-300 dark:border-slate-700/80"
              />
              <div className="pl-5 py-1.5 text-[11px] text-slate-400 dark:text-slate-500 italic">
                Empty folder (drag items here or click +)
              </div>
            </div>
          ) : (
            children.map((child, idx) => {
              const childIsLast = idx === children.length - 1;
              if (child.type === 'folder') {
                return (
                  <BookmarkFolder
                    key={child.id}
                    node={child}
                    depth={depth + 1}
                    isLast={childIsLast}
                  />
                );
              }
              return (
                <BookmarkItem
                  key={child.id}
                  node={child}
                  depth={depth + 1}
                  isLast={childIsLast}
                />
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
