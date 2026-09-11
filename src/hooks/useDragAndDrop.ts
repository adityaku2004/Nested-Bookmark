import React, { useState } from 'react';
import { BookmarkNode, DropPosition } from '../types/bookmark';
import { useBookmarks } from '../contexts/BookmarkContext';

export function useDragAndDrop() {
  const { setDragItem, handleDrop } = useBookmarks();
  const [currentOverId, setCurrentOverId] = useState<string | null>(null);
  const [currentPosition, setCurrentPosition] = useState<DropPosition | null>(null);

  const handleDragStart = (e: React.DragEvent, node: BookmarkNode) => {
    e.stopPropagation();
    e.dataTransfer.setData('text/plain', node.id);
    e.dataTransfer.effectAllowed = 'move';
    setDragItem({
      id: node.id,
      type: node.type,
      title: node.title,
      parentId: node.parentId,
    });
  };

  const handleDragOver = (e: React.DragEvent, node: BookmarkNode) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';

    const rect = e.currentTarget.getBoundingClientRect();
    const offsetY = e.clientY - rect.top;
    const height = rect.height;

    let position: DropPosition;

    if (node.type === 'folder') {
      if (offsetY < height * 0.25) {
        position = 'before';
      } else if (offsetY > height * 0.75) {
        position = 'after';
      } else {
        position = 'inside';
      }
    } else {
      if (offsetY < height * 0.5) {
        position = 'before';
      } else {
        position = 'after';
      }
    }

    setCurrentOverId(node.id);
    setCurrentPosition(position);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    // Only reset if leaving this element
    setCurrentOverId(null);
    setCurrentPosition(null);
  };

  const onDrop = async (e: React.DragEvent, targetNode: BookmarkNode) => {
    e.preventDefault();
    e.stopPropagation();

    const sourceId = e.dataTransfer.getData('text/plain');
    if (sourceId && currentPosition) {
      await handleDrop(sourceId, targetNode.id, currentPosition);
    }

    setCurrentOverId(null);
    setCurrentPosition(null);
    setDragItem(null);
  };

  const handleDragEnd = () => {
    setCurrentOverId(null);
    setCurrentPosition(null);
    setDragItem(null);
  };

  return {
    handleDragStart,
    handleDragOver,
    handleDragLeave,
    onDrop,
    handleDragEnd,
    currentOverId,
    currentPosition,
  };
}
