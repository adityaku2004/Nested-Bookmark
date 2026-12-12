import React, { useMemo, useState, useEffect } from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import {
  collectFolderBookmarks,
  findNodeById,
  flattenBookmarks,
  formatUrlPreview,
  getFaviconUrl,
  getLockingAncestor,
  getNodePath,
} from '../../utils/treeUtils';
import {
  Hash,
  X,
  Search,
  Plus,
  Minus,
  Check,
  Globe,
  CheckSquare,
  Square,
  Trash2,
} from 'lucide-react';

type BookmarkScopeTab = 'all' | 'folder' | 'selected';

function parseTagTokens(raw: string): string[] {
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const part of raw.split(',')) {
    const trimmed = part.trim().replace(/^#/, '');
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      clean.push(trimmed);
    }
  }
  return clean;
}

export const BulkTagDialog: React.FC = () => {
  const {
    isBulkTagOpen,
    closeBulkTagDialog,
    tree,
    unlockedFolderIds,
    selectedFolderId,
    selectedBookmarkIds,
    toggleBookmarkSelection,
    selectBookmarks,
    clearBookmarkSelection,
    bulkUpdateBookmarkTags,
  } = useBookmarks();

  const [scope, setScope] = useState<BookmarkScopeTab>('all');
  const [filterText, setFilterText] = useState('');
  const [addInput, setAddInput] = useState('');
  const [removeInput, setRemoveInput] = useState('');
  const [tagsToAdd, setTagsToAdd] = useState<string[]>([]);
  const [tagsToRemove, setTagsToRemove] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const activeFolderNode = useMemo(() => {
    if (!selectedFolderId) return null;
    const node = findNodeById(tree, selectedFolderId);
    if (!node || node.type !== 'folder') return null;
    if (getLockingAncestor(tree, node.id, unlockedFolderIds)) return null;
    return node;
  }, [tree, selectedFolderId, unlockedFolderIds]);

  useEffect(() => {
    if (!isBulkTagOpen) return;
    setAddInput('');
    setRemoveInput('');
    setTagsToAdd([]);
    setTagsToRemove([]);
    setFilterText('');
    if (selectedBookmarkIds.size > 0) {
      setScope('selected');
    } else if (activeFolderNode) {
      setScope('folder');
    } else {
      setScope('all');
    }
  }, [isBulkTagOpen]);

  const allAccessibleBookmarks = useMemo(
    () => flattenBookmarks(tree, unlockedFolderIds),
    [tree, unlockedFolderIds]
  );

  const folderBookmarkIdSet = useMemo(() => {
    if (!activeFolderNode) return new Set<string>();
    return new Set(
      collectFolderBookmarks(activeFolderNode, true, unlockedFolderIds).map(b => b.id)
    );
  }, [activeFolderNode, unlockedFolderIds]);

  const scopedBookmarks = useMemo(() => {
    let base = allAccessibleBookmarks;
    if (scope === 'folder' && activeFolderNode) {
      base = allAccessibleBookmarks.filter(b => folderBookmarkIdSet.has(b.id));
    } else if (scope === 'selected') {
      base = allAccessibleBookmarks.filter(b => selectedBookmarkIds.has(b.id));
    }

    const q = filterText.trim().toLowerCase();
    if (!q) return base;
    return base.filter(
      b =>
        b.title.toLowerCase().includes(q) ||
        (b.url && b.url.toLowerCase().includes(q)) ||
        b.tags?.some(t => t.toLowerCase().includes(q))
    );
  }, [allAccessibleBookmarks, scope, activeFolderNode, folderBookmarkIdSet, selectedBookmarkIds, filterText]);

  const selectedBookmarksList = useMemo(
    () => allAccessibleBookmarks.filter(b => selectedBookmarkIds.has(b.id)),
    [allAccessibleBookmarks, selectedBookmarkIds]
  );

  // Tags present on currently selected bookmarks (for easy 1-click removal)
  const selectedBookmarksTagStats = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>();
    for (const bm of selectedBookmarksList) {
      const seenPerBm = new Set<string>();
      for (const rawTag of bm.tags || []) {
        const key = rawTag.toLowerCase();
        if (seenPerBm.has(key)) continue;
        seenPerBm.add(key);
        const existing = counts.get(key);
        if (existing) {
          existing.count++;
        } else {
          counts.set(key, { label: rawTag, count: 1 });
        }
      }
    }
    return Array.from(counts.values()).sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }, [selectedBookmarksList]);

  // All tags across unlocked library (suggestions for adding)
  const libraryTagSuggestions = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>();
    for (const bm of allAccessibleBookmarks) {
      for (const rawTag of bm.tags || []) {
        const key = rawTag.toLowerCase();
        const existing = counts.get(key);
        if (existing) {
          existing.count++;
        } else {
          counts.set(key, { label: rawTag, count: 1 });
        }
      }
    }
    return Array.from(counts.values())
      .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
      .slice(0, 18);
  }, [allAccessibleBookmarks]);

  if (!isBulkTagOpen) return null;

  const addSetLower = new Set(tagsToAdd.map(t => t.toLowerCase()));
  const removeSetLower = new Set(tagsToRemove.map(t => t.toLowerCase()));

  const stageAddTags = (raw: string) => {
    const parsed = parseTagTokens(raw);
    if (parsed.length === 0) return;

    setTagsToRemove(prev =>
      prev.filter(t => !parsed.some(p => p.toLowerCase() === t.toLowerCase()))
    );
    setTagsToAdd(prev => {
      const next = [...prev];
      const seen = new Set(next.map(t => t.toLowerCase()));
      for (const tag of parsed) {
        if (!seen.has(tag.toLowerCase())) {
          seen.add(tag.toLowerCase());
          next.push(tag);
        }
      }
      return next;
    });
  };

  const stageRemoveTags = (raw: string) => {
    const parsed = parseTagTokens(raw);
    if (parsed.length === 0) return;

    setTagsToAdd(prev =>
      prev.filter(t => !parsed.some(p => p.toLowerCase() === t.toLowerCase()))
    );
    setTagsToRemove(prev => {
      const next = [...prev];
      const seen = new Set(next.map(t => t.toLowerCase()));
      for (const tag of parsed) {
        if (!seen.has(tag.toLowerCase())) {
          seen.add(tag.toLowerCase());
          next.push(tag);
        }
      }
      return next;
    });
  };

  const toggleSuggestedAddTag = (tagLabel: string) => {
    const key = tagLabel.toLowerCase();
    if (addSetLower.has(key)) {
      setTagsToAdd(prev => prev.filter(t => t.toLowerCase() !== key));
    } else {
      stageAddTags(tagLabel);
    }
  };

  const toggleRemoveExistingTag = (tagLabel: string) => {
    const key = tagLabel.toLowerCase();
    if (removeSetLower.has(key)) {
      setTagsToRemove(prev => prev.filter(t => t.toLowerCase() !== key));
    } else {
      stageRemoveTags(tagLabel);
    }
  };

  const handleSelectAllFiltered = () => {
    selectBookmarks(scopedBookmarks.map(b => b.id));
  };

  const pendingAddTags = parseTagTokens(
    [...tagsToAdd, ...parseTagTokens(addInput)].join(',')
  );
  const pendingRemoveTags = parseTagTokens(
    [...tagsToRemove, ...parseTagTokens(removeInput)].join(',')
  );

  const canApply =
    selectedBookmarksList.length > 0 &&
    (pendingAddTags.length > 0 || pendingRemoveTags.length > 0);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canApply) return;

    setSubmitting(true);
    await bulkUpdateBookmarkTags(
      selectedBookmarksList.map(b => b.id),
      pendingAddTags,
      pendingRemoveTags
    );
    setSubmitting(false);
    closeBulkTagDialog();
  };

  const orderedScopedIds = scopedBookmarks.map(b => b.id);

  return (
    <div
      id="bulk-tag-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 dark:bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-150"
      onClick={closeBulkTagDialog}
    >
      <div
        id="bulk-tag-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-tag-dialog-title"
        className="w-full max-w-3xl rounded-xl border border-slate-200 bg-white text-slate-900 shadow-2xl shadow-slate-900/15 dark:border-slate-800 dark:bg-slate-900/95 dark:text-slate-100 flex flex-col max-h-[88vh] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800/80 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg border bg-cyan-50 border-cyan-200 text-cyan-700 dark:bg-cyan-500/15 dark:border-cyan-500/30 dark:text-cyan-400 flex items-center justify-center shrink-0">
              <Hash className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2
                id="bulk-tag-dialog-title"
                className="text-sm font-semibold text-slate-900 dark:text-white truncate"
              >
                Bulk Tag Manager
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                Add or remove tags across multiple selected bookmarks simultaneously
              </p>
            </div>
          </div>
          <button
            id="close-bulk-tag-btn"
            type="button"
            onClick={closeBulkTagDialog}
            className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 dark:hover:text-slate-200 dark:hover:bg-slate-800 transition-colors shrink-0"
            aria-label="Close bulk tag manager"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body: 2-Column Workspace */}
        <form onSubmit={handleApply} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800 min-h-0 overflow-hidden">
            {/* Left Column: Bookmark Picker */}
            <div className="md:col-span-6 flex flex-col min-h-[260px] max-h-[52vh] md:max-h-none p-4 space-y-3 overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                  Target Bookmarks ({selectedBookmarksList.length} selected)
                </span>
                <div className="flex items-center gap-2 text-[11px]">
                  <button
                    id="bulk-tag-select-all-btn"
                    type="button"
                    onClick={handleSelectAllFiltered}
                    disabled={scopedBookmarks.length === 0}
                    className="font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 disabled:opacity-40 whitespace-nowrap"
                  >
                    Select Filtered ({scopedBookmarks.length})
                  </button>
                  {selectedBookmarksList.length > 0 && (
                    <>
                      <span className="text-slate-300 dark:text-slate-700">·</span>
                      <button
                        id="bulk-tag-clear-selection-btn"
                        type="button"
                        onClick={clearBookmarkSelection}
                        className="font-medium text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 whitespace-nowrap"
                      >
                        Clear
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Scope Tabs & Search */}
              <div className="space-y-2">
                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setScope('all')}
                    className={`flex-1 py-1 px-2 rounded-md font-medium transition-colors whitespace-nowrap ${
                      scope === 'all'
                        ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    All ({allAccessibleBookmarks.length})
                  </button>
                  {activeFolderNode && (
                    <button
                      type="button"
                      onClick={() => setScope('folder')}
                      className={`flex-1 py-1 px-2 rounded-md font-medium transition-colors truncate ${
                        scope === 'folder'
                          ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-white'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                      }`}
                      title={`Bookmarks in "${activeFolderNode.title}"`}
                    >
                      Folder ({folderBookmarkIdSet.size})
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setScope('selected')}
                    className={`flex-1 py-1 px-2 rounded-md font-medium transition-colors whitespace-nowrap ${
                      scope === 'selected'
                        ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    Selected ({selectedBookmarksList.length})
                  </button>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-2 text-slate-400 dark:text-slate-500" />
                  <input
                    id="bulk-tag-filter-bookmarks-input"
                    type="text"
                    value={filterText}
                    onChange={e => setFilterText(e.target.value)}
                    placeholder="Filter bookmarks by title, URL, or #tag..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950/80 dark:text-white dark:placeholder-slate-500"
                  />
                </div>
              </div>

              {/* Scrollable Bookmark List */}
              <div className="flex-1 overflow-y-auto custom-scrollbar space-y-1 pr-1">
                {scopedBookmarks.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400 space-y-2">
                    <p>
                      {scope === 'selected'
                        ? 'No bookmarks selected yet.'
                        : 'No accessible bookmarks match this filter.'}
                    </p>
                    {scope === 'selected' && allAccessibleBookmarks.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setScope('all')}
                        className="text-blue-600 hover:underline dark:text-blue-400 font-medium"
                      >
                        Browse all bookmarks to select
                      </button>
                    )}
                  </div>
                ) : (
                  scopedBookmarks.map(bm => {
                    const checked = selectedBookmarkIds.has(bm.id);
                    const fav = getFaviconUrl(bm.url, bm.favicon);
                    const folderTrail = bm.parentId
                      ? getNodePath(tree, bm.parentId)
                          .map(n => n.title)
                          .join(' / ')
                      : '';

                    return (
                      <button
                        key={bm.id}
                        id={`bulk-tag-bookmark-row-${bm.id}`}
                        type="button"
                        onClick={e =>
                          toggleBookmarkSelection(bm.id, e.shiftKey, orderedScopedIds)
                        }
                        className={`w-full flex items-start gap-2.5 px-2.5 py-2 rounded-lg border text-left transition-colors ${
                          checked
                            ? 'border-blue-300 bg-blue-50/80 dark:border-blue-500/40 dark:bg-blue-600/15'
                            : 'border-slate-200/80 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <span className="mt-0.5 shrink-0 text-blue-600 dark:text-blue-400">
                          {checked ? (
                            <CheckSquare className="w-4 h-4" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-400 dark:text-slate-600" />
                          )}
                        </span>

                        <div className="w-4 h-4 rounded shrink-0 mt-0.5 flex items-center justify-center overflow-hidden bg-slate-100 dark:bg-slate-800">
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
                          <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                            {bm.title}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                            {folderTrail ? `${folderTrail} · ` : ''}
                            {formatUrlPreview(bm.url)}
                          </div>
                          {bm.tags && bm.tags.length > 0 && (
                            <div className="text-[10px] font-mono text-cyan-700 dark:text-cyan-400 truncate mt-0.5">
                              {bm.tags.map(t => `#${t}`).join(' · ')}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Column: Add & Remove Tags Controls */}
            <div className="md:col-span-6 p-4 space-y-5 overflow-y-auto custom-scrollbar">
              {/* ADD TAGS */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="bulk-tag-add-input"
                    className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Tags to Selected</span>
                  </label>
                  <span className="text-[11px] text-slate-500">Comma-separated</span>
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    id="bulk-tag-add-input"
                    type="text"
                    value={addInput}
                    onChange={e => setAddInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (addInput.trim()) {
                          stageAddTags(addInput);
                          setAddInput('');
                        }
                      }
                    }}
                    placeholder="e.g. docs, priority, read-later"
                    className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-emerald-500 dark:border-slate-700 dark:bg-slate-950/80 dark:text-white dark:placeholder-slate-500"
                  />
                  <button
                    id="bulk-tag-stage-add-btn"
                    type="button"
                    disabled={!addInput.trim()}
                    onClick={() => {
                      stageAddTags(addInput);
                      setAddInput('');
                    }}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 dark:hover:bg-emerald-500 disabled:opacity-40 text-white transition-colors whitespace-nowrap shrink-0"
                  >
                    Stage +
                  </button>
                </div>

                {tagsToAdd.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {tagsToAdd.map(tag => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setTagsToAdd(prev =>
                            prev.filter(t => t.toLowerCase() !== tag.toLowerCase())
                          )
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono font-medium border border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25 transition-colors"
                        title="Click to unstage"
                      >
                        <span>+ #{tag}</span>
                        <X className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                )}

                {libraryTagSuggestions.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                      Quick-pick existing vault tags:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {libraryTagSuggestions.map(({ label }) => {
                        const isStaged = addSetLower.has(label.toLowerCase());
                        return (
                          <button
                            key={label}
                            type="button"
                            onClick={() => toggleSuggestedAddTag(label)}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono border transition-colors ${
                              isStaged
                                ? 'border-emerald-500 bg-emerald-600 text-white'
                                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-400 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:border-emerald-500/50 dark:hover:text-emerald-300'
                            }`}
                          >
                            {isStaged ? <Check className="w-2.5 h-2.5" /> : <Plus className="w-2.5 h-2.5" />}
                            <span>#{label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>

              <div className="h-px bg-slate-200 dark:bg-slate-800" />

              {/* REMOVE TAGS */}
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="bulk-tag-remove-input"
                    className="text-xs font-semibold text-rose-700 dark:text-rose-400 flex items-center gap-1.5"
                  >
                    <Minus className="w-3.5 h-3.5" />
                    <span>Remove Tags from Selected</span>
                  </label>
                  <span className="text-[11px] text-slate-500">Click tags below or type</span>
                </div>

                {selectedBookmarksList.length === 0 ? (
                  <p className="text-[11px] text-slate-500 italic">
                    Select one or more bookmarks on the left to inspect their current tags.
                  </p>
                ) : selectedBookmarksTagStats.length === 0 ? (
                  <p className="text-[11px] text-slate-500 italic">
                    None of the {selectedBookmarksList.length} selected bookmark(s) have tags yet.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedBookmarksTagStats.map(({ label, count }) => {
                      const isMarkedRemove = removeSetLower.has(label.toLowerCase());
                      return (
                        <button
                          key={label}
                          type="button"
                          onClick={() => toggleRemoveExistingTag(label)}
                          className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-mono border transition-colors ${
                            isMarkedRemove
                              ? 'border-rose-500 bg-rose-600 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-rose-400 hover:text-rose-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:border-rose-500/50 dark:hover:text-rose-300'
                          }`}
                          title={
                            isMarkedRemove
                              ? `Undo removing #${label}`
                              : `Remove #${label} from ${count} selected bookmark(s)`
                          }
                        >
                          <Trash2 className="w-2.5 h-2.5" />
                          <span>#{label}</span>
                          <span className="opacity-75 tabular-nums">
                            ({count}/{selectedBookmarksList.length})
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  <input
                    id="bulk-tag-remove-input"
                    type="text"
                    value={removeInput}
                    onChange={e => setRemoveInput(e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (removeInput.trim()) {
                          stageRemoveTags(removeInput);
                          setRemoveInput('');
                        }
                      }
                    }}
                    placeholder="Or type tags to remove (e.g. old, draft)"
                    className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-slate-50 text-slate-900 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-rose-500 dark:border-slate-700 dark:bg-slate-950/80 dark:text-white dark:placeholder-slate-500"
                  />
                  <button
                    id="bulk-tag-stage-remove-btn"
                    type="button"
                    disabled={!removeInput.trim()}
                    onClick={() => {
                      stageRemoveTags(removeInput);
                      setRemoveInput('');
                    }}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 dark:border-rose-500/40 dark:bg-rose-500/15 dark:hover:bg-rose-500/25 dark:text-rose-300 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
                  >
                    Stage -
                  </button>
                </div>

                {tagsToRemove.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    {tagsToRemove.map(tag => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() =>
                          setTagsToRemove(prev =>
                            prev.filter(t => t.toLowerCase() !== tag.toLowerCase())
                          )
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-mono font-medium border border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25 transition-colors"
                        title="Click to unstage removal"
                      >
                        <span>- #{tag}</span>
                        <X className="w-3 h-3" />
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>

          {/* Modal Footer with Live Summary */}
          <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50/80 dark:border-slate-800/80 dark:bg-slate-950/60 flex flex-wrap items-center justify-between gap-3 shrink-0">
            <div className="text-xs text-slate-600 dark:text-slate-400 tabular-nums">
              {selectedBookmarksList.length === 0 ? (
                <span>Select at least 1 bookmark to apply tag changes.</span>
              ) : pendingAddTags.length === 0 && pendingRemoveTags.length === 0 ? (
                <span>
                  Stage tags to add or remove across{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {selectedBookmarksList.length}
                  </strong>{' '}
                  bookmark{selectedBookmarksList.length === 1 ? '' : 's'}.
                </span>
              ) : (
                <span>
                  {pendingAddTags.length > 0 && (
                    <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                      +{pendingAddTags.length} tag{pendingAddTags.length === 1 ? '' : 's'}
                    </span>
                  )}
                  {pendingAddTags.length > 0 && pendingRemoveTags.length > 0 && ' · '}
                  {pendingRemoveTags.length > 0 && (
                    <span className="text-rose-700 dark:text-rose-400 font-medium">
                      -{pendingRemoveTags.length} tag{pendingRemoveTags.length === 1 ? '' : 's'}
                    </span>
                  )}{' '}
                  across{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {selectedBookmarksList.length}
                  </strong>{' '}
                  bookmark{selectedBookmarksList.length === 1 ? '' : 's'}
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                id="cancel-bulk-tag-btn"
                type="button"
                onClick={closeBulkTagDialog}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Cancel
              </button>
              <button
                id="apply-bulk-tag-btn"
                type="submit"
                disabled={!canApply || submitting}
                className="px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 disabled:opacity-45 text-white transition-colors shadow-xs whitespace-nowrap shrink-0 tabular-nums"
              >
                {submitting
                  ? 'Applying...'
                  : `Apply to ${selectedBookmarksList.length} Bookmark${
                      selectedBookmarksList.length === 1 ? '' : 's'
                    }`}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
