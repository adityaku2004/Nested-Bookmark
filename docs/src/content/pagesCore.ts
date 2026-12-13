import { DocPageData } from './types';

export const CORE_DOC_PAGES: DocPageData[] = [
  {
    slug: 'introduction',
    path: '/introduction',
    title: 'Introduction',
    description:
      'Learn how Nested Bookmark Manager isolates your saved links, folders, tags, and encrypted secrets away from browser native bookmarks.',
    category: 'Overview',
    lastUpdated: 'December 2026',
    readingTimeMinutes: 4,
    sections: [
      {
        id: 'what-it-is',
        title: 'What is Nested Bookmark Manager?',
        paragraphs: [
          'Nested Bookmark Manager (packaged in manifest.json as Cross-Browser Bookmark Manager, v1.2.0) is a Manifest V3 WebExtension built with React 19, TypeScript, Vite 6, and Tailwind CSS for Mozilla Firefox and Google Chrome.',
          'Unlike traditional bookmark extensions that wrap or mirror browser bookmark APIs, this extension operates a completely independent bookmark database stored inside extension storage (chrome.storage.local or browser.storage.local) with automatic overflow to IndexedDB.',
        ],
        callout: {
          variant: 'info',
          title: 'Strict Native Bookmark Isolation',
          body: 'The extension never writes, reorders, synchronizes, or deletes native Chrome or Firefox bookmarks. The optional "bookmarks" permission is requested only if you explicitly start a native import inside the Import Wizard.',
        },
      },
      {
        id: 'architecture-overview',
        title: 'Independent Storage Architecture',
        paragraphs: [
          'React views communicate strictly with BookmarkContext and IndependentBookmarkService, which persists the database (key: independent_bookmark_vault_db_v2, schemaVersion: 2) through a unified StorageProvider interface.',
        ],
        visual: {
          kind: 'svg-asset',
          src: 'assets/architecture-flow.svg',
          alt: 'Independent Storage Architecture and Native Bookmark Isolation Diagram',
          caption:
            'Unified StorageProvider routing between ChromeStorageProvider, FirefoxStorageProvider, and IndexedDBStorageProvider.',
        },
        table: {
          headers: ['Provider Class', 'Underlying API', 'When Used'],
          rows: [
            [
              'ChromeStorageProvider',
              'chrome.storage.local',
              'Default primary store in Google Chrome and Chromium browsers (up to 3.5 MB threshold).',
            ],
            [
              'FirefoxStorageProvider',
              'browser.storage.local',
              'Default primary store in Mozilla Firefox 109.0+ (up to 3.5 MB threshold).',
            ],
            [
              'IndexedDBStorageProvider',
              'IndexedDB (IndependentBookmarkExtensionDB)',
              'Automatic offload when serialized vault exceeds 3.5 MB, explicit IndexedDB mode, or local web preview.',
            ],
          ],
        },
      },
      {
        id: 'who-this-is-for',
        title: 'Core Design Principles',
        bullets: [
          'Zero Mock Data on First Install: Fresh installs initialize an empty independent vault with zero sample links or pre-seeded folders.',
          'Unlimited Hierarchy Depth: Nest normal or secret folders arbitrarily deep, insert folders after bookmarks, and reorder freely.',
          'Real Web Crypto Privacy: Password-protected Secret Folders encrypt entire nested subtrees client-side using PBKDF2-HMAC-SHA256 (210,000 iterations) and AES-256-GCM.',
          'Portable Ownership: Export any scope (Root, Folder, Subfolder) to Netscape HTML, JSON Backup, or password-encrypted .enc.json.',
        ],
      },
    ],
  },
  {
    slug: 'getting-started',
    path: '/getting-started',
    title: 'Getting Started',
    description:
      'Set up your first independent folders, save tabs from the toolbar popup, organize with bulk tags, and protect sensitive collections.',
    category: 'Overview',
    lastUpdated: 'December 2026',
    readingTimeMinutes: 5,
    sections: [
      {
        id: 'first-launch',
        title: 'Opening Your Clean Empty Vault',
        paragraphs: [
          'When you first open the full-screen dashboard (index.html) or click the extension options page, Nested Bookmark Manager initializes an empty schema v2 database without sample data.',
          'From the empty state you can immediately click New Root Folder, Add Bookmark (including standalone root-level links), or Import Bookmarks.',
        ],
        visual: {
          kind: 'svg-asset',
          src: 'assets/workflow-live.svg',
          alt: 'Nested Bookmark Manager Working Cycle',
          caption: 'End-to-end daily workflow: Popup quick-save, full vault organization, secret locking, and portable export.',
        },
      },
      {
        id: 'five-minute-walkthrough',
        title: 'Quick-Start Workflow',
        steps: [
          {
            title: 'Create your first root folder',
            description:
              'Click New Root Folder in the sidebar or empty workspace. Leave Secret Folder unchecked for standard folders, or toggle Secret Folder ON to attach a password and AES-256-GCM encryption.',
          },
          {
            title: 'Quick-save the current tab from the toolbar popup',
            description:
              'Click the extension icon on any webpage (popup.html). The popup reads the active tab title and URL, remembers your last selected folder, lets you create inline folders, add #tags or notes, and click Save to Vault.',
          },
          {
            title: 'Inspect, tag, and launch in the full manager',
            description:
              'Click View Folder inside the popup (or Open Bookmark Vault from the right-click page menu) to open the full 3-pane dashboard where you can edit notes, star favorites, add custom key/value metadata, or batch-tag multiple bookmarks.',
          },
          {
            title: 'Create a backup early',
            description:
              'Open Export Bookmarks or Vault Settings -> Export Backup to save an encrypted .enc.json or lossless .json snapshot of your vault.',
          },
        ],
      },
      {
        id: 'keyboard-shortcuts',
        title: 'Keyboard Shortcuts & Quick Views',
        table: {
          headers: ['Shortcut / Control', 'Action'],
          rows: [
            ['Ctrl/Cmd + Shift + D', 'Open the Add Bookmark modal anywhere inside the full dashboard.'],
            ['Esc', 'Close the active modal dialog or context menu.'],
            ['Shift + Click', 'Select a contiguous range of bookmarks for Bulk Tag Management.'],
            ['Sidebar Quick Views', 'Filter unlocked bookmarks by All Bookmarks, Favorites, Recently Added, or Most Visited.'],
          ],
        },
      },
    ],
  },
  {
    slug: 'installation',
    path: '/installation',
    title: 'Installation',
    description:
      'Build chrome-dist, firefox-dist, .xpi, and .zip packages from source and load the extension into Firefox or Chrome.',
    category: 'Overview',
    lastUpdated: 'December 2026',
    readingTimeMinutes: 6,
    sections: [
      {
        id: 'distribution-status',
        title: 'Prerequisites & Distribution Status',
        paragraphs: [
          'Nested Bookmark Manager is currently distributed directly from source and packaged artifacts rather than through the Chrome Web Store or Mozilla Add-ons (AMO). You will need Node.js 18+ (20.x or 22.x recommended) and npm 9+.',
        ],
        callout: {
          variant: 'warning',
          title: 'Store Listing Notice',
          body: 'This extension is not currently published on Mozilla Add-ons (AMO) or the Chrome Web Store. Follow the developer installation steps below to build and load firefox-dist/, chrome-dist/, or local .xpi/.zip packages.',
        },
      },
      {
        id: 'build-from-source',
        title: 'Build Extension Artifacts',
        steps: [
          {
            title: 'Install project dependencies and verify types',
            description: 'From the repository root directory, install dependencies and run the TypeScript check.',
            code: 'npm install\nnpm run lint',
          },
          {
            title: 'Compile production bundles',
            description:
              'Running the Vite build automatically generates dist/, chrome-dist/ (service worker manifest), and firefox-dist/ (background scripts + Gecko ID manifest).',
            code: 'npm run build',
          },
          {
            title: 'Optional: Create .xpi and .zip packages',
            description:
              'Use the zero-dependency scripts/pack-xpi.mjs packager to output archive packages inside web-ext-artifacts/.',
            code: 'npm run pack:xpi   # Creates web-ext-artifacts/cross-browser-bookmark-manager.xpi\nnpm run pack:all   # Creates both Firefox .xpi and Chrome .zip',
          },
        ],
      },
      {
        id: 'install-firefox',
        title: 'Install in Mozilla Firefox (109.0+)',
        paragraphs: [
          'Two local loading paths are supported depending on which Firefox edition you use:',
        ],
        steps: [
          {
            title: 'Method A: Temporary Unpacked Add-on (All Firefox Editions)',
            description:
              'Navigate to about:debugging#/runtime/this-firefox, click "Load Temporary Add-on...", and select firefox-dist/manifest.json.',
          },
          {
            title: 'Method B: Install Unsigned .xpi (Developer Edition / Nightly / ESR)',
            description:
              'In about:config set xpinstall.signatures.required to false, then open about:addons -> Gear Icon -> "Install Add-on From File..." and choose web-ext-artifacts/cross-browser-bookmark-manager.xpi.',
          },
          {
            title: 'Optional: Automated workflow or AMO signing',
            description:
              'You can also run Firefox directly with Mozilla web-ext or sign an .xpi for standard Release Firefox using your AMO JWT credentials.',
            code: 'npx web-ext run --source-dir firefox-dist\nnpx web-ext sign --source-dir firefox-dist --api-key=<AMO_JWT_ISSUER> --api-secret=<AMO_JWT_SECRET>',
          },
        ],
      },
      {
        id: 'install-chrome',
        title: 'Install in Google Chrome & Chromium',
        steps: [
          {
            title: 'Open Chrome Extensions',
            description: 'Navigate to chrome://extensions in Chrome, Edge, Brave, Opera, or Vivaldi.',
          },
          {
            title: 'Enable Developer Mode and Load Unpacked',
            description:
              'Toggle Developer Mode ON in the top-right corner, click "Load unpacked", and choose the generated chrome-dist/ folder (not the repository root).',
          },
          {
            title: 'Pin and optionally enable Incognito',
            description:
              'Pin the extension icon to your toolbar. To save pages or launch tabs in private windows, click Details -> Allow in Incognito.',
          },
        ],
      },
    ],
  },
  {
    slug: 'features',
    path: '/features',
    title: 'Features',
    description:
      'Complete breakdown of every implemented feature in Nested Bookmark Manager v1.2.0 and clear separation of future roadmap items.',
    category: 'Overview',
    lastUpdated: 'December 2026',
    readingTimeMinutes: 5,
    sections: [
      {
        id: 'implemented-v120',
        title: 'Implemented Capabilities (v1.2.0)',
        table: {
          headers: ['Feature Area', 'Implemented Behavior'],
          rows: [
            [
              'Independent Storage Engine',
              'Stores everything in chrome.storage.local / browser.storage.local with transparent IndexedDB overflow above 3.5 MB or explicit IndexedDB engine mode.',
            ],
            [
              'Unlimited Nested Folders',
              'Create, rename, move, drag-and-drop reorder (inside/before/after), delete (including last root folder), and focus/zoom any folder subtree.',
            ],
            [
              'Secret Encrypted Folders',
              'PBKDF2-HMAC-SHA256 (210k iterations) + AES-256-GCM payload encryption, RAM-only key cache, configurable inactivity auto-lock (1–60m or Never), and search isolation while locked.',
            ],
            [
              'Toolbar Quick-Save Popup',
              'Active tab title & URL capture, last-folder memory, inline Normal/Secret folder creation, #tag parsing, notes, View Folder, Open All Tabs, and Incognito launch.',
            ],
            [
              'Bulk Tag Manager',
              'Checkbox & Shift+Click range selection across tree rows and search results with simultaneous single-pass atomic tag add/remove.',
            ],
            [
              'Browser & HTML Import Wizard',
              'Read-only adapters for Firefox, Chrome, and Netscape HTML files with recursive selection, duplicate URL detection, preview counts, and fresh internal ID generation.',
            ],
            [
              'Protected Export & Backup',
              'Scope export (Root, Folder, Subfolder) to Netscape HTML, JSON Backup, or AES-GCM .enc.json with mandatory Secret Folder password verification.',
            ],
            [
              'Vault Inspector & Metadata',
              'Detailed right panel with editable title, normalized URL, notes, favorite toggle, tags, visit counts, timestamps, and arbitrary custom key/value metadata.',
            ],
          ],
        },
      },
      {
        id: 'context-menus-views',
        title: 'Context Menus, Themes & Quick Views',
        bullets: [
          'Browser Right-Click Context Menus (background.js): "Save page to Bookmark Vault" on pages/links and "Open Bookmark Vault" on any webpage.',
          'In-App Context Menus: Right-click folders, subfolders, locked folders, bookmarks, or workspace background for quick Export, Import, Rename, Move, Lock/Unlock, Add Note, or Delete.',
          'Dark & Light Themes: Clean dark slate/navy default with instant light-mode toggle persisted in extension settings.',
          'Clean Empty State & Two-Step Vault Reset: Zero mock data on install plus guarded Confirm Clear All reset.',
        ],
      },
      {
        id: 'roadmap-items',
        title: 'Planned Roadmap (Not Yet Implemented)',
        paragraphs: [
          'The following capabilities are planned for future versions and are NOT present in v1.2.0:',
        ],
        bullets: [
          'Official store listings on Mozilla Add-ons (AMO) and Chrome Web Store.',
          'Optional user-controlled encrypted WebDAV / cloud sync adapter (currently backups are manual .json / .enc.json exports).',
        ],
      },
    ],
  },
  {
    slug: 'managing-folders',
    path: '/managing-folders',
    title: 'Managing Folders',
    description:
      'Create unlimited nested folders, reorder items via drag-and-drop, focus subtrees, and delete folders safely.',
    category: 'User Guide',
    lastUpdated: 'December 2026',
    readingTimeMinutes: 4,
    sections: [
      {
        id: 'folder-hierarchy',
        title: 'Unlimited Nesting & Tree Controls',
        paragraphs: [
          'Every folder stores an explicit parentId (null for root folders) and order index inside your independent vault. There is no fixed depth limit: folders can contain subfolders, bookmarks, or interleaved folders positioned after bookmarks.',
        ],
        bullets: [
          'Create Folders Anywhere: Use New Root Folder in the sidebar, right-click any folder -> New Subfolder, or create a folder directly inside the toolbar popup.',
          'Rename & Move: Right-click any folder -> Rename or Move to relocate it to root or another parent folder.',
          'Focus / Zoom Mode: Double-click a folder header or click Focus to isolate that folder subtree in the main canvas without losing sidebar navigation.',
          'Delete Any Folder: Deleting a folder removes its nested children and links—including the last remaining root folder, returning cleanly to the empty vault state.',
        ],
      },
      {
        id: 'drag-and-drop',
        title: 'Drag-and-Drop Reordering & Cycle Protection',
        paragraphs: [
          'Drag folders or bookmarks onto other folders (Inside) or drop lines (Before / After) to reorganize.',
          'IndependentBookmarkService validates parent-child relationships on every move to prevent cyclic ancestry (for example, dropping a parent folder into one of its own descendants) and re-encrypts affected secret containers automatically.',
        ],
      },
    ],
  },
  {
    slug: 'managing-bookmarks',
    path: '/managing-bookmarks',
    title: 'Managing Bookmarks',
    description:
      'Save active tabs via the popup, manage bulk tags, add rich notes and custom metadata, and launch folder tab groups.',
    category: 'User Guide',
    lastUpdated: 'December 2026',
    readingTimeMinutes: 5,
    sections: [
      {
        id: 'quick-save-popup',
        title: 'Quick-Save Popup & Tab Launching',
        paragraphs: [
          'Clicking the extension toolbar icon opens popup.html (CurrentPageBookmarkPopup). It reads your active tab via browserTabService, normalizes the URL, and lets you select any folder via a hierarchical searchable selector.',
        ],
        bullets: [
          'Remembers Last Folder: Automatically pre-selects your most recently used destination folder.',
          'Inline Folder Creation: Create a new Normal or Secret folder right inside the popup without leaving the page.',
          'View Folder Button: Jump directly to the full Bookmark Vault pre-focused on the target folder.',
          'Open All Tabs & Incognito: Open an entire folder of bookmarks in new tabs, or launch them inside a Private/Incognito window when incognito permission is enabled.',
        ],
      },
      {
        id: 'bulk-tags',
        title: 'Bulk Tag Management (Shift + Click)',
        paragraphs: [
          'Select multiple bookmarks using row checkboxes or hold Shift + Click to select a contiguous range across a folder or search results. Click Manage Tags in the floating multi-select bar to open BulkTagDialog.',
          'BulkTagDialog lets you add new tags and remove existing tags simultaneously in a single atomic pass, including inside unlocked secret folders (which re-encrypt transparently on save). Tag normalization strips leading # prefixes and deduplicates case-insensitively.',
        ],
      },
      {
        id: 'details-and-metadata',
        title: 'Notes, Favorites, Visit Counters & Custom Metadata',
        bullets: [
          'Rich Notes: Attach persistent multi-line notes to any bookmark via the right-hand Details panel or Note Dialog (tracks noteUpdatedAt).',
          'Favorites & Visit Tracking: Star bookmarks for quick filtering in the Favorites view; opening a link via the manager increments visitCount and updates lastVisitedAt.',
          'Custom Key-Value Metadata: Store arbitrary string, number, or boolean fields on any bookmark record inside customMeta.',
          'URL Safety & Favicons: URLs automatically normalize missing https:// schemes and reject unsafe javascript: URIs. When no custom icon URI is imported, favicons fall back cleanly.',
        ],
      },
    ],
  },
];
