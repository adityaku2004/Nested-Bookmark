import React, { useState } from 'react';
import { BookmarkNode } from '../../types/bookmark';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { formatUrlPreview, getFaviconUrl } from '../../utils/treeUtils';
import {
  Globe,
  Star,
  ExternalLink,
  MoreVertical,
  GripVertical,
  Copy,
  FolderPlus,
  FileText,
  CheckSquare,
  Square,
} from 'lucide-react';

interface BookmarkItemProps {
  node: BookmarkNode;
  depth?: number;
  isSelected?: boolean;
  isLast?: boolean;
}

export const BookmarkItem: React.FC<BookmarkItemProps> = ({
  node,
  depth = 0,
  isSelected: propSelected = false,
  isLast = true,
}) => {
  const {
    selectedNodeId,
    selectedBookmarkIds,
    toggleBookmarkSelection,
    openBookmark,
    openContextMenu,
    openCreateFolderDialog,
    openNoteDialog,
    setSelectedNodeId,
    toggleFavorite,
    addToast,
    setDragItem,
    handleDrop,
  } = useBookmarks();

  const [faviconError, setFaviconError] = useState(false);
  const [isDropTarget, setIsDropTarget] = useState<'before' | 'after' | null>(null);

  const isSelected = propSelected || selectedNodeId === node.id;
  const isChecked = selectedBookmarkIds.has(node.id);
  const hasAnyChecked = selectedBookmarkIds.size > 0;
  const faviconSrc = getFaviconUrl(node.url, node.favicon);
  const cleanUrl = formatUrlPreview(node.url);

  // Handle Drag & Drop
  const handleDragStart = (e: React.DragEvent) => {
    e.stopPropagation();
    e.dataTransfer.setData('text/plain', node.id);
    e.dataTransfer.effectAllowed = 'move';
    setDragItem({
      id: node.id,
      type: 'bookmark',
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
    if (offsetY < rect.height * 0.5) {
      setIsDropTarget('before');
    } else {
      setIsDropTarget('after');
    }
  };

  const handleDragLeave = () => {
    setIsDropTarget(null);
  };

  const handleOnDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const sourceId = e.dataTransfer.getData('text/plain');
    if (sourceId && isDropTarget) {
      await handleDrop(sourceId, node.id, isDropTarget);
    }
    setIsDropTarget(null);
    setDragItem(null);
  };

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (e.ctrlKey || e.metaKey || e.shiftKey) {
      toggleBookmarkSelection(node.id, e.shiftKey);
      return;
    }
    setSelectedNodeId(node.id);
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    openBookmark(node.url, true, node.id);
  };

  const handleAuxClick = (e: React.MouseEvent) => {
    // Middle click opens in new tab
    if (e.button === 1) {
      e.preventDefault();
      e.stopPropagation();
      openBookmark(node.url, true, node.id);
    }
  };

  const handleCopyUrl = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (node.url) {
      navigator.clipboard.writeText(node.url);
      addToast('URL copied to clipboard', 'info');
    }
  };

  return (
    <div
      className={`relative w-full ${depth > 0 ? 'pl-4 py-[1px]' : 'py-[1px]'}`}
    >
      {/* Tree guide connectors when nested inside an expanded folder */}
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

      <div
        id={`bookmark-item-${node.id}`}
        draggable
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleOnDrop}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        onAuxClick={handleAuxClick}
        onContextMenu={e => openContextMenu(e, node)}
        className={`group relative flex items-center justify-between pl-5 pr-3 py-1.5 rounded-lg text-xs transition-colors select-none cursor-pointer border ${
          isChecked
            ? 'bg-cyan-50/70 border-cyan-300 text-slate-950 dark:bg-cyan-500/15 dark:border-cyan-500/40 dark:text-white'
            : isSelected
            ? 'bg-blue-50 border-blue-300 text-blue-950 dark:bg-blue-600/15 dark:border-blue-500/40 dark:text-white'
            : 'border-transparent text-slate-700 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
        } ${
          isDropTarget === 'before'
            ? 'border-t-2 border-t-blue-500'
            : isDropTarget === 'after'
            ? 'border-b-2 border-b-blue-500'
            : ''
        }`}
      >
        {/* Hover Drag handle */}
        <span
          className="absolute left-1 top-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing text-slate-400 hover:text-slate-600 dark:text-slate-600 dark:hover:text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
          title="Drag to move"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </span>

        {/* Left content: Checkbox, Favicon, Title, URL preview */}
        <div className="flex items-center gap-2 min-w-0 flex-1 mr-2">
          <button
            id={`select-bookmark-${node.id}`}
            type="button"
            onClick={e => {
              e.stopPropagation();
              toggleBookmarkSelection(node.id, e.shiftKey);
            }}
            className={`w-4 h-4 flex items-center justify-center rounded transition-opacity shrink-0 ${
              isChecked
                ? 'opacity-100 text-cyan-600 dark:text-cyan-400'
                : hasAnyChecked
                ? 'opacity-90 text-slate-400 hover:text-cyan-600 dark:text-slate-500 dark:hover:text-cyan-400'
                : 'opacity-0 group-hover:opacity-100 text-slate-400 hover:text-cyan-600 dark:text-slate-500 dark:hover:text-cyan-400'
            }`}
            title={isChecked ? 'Deselect bookmark' : 'Select bookmark for bulk actions'}
            aria-label={isChecked ? `Deselect ${node.title}` : `Select ${node.title}`}
          >
            {isChecked ? (
              <CheckSquare className="w-3.5 h-3.5" />
            ) : (
              <Square className="w-3.5 h-3.5" />
            )}
          </button>

          {/* Favicon or fallback globe */}
          <div className="w-4 h-4 shrink-0 flex items-center justify-center rounded overflow-hidden bg-slate-100 border border-slate-200/80 dark:bg-slate-800/80 dark:border-transparent">
            {faviconSrc && !faviconError ? (
              <img
                src={faviconSrc}
                alt=""
                onError={() => setFaviconError(true)}
                className="w-3.5 h-3.5 object-contain"
                referrerPolicy="no-referrer"
              />
            ) : (
              <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400/80" />
            )}
          </div>

          {/* Title & optional URL preview */}
          <span
            className={`font-medium truncate ${
              isSelected
                ? 'text-blue-950 dark:text-white'
                : 'text-slate-800 group-hover:text-slate-950 dark:text-slate-200 dark:group-hover:text-white'
            }`}
          >
            {node.title}
          </span>

          {cleanUrl && (
            <span className="text-[11px] text-slate-500 truncate hidden md:inline group-hover:text-slate-600 dark:text-slate-500 dark:group-hover:text-slate-400 max-w-[180px]">
              {cleanUrl}
            </span>
          )}

          {node.tags && node.tags.length > 0 && (
            <span className="hidden lg:inline text-[10px] font-mono text-cyan-700/80 dark:text-cyan-400/80 truncate max-w-[160px]">
              {node.tags.slice(0, 3).map(t => `#${t}`).join(' · ')}
            </span>
          )}

          {/* Note indicator */}
          {node.note && (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                openNoteDialog(node);
              }}
              className="hidden sm:flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 dark:text-amber-300 dark:border-amber-500/30 transition-colors shrink-0 max-w-[140px] truncate"
              title={`Note: ${node.note}\nClick to view/edit`}
            >
              <FileText className="w-2.5 h-2.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span className="truncate">{node.note}</span>
            </button>
          )}
        </div>

        {/* Right actions: Note, Favorite toggle, Copy, Open, Context Menu trigger */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Note Action button */}
          <button
            id={`note-btn-${node.id}`}
            type="button"
            onClick={e => {
              e.stopPropagation();
              openNoteDialog(node);
            }}
            className={`p-1 rounded transition-colors ${
              node.note
                ? 'text-amber-600 hover:text-amber-700 hover:bg-amber-100/80 dark:text-amber-400 dark:hover:text-amber-300 dark:hover:bg-amber-500/20'
                : 'text-slate-400 opacity-0 group-hover:opacity-100 hover:text-amber-600 hover:bg-slate-200/80 dark:text-slate-500 dark:hover:text-amber-400 dark:hover:bg-slate-700/60'
            }`}
            title={node.note ? 'Edit note' : 'Add note to this link'}
          >
            <FileText className="w-3.5 h-3.5" />
          </button>

          {/* Favorite Star */}
          <button
            id={`fav-btn-${node.id}`}
            type="button"
            onClick={e => {
              e.stopPropagation();
              toggleFavorite(node.id);
            }}
            className={`p-1 rounded hover:bg-slate-200/80 dark:hover:bg-slate-700/60 transition-colors ${
              node.favorite
                ? 'text-amber-500 dark:text-amber-400'
                : 'text-slate-400 opacity-0 group-hover:opacity-100 hover:text-slate-700 dark:text-slate-600 dark:hover:text-slate-300'
            }`}
            title={node.favorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            <Star
              className={`w-3.5 h-3.5 ${
                node.favorite ? 'fill-amber-500 dark:fill-amber-400' : ''
              }`}
            />
          </button>

          {/* Quick Open in new tab */}
          <button
            id={`open-tab-btn-${node.id}`}
            type="button"
            onClick={e => {
              e.stopPropagation();
              openBookmark(node.url, true, node.id);
            }}
            className="p-1 rounded text-slate-500 hover:text-blue-600 hover:bg-slate-200/80 dark:text-slate-400 dark:hover:text-cyan-400 dark:hover:bg-slate-700/60 opacity-0 group-hover:opacity-100 transition-all"
            title="Open in new tab"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>

          {/* Quick copy URL */}
          <button
            id={`copy-url-btn-${node.id}`}
            type="button"
            onClick={handleCopyUrl}
            className="p-1 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-200/80 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-700/60 opacity-0 group-hover:opacity-100 transition-all hidden sm:inline-flex"
            title="Copy URL"
          >
            <Copy className="w-3.5 h-3.5" />
          </button>

          {/* Quick add folder after this bookmark */}
          <button
            id={`add-folder-after-btn-${node.id}`}
            type="button"
            onClick={e => {
              e.stopPropagation();
              openCreateFolderDialog(node.parentId, node.id);
            }}
            className="p-1 rounded text-slate-500 hover:text-sky-700 hover:bg-slate-200/80 dark:text-slate-400 dark:hover:text-cyan-300 dark:hover:bg-slate-700/60 opacity-0 group-hover:opacity-100 transition-all hidden sm:inline-flex"
            title="Add folder after this bookmark"
          >
            <FolderPlus className="w-3.5 h-3.5" />
          </button>

          {/* Context menu button */}
          <button
            id={`ctx-trigger-${node.id}`}
            type="button"
            onClick={e => openContextMenu(e, node)}
            className="p-1 rounded text-slate-400 hover:text-slate-800 hover:bg-slate-200/80 dark:text-slate-500 dark:hover:text-slate-200 dark:hover:bg-slate-700/60 transition-colors"
            title="More options"
          >
            <MoreVertical className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
