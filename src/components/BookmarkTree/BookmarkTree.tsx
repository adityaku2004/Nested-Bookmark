import React from 'react';
import { BookmarkNode } from '../../types/bookmark';
import { BookmarkFolder } from './BookmarkFolder';
import { BookmarkItem } from './BookmarkItem';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { EmptyState } from '../EmptyState/EmptyState';
import { flattenBookmarks, isFolderLocked } from '../../utils/treeUtils';

interface BookmarkTreeProps {
  nodes: BookmarkNode[];
}

export const BookmarkTree: React.FC<BookmarkTreeProps> = ({ nodes }) => {
  const {
    openContextMenu,
    activeFilter,
    unlockedFolderIds,
    handleDrop,
  } = useBookmarks();

  // If a filter is active, display a specialized flat list with breadcrumbs
  if (activeFilter !== 'all') {
    const allBookmarks = flattenBookmarks(nodes, unlockedFolderIds);

    let filteredBookmarks = allBookmarks;
    if (activeFilter === 'favorites') {
      filteredBookmarks = allBookmarks.filter(b => b.favorite);
    } else if (activeFilter === 'recent') {
      filteredBookmarks = [...allBookmarks].sort(
        (a, b) => (b.dateAdded || 0) - (a.dateAdded || 0)
      );
    } else if (activeFilter === 'visited') {
      filteredBookmarks = [...allBookmarks].sort(
        (a, b) => (b.visitCount || 0) - (a.visitCount || 0)
      );
    }

    if (filteredBookmarks.length === 0) {
      if (activeFilter === 'favorites') {
        return <EmptyState type="empty-favorites" />;
      }
      return <EmptyState type="empty-library" />;
    }

    return (
      <div
        id="filtered-bookmark-list"
        className="space-y-0.5 p-2"
        onContextMenu={e => openContextMenu(e, null, true)}
      >
        <div className="px-2 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wider flex items-center justify-between border-b border-slate-200 dark:border-slate-800/80 mb-2">
          <span>
            {activeFilter === 'favorites' && 'Favorite Bookmarks'}
            {activeFilter === 'recent' && 'Recently Added Bookmarks'}
            {activeFilter === 'visited' && 'Most Visited Bookmarks'}
          </span>
          <span className="text-[11px] font-normal tabular-nums text-slate-500">
            {filteredBookmarks.length} {filteredBookmarks.length === 1 ? 'bookmark' : 'bookmarks'}
          </span>
        </div>

        {filteredBookmarks.map(item => (
          <BookmarkItem key={item.id} node={item} depth={0} />
        ))}
      </div>
    );
  }

  if (nodes.length === 0) {
    return <EmptyState type="empty-library" />;
  }

  // Handle dropping onto root container (find first unlocked root folder)
  const firstUnlockedRoot = nodes.find(
    n => n.type === 'folder' && !isFolderLocked(n, unlockedFolderIds)
  );

  const handleRootDragOver = (e: React.DragEvent) => {
    if (!firstUnlockedRoot) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleRootDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const sourceId = e.dataTransfer.getData('text/plain');
    if (sourceId && firstUnlockedRoot) {
      await handleDrop(sourceId, firstUnlockedRoot.id, 'inside');
    }
  };

  return (
    <div
      id="bookmark-tree-root"
      onDragOver={handleRootDragOver}
      onDrop={handleRootDrop}
      onContextMenu={e => openContextMenu(e, null, true)}
      className="p-2 min-h-[350px] select-none"
    >
      {nodes.map((node, idx) => {
        const isLast = idx === nodes.length - 1;
        if (node.type === 'folder') {
          return <BookmarkFolder key={node.id} node={node} depth={0} isLast={isLast} />;
        }
        return <BookmarkItem key={node.id} node={node} depth={0} isLast={isLast} />;
      })}
    </div>
  );
};
