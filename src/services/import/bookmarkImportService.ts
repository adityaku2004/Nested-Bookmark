import { formatUrlPreview, normalizeBookmarkUrl } from '../../utils/treeUtils';
import {
  ImportAdapterResult,
  ImportOptions,
  ImportPreviewFolderNode,
  ImportPreviewSummary,
  ImportSourceNode,
  PlannedImportBookmark,
  PlannedImportFolder,
  UnsupportedImportEntry,
} from './importTypes';

export const DEFAULT_IMPORT_OPTIONS: ImportOptions = {
  preserveFolderStructure: true,
  preserveTitlesAndUrls: true,
  importDescriptions: true,
  importTags: true,
  detectDuplicates: true,
  duplicateHandling: 'skip',
  preserveFolderNames: true,
  customFolderNameTemplate: 'Imported · {name}',
  customWrapperFolderName: '',
};

/**
 * Collects a folder's sourceId and all descendant sourceIds.
 */
export function getSubtreeIds(node: ImportSourceNode): string[] {
  const ids: string[] = [node.sourceId];
  for (const child of node.children) {
    if (child.type === 'folder') {
      ids.push(...getSubtreeIds(child));
    } else {
      ids.push(child.sourceId);
    }
  }
  return ids;
}

/**
 * Collects all bookmark sourceIds inside a folder (recursively).
 */
export function getFolderBookmarkIds(node: ImportSourceNode): string[] {
  const ids: string[] = [];
  for (const child of node.children) {
    if (child.type === 'bookmark') {
      ids.push(child.sourceId);
    } else if (child.type === 'folder') {
      ids.push(...getFolderBookmarkIds(child));
    }
  }
  return ids;
}

export function getAllSourceIds(roots: ImportSourceNode[]): string[] {
  const ids: string[] = [];
  for (const root of roots) {
    if (root.type === 'folder') {
      ids.push(...getSubtreeIds(root));
    } else {
      ids.push(root.sourceId);
    }
  }
  return ids;
}

export type FolderCheckState = 'checked' | 'indeterminate' | 'unchecked';

export function getFolderCheckState(
  folder: ImportSourceNode,
  selectedIds: Set<string>
): FolderCheckState {
  const allIds = getSubtreeIds(folder);
  let selectedCount = 0;
  for (const id of allIds) {
    if (selectedIds.has(id)) {
      selectedCount++;
    }
  }
  if (selectedCount === 0) return 'unchecked';
  if (selectedCount === allIds.length) return 'checked';
  return 'indeterminate';
}

export function countSelectedItems(
  roots: ImportSourceNode[],
  selectedIds: Set<string>
): { folders: number; bookmarks: number } {
  let folders = 0;
  let bookmarks = 0;

  const walk = (nodes: ImportSourceNode[]) => {
    for (const node of nodes) {
      if (node.type === 'bookmark') {
        if (selectedIds.has(node.sourceId)) bookmarks++;
      } else {
        const state = getFolderCheckState(node, selectedIds);
        if (state !== 'unchecked') folders++;
        walk(node.children);
      }
    }
  };

  walk(roots);
  return { folders, bookmarks };
}

function resolveFolderDisplayName(sourceTitle: string, options: ImportOptions): string {
  if (options.preserveFolderNames) {
    return sourceTitle.trim() || 'Imported Folder';
  }
  const tpl = options.customFolderNameTemplate.trim();
  if (!tpl) {
    return sourceTitle.trim() || 'Imported Folder';
  }
  if (/\{name\}/i.test(tpl)) {
    return tpl.replace(/\{name\}/gi, sourceTitle.trim() || 'Folder');
  }
  return `${tpl} - ${sourceTitle.trim() || 'Folder'}`;
}

function resolveBookmarkTitle(node: ImportSourceNode, options: ImportOptions): string {
  const normalizedUrl = normalizeBookmarkUrl(node.url) || node.url || '';
  if (options.preserveTitlesAndUrls) {
    return (node.title || '').trim() || formatUrlPreview(normalizedUrl) || normalizedUrl;
  }
  return formatUrlPreview(normalizedUrl) || (node.title || '').trim() || normalizedUrl;
}

export function buildImportPreview(params: {
  adapterResult: ImportAdapterResult;
  selectedIds: Set<string>;
  options: ImportOptions;
  destinationPathLabel: string;
  destinationIsSecret: boolean;
  existingNormalizedUrls: Set<string>;
}): ImportPreviewSummary {
  const {
    adapterResult,
    selectedIds,
    options,
    destinationPathLabel,
    destinationIsSecret,
    existingNormalizedUrls,
  } = params;

  const plannedFolders: PlannedImportFolder[] = [];
  const plannedBookmarks: PlannedImportBookmark[] = [];
  const previewTree: ImportPreviewFolderNode[] = [];

  const seenUrls = new Set<string>(
    options.detectDuplicates ? Array.from(existingNormalizedUrls) : []
  );

  let tempFolderSeq = 0;
  let duplicateUrlsCount = 0;
  let duplicatesSkippedCount = 0;
  let totalBookmarksSelected = 0;

  const selectedFolderPaths = new Set<string>();

  const wrapperTitle = options.customWrapperFolderName.trim();
  let wrapperTempId: string | null = null;
  let wrapperPreviewNode: ImportPreviewFolderNode | null = null;

  if (wrapperTitle) {
    wrapperTempId = `imp-folder-${++tempFolderSeq}`;
    plannedFolders.push({
      tempId: wrapperTempId,
      parentTempId: null,
      title: wrapperTitle,
      depth: 0,
    });
    wrapperPreviewNode = {
      previewId: wrapperTempId,
      title: wrapperTitle,
      depth: 0,
      directBookmarkCount: 0,
      duplicateCount: 0,
      children: [],
    };
    previewTree.push(wrapperPreviewNode);
  }

  const baseDepth = wrapperTempId ? 1 : 0;

  const processBookmarkNode = (
    bm: ImportSourceNode,
    parentTempId: string | null,
    targetPreviewNode: ImportPreviewFolderNode | null
  ) => {
    totalBookmarksSelected++;
    const normalizedUrl = normalizeBookmarkUrl(bm.url) || (bm.url || '').trim();
    const dedupeKey = normalizedUrl.toLowerCase();
    const isDuplicate = options.detectDuplicates && Boolean(dedupeKey) && seenUrls.has(dedupeKey);

    if (isDuplicate) {
      duplicateUrlsCount++;
      if (targetPreviewNode) {
        targetPreviewNode.duplicateCount++;
      }
      if (options.duplicateHandling === 'skip') {
        duplicatesSkippedCount++;
        return;
      }
    }

    if (options.detectDuplicates && dedupeKey) {
      seenUrls.add(dedupeKey);
    }

    if (targetPreviewNode) {
      targetPreviewNode.directBookmarkCount++;
    }

    plannedBookmarks.push({
      parentTempId,
      title: resolveBookmarkTitle(bm, options),
      url: normalizedUrl,
      favicon: bm.favicon,
      note: options.importDescriptions ? bm.description : undefined,
      tags: options.importTags && bm.tags ? [...bm.tags] : [],
      createdAt: bm.dateAdded,
      updatedAt: bm.dateModified,
      isDuplicate,
      sourcePath: bm.path,
    });
  };

  const walkSource = (
    nodes: ImportSourceNode[],
    parentTempId: string | null,
    parentPreviewNode: ImportPreviewFolderNode | null,
    depth: number
  ) => {
    for (const node of nodes) {
      if (node.type === 'bookmark') {
        if (selectedIds.has(node.sourceId)) {
          processBookmarkNode(node, parentTempId, parentPreviewNode);
        }
        continue;
      }

      const checkState = getFolderCheckState(node, selectedIds);
      if (checkState === 'unchecked') continue;

      selectedFolderPaths.add(node.path);

      if (!options.preserveFolderStructure) {
        // Flattened mode: keep traversing without creating nested folders
        walkSource(node.children, parentTempId, parentPreviewNode, depth);
        continue;
      }

      const tempId = `imp-folder-${++tempFolderSeq}`;
      const folderTitle = resolveFolderDisplayName(node.title, options);

      plannedFolders.push({
        tempId,
        parentTempId,
        title: folderTitle,
        createdAt: node.dateAdded,
        updatedAt: node.dateModified,
        depth,
      });

      const previewNode: ImportPreviewFolderNode = {
        previewId: tempId,
        title: folderTitle,
        depth,
        directBookmarkCount: 0,
        duplicateCount: 0,
        children: [],
      };

      if (parentPreviewNode) {
        parentPreviewNode.children.push(previewNode);
      } else {
        previewTree.push(previewNode);
      }

      walkSource(node.children, tempId, previewNode, depth + 1);
    }
  };

  walkSource(adapterResult.roots, wrapperTempId, wrapperPreviewNode, baseDepth);

  // Filter unsupported entries to those residing inside selected folder paths (or root)
  const relevantUnsupported: UnsupportedImportEntry[] = adapterResult.unsupportedEntries.filter(
    entry => {
      if (selectedFolderPaths.size === 0) return false;
      for (const path of selectedFolderPaths) {
        if (entry.path === path || entry.path.startsWith(`${path} / `)) {
          return true;
        }
      }
      return false;
    }
  );

  // If flattened with top-level bookmarks directly in destination and no wrapper folder, represent destination root in preview
  if (previewTree.length === 0 && plannedBookmarks.length > 0) {
    previewTree.push({
      previewId: 'dest-root-preview',
      title: destinationPathLabel,
      depth: 0,
      directBookmarkCount: plannedBookmarks.length,
      duplicateCount: duplicateUrlsCount,
      children: [],
    });
  }

  const nestedFoldersCount = plannedFolders.filter(f => f.depth >= 1).length;

  return {
    source: adapterResult.source,
    sourceLabel: adapterResult.sourceLabel,
    destinationPathLabel,
    destinationIsSecret,
    totalFoldersToCreate: plannedFolders.length,
    nestedFoldersCount,
    totalBookmarksSelected,
    bookmarksToImportCount: plannedBookmarks.length,
    duplicateUrlsCount,
    duplicatesSkippedCount,
    unsupportedEntriesCount: relevantUnsupported.length,
    unsupportedEntries: relevantUnsupported,
    previewTree,
    plannedFolders,
    plannedBookmarks,
  };
}
