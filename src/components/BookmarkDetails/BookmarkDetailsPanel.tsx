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
} from 'lucide-react';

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
    updateBookmarkNote,
    addToast,
  } = useBookmarks();

  const [isEditingNote, setIsEditingNote] = React.useState(false);
  const [inlineNote, setInlineNote] = React.useState('');

  React.useEffect(() => {
    if (selectedNode) {
      setInlineNote(selectedNode.note || '');
      setIsEditingNote(false);
    }
  }, [selectedNode?.id, selectedNode?.note]);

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

  const dateModStr = selectedNode.dateModified
    ? new Date(selectedNode.dateModified).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : dateAddedStr;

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
        className="w-80 border-l border-slate-800/80 bg-slate-950/90 flex flex-col shrink-0 h-[calc(100vh-3.5rem)] select-none text-xs text-slate-300 animate-in slide-in-from-right-4 duration-150"
      >
        <div className="p-4 border-b border-slate-800/80 flex items-center justify-between">
          <span className="text-[11px] font-bold text-violet-400 uppercase tracking-wider flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>Secret Folder</span>
          </span>
          <button
            id="close-details-panel-btn"
            type="button"
            onClick={() => setSelectedNodeId(null)}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 p-5 flex flex-col items-center justify-center text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-400">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-white">{lockingAncestor.title}</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              This secret folder is password-protected. Unlock it to view its bookmarks, subfolders, counts, and management actions.
            </p>
          </div>
          <button
            id="details-unlock-secret-folder-btn"
            type="button"
            onClick={() => openUnlockDialog(lockingAncestor)}
            className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold transition-colors shadow-sm shadow-violet-950/40 flex items-center gap-1.5"
          >
            <LockOpen className="w-3.5 h-3.5" />
            <span>Unlock Secret Folder</span>
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside
      id="bookmark-details-panel"
      className="w-80 border-l border-slate-800/80 bg-slate-950/90 flex flex-col shrink-0 h-[calc(100vh-3.5rem)] select-none text-xs text-slate-300 animate-in slide-in-from-right-4 duration-150"
    >
      {/* Panel Header */}
      <div className="p-4 border-b border-slate-800/80 flex items-center justify-between">
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
          {isFolder ? (selectedNode.isSecret ? 'Secret Folder Details' : 'Folder Details') : 'Bookmark Details'}
        </span>
        <button
          id="close-details-panel-btn"
          type="button"
          onClick={() => setSelectedNodeId(null)}
          className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {/* Favicon & Title */}
        <div className="flex items-start gap-3 p-3 rounded-xl bg-slate-900/70 border border-slate-800">
          <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center shrink-0 overflow-hidden">
            {isFolder ? (
              selectedNode.isSecret ? (
                <LockOpen className="w-4 h-4 text-emerald-400" />
              ) : (
                <Folder className="w-4 h-4 text-amber-400" />
              )
            ) : faviconSrc ? (
              <img
                src={faviconSrc}
                alt=""
                className="w-4 h-4 object-contain"
                referrerPolicy="no-referrer"
              />
            ) : (
              <Globe className="w-4 h-4 text-blue-400" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-white text-sm break-words">
              {selectedNode.title}
            </h3>
            {isFolder && selectedNode.isSecret && (
              <p className="text-[11px] text-emerald-400 mt-0.5 font-medium">
                Secret Folder · Unlocked
              </p>
            )}
            {cleanUrl && (
              <p className="text-[11px] text-slate-400 truncate mt-0.5">{cleanUrl}</p>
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
              className="col-span-2 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-violet-500/40 bg-violet-500/15 hover:bg-violet-500/25 text-violet-300 font-semibold transition-colors"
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
                } flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors shadow-sm shadow-blue-900/30`}
              >
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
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
                  className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-violet-500/40 bg-violet-500/15 hover:bg-violet-500/25 text-violet-300 font-medium transition-colors"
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
                  className="col-span-2 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg border border-cyan-500/30 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 font-medium transition-colors"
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
                onClick={() => openBookmark(selectedNode.url, true)}
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors shadow-sm shadow-blue-900/30"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Link</span>
              </button>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 font-medium transition-colors"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy URL</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => openRenameDialog(selectedNode)}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 font-medium transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5 text-slate-400" />
            <span>Rename</span>
          </button>

          <button
            type="button"
            onClick={() => openMoveDialog(selectedNode)}
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-slate-700 bg-slate-900 hover:bg-slate-800 text-slate-200 font-medium transition-colors"
          >
            <CornerUpRight className="w-3.5 h-3.5 text-indigo-400" />
            <span>Move</span>
          </button>

          {!isFolder && (
            <button
              id="details-note-btn"
              type="button"
              onClick={() => openNoteDialog(selectedNode)}
              className="col-span-2 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 font-medium transition-colors"
            >
              <FileText className="w-3.5 h-3.5 text-amber-400" />
              <span>{selectedNode.note ? 'Edit Bookmark Note' : 'Add Note to Bookmark'}</span>
            </button>
          )}
        </div>

        {/* Metadata Details List */}
        <div className="space-y-3 pt-2">
          {/* Notes Card for Bookmark Links */}
          {!isFolder && (
            <div className="p-3 rounded-xl border border-slate-800/80 bg-slate-900/60 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] uppercase font-bold tracking-wider text-amber-400 flex items-center gap-1.5">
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
                    className="text-[11px] font-medium text-blue-400 hover:text-blue-300 transition-colors"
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
                    className="w-full p-2 text-xs rounded-lg border border-slate-700 bg-slate-950 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-colors resize-y"
                    autoFocus
                  />
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsEditingNote(false)}
                      className="px-2.5 py-1 text-[11px] rounded font-medium border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await updateBookmarkNote(selectedNode.id, inlineNote);
                        setIsEditingNote(false);
                      }}
                      className="px-3 py-1 text-[11px] rounded font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors flex items-center gap-1"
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
                  className="p-2.5 rounded-lg border border-amber-500/25 bg-amber-500/5 hover:bg-amber-500/10 cursor-pointer transition-colors group"
                  title="Click to edit note"
                >
                  <p className="text-xs text-slate-200 whitespace-pre-wrap leading-relaxed group-hover:text-white">
                    {selectedNode.note}
                  </p>
                  {selectedNode.noteModified && (
                    <p className="text-[10px] text-slate-500 mt-2 font-mono">
                      Updated {new Date(selectedNode.noteModified).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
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
                  className="w-full text-left p-2.5 rounded-lg border border-dashed border-slate-800 hover:border-slate-700 bg-slate-950/40 hover:bg-slate-900/40 text-slate-400 hover:text-slate-200 transition-all text-xs flex items-center gap-2"
                >
                  <Plus className="w-3.5 h-3.5 text-amber-400" />
                  <span>Click to add a note to this link...</span>
                </button>
              )}
            </div>
          )}
          {!isFolder && selectedNode.url && (
            <div>
              <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 block mb-1">
                Full URL
              </span>
              <a
                href={selectedNode.url}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-blue-400 hover:underline break-all block p-2 rounded-lg bg-slate-950/60 border border-slate-800/80 font-mono"
              >
                {selectedNode.url}
              </a>
            </div>
          )}

          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-slate-500 block mb-1">
              Folder Location
            </span>
            <div className="flex items-center gap-1.5 p-2 rounded-lg bg-slate-950/60 border border-slate-800/80 text-xs text-slate-300">
              <Folder className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">{breadcrumb || 'Root'}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                <Calendar className="w-3.5 h-3.5" />
                <span>Added</span>
              </div>
              <p className="text-white font-medium text-[11px] truncate">{dateAddedStr}</p>
            </div>

            <div className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80 space-y-1">
              <div className="flex items-center gap-1.5 text-slate-500 text-[11px]">
                <Eye className="w-3.5 h-3.5" />
                <span>Visits</span>
              </div>
              <p className="text-white font-medium text-[11px]">{selectedNode.visitCount || 0} times</p>
            </div>
          </div>

          {!isFolder && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => toggleFavorite(selectedNode.id)}
                className={`w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border font-medium transition-colors ${
                  selectedNode.favorite
                    ? 'border-amber-500/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                    : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Star
                  className={`w-4 h-4 ${selectedNode.favorite ? 'fill-amber-400 text-amber-400' : ''}`}
                />
                <span>{selectedNode.favorite ? 'Favorited' : 'Mark as Favorite'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Delete Destructive Footer */}
      <div className="p-4 border-t border-slate-800/80 bg-slate-950/60">
        <button
          id="details-delete-btn"
          type="button"
          onClick={() => openDeleteDialog(selectedNode)}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg border border-red-900/40 bg-red-950/20 text-red-400 hover:bg-red-900/30 hover:text-red-300 font-medium transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete {isFolder ? 'Folder' : 'Bookmark'}</span>
        </button>
      </div>
    </aside>
  );
};
