import {
  BookmarkBackupEnvelope,
  EncryptedBookmarkBackupEnvelope,
  ExportScopeMetadata,
  ExtensionSettings,
  FolderRecord,
  IndependentBookmarkDatabase,
  LinkRecord,
} from '../../types/bookmark';
import { encryptJsonWithPassword } from '../../utils/passwordUtils';

export type ExportScopeType = 'entire_root' | 'selected_folder' | 'selected_subfolder';
export type ExportFormat = 'html' | 'json' | 'encrypted_json';

export interface ExportSecretFolderInfo {
  id: string;
  title: string;
  path: string;
  depth: number;
  isCurrentlyUnlockedInSession: boolean;
  isDirectTarget: boolean;
  parentSecretId: string | null;
}

export interface ExportScopeInspection {
  scopeType: ExportScopeType;
  targetFolderId: string | null;
  targetFolderTitle: string;
  targetIsSecret: boolean;
  isTargetSubfolder: boolean;
  includeSubfolders: boolean;
  totalFolders: number;
  totalBookmarks: number;
  nestedFolders: number;
  publicFolderCount: number;
  publicBookmarkCount: number;
  secretFolders: ExportSecretFolderInfo[];
  hasSecretFolders: boolean;
  suggestedFileName: string;
}

export interface ExportRequest {
  scopeType: ExportScopeType;
  targetFolderId: string | null;
  includeSubfolders: boolean;
  format: ExportFormat;
  fileName?: string;
  excludeSecretFolders: boolean;
  allowPlaintextSecrets: boolean;
  secretFolderPasswords: Record<string, string>;
  encryptedBackupPassword?: string;
}

export interface ExportProgressState {
  phase: 'preparing' | 'verifying' | 'collecting' | 'formatting' | 'encrypting' | 'completed' | 'error';
  percent: number;
  foldersProcessed: number;
  totalFolders: number;
  bookmarksProcessed: number;
  totalBookmarks: number;
  currentLabel?: string;
}

export interface ExportExecutionResult {
  format: ExportFormat;
  fileName: string;
  mimeType: string;
  content: string;
  byteSize: number;
  folderCount: number;
  bookmarkCount: number;
  includesSecrets: boolean;
  excludedSecretCount: number;
}

export interface ExportTreeItem {
  kind: 'folder' | 'bookmark';
  folder?: FolderRecord;
  link?: LinkRecord;
  children?: ExportTreeItem[];
}

export interface BackupInspectionResult {
  format: 'independent-bookmark-vault' | 'independent-bookmark-vault-encrypted' | 'raw-database';
  isEncrypted: boolean;
  exportedAt?: string;
  metadata?: EncryptedBookmarkBackupEnvelope['metadata'] | ExportScopeMetadata;
}

/**
 * Generates clean, filesystem-safe descriptive filenames tailored to scope & format.
 */
export function buildDefaultExportFileName(
  scopeType: ExportScopeType,
  targetTitle: string,
  format: ExportFormat
): string {
  const slug = targetTitle
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);

  if (scopeType === 'entire_root' || !slug) {
    switch (format) {
      case 'html':
        return 'nested-bookmarks-export.html';
      case 'json':
        return 'nested-bookmarks-backup.json';
      case 'encrypted_json':
        return 'nested-bookmarks-secure-backup.enc.json';
    }
  }

  switch (format) {
    case 'html':
      return `${slug}-bookmarks.html`;
    case 'json':
      return `${slug}-folder-backup.json`;
    case 'encrypted_json':
      return `${slug}-secure-backup.enc.json`;
  }
}

export function normalizeExportFileName(rawName: string, format: ExportFormat): string {
  const trimmed = rawName.trim().replace(/[\\/:*?"<>|]+/g, '-');
  const fallback = buildDefaultExportFileName('entire_root', 'nested-bookmarks', format);
  const base = trimmed || fallback;

  if (format === 'html') {
    return /\.(html|htm)$/i.test(base) ? base : `${base.replace(/\.enc\.json$|\.json$/i, '')}.html`;
  }
  if (format === 'encrypted_json') {
    if (/\.enc\.json$/i.test(base)) return base;
    return `${base.replace(/\.(html|htm|json)$/i, '')}.enc.json`;
  }
  if (/\.json$/i.test(base) && !/\.enc\.json$/i.test(base)) {
    return base;
  }
  return `${base.replace(/\.enc\.json$|\.(html|htm)$/i, '')}.json`;
}

/**
 * Escapes HTML text & attribute values while preserving UTF-8 Unicode characters intact.
 */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toEpochSeconds(ms?: number): string {
  if (!ms || !Number.isFinite(ms)) {
    return String(Math.floor(Date.now() / 1000));
  }
  return String(Math.max(0, Math.floor(ms / 1000)));
}

function sanitizeSafeExportIcon(icon?: string): string | null {
  if (!icon) return null;
  const trimmed = icon.trim();
  if (/^(https?:\/\/|data:image\/)/i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

/**
 * Generates standard Netscape Bookmark HTML compatible with Firefox, Chrome, Edge, Safari,
 * and this extension's htmlBookmarkImportAdapter.ts.
 */
export async function generateNetscapeBookmarkHtml(
  items: ExportTreeItem[],
  options: {
    headingTitle?: string;
    totalFolders: number;
    totalBookmarks: number;
    onProgress?: (foldersProcessed: number, bookmarksProcessed: number, label?: string) => void;
  }
): Promise<string> {
  const yieldToUi = () => new Promise<void>(resolve => setTimeout(resolve, 0));
  const heading = escapeHtml(options.headingTitle || 'Bookmarks');
  const lines: string[] = [
    '<!DOCTYPE NETSCAPE-Bookmark-file-1>',
    '<!-- This is an automatically generated file.',
    '     It will be read and overwritten.',
    '     DO NOT EDIT! -->',
    '<META HTTP-EQUIV="Content-Type" CONTENT="text/html; charset=UTF-8">',
    `<TITLE>${heading}</TITLE>`,
    `<H1>${heading}</H1>`,
    '<DL><p>',
  ];

  let foldersProcessed = 0;
  let bookmarksProcessed = 0;
  let opsSinceYield = 0;

  const writeItems = async (entries: ExportTreeItem[], indentLevel: number) => {
    const indent = '    '.repeat(indentLevel);

    for (const entry of entries) {
      if (entry.kind === 'folder' && entry.folder) {
        const folder = entry.folder;
        const addDate = toEpochSeconds(folder.createdAt);
        const modDate = toEpochSeconds(folder.updatedAt || folder.createdAt);
        const title = escapeHtml(folder.title || 'Untitled Folder');

        lines.push(`${indent}<DT><H3 ADD_DATE="${addDate}" LAST_MODIFIED="${modDate}">${title}</H3>`);

        const descMeta =
          folder.customMeta && typeof folder.customMeta.description === 'string'
            ? folder.customMeta.description.trim()
            : '';
        if (descMeta) {
          lines.push(`${indent}<DD>${escapeHtml(descMeta)}</DD>`);
        }

        lines.push(`${indent}<DL><p>`);
        if (entry.children && entry.children.length > 0) {
          await writeItems(entry.children, indentLevel + 1);
        }
        lines.push(`${indent}</DL><p>`);

        foldersProcessed++;
        opsSinceYield++;
        if (opsSinceYield >= 40) {
          opsSinceYield = 0;
          options.onProgress?.(foldersProcessed, bookmarksProcessed, folder.title);
          await yieldToUi();
        }
      } else if (entry.kind === 'bookmark' && entry.link) {
        const link = entry.link;
        const addDate = toEpochSeconds(link.createdAt);
        const modDate = toEpochSeconds(link.updatedAt || link.createdAt);
        const href = escapeHtml(link.url);
        const title = escapeHtml(link.title || link.url);

        const attrs: string[] = [
          `HREF="${href}"`,
          `ADD_DATE="${addDate}"`,
          `LAST_MODIFIED="${modDate}"`,
        ];

        const safeIcon = sanitizeSafeExportIcon(link.favicon);
        if (safeIcon) {
          attrs.push(`ICON_URI="${escapeHtml(safeIcon)}"`);
        }
        if (Array.isArray(link.tags) && link.tags.length > 0) {
          attrs.push(`TAGS="${escapeHtml(link.tags.join(','))}"`);
        }

        lines.push(`${indent}<DT><A ${attrs.join(' ')}>${title}</A>`);

        if (link.note && link.note.trim()) {
          lines.push(`${indent}<DD>${escapeHtml(link.note.trim())}</DD>`);
        }

        bookmarksProcessed++;
        opsSinceYield++;
        if (opsSinceYield >= 40) {
          opsSinceYield = 0;
          options.onProgress?.(foldersProcessed, bookmarksProcessed, link.title);
          await yieldToUi();
        }
      }
    }
  };

  await writeItems(items, 1);
  lines.push('</DL><p>', '');
  options.onProgress?.(foldersProcessed, bookmarksProcessed, 'HTML export complete');

  return lines.join('\n');
}

/**
 * Generates portable JSON backup preserving folder/bookmark IDs, timestamps, tags, notes, custom metadata & settings.
 */
export function buildJsonBackupEnvelope(params: {
  folders: Record<string, FolderRecord>;
  links: Record<string, LinkRecord>;
  settings: ExtensionSettings;
  dbCreatedAt: number;
  scopeType: ExportScopeType;
  rootFolderId: string | null;
  scopeLabel: string;
  includeSubfolders: boolean;
  includesSecrets: boolean;
}): BookmarkBackupEnvelope {
  const folderCount = Object.keys(params.folders).length;
  const bookmarkCount = Object.keys(params.links).length;
  const now = Date.now();

  const database: IndependentBookmarkDatabase = {
    schemaVersion: 2,
    createdAt: params.dbCreatedAt || now,
    updatedAt: now,
    folders: params.folders,
    links: params.links,
    settings: { ...params.settings },
  };

  return {
    format: 'independent-bookmark-vault',
    schemaVersion: 2,
    exportedAt: new Date(now).toISOString(),
    exportScope: {
      type: params.scopeType,
      rootFolderId: params.rootFolderId,
      scopeLabel: params.scopeLabel,
      includeSubfolders: params.includeSubfolders,
      includesSecrets: params.includesSecrets,
      folderCount,
      bookmarkCount,
    },
    database,
  };
}

/**
 * Encrypts a BookmarkBackupEnvelope into a self-verifying AES-256-GCM .enc.json package.
 */
export async function buildEncryptedBackupEnvelope(
  envelope: BookmarkBackupEnvelope,
  password: string,
  meta: {
    scopeLabel: string;
    scopeType: ExportScopeType;
    includeSubfolders: boolean;
    folderCount: number;
    bookmarkCount: number;
    includesSecrets: boolean;
  }
): Promise<EncryptedBookmarkBackupEnvelope> {
  const encrypted = await encryptJsonWithPassword(envelope, password);
  return {
    format: 'independent-bookmark-vault-encrypted',
    version: 1,
    cipher: encrypted.cipher,
    kdf: encrypted.kdf,
    payload: encrypted.payload,
    metadata: {
      exportedAt: envelope.exportedAt,
      scopeLabel: meta.scopeLabel,
      scopeType: meta.scopeType,
      includeSubfolders: meta.includeSubfolders,
      folderCount: meta.folderCount,
      bookmarkCount: meta.bookmarkCount,
      includesSecrets: meta.includesSecrets,
    },
  };
}
