import { DocPageData } from './types';

export const SECURITY_AND_DATA_PAGES: DocPageData[] = [
  {
    slug: 'secret-folders',
    path: '/secret-folders',
    title: 'Secret Folders',
    description:
      'Protect sensitive bookmark hierarchies using client-side PBKDF2-HMAC-SHA256 key derivation and AES-256-GCM encryption.',
    category: 'Security & Data',
    lastUpdated: 'December 2026',
    readingTimeMinutes: 6,
    sections: [
      {
        id: 'crypto-architecture',
        title: 'Cryptographic Design (PBKDF2 + AES-256-GCM)',
        paragraphs: [
          'Any root folder or nested subfolder can be marked as a Secret Folder with its own password. When created, src/utils/passwordUtils.ts derives a 512-bit master secret using Web Crypto PBKDF2-HMAC-SHA256 at 210,000 iterations with a random 16-byte (32-hex-character) salt.',
          'The derived 512 bits are split cleanly into two independent halves: the first 256 bits import as a non-extractable AES-GCM CryptoKey for encrypting/decrypting the folder subtree, and the second 256 bits are hashed with SHA-256 to store a constant-time password verifier.',
        ],
        visual: {
          kind: 'svg-asset',
          src: 'assets/private-crypto-live.svg',
          alt: 'AES-256-GCM Secret Folder Crypto and Bulk Tagging Pipeline',
          caption: 'Client-side PBKDF2 key derivation, AES-256-GCM payload encryption, and RAM-only unlock lifecycle.',
        },
        table: {
          headers: ['Parameter', 'Implementation Value'],
          rows: [
            ['Key Derivation Function', 'PBKDF2-HMAC-SHA256 (Web Crypto API)'],
            ['Iteration Count', '210,000 iterations'],
            ['Salt Size', '16 random bytes (128 bits, stored as hex)'],
            ['Cipher & Tag Mode', 'AES-256-GCM with fresh 12-byte random IV per encryption'],
            ['Password Storage', 'Zero plaintext passwords stored; SHA-256 verifier compared via constantTimeEqual'],
          ],
        },
      },
      {
        id: 'unlock-and-autolock',
        title: 'RAM-Only Unlocking & Auto-Lock Timer',
        paragraphs: [
          'Unlocking a Secret Folder verifies your password against the stored KDF verifier, derives the AES-GCM key, decrypts { folders, links } into memory-only Maps (unlockedKeys and unlockedSubtrees), and starts an inactivity timer.',
          'While locked, every bookmark, nested subfolder, tag, and note inside the encrypted payload is omitted from global search (searchTree), Quick Views (flattenBookmarks), tag suggestions, and import duplicate detection.',
        ],
        bullets: [
          'Configurable Auto-Lock Intervals: Choose 1 minute, 5 minutes (default), 15 minutes, 30 minutes, 60 minutes, or Never inside Vault Settings.',
          'Manual Instant Lock: Lock an individual folder via context menu or click Lock All in the top header.',
          'Automatic Key Wipe: Closing the tab, locking manually, deleting the folder, or reaching inactivity timeout clears in-memory keys and decrypted trees immediately.',
        ],
      },
      {
        id: 'honest-limitations',
        title: 'Important Security Boundaries & Limitations',
        callout: {
          variant: 'warning',
          title: 'No Password Recovery Exists',
          body: 'Because plaintext passwords are never saved anywhere and encryption keys derive directly from your password, forgetting a Secret Folder password permanently prevents decrypting its encryptedPayload.',
        },
        bullets: [
          'Folder Title Visibility: A locked secret folder displays its folder title and lock badge in the sidebar tree so you can locate and unlock it; do not put sensitive secrets inside the folder title itself.',
          'Unlocked Session Window: While a Secret Folder remains unlocked in memory, its decrypted bookmarks are viewable in the active UI and eligible for bulk tagging or import until locked or timed out.',
        ],
      },
    ],
  },
  {
    slug: 'importing-bookmarks',
    path: '/importing-bookmarks',
    title: 'Importing Bookmarks',
    description:
      'Import bookmarks from Firefox, Chrome, or exported Netscape HTML files into fresh internal IDs inside your independent vault.',
    category: 'Security & Data',
    lastUpdated: 'December 2026',
    readingTimeMinutes: 5,
    sections: [
      {
        id: 'three-import-sources',
        title: 'Supported Import Adapters',
        paragraphs: [
          'The Import Bookmarks Wizard (ImportBookmarksDialog.tsx and src/services/import/) provides three read-only adapters that transform external bookmarks into fresh internal FolderRecord and LinkRecord IDs without retaining native browser IDs or mutating browser bookmark stores.',
        ],
        visual: {
          kind: 'svg-asset',
          src: 'assets/import-export-live.svg',
          alt: 'Browser/HTML Import Wizard and Secret-Protected Export Pipeline',
          caption: 'Import adapters convert Firefox, Chrome, and Netscape HTML hierarchies into isolated internal records.',
        },
        table: {
          headers: ['Source Adapter', 'Implementation File', 'Permissions & Mechanics'],
          rows: [
            [
              'Firefox Bookmarks',
              'firefoxBookmarkImportAdapter.ts',
              'Requests optional "bookmarks" permission on demand, calls browser.bookmarks.getTree(), and unwraps root________.',
            ],
            [
              'Chrome Bookmarks',
              'chromeBookmarkImportAdapter.ts',
              'Requests optional "bookmarks" permission on demand and walks chrome.bookmarks.getTree() read-only.',
            ],
            [
              'Netscape HTML File',
              'htmlBookmarkImportAdapter.ts',
              'Zero extra permissions; safely parses <DL>/<DT>/<H3>/<A>, ADD_DATE, LAST_MODIFIED, TAGS, ICON_URI, and <DD> notes via DOMParser without DOM injection.',
            ],
          ],
        },
      },
      {
        id: 'selection-and-options',
        title: 'Recursive Selection, Deduplication & Destinations',
        steps: [
          {
            title: 'Browse and filter the source tree',
            description:
              'NativeFolderBrowser renders folders recursively with expand/collapse, bookmark counts, folder path breadcrumbs, text search, individual bookmark toggles, and "select all inside folder" controls.',
          },
          {
            title: 'Configure hierarchy, metadata, and duplicates',
            description:
              'Choose whether to preserve nested folder structure or flatten into one folder, import HTML descriptions/tags, skip or allow duplicate URLs against unlocked vault entries, and apply custom wrapper/folder name templates.',
          },
          {
            title: 'Pick any independent vault destination',
            description:
              'Import into Vault Root, an existing normal folder, a newly created folder, or a Secret Folder (prompting for password verification if locked, or auto-encrypting immediately on save).',
          },
          {
            title: 'Review live preview counts before committing',
            description:
              'Inspect total folders, nested folders, bookmarks, detected duplicate URLs, and unsupported entries (such as javascript:, place:, or separators) alongside real-time import progress percentage and final summary.',
          },
        ],
      },
    ],
  },
  {
    slug: 'exporting-bookmarks',
    path: '/exporting-bookmarks',
    title: 'Exporting Bookmarks',
    description:
      'Export the entire root vault, selected folders, or nested subfolders to Netscape HTML, lossless JSON, or encrypted .enc.json.',
    category: 'Security & Data',
    lastUpdated: 'December 2026',
    readingTimeMinutes: 5,
    sections: [
      {
        id: 'export-entry-points-and-scopes',
        title: 'Export Locations & Scopes',
        paragraphs: [
          'ExportBookmarksDialog can be opened from the main header toolbar, sidebar, folder subheader, right-click context menus (root workspace, folders, subfolders, and locked secret folders), and Vault Settings.',
        ],
        bullets: [
          'Entire Root Folder: Exports the full vault tree (all root folders, subfolders, and standalone root links).',
          'Selected Folder / Subfolder: Export only direct links inside a folder, or include all nested subfolders recursively while preserving complete hierarchy.',
        ],
      },
      {
        id: 'export-formats',
        title: 'Supported Export Formats',
        table: {
          headers: ['Format', 'Extension', 'Best Use Case & Preserved Data'],
          rows: [
            [
              'Netscape Bookmark HTML',
              '.html',
              'Standard NETSCAPE-Bookmark-file-1 compatible with Firefox, Chrome, Edge, Safari, and re-import. Preserves hierarchy, titles, URLs, ADD_DATE, LAST_MODIFIED, ICON_URI, and <DD> notes/tags.',
            ],
            [
              'JSON Backup',
              '.json',
              'Lossless independent-bookmark-vault envelope (schemaVersion: 2) preserving internal IDs, hierarchy, tags, notes, favorites, visitCount, timestamps, customMeta, and settings.',
            ],
            [
              'Encrypted Backup',
              '.enc.json',
              'Wraps the full JSON snapshot inside an AES-256-GCM encrypted envelope (PBKDF2-HMAC-SHA256) with immediate self-decryption check before download.',
            ],
          ],
        },
      },
      {
        id: 'secret-folder-export-gate',
        title: 'Secret Folder Password Verification Gate',
        paragraphs: [
          'Whenever an export target is a Secret Folder—or is a Root/parent scope that contains Secret Folders—the Export engine enforces mandatory password protection before generating output:',
        ],
        callout: {
          variant: 'security',
          title: 'Mandatory Secret Verification',
          body: 'Locked Secret Folder contents are never exported silently. Each secret folder inside your chosen scope must be verified with its password via verifyExportFolderPassword, or explicitly excluded when exporting a broader root/parent scope.',
        },
        bullets: [
          'Incorrect Password Handling: Wrong passwords display an inline verification error and allow retrying without bypassing protection.',
          'Plaintext Warning on HTML / JSON: Exporting verified/unlocked secret contents to unencrypted .html or .json requires checking an explicit plaintext acknowledgment checkbox; Encrypted .enc.json keeps secrets encrypted end-to-end.',
        ],
      },
    ],
  },
  {
    slug: 'backup-and-restore',
    path: '/backup-and-restore',
    title: 'Backup and Restore',
    description:
      'Create lossless JSON or encrypted .enc.json backups, restore with Replace or Merge modes, and safely reset your vault.',
    category: 'Security & Data',
    lastUpdated: 'December 2026',
    readingTimeMinutes: 4,
    sections: [
      {
        id: 'backup-best-practices',
        title: 'Creating Portable Vault Backups',
        paragraphs: [
          'Because Nested Bookmark Manager isolates your data inside local browser extension storage instead of syncing with a cloud account, periodic backups protect your collection against browser profile resets or extension uninstalls.',
          'Open Vault Settings (Storage, Auto-Lock & Backup) or Export Bookmarks to generate either an unencrypted .json snapshot or a password-protected .enc.json encrypted backup.',
        ],
        codeBlock: {
          title: 'Encrypted Backup Envelope Structure (.enc.json)',
          language: 'json',
          code: '{\n  "format": "independent-bookmark-vault-encrypted",\n  "version": 1,\n  "cipher": "AES-256-GCM",\n  "exportedAt": 1765619366000,\n  "kdf": {\n    "algorithm": "PBKDF2-HMAC-SHA256",\n    "iterations": 210000,\n    "salt": "<32-hex-chars>",\n    "verifier": "<sha256-hex>"\n  },\n  "payload": {\n    "iv": "<base64-12-bytes>",\n    "ciphertext": "<base64-aes-gcm>",\n    "updatedAt": 1765619366000\n  }\n}',
        },
      },
      {
        id: 'restore-modes',
        title: 'Restoring Backups (Replace vs. Merge)',
        paragraphs: [
          'Inside Vault Settings -> Restore Backup, select any .json (independent-bookmark-vault) or .enc.json (independent-bookmark-vault-encrypted) file. Encrypted backups prompt for the backup password and decrypt locally in memory first.',
        ],
        table: {
          headers: ['Restore Mode', 'Behavior'],
          rows: [
            [
              'Replace All',
              'Replaces your entire current vault database with the backup snapshot and resets in-memory unlocked secret caches.',
            ],
            [
              'Merge Into Existing',
              'Merges folders and links from the backup into your active vault while preserving existing records.',
            ],
          ],
        },
      },
      {
        id: 'vault-reset',
        title: 'Two-Step Clear Vault Data',
        paragraphs: [
          'To start over with a clean slate, both the top Settings menu and Vault Settings provide a Clear Vault Data action protected by a two-step Confirm Clear All confirmation. Clearing wipes folders, links, and RAM unlock caches back to createInitialDatabase().',
        ],
      },
    ],
  },
  {
    slug: 'browser-compatibility',
    path: '/browser-compatibility',
    title: 'Browser Compatibility',
    description:
      'Manifest V3 architecture differences, Gecko settings, storage limits, and private/incognito behavior across Firefox and Chrome.',
    category: 'Reference',
    lastUpdated: 'December 2026',
    readingTimeMinutes: 4,
    sections: [
      {
        id: 'browser-targets',
        title: 'Chrome vs. Firefox Manifest & Runtime Differences',
        paragraphs: [
          'Running npm run build compiles shared UI bundles once and emits tailored Chrome and Firefox Manifest V3 outputs via vite.config.ts:',
        ],
        table: {
          headers: ['Dimension', 'Google Chrome / Chromium (chrome-dist/)', 'Mozilla Firefox 109.0+ (firefox-dist/)'],
          rows: [
            ['Background Worker', 'background.service_worker: "background.js"', 'background.scripts: ["background.js"]'],
            ['Primary Storage', 'chrome.storage.local', 'browser.storage.local'],
            ['Gecko Metadata', 'Stripped cleanly from Chrome manifest', 'gecko.id: cross-browser-bookmarks@local.addon, strict_min_version: 109.0'],
            ['Telemetry Declaration', 'Zero external network calls', 'data_collection_permissions: { required: ["none"] }'],
            ['Incognito Mode', '"incognito": "spanning" (toggle Allow in Incognito)', '"incognito": "spanning" (toggle Run in Private Windows)'],
          ],
        },
      },
      {
        id: 'storage-overflow',
        title: 'Storage Engine & 3.5 MB IndexedDB Overflow',
        paragraphs: [
          'Chrome and Firefox limit standard extension local storage keys/quotas differently across versions. To guarantee large bookmark vaults with thousands of links, notes, and encrypted subtrees never fail writes, IndependentBookmarkService monitors serialized JSON size.',
          'Whenever the database exceeds 3.5 MB (3,670,016 bytes)—or when a user explicitly selects IndexedDB Direct in Vault Settings—the full vault writes to IndexedDB (IndependentBookmarkExtensionDB, store storage_entries) and stores a lightweight { __offloadedToIndexedDB: true } pointer in extension storage.',
        ],
      },
    ],
  },
  {
    slug: 'privacy-and-security',
    path: '/privacy-and-security',
    title: 'Privacy and Security',
    description:
      'Full permission audit, zero-telemetry architecture, URL sanitization, and cryptographic guarantees.',
    category: 'Reference',
    lastUpdated: 'December 2026',
    readingTimeMinutes: 4,
    sections: [
      {
        id: 'permissions-audit',
        title: 'WebExtension Permissions Audit',
        table: {
          headers: ['Permission', 'Requirement', 'Exact Usage in Codebase'],
          rows: [
            ['storage', 'Required', 'Reads/writes independent_bookmark_vault_db_v2 or IndexedDB offload pointer.'],
            ['tabs', 'Required', 'Reads active tab metadata for Quick-Save and launches tabs / Incognito tab groups.'],
            ['activeTab', 'Required', 'Allows reading focused tab URL/title when user clicks the toolbar icon.'],
            ['contextMenus', 'Required', 'Registers "Save page to Bookmark Vault" and "Open Bookmark Vault" in background.js.'],
            [
              'bookmarks',
              'Optional (On-Demand)',
              'Never requested at install time. Requested only when explicitly importing Firefox or Chrome native bookmarks.',
            ],
          ],
        },
      },
      {
        id: 'hardening-controls',
        title: 'Data Protection & Input Hardening',
        bullets: [
          'Zero Backend, Zero Analytics, Zero AI Calls: No analytics SDKs, crash reporters, or remote databases exist anywhere in the extension.',
          'Safe HTML Import Parsing: Netscape HTML bookmark files are parsed via DOMParser without injecting raw HTML strings into the active document.',
          'URL Validation: Dangerous javascript: URIs are rejected on save and import.',
          'Favicon Note: When no custom icon URL is stored or imported, BookmarkDetails and tree rows fall back to standard domain favicon lookup unless replaced with an imported ICON_URI.',
        ],
      },
    ],
  },
];
