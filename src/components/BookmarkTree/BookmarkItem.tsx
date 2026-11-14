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
} from 'lucide-react';

interface BookmarkItemProps {
  node: BookmarkNode;
  depth?: number;
  isSelected?: boolean;
}

export const BookmarkItem: React.FC<BookmarkItemProps> = ({
  node,
  depth = 0,
  isSelected = false,
}) => {
  const {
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
  const [isHovered, setIsHovered] = useState(false);
  const [isDropTarget, setIsDropTarget] = useState<'before' | 'after' | null>(null);

  const faviconSrc = getFaviconUrl(node.url, node.favicon);
  const cleanUrl = formatUrlPreview(node.url);
  const indentPadding = Math.min(depth * 18 + 12, 180);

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
    setSelectedNodeId(node.id);
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    openBookmark(node.url, true);
  };

  const handleAuxClick = (e: React.MouseEvent) => {
    // Middle click opens in new tab
    if (e.button === 1) {
      e.preventDefault();
      e.stopPropagation();
      openBookmark(node.url, true);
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
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{ paddingLeft: `${indentPadding}px` }}
      className={`group relative flex items-center justify-between pr-3 py-1.5 rounded-lg text-xs transition-all select-none cursor-pointer border ${
        isSelected
          ? 'bg-blue-600/15 border-blue-500/40 text-white'
          : 'border-transparent text-slate-300 hover:bg-slate-850/70 hover:text-slate-100'
      } ${
        isDropTarget === 'before'
          ? 'border-t-2 border-t-blue-500'
          : isDropTarget === 'after'
          ? 'border-b-2 border-b-blue-500'
          : ''
      }`}
    >
      {/* Left content: Drag handle, Favicon, Title, URL preview */}
      <div className="flex items-center gap-2.5 min-w-0 flex-1 mr-2">
        <span
          className="cursor-grab active:cursor-grabbing text-slate-600 hover:text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
          title="Drag to move"
        >
          <GripVertical className="w-3.5 h-3.5" />
        </span>

        {/* Favicon or fallback globe */}
        <div className="w-4 h-4 shrink-0 flex items-center justify-center rounded overflow-hidden bg-slate-800/80">
          {faviconSrc && !faviconError ? (
            <img
              src={faviconSrc}
              alt=""
              onError={() => setFaviconError(true)}
              className="w-3.5 h-3.5 object-contain"
              referrerPolicy="no-referrer"
            />
          ) : (
            <Globe className="w-3.5 h-3.5 text-blue-400/80" />
          )}
        </div>

        {/* Title & optional URL preview */}
        <span className="font-medium truncate text-slate-200 group-hover:text-white">
          {node.title}
        </span>

        {cleanUrl && (
          <span className="text-[11px] text-slate-500 truncate hidden md:inline group-hover:text-slate-400 max-w-[180px]">
            {cleanUrl}
          </span>
        )}

        {/* Note indicator badge */}
        {node.note && (
          <button
            type="button"
            onClick={e => {
              e.stopPropagation();
              openNoteDialog(node);
            }}
            className="hidden sm:flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 transition-colors shrink-0 max-w-[140px] truncate"
            title={`Note: ${node.note}\nClick to view/edit`}
          >
            <FileText className="w-2.5 h-2.5 shrink-0 text-amber-400" />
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
              ? 'text-amber-400 hover:text-amber-300 hover:bg-amber-500/20'
              : 'text-slate-500 opacity-0 group-hover:opacity-100 hover:text-amber-400 hover:bg-slate-700/60'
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
          className={`p-1 rounded hover:bg-slate-700/60 transition-colors ${
            node.favorite
              ? 'text-amber-400'
              : 'text-slate-600 opacity-0 group-hover:opacity-100 hover:text-slate-300'
          }`}
          title={node.favorite ? 'Remove from favorites' : 'Add to favorites'}
        >
          <Star className={`w-3.5 h-3.5 ${node.favorite ? 'fill-amber-400' : ''}`} />
        </button>

        {/* Quick Open in new tab */}
        <button
          id={`open-tab-btn-${node.id}`}
          type="button"
          onClick={e => {
            e.stopPropagation();
            openBookmark(node.url, true);
          }}
          className="p-1 rounded text-slate-400 hover:text-cyan-400 hover:bg-slate-700/60 opacity-0 group-hover:opacity-100 transition-all"
          title="Open in new tab"
        >
          <ExternalLink className="w-3.5 h-3.5" />
        </button>

        {/* Quick copy URL */}
        <button
          id={`copy-url-btn-${node.id}`}
          type="button"
          onClick={handleCopyUrl}
          className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-700/60 opacity-0 group-hover:opacity-100 transition-all hidden sm:inline-flex"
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
          className="p-1 rounded text-slate-400 hover:text-cyan-300 hover:bg-slate-700/60 opacity-0 group-hover:opacity-100 transition-all hidden sm:inline-flex"
          title="Add folder after this bookmark"
        >
          <FolderPlus className="w-3.5 h-3.5" />
        </button>

        {/* Context menu button */}
        <button
          id={`ctx-trigger-${node.id}`}
          type="button"
          onClick={e => openContextMenu(e, node)}
          className="p-1 rounded text-slate-500 hover:text-slate-200 hover:bg-slate-700/60 transition-colors"
          title="More options"
        >
          <MoreVertical className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
