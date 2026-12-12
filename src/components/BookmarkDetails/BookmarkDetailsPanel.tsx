import React from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import {
  getNodePath,
  formatUrlPreview,
  getFaviconUrl,
  collectFolderBookmarks,
  getLockingAncestor,
} from '../../utils/treeUtils';
import {
  X,
  Globe,
  Folder,
  Calendar,
  Eye,
  Star,
  ExternalLink,
  Copy,
  Edit3,
  CornerUpRight,
  Trash2,
  FileText,
  Save,
  Plus,
  Layers,
  Shield,
  Lock,
  LockOpen,
  Hash,
  SlidersHorizontal,
  Clock,
  Upload,
} from 'lucide-react';
import { CustomMetadataMap } from '../../types/bookmark';

function parseTagsCsv(raw: string): string[] {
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

export const BookmarkDetailsPanel: React.FC = () => {
  const {
    tree,
    selectedNode,
    setSelectedNodeId,
    openBookmark,
    openAllFolderTabs,
    unlockedFolderIds,
    openUnlockDialog,
    lockFolder,
    isIncognito,
    toggleFavorite,
    openMoveDialog,
    openRenameDialog,
    openDeleteDialog,
    openNoteDialog,
    openExportModal,
    updateBookmarkNote,
    updateBookmarkTags,
    updateNodeCustomMeta,
    addToast,
  } = useBookmarks();

  const [isEditingNote, setIsEditingNote] = React.useState(false);
  const [inlineNote, setInlineNote] = React.useState('');

  const [isEditingTags, setIsEditingTags] = React.useState(false);
  const [inlineTags, setInlineTags] = React.useState('');

  const [newMetaKey, setNewMetaKey] = React.useState('');
  const [newMetaValue, setNewMetaValue] = React.useState('');

  React.useEffect(() => {
    if (selectedNode) {
      setInlineNote(selectedNode.note || '');
      setIsEditingNote(false);
      setInlineTags((selectedNode.tags || []).join(', '));
      setIsEditingTags(false);
      setNewMetaKey('');
      setNewMetaValue('');
    }
  }, [selectedNode?.id, selectedNode?.note, selectedNode?.tags]);

  if (!selectedNode) return null;

  const isFolder = selectedNode.type === 'folder';
  const lockingAncestor = getLockingAncestor(tree, selectedNode.id, unlockedFolderIds);
  const path = getNodePath(tree, selectedNode.id);
  const breadcrumb = path.map(p => p.title).join(' / ');
  const faviconSrc = !isFolder ? getFaviconUrl(selectedNode.url, selectedNode.favicon) : undefined;
  const cleanUrl = !isFolder ? formatUrlPreview(selectedNode.url) : '';
  const directFolderLinks =
    isFolder && !lockingAncestor
      ? collectFolderBookmarks(selectedNode, false, unlockedFolderIds).length
      : 0;
  const totalFolderLinks =
    isFolder && !lockingAncestor
      ? collectFolderBookmarks(selectedNode, true, unlockedFolderIds).length
      : 0;

  const dateAddedStr = selectedNode.dateAdded
    ? new Date(selectedNode.dateAdded).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : 'Unknown';

  const dateModifiedStr = selectedNode.dateModified
    ? new Date(selectedNode.dateModified).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : dateAddedStr;

  const metaEntries = Object.entries(selectedNode.customMeta || {});

  const handleAddMetaEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    const k = newMetaKey.trim();
    const v = newMetaValue.trim();
    if (!k || !v) return;
    const nextMeta: CustomMetadataMap = {
      ...(selectedNode.customMeta || {}),
      [k]: v,
    };
    await updateNodeCustomMeta(selectedNode.id, nextMeta);
    setNewMetaKey('');
    setNewMetaValue('');
  };

  const handleRemoveMetaEntry = async (keyToRemove: string) => {
    const nextMeta: CustomMetadataMap = { ...(selectedNode.customMeta || {}) };
    delete nextMeta[keyToRemove];
    await updateNodeCustomMeta(selectedNode.id, nextMeta);
  };

  const handleCopyUrl = () => {
    if (selectedNode.url) {
      navigator.clipboard.writeText(selectedNode.url);
      addToast('URL copied to clipboard', 'info');
    }
  };

  if (lockingAncestor) {
    return (
      <aside
        id="bookmark-details-panel"
        className="w-80 border-l border-slate-200 bg-white dark:border-slate-800/80 dark:bg-slate-950/90 flex flex-col shrink-0 h-[calc(100vh-3.5rem)] select-none text-xs text-slate-700 dark:text-slate-300 animate-in slide-in-from-right-4 duration-150"
      >
        <div className="p-4 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
          <span className="text-[11px] font-bold text-violet-700 dark:text-violet-400 tracking-wide flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>Secret Folder</span>
          </span>
          <button
            id="close-details-panel-btn"
            type="button"
            onClick={() => setSelectedNodeId(null)}
            className="p-1 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 p-5 flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-violet-100 border border-violet-200 text-violet-600 dark:bg-violet-500/15 dark:border-violet-500/30 dark:text-violet-400 flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {lockingAncestor.title}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              This secret folder is password-protected. Unlock it to view its bookmarks, subfolders, counts, and management actions.
            </p>
          </div>
          <div className="flex flex-col gap-2 w-full max-w-[200px]">
            <button
              id="details-unlock-secret-folder-btn"
              type="button"
              onClick={() => openUnlockDialog(lockingAncestor)}
              className="w-full justify-center px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors shadow-xs flex items-center gap-1.5"
            >
              <LockOpen className="w-3.5 h-3.5" />
              <span>Unlock Secret Folder</span>
            </button>
            <button
              id="details-export-locked-folder-btn"
              type="button"
              onClick={() => openExportModal(selectedNode.id)}
              className="w-full justify-center px-4 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-200 text-xs font-semibold transition-colors flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Export Folder</span>
            </button>
          </div>
        </div>
      </aside>
    );
  }

  return (
    <aside
      id="bookmark-details-panel"
      className="w-80 border-l border-slate-200 bg-white dark:border-slate-800/80 dark:bg-slate-950/90 flex flex-col shrink-0 h-[calc(100vh-3.5rem)] select-none text-xs text-slate-700 dark:text-slate-300 animate-in slide-in-from-right-4 duration-150"
    >
      {/* Panel Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tracking-wide">
          {isFolder
            ? selectedNode.isSecret
              ? 'Secret Folder Details'
              : 'Folder Details'
            : 'Bookmark Details'}
        </span>
        <button
          id="close-details-panel-btn"
          type="button"
          onClick={() => setSelectedNodeId(null)}
          className="p-1 rounded-md text-slate-400 hover:text-slate-800 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {/* Favicon & Title */}
        <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200 dark:bg-slate-900/70 dark:border-slate-800">
          <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 dark:bg-slate-800 dark:border-transparent flex items-center justify-center shrink-0 overflow-hidden">
            {isFolder ? (
              selectedNode.isSecret ? (
                <LockOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Folder className="w-4 h-4 text-amber-500 dark:text-amber-400" />
              )
            ) : faviconSrc ? (
              <img
                src={faviconSrc}
                alt=""
                className="w-4 h-4 object-contain"
                referrerPolicy="no-referrer"
              />
            ) : (
              <Globe className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm break-words">
              {selectedNode.title}
            </h3>
            {isFolder && selectedNode.isSecret && (
              <p className="text-[11px] text-emerald-700 dark:text-emerald-400 mt-0.5 font-medium">
                Secret Folder · Unlocked
              </p>
            )}
            {cleanUrl && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {cleanUrl}
              </p>
            )}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2">
          {isFolder && selectedNode.isSecret && (
            <button
              id="details-lock-secret-folder-btn"
              type="button"
              onClick={() => lockFolder(selectedNode.id)}
              className="col-span-2 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-violet-300 bg-violet-50 hover:bg-violet-100 text-violet-800 dark:border-violet-500/40 dark:bg-violet-500/15 dark:hover:bg-violet-500/25 dark:text-violet-300 font-semibold transition-colors"
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Lock Secret Folder</span>
            </button>
          )}

          {isFolder && totalFolderLinks > 0 && (
            <>
              <button
                id="details-open-all-tabs-btn"
                type="button"
                onClick={() =>
                  openAllFolderTabs(selectedNode.id, {
                    includeSubfolders: directFolderLinks === 0,
                  })
                }
                className={`${
                  !isIncognito ? 'col-span-1' : 'col-span-2'
                } flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white font-medium transition-colors shadow-xs`}
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate tabular-nums">
                  Open All ({directFolderLinks > 0 ? directFolderLinks : totalFolderLinks})
                </span>
              </button>
              {!isIncognito && (
                <button
                  id="details-open-incognito-tabs-btn"
                  type="button"
                  onClick={() =>
                    openAllFolderTabs(selectedNode.id, {
                      includeSubfolders: directFolderLinks === 0,
                      incognito: true,
                    })
                  }
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-violet-300 bg-violet-50 hover:bg-violet-100 text-violet-700 dark:border-violet-500/40 dark:bg-violet-500/15 dark:hover:bg-violet-500/25 dark:text-violet-300 font-medium transition-colors"
                >
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">Incognito</span>
                </button>
              )}
              {totalFolderLinks > directFolderLinks && directFolderLinks > 0 && (
                <button
                  id="details-open-recursive-tabs-btn"
                  type="button"
                  onClick={() =>
                    openAllFolderTabs(selectedNode.id, { includeSubfolders: true })
                  }
                  className="col-span-2 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg border border-sky-300 bg-sky-50 hover:bg-sky-100 text-sky-800 dark:border-cyan-500/30 dark:bg-cyan-500/10 dark:hover:bg-cyan-500/20 dark:text-cyan-300 font-medium transition-colors tabular-nums"
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>Open All + Subfolders ({totalFolderLinks} tabs)</span>
                </button>
              )}
            </>
          )}

          {!isFolder && (
            <>
              <button
                type="button"
                onClick={() => openBookmark(selectedNode.url, true, selectedNode.id)}
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white font-medium transition-colors shadow-xs"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Link</span>
              </button>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-200 font-medium transition-colors"
              >
                <Copy className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                <span>Copy URL</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => openRenameDialog(selectedNode)}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-200 font-medium transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
            <span>Rename</span>
          </button>

          <button
            type="button"
            onClick={() => openMoveDialog(selectedNode)}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800 dark:text-slate-200 font-medium transition-colors"
          >
            <CornerUpRight className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Move</span>
          </button>

          {isFolder && (
            <button
              id="details-export-folder-btn"
              type="button"
              onClick={() => openExportModal(selectedNode.id)}
              className="col-span-2 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:hover:bg-emerald-500/20 dark:text-emerald-300 font-semibold transition-colors"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Export Folder</span>
            </button>
          )}

          {!isFolder && (
            <button
              id="details-note-btn"
              type="button"
              onClick={() => openNoteDialog(selectedNode)}
              className="col-span-2 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:hover:bg-amber-500/20 dark:text-amber-300 font-medium transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>{selectedNode.note ? 'Edit Bookmark Note' : 'Add Note to Bookmark'}</span>
            </button>
          )}
        </div>

        {/* Metadata Details List */}
        <div className="space-y-3 pt-2">
          {/* Notes Card for Bookmark Links */}
          {!isFolder && (
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/80 dark:border-slate-800/80 dark:bg-slate-900/60 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-wide text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                  <FileText className="w-3 h-3" />
                  <span>Personal Note</span>
                </span>
                {!isEditingNote && (
                  <button
                    type="button"
                    onClick={() => {
                      setInlineNote(selectedNode.note || '');
                      setIsEditingNote(true);
                    }}
                    className="text-[11px] font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                  >
                    {selectedNode.note ? 'Edit' : '+ Add Note'}
                  </button>
                )}
              </div>

              {isEditingNote ? (
                <div className="space-y-2">
                  <textarea
                    rows={4}
                    value={inlineNote}
                    onChange={e => setInlineNote(e.target.value)}
                    placeholder="Write a personal note for this link..."
                    className="w-full p-2 text-xs rounded-lg border border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500 transition-colors resize-y"
                    autoFocus
                  />
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsEditingNote(false)}
                      className="px-2.5 py-1 text-[11px] rounded font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await updateBookmarkNote(selectedNode.id, inlineNote);
                        setIsEditingNote(false);
                      }}
                      className="px-3 py-1 text-[11px] rounded font-semibold bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white transition-colors flex items-center gap-1"
                    >
                      <Save className="w-3 h-3" />
                      <span>Save</span>
                    </button>
                  </div>
                </div>
              ) : selectedNode.note ? (
                <div
                  onClick={() => {
                    setInlineNote(selectedNode.note || '');
                    setIsEditingNote(true);
                  }}
                  className="p-2.5 rounded-lg border border-amber-200 bg-amber-50/80 hover:bg-amber-100/70 dark:border-amber-500/25 dark:bg-amber-500/5 dark:hover:bg-amber-500/10 cursor-pointer transition-colors group"
                  title="Click to edit note"
                >
                  <p className="text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed group-hover:text-slate-950 dark:group-hover:text-white">
                    {selectedNode.note}
                  </p>
                  {selectedNode.noteModified && (
                    <p className="text-[10px] text-slate-500 mt-2 font-mono">
                      Updated{' '}
                      {new Date(selectedNode.noteModified).toLocaleDateString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setInlineNote('');
                    setIsEditingNote(true);
                  }}
                  className="w-full text-left p-2.5 rounded-lg border border-dashed border-slate-300 hover:border-slate-400 bg-white hover:bg-slate-50 text-slate-500 hover:text-slate-800 dark:border-slate-800 dark:hover:border-slate-700 dark:bg-slate-950/40 dark:hover:bg-slate-900/40 dark:text-slate-400 dark:hover:text-slate-200 transition-all text-xs flex items-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  <span>Click to add a note to this link...</span>
                </button>
              )}
            </div>
          )}

          {/* Tags Section for Bookmarks */}
          {!isFolder && (
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/80 dark:border-slate-800/80 dark:bg-slate-900/60 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-wide text-cyan-700 dark:text-cyan-400 flex items-center gap-1.5">
                  <Hash className="w-3 h-3" />
                  <span>Tags</span>
                </span>
                {!isEditingTags && (
                  <button
                    id="details-edit-tags-btn"
                    type="button"
                    onClick={() => {
                      setInlineTags((selectedNode.tags || []).join(', '));
                      setIsEditingTags(true);
                    }}
                    className="text-[11px] font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300 transition-colors"
                  >
                    {selectedNode.tags?.length ? 'Edit' : '+ Add Tags'}
                  </button>
                )}
              </div>

              {isEditingTags ? (
                <div className="space-y-2">
                  <input
                    id="details-tags-input"
                    type="text"
                    value={inlineTags}
                    onChange={e => setInlineTags(e.target.value)}
                    placeholder="Comma-separated: react, docs, guide"
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder-slate-500"
                    autoFocus
                  />
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsEditingTags(false)}
                      className="px-2.5 py-1 text-[11px] rounded font-medium border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      id="details-save-tags-btn"
                      type="button"
                      onClick={async () => {
                        await updateBookmarkTags(selectedNode.id, parseTagsCsv(inlineTags));
                        setIsEditingTags(false);
                      }}
                      className="px-3 py-1 text-[11px] rounded font-semibold bg-blue-600 hover:bg-blue-700 dark:hover:bg-blue-500 text-white flex items-center gap-1"
                    >
                      <Save className="w-3 h-3" />
                      <span>Save</span>
                    </button>
                  </div>
                </div>
              ) : selectedNode.tags && selectedNode.tags.length > 0 ? (
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-medium text-cyan-700 dark:text-cyan-400">
                  {selectedNode.tags.map(tag => (
                    <span key={tag} className="font-mono">
                      #{tag}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-500 italic">No tags assigned</p>
              )}
            </div>
          )}

          {!isFolder && selectedNode.url && (
            <div>
              <span className="text-[11px] font-semibold tracking-wide text-slate-500 block mb-1">
                Full URL
              </span>
              <a
                href={selectedNode.url}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-blue-600 hover:underline dark:text-blue-400 break-all block p-2 rounded-lg bg-slate-50 border border-slate-200 dark:bg-slate-950/60 dark:border-slate-800/80 font-mono"
              >
                {selectedNode.url}
              </a>
            </div>
          )}

          <div>
            <span className="text-[11px] font-semibold tracking-wide text-slate-500 block mb-1">
              Folder Location
            </span>
            <div className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 dark:bg-slate-950/60 dark:border-slate-800/80 dark:text-slate-300">
              <Folder className="w-3.5 h-3.5 text-amber-500 dark:text-amber-400 shrink-0" />
              <span className="truncate">{breadcrumb || 'Root'}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 dark:bg-slate-950/60 dark:border-slate-800/80 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                <Calendar className="w-3.5 h-3.5" />
                <span>Added</span>
              </div>
              <p className="text-slate-900 dark:text-white font-medium text-[11px] truncate tabular-nums">
                {dateAddedStr}
              </p>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 dark:bg-slate-950/60 dark:border-slate-800/80 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                <Clock className="w-3.5 h-3.5" />
                <span>Modified</span>
              </div>
              <p className="text-slate-900 dark:text-white font-medium text-[11px] truncate tabular-nums">
                {dateModifiedStr}
              </p>
            </div>

            {!isFolder && (
              <div className="col-span-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 dark:bg-slate-950/60 dark:border-slate-800/80 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                  <Eye className="w-3.5 h-3.5" />
                  <span>Visits</span>
                </div>
                <p className="text-slate-900 dark:text-white font-medium text-[11px] tabular-nums">
                  {selectedNode.visitCount || 0} times
                </p>
              </div>
            )}
          </div>

          {/* Custom Metadata Editor */}
          <div className="p-3 rounded-xl border border-slate-200 bg-slate-50/80 dark:border-slate-800/80 dark:bg-slate-900/60 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold tracking-wide text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3 h-3 text-indigo-500 dark:text-indigo-400" />
                <span>Custom Metadata</span>
              </span>
              <span className="text-[10px] text-slate-500 tabular-nums">
                {metaEntries.length} {metaEntries.length === 1 ? 'field' : 'fields'}
              </span>
            </div>

            {metaEntries.length > 0 && (
              <div className="space-y-1.5">
                {metaEntries.map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-md bg-white border border-slate-200 dark:bg-slate-950/70 dark:border-slate-800 text-[11px]"
                  >
                    <div className="min-w-0 flex-1 truncate">
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                        {k}:
                      </span>{' '}
                      <span className="text-slate-600 dark:text-slate-400">{String(v)}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveMetaEntry(k)}
                      className="text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 shrink-0"
                      title="Remove metadata field"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddMetaEntry} className="flex items-center gap-1.5">
              <input
                id="details-meta-key-input"
                type="text"
                value={newMetaKey}
                onChange={e => setNewMetaKey(e.target.value)}
                placeholder="Key"
                className="w-24 px-2 py-1 text-[11px] rounded border border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500"
              />
              <input
                id="details-meta-value-input"
                type="text"
                value={newMetaValue}
                onChange={e => setNewMetaValue(e.target.value)}
                placeholder="Value"
                className="flex-1 min-w-0 px-2 py-1 text-[11px] rounded border border-slate-300 bg-white text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder-slate-500"
              />
              <button
                id="details-meta-add-btn"
                type="submit"
                disabled={!newMetaKey.trim() || !newMetaValue.trim()}
                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-40 text-white transition-colors"
                title="Add custom metadata field"
              >
                <Plus className="w-3 h-3" />
              </button>
            </form>
          </div>

          {!isFolder && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => toggleFavorite(selectedNode.id)}
                className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border font-medium transition-colors ${
                  selectedNode.favorite
                    ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20'
                    : 'border-slate-300 bg-white text-slate-700 hover:text-slate-950 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800'
                }`}
              >
                <Star
                  className={`w-4 h-4 ${
                    selectedNode.favorite
                      ? 'fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400'
                      : ''
                  }`}
                />
                <span>{selectedNode.favorite ? 'Favorited' : 'Mark as Favorite'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Delete Destructive Footer */}
      <div className="p-4 border-t border-slate-200 bg-slate-50/80 dark:border-slate-800/80 dark:bg-slate-950/60">
        <button
          id="details-delete-btn"
          type="button"
          onClick={() => openDeleteDialog(selectedNode)}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 hover:text-rose-800 dark:border-red-900/40 dark:bg-red-950/20 dark:text-red-400 dark:hover:bg-red-900/30 dark:hover:text-red-300 font-medium transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete {isFolder ? 'Folder' : 'Bookmark'}</span>
        </button>
      </div>
    </aside>
  );
};
