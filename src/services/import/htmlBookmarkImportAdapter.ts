import {
  ImportAdapterResult,
  ImportSourceNode,
  UnsupportedImportEntry,
} from './importTypes';

function parseEpochSecondsToMs(attr: string | null): number | undefined {
  if (!attr) return undefined;
  const num = Number(attr.trim());
  if (!Number.isFinite(num) || num <= 0) return undefined;
  // Netscape Bookmark HTML timestamps are normally Unix seconds; handle ms defensively
  return num < 10_000_000_000 ? num * 1000 : num;
}

function parseHtmlTags(attr: string | null): string[] {
  if (!attr) return [];
  const seen = new Set<string>();
  const clean: string[] = [];
  for (const part of attr.split(',')) {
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

function validateHtmlBookmarkUrl(rawHref: string | null): { valid: boolean; reason?: string } {
  if (!rawHref || !rawHref.trim()) {
    return { valid: false, reason: 'Missing HREF attribute' };
  }
  const trimmed = rawHref.trim();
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
    return { valid: false, reason: 'Invalid URL in HTML export' };
  }
}

function sanitizeFavicon(iconUri: string | null): string | undefined {
  if (!iconUri) return undefined;
  const trimmed = iconUri.trim();
  if (/^(https?:\/\/|data:image\/)/i.test(trimmed)) {
    return trimmed;
  }
  return undefined;
}

/**
 * Finds an adjacent <DD> description either inside the <DT> element or as the immediate next sibling of <DT>.
 */
function extractFollowingDescription(dtEl: Element): string | undefined {
  // Some exporters place <DD> inside <DT>, others place <DD> right after <DT> inside <DL>
  const directDd = Array.from(dtEl.children).find(c => c.tagName === 'DD');
  if (directDd) {
    const text = (directDd.textContent || '').trim();
    if (text) return text;
  }

  let sibling = dtEl.nextElementSibling;
  while (sibling && sibling.tagName === 'P') {
    sibling = sibling.nextElementSibling;
  }
  if (sibling && sibling.tagName === 'DD') {
    const text = (sibling.textContent || '').trim();
    if (text) return text;
  }
  return undefined;
}

/**
 * Safely parses a Netscape Bookmark HTML export file (Chrome, Firefox, Edge, Safari, Brave)
 * into normalized intermediate ImportSourceNode records without ever injecting raw HTML into the DOM.
 */
export function importFromHtmlBookmarks(
  htmlContent: string,
  fileName = 'bookmarks.html'
): ImportAdapterResult {
  if (!htmlContent || !htmlContent.trim()) {
    throw new Error('The selected HTML file is empty.');
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(htmlContent, 'text/html');
  const rootDl = doc.querySelector('dl');

  if (!rootDl) {
    throw new Error(
      'Invalid bookmark HTML file: could not find Netscape bookmark list (<DL>) structure.'
    );
  }

  const unsupportedEntries: UnsupportedImportEntry[] = [];
  let totalFolders = 0;
  let totalBookmarks = 0;
  let supportsTags = false;
  let supportsDescriptions = false;
  const counterRef = { idx: 0 };

  const parseDlElement = (
    dlEl: Element,
    parentPath: string
  ): {
    nodes: ImportSourceNode[];
    directBookmarks: number;
    totalBookmarks: number;
    unsupportedCount: number;
  } => {
    const nodes: ImportSourceNode[] = [];
    let directBookmarks = 0;
    let nestedBookmarkCount = 0;
    let unsupportedCount = 0;

    // Netscape HTML structure can nest <DT> directly inside <DL> or inside <P>
    const elements = Array.from(dlEl.children);

    for (let i = 0; i < elements.length; i++) {
      const el = elements[i];

      if (el.tagName === 'HR') {
        const sourceId = `html-src-${++counterRef.idx}`;
        unsupportedCount++;
        unsupportedEntries.push({
          sourceId,
          title: 'Separator (<HR>)',
          reason: 'HTML separator line is unsupported',
          path: parentPath || 'Root',
        });
        continue;
      }

      if (el.tagName !== 'DT') {
        // Handle loose <DL> directly inside <DL> or wrapped in <P>
        if (el.tagName === 'DL') {
          const sub = parseDlElement(el, parentPath);
          nodes.push(...sub.nodes);
          directBookmarks += sub.directBookmarks;
          nestedBookmarkCount += sub.totalBookmarks;
          unsupportedCount += sub.unsupportedCount;
        }
        continue;
      }

      const h3El = Array.from(el.children).find(c => c.tagName === 'H3');
      const anchorEl = Array.from(el.children).find(c => c.tagName === 'A');

      if (h3El) {
        const folderTitle = (h3El.textContent || '').trim() || 'Untitled Folder';
        const currentPath = parentPath ? `${parentPath} / ${folderTitle}` : folderTitle;
        const sourceId = `html-src-${++counterRef.idx}`;
        totalFolders++;

        const folderDesc = extractFollowingDescription(el);
        if (folderDesc) supportsDescriptions = true;

        // Child <DL> may live inside <DT> (standard DOMParser nesting) or immediately after <DT>/<DD>
        let childDl = Array.from(el.children).find(c => c.tagName === 'DL') || null;
        if (!childDl) {
          let probe = el.nextElementSibling;
          while (probe && (probe.tagName === 'DD' || probe.tagName === 'P')) {
            probe = probe.nextElementSibling;
          }
          if (probe && probe.tagName === 'DL') {
            childDl = probe;
          }
        }

        const parsedChildren = childDl
          ? parseDlElement(childDl, currentPath)
          : { nodes: [], directBookmarks: 0, totalBookmarks: 0, unsupportedCount: 0 };

        nodes.push({
          sourceId,
          type: 'folder',
          title: folderTitle,
          description: folderDesc,
          dateAdded: parseEpochSecondsToMs(h3El.getAttribute('ADD_DATE')),
          dateModified: parseEpochSecondsToMs(h3El.getAttribute('LAST_MODIFIED')),
          path: currentPath,
          directBookmarkCount: parsedChildren.directBookmarks,
          totalBookmarkCount: parsedChildren.totalBookmarks,
          unsupportedCount: parsedChildren.unsupportedCount,
          children: parsedChildren.nodes,
        });

        nestedBookmarkCount += parsedChildren.totalBookmarks;
        unsupportedCount += parsedChildren.unsupportedCount;
      } else if (anchorEl) {
        const sourceId = `html-src-${++counterRef.idx}`;
        const rawHref = anchorEl.getAttribute('HREF');
        const linkTitle = (anchorEl.textContent || '').trim();
        const urlCheck = validateHtmlBookmarkUrl(rawHref);

        if (!urlCheck.valid) {
          unsupportedCount++;
          unsupportedEntries.push({
            sourceId,
            title: linkTitle || rawHref || 'Unsupported entry',
            reason: urlCheck.reason || 'Unsupported entry',
            path: parentPath || 'Root',
            rawUrl: rawHref || undefined,
          });
          continue;
        }

        const cleanUrl = rawHref!.trim();
        const finalTitle = linkTitle || cleanUrl;
        const currentPath = parentPath ? `${parentPath} / ${finalTitle}` : finalTitle;
        const tags = parseHtmlTags(anchorEl.getAttribute('TAGS'));
        const description = extractFollowingDescription(el);

        if (tags.length > 0) supportsTags = true;
        if (description) supportsDescriptions = true;

        totalBookmarks++;
        directBookmarks++;
        nestedBookmarkCount++;

        nodes.push({
          sourceId,
          type: 'bookmark',
          title: finalTitle,
          url: cleanUrl,
          favicon: sanitizeFavicon(
            anchorEl.getAttribute('ICON_URI') || anchorEl.getAttribute('ICON')
          ),
          description,
          tags,
          dateAdded: parseEpochSecondsToMs(anchorEl.getAttribute('ADD_DATE')),
          dateModified: parseEpochSecondsToMs(anchorEl.getAttribute('LAST_MODIFIED')),
          path: currentPath,
          directBookmarkCount: 0,
          totalBookmarkCount: 0,
          unsupportedCount: 0,
          children: [],
        });
      } else if (el.querySelector('hr')) {
        const sourceId = `html-src-${++counterRef.idx}`;
        unsupportedCount++;
        unsupportedEntries.push({
          sourceId,
          title: 'Separator (<HR>)',
          reason: 'HTML separator line is unsupported',
          path: parentPath || 'Root',
        });
      }
    }

    return {
      nodes,
      directBookmarks,
      totalBookmarks: nestedBookmarkCount,
      unsupportedCount,
    };
  };

  const parsedRoot = parseDlElement(rootDl, '');

  // If the file only had top-level loose bookmarks with zero folders, wrap them or expose directly
  if (totalFolders === 0 && totalBookmarks === 0 && unsupportedEntries.length === 0) {
    throw new Error('No bookmarks or folders were found inside the HTML file.');
  }

  return {
    source: 'html',
    sourceLabel: `HTML Export (${fileName})`,
    roots: parsedRoot.nodes,
    totalFolders,
    totalBookmarks,
    unsupportedEntries,
    supportsTags,
    supportsDescriptions,
    fileName,
  };
}
