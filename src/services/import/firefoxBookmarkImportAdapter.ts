import { NativeWebExtBookmarkTreeNode } from '../../types/webextension';
import {
  ImportAdapterResult,
  ImportSourceNode,
  UnsupportedImportEntry,
} from './importTypes';

function isValidFirefoxUrl(rawUrl?: string): { valid: boolean; reason?: string } {
  if (!rawUrl || !rawUrl.trim()) {
    return { valid: false, reason: 'Missing bookmark URL' };
  }
  const trimmed = rawUrl.trim();
  if (/^place:/i.test(trimmed)) {
    return {
      valid: false,
      reason: 'Firefox Smart Bookmark query (place:) is unsupported',
    };
  }
  if (/^javascript:/i.test(trimmed)) {
    return {
      valid: false,
      reason: 'JavaScript bookmarklet URLs are unsupported',
    };
  }
  try {
    const parsed = new URL(trimmed);
    if (!['http:', 'https:', 'file:', 'ftp:'].includes(parsed.protocol)) {
      return { valid: false, reason: `Unsupported URL scheme (${parsed.protocol})` };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: 'Malformed URL' };
  }
}

export function isFirefoxNativeImportAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  return Boolean(window.browser?.bookmarks?.getTree || window.browser?.permissions?.request);
}

export async function hasFirefoxBookmarkPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !window.browser) return false;
  if (window.browser.permissions?.contains) {
    try {
      return await window.browser.permissions.contains({ permissions: ['bookmarks'] });
    } catch {
      return false;
    }
  }
  return Boolean(window.browser.bookmarks?.getTree);
}

export async function importFromFirefoxBookmarks(): Promise<ImportAdapterResult> {
  const browserApi = typeof window !== 'undefined' ? window.browser : undefined;
  if (!browserApi || (!browserApi.permissions?.request && !browserApi.bookmarks?.getTree)) {
    throw new Error(
      'Direct Firefox bookmark access is only available inside the installed Firefox extension. In web preview or Chromium, export bookmarks as HTML from Firefox Library (Ctrl+Shift+O) and use "Import from HTML File".'
    );
  }

  if (browserApi.permissions?.contains && browserApi.permissions?.request) {
    const alreadyGranted = await browserApi.permissions.contains({
      permissions: ['bookmarks'],
    });
    if (!alreadyGranted) {
      const granted = await browserApi.permissions.request({
        permissions: ['bookmarks'],
      });
      if (!granted) {
        throw new Error(
          'Firefox bookmark permission was declined. Grant the optional read-only "bookmarks" permission to browse Firefox bookmarks, or import an exported HTML file instead.'
        );
      }
    }
  }

  if (!browserApi.bookmarks?.getTree) {
    throw new Error('Firefox browser.bookmarks.getTree() API is unavailable.');
  }

  const rawTree = await browserApi.bookmarks.getTree();
  const unsupportedEntries: UnsupportedImportEntry[] = [];
  let totalFolders = 0;
  let totalBookmarks = 0;

  // Unwrap Firefox's root container (id === "root________") so Toolbar, Menu, Other, Mobile appear cleanly
  const topNodes: NativeWebExtBookmarkTreeNode[] = [];
  for (const node of rawTree) {
    if (
      (node.id === 'root________' || (!node.title && node.parentId === undefined)) &&
      Array.isArray(node.children)
    ) {
      topNodes.push(...node.children);
    } else {
      topNodes.push(node);
    }
  }

  const convertNode = (
    nativeNode: NativeWebExtBookmarkTreeNode,
    parentPath: string,
    counterRef: { idx: number }
  ): ImportSourceNode | null => {
    const sourceId = `ff-src-${++counterRef.idx}-${nativeNode.id}`;

    if (nativeNode.type === 'separator') {
      unsupportedEntries.push({
        sourceId,
        title: 'Separator',
        reason: 'Firefox bookmark separator is unsupported',
        path: parentPath || 'Root',
      });
      return null;
    }

    const cleanTitle = (nativeNode.title || '').trim();
    const isFolder =
      nativeNode.type === 'folder' ||
      (!nativeNode.url && Array.isArray(nativeNode.children));

    if (isFolder) {
      const folderTitle = cleanTitle || 'Untitled Folder';
      const currentPath = parentPath ? `${parentPath} / ${folderTitle}` : folderTitle;
      totalFolders++;

      const children: ImportSourceNode[] = [];
      let directBookmarkCount = 0;
      let totalBookmarkCount = 0;
      let unsupportedCount = 0;

      for (const child of nativeNode.children || []) {
        const beforeUnsupported = unsupportedEntries.length;
        const convertedChild = convertNode(child, currentPath, counterRef);
        const addedUnsupported = unsupportedEntries.length - beforeUnsupported;
        unsupportedCount += addedUnsupported;

        if (convertedChild) {
          children.push(convertedChild);
          if (convertedChild.type === 'bookmark') {
            directBookmarkCount++;
            totalBookmarkCount++;
          } else {
            totalBookmarkCount += convertedChild.totalBookmarkCount;
            unsupportedCount += convertedChild.unsupportedCount;
          }
        }
      }

      return {
        sourceId,
        type: 'folder',
        title: folderTitle,
        dateAdded: nativeNode.dateAdded,
        dateModified: nativeNode.dateGroupModified ?? nativeNode.dateAdded,
        path: currentPath,
        directBookmarkCount,
        totalBookmarkCount,
        unsupportedCount,
        children,
      };
    }

    const urlCheck = isValidFirefoxUrl(nativeNode.url);
    if (!urlCheck.valid) {
      unsupportedEntries.push({
        sourceId,
        title: cleanTitle || nativeNode.url || 'Unsupported entry',
        reason: urlCheck.reason || 'Unsupported entry',
        path: parentPath || 'Root',
        rawUrl: nativeNode.url,
      });
      return null;
    }

    const bookmarkTitle = cleanTitle || nativeNode.url!.trim();
    const currentPath = parentPath ? `${parentPath} / ${bookmarkTitle}` : bookmarkTitle;
    totalBookmarks++;

    return {
      sourceId,
      type: 'bookmark',
      title: bookmarkTitle,
      url: nativeNode.url!.trim(),
      dateAdded: nativeNode.dateAdded,
      dateModified: nativeNode.dateGroupModified ?? nativeNode.dateAdded,
      path: currentPath,
      directBookmarkCount: 0,
      totalBookmarkCount: 0,
      unsupportedCount: 0,
      children: [],
    };
  };

  const counterRef = { idx: 0 };
  const roots = topNodes
    .map(node => convertNode(node, '', counterRef))
    .filter((n): n is ImportSourceNode => n !== null);

  return {
    source: 'firefox',
    sourceLabel: 'Mozilla Firefox Bookmarks',
    roots,
    totalFolders,
    totalBookmarks,
    unsupportedEntries,
    supportsTags: false,
    supportsDescriptions: false,
  };
}
