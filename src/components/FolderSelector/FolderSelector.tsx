import React, { useMemo } from 'react';
import { BookmarkNode } from '../../types/bookmark';
import { getAllFolders } from '../../utils/treeUtils';
import { Folder, ChevronRight, Check } from 'lucide-react';

interface FolderSelectorProps {
  tree: BookmarkNode[];
  selectedFolderId: string | null;
  onSelectFolder: (folderId: string) => void;
  excludeNodeId?: string; // e.g. when moving, cannot move inside this folder or its subfolders
}

export const FolderSelector: React.FC<FolderSelectorProps> = ({
  tree,
  selectedFolderId,
  onSelectFolder,
  excludeNodeId,
}) => {
  const folders = useMemo(() => {
    return getAllFolders(tree, excludeNodeId);
  }, [tree, excludeNodeId]);

  if (folders.length === 0) {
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
