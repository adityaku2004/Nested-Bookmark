import { NativeWebExtBookmarkTreeNode } from '../../types/webextension';
import {
  ImportAdapterResult,
  ImportSourceNode,
  UnsupportedImportEntry,
} from './importTypes';

function isValidImportUrl(rawUrl?: string): { valid: boolean; reason?: string } {
  if (!rawUrl || !rawUrl.trim()) {
    return { valid: false, reason: 'Missing bookmark URL' };
  }
  const trimmed = rawUrl.trim();
  if (/^javascript:/i.test(trimmed)) {
    return { valid: false, reason: 'JavaScript bookmarklet URLs are unsupported' };
  }
  if (/^place:/i.test(trimmed)) {
    return { valid: false, reason: 'Browser internal query URL (place:) is unsupported' };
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

function callChromePermissionsContains(): Promise<boolean> {
  return new Promise(resolve => {
    const perms = typeof window !== 'undefined' ? window.chrome?.permissions : undefined;
    if (!perms?.contains) {
      resolve(Boolean(window?.chrome?.bookmarks?.getTree));
      return;
    }
    try {
      let settled = false;
      const done = (res: boolean) => {
        if (!settled) {
          settled = true;
          resolve(Boolean(res));
        }
      };
      const maybePromise = perms.contains({ permissions: ['bookmarks'] }, res => done(res));
      if (maybePromise && typeof (maybePromise as Promise<boolean>).then === 'function') {
        (maybePromise as Promise<boolean>).then(done).catch(() => done(false));
      }
    } catch {
      resolve(false);
    }
  });
}

function callChromePermissionsRequest(): Promise<boolean> {
  return new Promise(resolve => {
    const perms = typeof window !== 'undefined' ? window.chrome?.permissions : undefined;
    if (!perms?.request) {
      resolve(Boolean(window?.chrome?.bookmarks?.getTree));
      return;
    }
    try {
      let settled = false;
      const done = (granted: boolean) => {
        if (!settled) {
          settled = true;
          resolve(Boolean(granted));
        }
      };
      const maybePromise = perms.request({ permissions: ['bookmarks'] }, granted => done(granted));
      if (maybePromise && typeof (maybePromise as Promise<boolean>).then === 'function') {
        (maybePromise as Promise<boolean>).then(done).catch(() => done(false));
      }
    } catch {
      resolve(false);
    }
  });
}

function callChromeBookmarksGetTree(): Promise<NativeWebExtBookmarkTreeNode[]> {
  return new Promise((resolve, reject) => {
    const bookmarksApi = typeof window !== 'undefined' ? window.chrome?.bookmarks : undefined;
    if (!bookmarksApi?.getTree) {
      reject(new Error('Chrome bookmarks API is unavailable in this environment.'));
      return;
    }
    try {
      let settled = false;
      const done = (nodes: NativeWebExtBookmarkTreeNode[]) => {
        if (!settled) {
          settled = true;
          resolve(Array.isArray(nodes) ? nodes : []);
        }
      };
      const maybePromise = bookmarksApi.getTree(nodes => {
        const lastErr = window.chrome?.runtime?.lastError;
        if (lastErr) {
          if (!settled) {
            settled = true;
            reject(new Error(lastErr.message || 'Failed to read Chrome bookmarks'));
          }
          return;
        }
        done(nodes);
      });
      if (maybePromise && typeof (maybePromise as Promise<NativeWebExtBookmarkTreeNode[]>).then === 'function') {
        (maybePromise as Promise<NativeWebExtBookmarkTreeNode[]>)
          .then(done)
          .catch(err => {
            if (!settled) {
              settled = true;
              reject(err);
            }
          });
      }
    } catch (err) {
      reject(err);
    }
  });
}

export function isChromeNativeImportAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  // Firefox exposes window.browser alongside Chrome-compat shims; prefer Chrome check when browser.bookmarks is absent or UA is Chromium
  const hasChromeApi = Boolean(window.chrome?.bookmarks?.getTree || window.chrome?.permissions?.request);
  const isFirefoxRuntime = Boolean(
    window.browser?.bookmarks?.getTree && navigator.userAgent.toLowerCase().includes('firefox')
  );
  return hasChromeApi && !isFirefoxRuntime;
}

export async function hasChromeBookmarkPermission(): Promise<boolean> {
  if (!isChromeNativeImportAvailable()) return false;
  return callChromePermissionsContains();
}

export async function importFromChromeBookmarks(): Promise<ImportAdapterResult> {
  if (typeof window === 'undefined' || (!window.chrome?.permissions?.request && !window.chrome?.bookmarks?.getTree)) {
    throw new Error(
      'Direct Chrome bookmark access is only available inside the installed Chrome / Chromium extension. In web preview or another browser, export bookmarks as HTML and use "Import from HTML File".'
    );
  }

  const alreadyGranted = await callChromePermissionsContains();
  if (!alreadyGranted) {
    const granted = await callChromePermissionsRequest();
    if (!granted) {
      throw new Error(
        'Bookmark read permission was declined. Grant the optional read-only "bookmarks" permission to browse Chrome bookmarks, or import an exported HTML file instead.'
      );
    }
  }

  const rawTree = await callChromeBookmarksGetTree();
  const unsupportedEntries: UnsupportedImportEntry[] = [];
  let totalFolders = 0;
  let totalBookmarks = 0;

  // Unwrap Chrome's invisible root node (id === "0" with empty title)
  const topNodes: NativeWebExtBookmarkTreeNode[] = [];
  for (const node of rawTree) {
    if (node.id === '0' && !node.title && Array.isArray(node.children)) {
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
    const cleanTitle = (nativeNode.title || '').trim();
    const isFolder =
      nativeNode.type === 'folder' ||
      (!nativeNode.url && Array.isArray(nativeNode.children));

    const sourceId = `chrome-src-${++counterRef.idx}-${nativeNode.id}`;

    if (nativeNode.type === 'separator') {
      unsupportedEntries.push({
        sourceId,
        title: 'Separator',
        reason: 'Folder separators are not stored as bookmarks',
        path: parentPath || 'Root',
      });
      return null;
    }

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

    const urlCheck = isValidImportUrl(nativeNode.url);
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
    source: 'chrome',
    sourceLabel: 'Google Chrome Bookmarks',
    roots,
    totalFolders,
    totalBookmarks,
    unsupportedEntries,
    supportsTags: false,
    supportsDescriptions: false,
  };
}
