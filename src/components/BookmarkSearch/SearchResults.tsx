import React from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { EmptyState } from '../EmptyState/EmptyState';
import { getFaviconUrl, formatUrlPreview, isFolderLocked } from '../../utils/treeUtils';
import { Globe, Folder, ExternalLink, MoreVertical, Copy, Star, FileText, Lock, LockOpen } from 'lucide-react';

interface SearchResultsProps {
  onClose?: () => void;
}

export const SearchResults: React.FC<SearchResultsProps> = () => {
  const {
    searchQuery,
    searchResults,
    unlockedFolderIds,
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
    const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'));
    return parts.map((part, index) =>
      part.toLowerCase() === query.toLowerCase() ? (
        <mark
          key={index}
          className="bg-blue-500/30 text-blue-300 font-semibold px-0.5 rounded"
        >
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  return (
    <div id="search-results-panel" className="p-3 space-y-1.5 animate-in fade-in duration-100">
      <div className="flex items-center justify-between px-2 py-1 text-xs text-slate-400 border-b border-slate-800/80 mb-2">
        <span>
          Found <strong className="text-white">{searchResults.length}</strong> results for "
          <span className="text-blue-400">{searchQuery}</span>"
        </span>
      </div>

      <div className="space-y-1">
        {searchResults.map(({ node, path }) => {
          const isFolder = node.type === 'folder';
          const isLocked = isFolder && isFolderLocked(node, unlockedFolderIds);
          const faviconSrc = !isFolder ? getFaviconUrl(node.url, node.favicon) : undefined;
          const cleanUrl = !isFolder ? formatUrlPreview(node.url) : '';

          return (
            <div
              key={node.id}
              id={`search-result-${node.id}`}
              onClick={() => {
                setSelectedNodeId(node.id);
                if (isLocked) {
                  openUnlockDialog(node);
                } else if (!isFolder) {
                  openBookmark(node.url, false);
                }
              }}
              onContextMenu={e => openContextMenu(e, node)}
              className="group flex items-center justify-between p-2 rounded-lg border border-slate-800/80 bg-slate-900/60 hover:bg-slate-800/80 hover:border-slate-700 transition-all cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1 mr-3">
                {/* Icon */}
                <div className="w-5 h-5 rounded bg-slate-800/80 flex items-center justify-center shrink-0">
                  {isLocked ? (
                    <Lock className="w-3.5 h-3.5 text-violet-400" />
                  ) : isFolder ? (
                    node.isSecret ? (
                      <LockOpen className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Folder className="w-3.5 h-3.5 text-amber-400" />
                    )
                  ) : faviconSrc ? (
                    <img
                      src={faviconSrc}
                      alt=""
                      className="w-3.5 h-3.5 object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <Globe className="w-3.5 h-3.5 text-blue-400" />
                  )}
                </div>

                {/* Title & Path */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white truncate">
                      {highlightMatch(node.title, searchQuery)}
                    </span>
                    {isLocked && (
                      <span className="text-[10px] text-violet-400 font-medium shrink-0">
                        Secret Folder (Locked)
                      </span>
                    )}
                    {cleanUrl && (
                      <span className="text-[11px] text-slate-500 truncate hidden sm:inline">
                        {highlightMatch(cleanUrl, searchQuery)}
                      </span>
                    )}
                  </div>
                  <div className="text-[10px] text-slate-400 truncate flex items-center gap-1">
                    <Folder className="w-2.5 h-2.5 text-slate-500 shrink-0" />
                    <span>{highlightMatch(path, searchQuery)}</span>
                  </div>
                  {node.note && (
                    <div className="text-[10px] text-amber-300/90 truncate flex items-center gap-1 mt-0.5">
                      <FileText className="w-2.5 h-2.5 text-amber-400 shrink-0" />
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
                      className={`p-1 rounded hover:bg-slate-700 transition-colors ${
                        node.note ? 'text-amber-400' : 'text-slate-500 hover:text-amber-400'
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
                      className={`p-1 rounded hover:bg-slate-700 transition-colors ${
                        node.favorite ? 'text-amber-400' : 'text-slate-500 hover:text-slate-300'
                      }`}
                      title={node.favorite ? 'Favorited' : 'Favorite'}
                    >
                      <Star className={`w-3.5 h-3.5 ${node.favorite ? 'fill-amber-400' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={e => {
                        e.stopPropagation();
                        openBookmark(node.url, true);
                      }}
                      className="p-1 rounded text-slate-400 hover:text-cyan-400 hover:bg-slate-700 transition-colors"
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
                      className="p-1 rounded text-slate-400 hover:text-slate-200 hover:bg-slate-700 transition-colors hidden sm:inline-flex"
                      title="Copy URL"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={e => openContextMenu(e, node)}
                  className="p-1 rounded text-slate-500 hover:text-slate-200 hover:bg-slate-700 transition-colors"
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
