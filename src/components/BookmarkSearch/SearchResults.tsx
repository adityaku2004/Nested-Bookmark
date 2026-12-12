import React from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { EmptyState } from '../EmptyState/EmptyState';
import { getFaviconUrl, formatUrlPreview, isFolderLocked } from '../../utils/treeUtils';
import {
  Globe,
  Folder,
  ExternalLink,
  MoreVertical,
  Copy,
  Star,
  FileText,
  Lock,
  LockOpen,
  CheckSquare,
  Square,
  Hash,
} from 'lucide-react';

interface SearchResultsProps {
  onClose?: () => void;
}

export const SearchResults: React.FC<SearchResultsProps> = () => {
  const {
    searchQuery,
    searchResults,
    unlockedFolderIds,
    selectedBookmarkIds,
    toggleBookmarkSelection,
    selectBookmarks,
    openBulkTagDialog,
    openUnlockDialog,
    openBookmark,
    openContextMenu,
    openNoteDialog,
    setSelectedNodeId,
    toggleFavorite,
    addToast,
  } = useBookmarks();

  if (!searchQuery.trim()) return null;

  if (searchResults.length === 0) {
    return <EmptyState type="empty-search" />;
  }

  // Highlight helper
  const highlightMatch = (text: string, query: string) => {
    if (!query.trim()) return text;
    const parts = text.split(
      new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
    );
    return parts.map((part, index) =>
      part.toLowerCase() === query.toLowerCase() ? (
        <mark
          key={index}
          className="bg-blue-100 text-blue-800 dark:bg-blue-500/30 dark:text-blue-300 font-semibold px-0.5 rounded"
        >
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  const bookmarkResultIds = searchResults
    .filter(({ node }) => node.type === 'bookmark')
    .map(({ node }) => node.id);

  return (
    <div id="search-results-panel" className="p-3 space-y-1.5 animate-in fade-in duration-100">
      <div className="flex items-center justify-between gap-2 px-2 py-1.5 text-xs text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800/80 mb-2">
        <span>
          Found <strong className="text-slate-900 dark:text-white tabular-nums">{searchResults.length}</strong> results for &ldquo;
          <span className="text-blue-600 dark:text-blue-400 font-medium">{searchQuery}</span>&rdquo;
        </span>
        {bookmarkResultIds.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              id="search-select-all-results-btn"
              type="button"
              onClick={() => selectBookmarks(bookmarkResultIds)}
              className="text-[11px] font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
            >
              Select all links ({bookmarkResultIds.length})
            </button>
            <button
              id="search-bulk-tag-results-btn"
              type="button"
              onClick={() => openBulkTagDialog(bookmarkResultIds)}
              className="flex items-center gap-1 px-2 py-0.5 rounded border border-cyan-300 bg-cyan-50 hover:bg-cyan-100 text-cyan-800 dark:border-cyan-500/40 dark:bg-cyan-500/15 dark:text-cyan-300 dark:hover:bg-cyan-500/25 text-[11px] font-medium transition-colors"
            >
              <Hash className="w-3 h-3" />
              <span>Bulk Tag Results</span>
            </button>
          </div>
        )}
      </div>

      <div className="space-y-1">
        {searchResults.map(({ node, path }) => {
          const isFolder = node.type === 'folder';
          const isLocked = isFolder && isFolderLocked(node, unlockedFolderIds);
          const isChecked = !isFolder && selectedBookmarkIds.has(node.id);
          const faviconSrc = !isFolder ? getFaviconUrl(node.url, node.favicon) : undefined;
          const cleanUrl = !isFolder ? formatUrlPreview(node.url) : '';

          return (
            <div
              key={node.id}
              id={`search-result-${node.id}`}
              onClick={e => {
                if (!isFolder && (e.ctrlKey || e.metaKey || e.shiftKey)) {
                  toggleBookmarkSelection(node.id, e.shiftKey, bookmarkResultIds);
                  return;
                }
                setSelectedNodeId(node.id);
                if (isLocked) {
                  openUnlockDialog(node);
                } else if (!isFolder) {
                  openBookmark(node.url, true, node.id);
                }
              }}
              onContextMenu={e => openContextMenu(e, node)}
              className={`group flex items-center justify-between p-2 rounded-lg border transition-all cursor-pointer ${
                isChecked
                  ? 'border-cyan-300 bg-cyan-50/70 dark:border-cyan-500/40 dark:bg-cyan-500/15'
                  : 'border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 dark:border-slate-800/80 dark:bg-slate-900/60 dark:hover:bg-slate-800/80 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1 mr-3">
                {!isFolder && (
                  <button
                    type="button"
                    onClick={e => {
                      e.stopPropagation();
                      toggleBookmarkSelection(node.id, e.shiftKey, bookmarkResultIds);
                    }}
                    className={`p-0.5 rounded shrink-0 transition-colors ${
                      isChecked
                        ? 'text-cyan-600 dark:text-cyan-400'
                        : 'text-slate-400 hover:text-cyan-600 dark:text-slate-500 dark:hover:text-cyan-400'
                    }`}
                    title={isChecked ? 'Deselect bookmark' : 'Select bookmark'}
                    aria-label={isChecked ? `Deselect ${node.title}` : `Select ${node.title}`}
                  >
                    {isChecked ? (
                      <CheckSquare className="w-3.5 h-3.5" />
                    ) : (
                      <Square className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}
                {/* Icon */}
                <div className="w-6 h-6 rounded bg-slate-100 border border-slate-200/80 dark:bg-slate-800/80 dark:border-transparent flex items-center justify-center shrink-0">
                  {isLocked ? (
                    <Lock className="w-3.5 h-3.5 text-violet-600 dark:text-violet-400" />
                  ) : isFolder ? (
                    node.isSecret ? (
                      <LockOpen className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    ) : (
                      <Folder className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400" />
                    )
                  ) : faviconSrc ? (
                    <img
                      src={faviconSrc}
                      alt=""
                      className="w-3.5 h-3.5 object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  )}
                </div>

                {/* Title & Path */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {highlightMatch(node.title, searchQuery)}
                    </span>
                    {isLocked && (
                      <span className="text-[10px] text-violet-700 dark:text-violet-400 font-medium shrink-0">
                        · Secret Folder (Locked)
                      </span>
                    )}
                    {cleanUrl && (
                      <span className="text-[11px] text-slate-500 truncate hidden sm:inline">
                        {highlightMatch(cleanUrl, searchQuery)}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1">
                    <Folder className="w-2.5 h-2.5 text-slate-400 dark:text-slate-500 shrink-0" />
                    <span>{highlightMatch(path, searchQuery)}</span>
                  </div>
                  {node.tags && node.tags.length > 0 && (
                    <div className="text-[10px] font-mono text-cyan-700 dark:text-cyan-400 truncate mt-0.5">
                      {node.tags.map((t, idx) => (
                        <React.Fragment key={t}>
                          {idx > 0 && ' · '}
                          #{highlightMatch(t, searchQuery)}
                        </React.Fragment>
                      ))}
                    </div>
                  )}
                  {node.note && (
                    <div className="text-[10px] text-amber-800 dark:text-amber-300/90 truncate flex items-center gap-1 mt-0.5">
                      <FileText className="w-2.5 h-2.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <span>Note: {highlightMatch(node.note, searchQuery)}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Quick Actions */}
              <div className="flex items-center gap-1 shrink-0">
                {!isFolder && (
                  <>
                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        openNoteDialog(node);
                      }}
                      className={`p-1 rounded hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-colors ${
                        node.note
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-400 hover:text-amber-600 dark:text-slate-500 dark:hover:text-amber-400'
                      }`}
                      title={node.note ? 'Edit note' : 'Add note'}
                    >
                      <FileText className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        toggleFavorite(node.id);
                      }}
                      className={`p-1 rounded hover:bg-slate-200/80 dark:hover:bg-slate-700 transition-colors ${
                        node.favorite
                          ? 'text-amber-500 dark:text-amber-400'
                          : 'text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-300'
                      }`}
                      title={node.favorite ? 'Favorited' : 'Favorite'}
                    >
                      <Star
                        className={`w-3.5 h-3.5 ${
                          node.favorite ? 'fill-amber-500 dark:fill-amber-400' : ''
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        openBookmark(node.url, true, node.id);
                      }}
                      className="p-1 rounded text-slate-500 hover:text-blue-600 hover:bg-slate-200/80 dark:text-slate-400 dark:hover:text-cyan-400 dark:hover:bg-slate-700 transition-colors"
                      title="Open in new tab"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        if (node.url) {
                          navigator.clipboard.writeText(node.url);
                          addToast('URL copied', 'info');
                        }
                      }}
                      className="p-1 rounded text-slate-500 hover:text-slate-900 hover:bg-slate-200/80 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-700 transition-colors hidden sm:inline-flex"
                      title="Copy URL"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={e => openContextMenu(e, node)}
                  className="p-1 rounded text-slate-400 hover:text-slate-800 hover:bg-slate-200/80 dark:text-slate-500 dark:hover:text-slate-200 dark:hover:bg-slate-700 transition-colors"
                  title="More actions"
                >
                  <MoreVertical className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
