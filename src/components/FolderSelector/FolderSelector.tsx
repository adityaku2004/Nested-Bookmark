import React, { useMemo } from 'react';
import { BookmarkNode } from '../../types/bookmark';
import { getAllFolders } from '../../utils/treeUtils';
import { Folder, ChevronRight, Check, Layers } from 'lucide-react';

interface FolderSelectorProps {
  tree: BookmarkNode[];
  selectedFolderId: string | null;
  onSelectFolder: (folderId: string | null) => void;
  excludeNodeId?: string; // e.g. when moving, cannot move inside this folder or its subfolders
  allowRootLevel?: boolean;
}

export const FolderSelector: React.FC<FolderSelectorProps> = ({
  tree,
  selectedFolderId,
  onSelectFolder,
  excludeNodeId,
  allowRootLevel = true,
}) => {
  const folders = useMemo(() => {
    return getAllFolders(tree, excludeNodeId);
  }, [tree, excludeNodeId]);

  if (folders.length === 0 && !allowRootLevel) {
    return (
      <div className="p-3 text-center text-xs text-slate-400 bg-slate-900/50 rounded-lg border border-slate-800">
        No destination folders available
      </div>
    );
  }

  return (
    <div
      id="folder-selector-container"
      className="max-h-56 overflow-y-auto rounded-lg border border-slate-800/80 bg-slate-950/70 p-1.5 space-y-0.5 custom-scrollbar"
    >
      {allowRootLevel && (
        <button
          id="folder-option-root-level"
          type="button"
          onClick={() => onSelectFolder(null)}
          className={`w-full group flex items-center justify-between px-2.5 py-1.5 rounded-md text-xs font-medium transition-all text-left mb-1 ${
            selectedFolderId === null
              ? 'bg-cyan-600/20 text-cyan-300 border border-cyan-500/40 font-semibold shadow-sm'
              : 'text-cyan-400/90 hover:bg-slate-800/60 hover:text-cyan-300 border border-dashed border-cyan-500/30 bg-cyan-950/20'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Layers className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="truncate">Top Level / Root Directory</span>
            <span className="text-[9px] uppercase px-1 py-0.2 rounded bg-cyan-500/20 text-cyan-300 font-bold tracking-wider">
              Root
            </span>
          </div>
          {selectedFolderId === null && (
            <span className="flex items-center gap-1 text-[11px] text-cyan-400 shrink-0 font-semibold">
              <Check className="w-3.5 h-3.5" />
              Selected
            </span>
          )}
        </button>
      )}

      {folders.map(folder => {
        const isSelected = folder.id === selectedFolderId;
        const indentPadding = folder.depth * 16 + 8;

        return (
          <button
            key={folder.id}
            id={`folder-option-${folder.id}`}
            type="button"
            onClick={() => onSelectFolder(folder.id)}
            style={{ paddingLeft: `${indentPadding}px` }}
            className={`w-full group flex items-center justify-between pr-3 py-1.5 rounded-md text-xs font-medium transition-all text-left ${
              isSelected
                ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                : 'text-slate-300 hover:bg-slate-800/60 hover:text-slate-100 border border-transparent'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {folder.depth > 0 ? (
                <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              ) : null}
              <Folder
                className={`w-3.5 h-3.5 shrink-0 ${
                  isSelected ? 'text-blue-400' : 'text-slate-400 group-hover:text-blue-400'
                }`}
              />
              <span className="truncate">{folder.title}</span>
              {folder.depth === 0 && (
                <span className="text-[9px] text-slate-500 uppercase px-1 rounded bg-slate-900 border border-slate-800">
                  Root
                </span>
              )}
            </div>

            {isSelected && (
              <span className="flex items-center gap-1 text-[11px] text-blue-400 shrink-0 font-semibold">
                <Check className="w-3.5 h-3.5" />
                Selected
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};
