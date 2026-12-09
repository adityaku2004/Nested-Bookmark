import { BookmarkNode, FolderOption } from '../types/bookmark';

/**
 * Recursively find a node by its ID in the bookmark tree.
 */
export function findNodeById(nodes: BookmarkNode[], id: string): BookmarkNode | null {
  for (const node of nodes) {
    if (node.id === id) return node;
    if (node.children && node.children.length > 0) {
      const found = findNodeById(node.children, id);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Recursively find the parent node of a given child ID.
 */
export function findParentNode(nodes: BookmarkNode[], childId: string): BookmarkNode | null {
  for (const node of nodes) {
    if (node.children) {
      if (node.children.some(c => c.id === childId)) {
        return node;
      }
      const found = findParentNode(node.children, childId);
      if (found) return found;
    }
  }
  return null;
}

/**
 * Get the breadcrumb path of a node (e.g. ["Bookmarks", "Development", "React"])
 */
export function getNodePath(nodes: BookmarkNode[], id: string): BookmarkNode[] {
  const path: BookmarkNode[] = [];

  function traverse(currentNodes: BookmarkNode[], targetId: string, currentPath: BookmarkNode[]): boolean {
    for (const node of currentNodes) {
      const newPath = [...currentPath, node];
      if (node.id === targetId) {
        path.push(...newPath);
        return true;
      }
      if (node.children && node.children.length > 0) {
        if (traverse(node.children, targetId, newPath)) {
          return true;
        }
      }
    }
    return false;
  }

  traverse(nodes, id, []);
  return path;
}

/**
 * Check if candidateChildId is equal to or a descendant of parentId.
 * This prevents moving a folder into itself or into its own subfolders.
 */
export function isDescendant(nodes: BookmarkNode[], parentId: string, candidateChildId: string): boolean {
  if (parentId === candidateChildId) return true;
  const parentNode = findNodeById(nodes, parentId);
  if (!parentNode || !parentNode.children) return false;

  function checkSubtree(node: BookmarkNode): boolean {
    if (node.id === candidateChildId) return true;
    if (node.children) {
      for (const child of node.children) {
        if (checkSubtree(child)) return true;
      }
    }
    return false;
  }

  return checkSubtree(parentNode);
}

/**
 * Count total bookmarks and subfolders inside a node
 */
export function countDescendants(node: BookmarkNode): { bookmarks: number; folders: number } {
  let bookmarks = 0;
  let folders = 0;

  function count(item: BookmarkNode) {
    if (item.type === 'bookmark') {
      bookmarks++;
    } else if (item.type === 'folder') {
      folders++;
      if (item.children) {
        item.children.forEach(count);
      }
    }
  }

  if (node.children) {
    node.children.forEach(count);
  }

  return { bookmarks, folders };
}

/**
 * Determine whether a folder node is a currently-locked secret folder
 */
export function isFolderLocked(
  node: BookmarkNode | null | undefined,
  unlockedFolderIds?: Set<string>
): boolean {
  if (!node || node.type !== 'folder' || !node.isSecret) return false;
  if (!unlockedFolderIds) return true;
  return !unlockedFolderIds.has(node.id);
}

/**
 * Find the first locked secret folder along the path to nodeId (inclusive).
 * Returns null if the node and all of its ancestors are accessible.
 */
export function getLockingAncestor(
  nodes: BookmarkNode[],
  nodeId: string,
  unlockedFolderIds: Set<string>
): BookmarkNode | null {
  const path = getNodePath(nodes, nodeId);
  for (const item of path) {
    if (isFolderLocked(item, unlockedFolderIds)) {
      return item;
    }
  }
  return null;
}

/**
 * Flatten all folder options into a list with hierarchy depth and full path string.
 * When unlockedFolderIds is supplied, locked secret folders hide their counts and subfolders.
 */
export function getAllFolders(
  nodes: BookmarkNode[],
  excludeId?: string,
  prefix = '',
  depth = 0,
  unlockedFolderIds?: Set<string>
): FolderOption[] {
  const result: FolderOption[] = [];

  for (const node of nodes) {
    if (node.type !== 'folder') continue;
    // If excluding a folder (e.g. during move), skip it and its children
    if (excludeId && node.id === excludeId) continue;

    const currentPath = prefix ? `${prefix} / ${node.title}` : node.title;
    const locked = Boolean(unlockedFolderIds && isFolderLocked(node, unlockedFolderIds));
    const directBookmarks = locked
      ? 0
      : (node.children || []).filter(c => c.type === 'bookmark' && !!c.url).length;
    const totalBookmarks = locked ? 0 : countDescendants(node).bookmarks;

    result.push({
      id: node.id,
      title: node.title,
      path: currentPath,
      depth,
      bookmarkCount: directBookmarks,
      totalBookmarkCount: totalBookmarks,
      isSecret: Boolean(node.isSecret),
    });

    if (!locked && node.children && node.children.length > 0) {
      result.push(
        ...getAllFolders(node.children, excludeId, currentPath, depth + 1, unlockedFolderIds)
      );
    }
  }

  return result;
}

/**
 * Collect bookmarks inside a folder (direct only, or including all nested subfolders).
 * Skips locked secret folders whenever unlockedFolderIds is provided.
 */
export function collectFolderBookmarks(
  folder: BookmarkNode | null | undefined,
  includeSubfolders = false,
  unlockedFolderIds?: Set<string>
): BookmarkNode[] {
  if (!folder || folder.type !== 'folder' || !folder.children) return [];
  if (unlockedFolderIds && isFolderLocked(folder, unlockedFolderIds)) return [];

  const collected: BookmarkNode[] = [];

  const traverse = (items: BookmarkNode[], recurse: boolean) => {
    for (const item of items) {
      if (item.type === 'bookmark' && item.url) {
        collected.push(item);
      } else if (recurse && item.type === 'folder' && item.children) {
        if (unlockedFolderIds && isFolderLocked(item, unlockedFolderIds)) {
          continue;
        }
        traverse(item.children, true);
      }
    }
  };

  traverse(folder.children, includeSubfolders);
  return collected;
}

/**
 * Normalize bookmark URL for safe tab opening
 */
export function normalizeBookmarkUrl(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^(https?:|file:|about:|chrome:|edge:|moz-extension:|chrome-extension:)/i.test(trimmed)) {
    return trimmed;
  }
  if (/^javascript:/i.test(trimmed)) {
    return null;
  }
  return `https://${trimmed}`;
}

/**
 * Pick a valid writable default folder ID across independent vault folders.
 * Prefers unlocked normal folders.
 */
export function findDefaultWritableFolderId(
  nodes: BookmarkNode[],
  unlockedFolderIds?: Set<string>
): string | null {
  const folders = getAllFolders(nodes, undefined, '', 0, unlockedFolderIds);
  if (folders.length === 0) return null;

  const accessible = unlockedFolderIds
    ? folders.filter(f => !f.isSecret || unlockedFolderIds.has(f.id))
    : folders.filter(f => !f.isSecret);
  const pool = accessible.length > 0 ? accessible : folders;

  const preferred = pool.find(
    f => f.id === 'folder-react' || f.id === 'root-bookmarks'
  );
  if (preferred) return preferred.id;

  return pool[0].id;
}

/**
 * Flatten all visible bookmarks into a single array (skips locked secret folders when unlockedFolderIds provided)
 */
export function flattenBookmarks(
  nodes: BookmarkNode[],
  unlockedFolderIds?: Set<string>
): BookmarkNode[] {
  const list: BookmarkNode[] = [];
  function collect(items: BookmarkNode[]) {
    for (const item of items) {
      if (item.type === 'bookmark') {
        list.push(item);
      } else if (item.type === 'folder') {
        if (unlockedFolderIds && isFolderLocked(item, unlockedFolderIds)) {
          continue;
        }
        if (item.children) {
          collect(item.children);
        }
      }
    }
  }
  collect(nodes);
  return list;
}

/**
 * Search the tree recursively by query (matching title, URL, note, tags, custom metadata, or parent folder title).
 * Never searches inside locked secret folders when unlockedFolderIds is provided.
 */
export function searchTree(
  nodes: BookmarkNode[],
  query: string,
  unlockedFolderIds?: Set<string>
): { node: BookmarkNode; path: string }[] {
  const cleanQuery = query.trim().toLowerCase();
  if (!cleanQuery) return [];

  const results: { node: BookmarkNode; path: string }[] = [];

  function matchesCustomMeta(meta?: Record<string, string | number | boolean>): boolean {
    if (!meta) return false;
    return Object.entries(meta).some(
      ([k, v]) =>
        k.toLowerCase().includes(cleanQuery) ||
        String(v).toLowerCase().includes(cleanQuery)
    );
  }

  function traverse(items: BookmarkNode[], parentPath: string) {
    for (const item of items) {
      const currentPath = parentPath ? `${parentPath} / ${item.title}` : item.title;
      const titleMatch = item.title.toLowerCase().includes(cleanQuery);
      const metaMatch = matchesCustomMeta(item.customMeta);

      if (item.type === 'folder') {
        if (titleMatch || metaMatch) {
          results.push({ node: item, path: parentPath || 'Root' });
        }
        if (unlockedFolderIds && isFolderLocked(item, unlockedFolderIds)) {
          continue;
        }
        if (item.children && item.children.length > 0) {
          traverse(item.children, currentPath);
        }
      } else if (item.type === 'bookmark') {
        const urlMatch = item.url ? item.url.toLowerCase().includes(cleanQuery) : false;
        const pathMatch = parentPath.toLowerCase().includes(cleanQuery);
        const noteMatch = item.note ? item.note.toLowerCase().includes(cleanQuery) : false;
        const tagMatch = item.tags
          ? item.tags.some(t => t.toLowerCase().includes(cleanQuery))
          : false;

        if (titleMatch || urlMatch || pathMatch || noteMatch || tagMatch || metaMatch) {
          results.push({ node: item, path: parentPath || 'Root' });
        }
      }
    }
  }

  traverse(nodes, '');
  return results;
}

/**
 * Get domain or clean host from URL for display
 */
export function formatUrlPreview(url?: string): string {
  if (!url) return '';
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '') + (parsed.pathname !== '/' ? parsed.pathname : '');
  } catch {
    return url.replace(/^https?:\/\//, '').replace(/^www\./, '');
  }
}

/**
 * Get high quality favicon url for a website
 */
export function getFaviconUrl(url?: string, customFavicon?: string): string {
  if (customFavicon) return customFavicon;
  if (!url) return '';
  try {
    const parsed = new URL(url);
    // Use Google favicon service for reliable favicon previews
    return `https://www.google.com/s2/favicons?domain=${parsed.hostname}&sz=32`;
  } catch {
    return '';
  }
}
