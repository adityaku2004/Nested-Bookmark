import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Check,
  Folder,
  FolderOpen,
  Globe,
  Minus,
  Search,
  X,
  AlertTriangle,
} from 'lucide-react';
import { ImportSourceNode } from '../../services/import/importTypes';
import {
  countSelectedItems,
  getAllSourceIds,
  getFolderBookmarkIds,
  getFolderCheckState,
  getSubtreeIds,
} from '../../services/import/bookmarkImportService';
import { formatUrlPreview, getFaviconUrl } from '../../utils/treeUtils';

interface NativeFolderBrowserProps {
  roots: ImportSourceNode[];
  selectedIds: Set<string>;
  onChangeSelectedIds: (next: Set<string>) => void;
  unsupportedCount: number;
}

function nodeMatchesSearch(node: ImportSourceNode, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (
    node.title.toLowerCase().includes(q) ||
    node.path.toLowerCase().includes(q) ||
    (node.url && node.url.toLowerCase().includes(q)) ||
    (node.description && node.description.toLowerCase().includes(q)) ||
    node.tags?.some(t => t.toLowerCase().includes(q))
  ) {
    return true;
  }
  return node.children.some(child => nodeMatchesSearch(child, q));
}

export const NativeFolderBrowser: React.FC<NativeFolderBrowserProps> = ({
  roots,
  selectedIds,
  onChangeSelectedIds,
  unsupportedCount,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    for (const r of roots) {
      if (r.type === 'folder') initial.add(r.sourceId);
    }
    return initial;
  });

  const allFolderIds = useMemo(() => {
    const ids: string[] = [];
    const collect = (nodes: ImportSourceNode[]) => {
      for (const n of nodes) {
        if (n.type === 'folder') {
          ids.push(n.sourceId);
          collect(n.children);
        }
      }
    };
    collect(roots);
    return ids;
  }, [roots]);

  const selectionCounts = useMemo(
    () => countSelectedItems(roots, selectedIds),
    [roots, selectedIds]
  );

  const toggleExpand = (sourceId: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(sourceId)) {
        next.delete(sourceId);
      } else {
        next.add(sourceId);
      }
      return next;
    });
  };

  const handleToggleFolder = (folder: ImportSourceNode) => {
    const state = getFolderCheckState(folder, selectedIds);
    const subtreeIds = getSubtreeIds(folder);
    const next = new Set(selectedIds);

    if (state === 'checked') {
      for (const id of subtreeIds) next.delete(id);
    } else {
      for (const id of subtreeIds) next.add(id);
    }
    onChangeSelectedIds(next);
  };

  const handleSelectAllBookmarksInFolder = (folder: ImportSourceNode) => {
    const bmIds = getFolderBookmarkIds(folder);
    const next = new Set(selectedIds);
    next.add(folder.sourceId);
    for (const id of bmIds) {
      next.add(id);
    }
    // Also mark subfolders along the path inside `folder` so bookmarks retain hierarchy if enabled
    const markSubfoldersWithBookmarks = (n: ImportSourceNode) => {
      for (const child of n.children) {
        if (child.type === 'folder') {
          next.add(child.sourceId);
          markSubfoldersWithBookmarks(child);
        }
      }
    };
    markSubfoldersWithBookmarks(folder);
    onChangeSelectedIds(next);
  };

  const handleToggleBookmark = (bookmark: ImportSourceNode) => {
    const next = new Set(selectedIds);
    if (next.has(bookmark.sourceId)) {
      next.delete(bookmark.sourceId);
    } else {
      next.add(bookmark.sourceId);
    }
    onChangeSelectedIds(next);
  };

  const handleSelectAll = () => {
    onChangeSelectedIds(new Set(getAllSourceIds(roots)));
  };

  const handleClearSelection = () => {
    onChangeSelectedIds(new Set());
  };

  const trimmedQuery = searchQuery.trim();
  const visibleRoots = useMemo(() => {
    if (!trimmedQuery) return roots;
    return roots.filter(node => nodeMatchesSearch(node, trimmedQuery));
  }, [roots, trimmedQuery]);

  const renderNode = (
    node: ImportSourceNode,
    depth: number,
    isLast: boolean
  ): React.ReactNode => {
    if (trimmedQuery && !nodeMatchesSearch(node, trimmedQuery)) {
      return null;
    }

    if (node.type === 'folder') {
      const checkState = getFolderCheckState(node, selectedIds);
      const isExpanded = trimmedQuery ? true : expandedIds.has(node.sourceId);
      const filteredChildren = trimmedQuery
        ? node.children.filter(c => nodeMatchesSearch(c, trimmedQuery))
        : node.children;

      return (
        <div key={node.sourceId} className={`relative ${depth > 0 ? 'pl-4' : ''}`}>
          {depth > 0 && (
            <>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 w-4 h-[18px] border-l-[1.5px] border-b-[1.5px] rounded-bl-md border-slate-300 dark:border-slate-700/80"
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
            className={`group flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg border text-xs transition-colors my-0.5 ${
              checkState === 'checked'
                ? 'border-blue-300 bg-blue-50/70 dark:border-blue-500/40 dark:bg-blue-950/30'
                : checkState === 'indeterminate'
                ? 'border-sky-200 bg-sky-50/50 dark:border-sky-500/30 dark:bg-sky-950/20'
                : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/60'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <button
                type="button"
                onClick={() => toggleExpand(node.sourceId)}
                className="w-5 h-5 flex items-center justify-center rounded text-slate-400 hover:text-slate-800 hover:bg-slate-200/70 dark:text-slate-500 dark:hover:text-slate-200 dark:hover:bg-slate-700/70 shrink-0"
                aria-label={isExpanded ? `Collapse ${node.title}` : `Expand ${node.title}`}
              >
                {node.children.length > 0 ? (
                  isExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )
                ) : (
                  <span className="w-3" />
                )}
              </button>

              <button
                id={`import-folder-check-${node.sourceId}`}
                type="button"
                onClick={() => handleToggleFolder(node)}
                className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                  checkState === 'checked'
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : checkState === 'indeterminate'
                    ? 'bg-sky-600 border-sky-600 text-white'
                    : 'bg-white border-slate-300 hover:border-blue-500 dark:bg-slate-900 dark:border-slate-700 dark:hover:border-blue-400'
                }`}
                aria-label={`Select folder ${node.title}`}
              >
                {checkState === 'checked' && <Check className="w-3 h-3" />}
                {checkState === 'indeterminate' && <Minus className="w-3 h-3" />}
              </button>

              {isExpanded ? (
                <FolderOpen className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              ) : (
                <Folder className="w-4 h-4 text-amber-500 dark:text-amber-400 shrink-0" />
              )}

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {node.title}
                  </span>
                  {trimmedQuery && (
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate hidden sm:inline">
                      {node.path}
                    </span>
                  )}
                </div>
                {node.description && (
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {node.description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {node.totalBookmarkCount > 0 && checkState !== 'checked' && (
                <button
                  type="button"
                  onClick={() => handleSelectAllBookmarksInFolder(node)}
                  className="hidden group-hover:inline-flex px-2 py-0.5 rounded text-[10px] font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 dark:text-blue-300 dark:bg-blue-600/20 dark:hover:bg-blue-600/30 dark:border-blue-500/30 whitespace-nowrap"
                >
                  Select all inside
                </button>
              )}
              <span className="text-[11px] tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                {node.totalBookmarkCount} link{node.totalBookmarkCount === 1 ? '' : 's'}
                {node.directBookmarkCount !== node.totalBookmarkCount &&
                  ` (${node.directBookmarkCount} direct)`}
              </span>
            </div>
          </div>

          {isExpanded && filteredChildren.length > 0 && (
            <div className="relative ml-[17px]">
              {filteredChildren.map((child, idx) =>
                renderNode(child, depth + 1, idx === filteredChildren.length - 1)
              )}
            </div>
          )}
        </div>
      );
    }

    // Bookmark leaf node
    const checked = selectedIds.has(node.sourceId);
    const fav = getFaviconUrl(node.url, node.favicon);

    return (
      <div key={node.sourceId} className={`relative ${depth > 0 ? 'pl-4' : ''}`}>
        {depth > 0 && (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 w-4 h-[17px] border-l-[1.5px] border-b-[1.5px] rounded-bl-md border-slate-300 dark:border-slate-700/80"
            />
            {!isLast && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-[10px] bottom-0 border-l-[1.5px] border-slate-300 dark:border-slate-700/80"
              />
            )}
          </>
        )}

        <button
          id={`import-bookmark-row-${node.sourceId}`}
          type="button"
          onClick={() => handleToggleBookmark(node)}
          className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-lg border text-left text-xs transition-colors my-0.5 ${
            checked
              ? 'border-blue-300 bg-blue-50/70 dark:border-blue-500/40 dark:bg-blue-950/30'
              : 'border-transparent hover:bg-slate-100 dark:hover:bg-slate-800/50'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <span
              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                checked
                  ? 'bg-blue-600 border-blue-600 text-white'
                  : 'bg-white border-slate-300 dark:bg-slate-900 dark:border-slate-700'
              }`}
            >
              {checked && <Check className="w-3 h-3" />}
            </span>

            <div className="w-4 h-4 rounded shrink-0 flex items-center justify-center overflow-hidden bg-slate-100 dark:bg-slate-800">
              {fav ? (
                <img
                  src={fav}
                  alt=""
                  className="w-3.5 h-3.5 object-contain"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <Globe className="w-3 h-3 text-blue-500" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                  {node.title}
                </span>
                {node.tags && node.tags.length > 0 && (
                  <span className="text-[10px] font-mono text-cyan-700 dark:text-cyan-400 truncate shrink-0">
                    {node.tags.map(t => `#${t}`).join(' ')}
                  </span>
                )}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                {trimmedQuery && node.path ? `${node.path} · ` : ''}
                {formatUrlPreview(node.url)}
                {node.description ? ` — ${node.description}` : ''}
              </div>
            </div>
          </div>
        </button>
      </div>
    );
  };

  return (
    <div className="flex flex-col space-y-3 min-h-0 flex-1">
      {/* Toolbar: Search + Tree/Selection Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400 dark:text-slate-500" />
          <input
            id="import-source-search-input"
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search source folders, titles, URLs, or #tags..."
            className="w-full pl-8 pr-8 py-1.5 text-xs rounded-lg border border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950/80 dark:text-white dark:placeholder-slate-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-[11px] shrink-0">
          <button
            type="button"
            onClick={() => setExpandedIds(new Set(allFolderIds))}
            className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 font-medium whitespace-nowrap"
          >
            Expand All
          </button>
          <button
            type="button"
            onClick={() => setExpandedIds(new Set())}
            className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 font-medium whitespace-nowrap"
          >
            Collapse All
          </button>
          <button
            id="import-select-all-btn"
            type="button"
            onClick={handleSelectAll}
            className="px-2.5 py-1.5 rounded-md border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 dark:border-blue-500/30 dark:bg-blue-600/20 dark:text-blue-300 dark:hover:bg-blue-600/30 font-medium whitespace-nowrap"
          >
            Select All
          </button>
          <button
            id="import-clear-all-btn"
            type="button"
            onClick={handleClearSelection}
            className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 font-medium whitespace-nowrap"
          >
            Clear
          </button>
        </div>
      </div>

      {/* Selection Stats Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg border border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/60 text-xs">
        <span className="font-medium text-slate-700 dark:text-slate-300 tabular-nums">
          Selected: <strong className="text-slate-900 dark:text-white">{selectionCounts.folders}</strong>{' '}
          folder{selectionCounts.folders === 1 ? '' : 's'} ·{' '}
          <strong className="text-slate-900 dark:text-white">{selectionCounts.bookmarks}</strong>{' '}
          bookmark{selectionCounts.bookmarks === 1 ? '' : 's'}
        </span>

        {unsupportedCount > 0 && (
          <span className="flex items-center gap-1 text-[11px] text-amber-700 dark:text-amber-400 tabular-nums">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>
              {unsupportedCount} unsupported entr{unsupportedCount === 1 ? 'y' : 'ies'} detected
            </span>
          </span>
        )}
      </div>

      {/* Scrollable Recursive Native Hierarchy */}
      <div
        id="native-folder-browser-tree"
        className="flex-1 min-h-[240px] max-h-[340px] overflow-y-auto custom-scrollbar rounded-xl border border-slate-200 bg-white p-2.5 dark:border-slate-800 dark:bg-slate-950/50"
      >
        {visibleRoots.length === 0 ? (
          <div className="py-12 text-center text-xs text-slate-500 dark:text-slate-400">
            {trimmedQuery
              ? `No source folders or bookmarks match "${searchQuery}".`
              : 'No folders or bookmarks found in this source.'}
          </div>
        ) : (
          visibleRoots.map((rootNode, idx) =>
            renderNode(rootNode, 0, idx === visibleRoots.length - 1)
          )
        )}
      </div>
    </div>
  );
};
