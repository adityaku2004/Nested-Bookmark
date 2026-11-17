import React, { useState } from 'react';
import { BookmarkNode, DropPosition } from '../../types/bookmark';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { BookmarkItem } from './BookmarkItem';
import { countDescendants } from '../../utils/treeUtils';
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
} from 'lucide-react';

interface BookmarkFolderProps {
  node: BookmarkNode;
  depth?: number;
}

export const BookmarkFolder: React.FC<BookmarkFolderProps> = ({ node, depth = 0 }) => {
  const {
    tree,
    expandedFolderIds,
    toggleFolder,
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
  const isExpanded = expandedFolderIds.has(node.id);
  const isSelected = selectedFolderId === node.id;
  const [dropPosition, setDropPosition] = useState<DropPosition | null>(null);

  const children = node.children || [];
  const bookmarkCount = children.filter(c => c.type === 'bookmark').length;
  const folderCount = children.filter(c => c.type === 'folder').length;
  const { bookmarks: totalBookmarkCount } = countDescendants(node);
  const indentPadding = Math.min(depth * 18 + 12, 180);

  // Drag & Drop
  const handleDragStart = (e: React.DragEvent) => {
    // Only lock single root if it's the only one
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
    <div id={`folder-container-${node.id}`} className="w-full select-none">
      {/* Folder Row Header */}
      <div
        id={`folder-row-${node.id}`}
        draggable={!isRoot || tree.length > 1}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleOnDrop}
        onClick={handleFolderClick}
        onContextMenu={e => openContextMenu(e, node)}
        style={{ paddingLeft: `${indentPadding}px` }}
        className={`group relative flex items-center justify-between pr-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer border ${
          isSelected
            ? 'bg-blue-600/20 border-blue-500/40 text-white'
            : isRoot
            ? 'border-slate-800/60 bg-slate-900/30 text-slate-200 hover:bg-slate-800/80 hover:text-white'
            : 'border-transparent text-slate-200 hover:bg-slate-800/70 hover:text-white'
        } ${
          dropPosition === 'inside'
            ? 'bg-blue-500/25 border-blue-400 ring-1 ring-blue-400/50'
            : dropPosition === 'before'
            ? 'border-t-2 border-t-blue-500'
            : dropPosition === 'after'
            ? 'border-b-2 border-b-blue-500'
            : ''
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1 mr-2">
          {/* Drag handle */}
          {(!isRoot || tree.length > 1) && (
            <span
              className="cursor-grab active:cursor-grabbing text-slate-600 hover:text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
              title="Drag folder"
            >
              <GripVertical className="w-3.5 h-3.5" />
            </span>
          )}

          {/* Chevron expand/collapse toggle */}
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              toggleFolder(node.id);
            }}
            className="p-0.5 rounded text-slate-400 hover:text-white hover:bg-slate-700/60 transition-colors shrink-0"
          >
            {isExpanded ? (
              <ChevronDown className="w-3.5 h-3.5 text-blue-400" />
            ) : (
              <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>

          {/* Folder Icon */}
          {isExpanded ? (
            <FolderOpen className="w-4 h-4 text-blue-400 shrink-0" />
          ) : (
            <Folder className="w-4 h-4 text-amber-400/90 shrink-0" />
          )}

          {/* Folder Name */}
          <span className="font-semibold text-slate-100 truncate">{node.title}</span>

          {isRoot && (
            <span className="text-[9px] uppercase px-1.5 py-0.2 rounded font-bold tracking-wider bg-cyan-500/15 text-cyan-300 border border-cyan-500/25 shrink-0">
              Root
            </span>
          )}

          {/* Child counts */}
          <span className="text-[10px] px-1.5 py-0.2 rounded-full bg-slate-800/90 text-slate-400 font-normal shrink-0">
            {bookmarkCount + folderCount}
          </span>
        </div>

        {/* Right side actions */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Quick open all tabs in this folder */}
          {totalBookmarkCount > 0 && (
            <button
              id={`quick-open-folder-tabs-${node.id}`}
              type="button"
              onClick={e => {
                e.stopPropagation();
                openAllFolderTabs(node.id, { includeSubfolders: bookmarkCount === 0 });
              }}
              className="p-1 rounded text-slate-400 hover:text-blue-400 hover:bg-slate-700/60 opacity-0 group-hover:opacity-100 transition-all"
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
            className="p-1 rounded text-slate-400 hover:text-cyan-300 hover:bg-slate-700/60 opacity-0 group-hover:opacity-100 transition-all"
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
            className="p-1 rounded text-slate-400 hover:text-cyan-400 hover:bg-slate-700/60 opacity-0 group-hover:opacity-100 transition-all"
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
              className="p-1 rounded text-slate-400 hover:text-red-400 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-all"
              title="Delete folder"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}

          {/* Context menu */}
          <button
            id={`folder-menu-${node.id}`}
            type="button"
            onClick={e => openContextMenu(e, node)}
            className="p-1 rounded text-slate-500 hover:text-slate-200 hover:bg-slate-700/60 transition-colors"
            title="Folder options"
          >
            <MoreVertical className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Recursive Children Rendering */}
      {isExpanded && (
        <div id={`folder-children-${node.id}`} className="relative pl-1 border-l border-slate-800/50 ml-4 my-0.5 space-y-0.5">
          {children.length === 0 ? (
            <div
              style={{ paddingLeft: `${indentPadding + 14}px` }}
              className="py-1.5 text-[11px] text-slate-500 italic"
            >
              Empty folder (drag items here or click +)
            </div>
          ) : (
            children.map(child => {
              if (child.type === 'folder') {
                return <BookmarkFolder key={child.id} node={child} depth={depth + 1} />;
              }
              return (
                <BookmarkItem
                  key={child.id}
                  node={child}
                  depth={depth + 1}
                />
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
