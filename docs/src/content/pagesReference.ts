import { DocPageData } from './types';

export const REFERENCE_DOC_PAGES: DocPageData[] = [
  {
    slug: 'visual-guides',
    path: '/visual-guides',
    title: 'Visual Guides',
    description:
      'Architecture SVGs, structured UI layout schematics for key extension views, and instructions for adding live browser screenshots.',
    category: 'Reference',
    lastUpdated: 'December 2026',
    readingTimeMinutes: 4,
    sections: [
      {
        id: 'live-architecture-diagrams',
        title: 'Live Architecture & Pipeline SVGs',
        paragraphs: [
          'These vector diagrams document the actual data flow inside Nested Bookmark Manager v1.2.0—from the popup and React dashboard down to StorageProvider, Web Crypto AES-256-GCM encryption, and the Import/Export pipelines.',
        ],
        visual: {
          kind: 'svg-asset',
          src: 'assets/hero-banner.svg',
          alt: 'Nested Bookmark Manager v1.2.0 System Overview Banner',
          caption: 'Overview of independent vault architecture, encrypted secret folders, and browser/HTML pipelines.',
        },
      },
      {
        id: 'popup-and-dashboard-schematics',
        title: 'Extension UI Schematics (Popup, Vault & Secret Gate)',
        paragraphs: [
          'Below are structural schematics illustrating the actual controls inside the Toolbar Popup (popup.html) and Full Vault Manager (index.html), followed by the Secret Folder Lock and Export Password Gate.',
        ],
        visual: {
          kind: 'ui-schematic',
          schematicId: 'popup',
          alt: 'Structural schematic of the Quick-Save Popup interface',
          caption: 'Quick-Save Popup schematic: active tab capture, folder selector with inline New Folder, tags, notes, View Folder, and Open All Tabs.',
        },
      },
      {
        id: 'dashboard-schematic-section',
        title: 'Full Vault Dashboard Layout Schematic',
        visual: {
          kind: 'ui-schematic',
          schematicId: 'dashboard',
          alt: 'Structural schematic of the 3-pane Bookmark Vault Dashboard',
          caption: '3-pane Vault layout: Quick Views & Folder Directory (left), Tree/Search & Bulk Tag bar (center), Bookmark Details Inspector (right).',
        },
      },
      {
        id: 'secret-and-export-schematics',
        title: 'Secret Folder Lock & Export Verification Gate',
        visual: {
          kind: 'ui-schematic',
          schematicId: 'export-gate',
          alt: 'Structural schematic of Secret Folder verification inside ExportBookmarksDialog',
          caption: 'Export dialog verifies each locked Secret Folder password before allowing export or lets you exclude locked secrets.',
        },
      },
      {
        id: 'adding-screenshots',
        title: 'Adding Live Browser Screenshots',
        paragraphs: [
          'To replace or supplement schematics with captured browser PNG/WebP screenshots in future repository updates, drop image files into docs/public/assets/screenshots/ and reference them with visual.kind: "svg-asset" inside docs/src/content/pagesReference.ts.',
        ],
        codeBlock: {
          title: 'Drop-in screenshot asset path convention',
          language: 'text',
          code: 'docs/public/assets/screenshots/\n├── popup-quick-save.png\n├── vault-dashboard-dark.png\n├── secret-folder-unlock.png\n└── export-secret-gate.png',
        },
      },
    ],
  },
  {
    slug: 'troubleshooting',
    path: '/troubleshooting',
    title: 'Troubleshooting',
    description:
      'Diagnose and fix common extension loading, storage, secret password, permission, and import/export issues.',
    category: 'Reference',
    lastUpdated: 'December 2026',
    readingTimeMinutes: 5,
    sections: [
      {
        id: 'interactive-diagnostics',
        title: 'Common Issues & Resolutions',
        paragraphs: [
          'Use the search and category filter below to quickly pinpoint manifest loading errors, Firefox signature checks, permission prompts, or encrypted folder warnings.',
        ],
      },
    ],
    troubleshootingItems: [
      {
        id: 'chrome-manifest-missing',
        symptom: 'Chrome reports "Manifest file is missing or unreadable" on Load Unpacked',
        category: 'Installation',
        cause:
          'The repository root folder was selected instead of the compiled chrome-dist/ output directory.',
        resolution: [
          'Run npm run build from the repository root first.',
          'In chrome://extensions -> Load unpacked, select the generated chrome-dist/ folder.',
        ],
        code: 'npm run build',
      },
      {
        id: 'firefox-corrupt-xpi',
        symptom: 'Firefox says "This add-on could not be installed because it appears to be corrupt"',
        category: 'Installation',
        cause:
          'Standard Release Firefox blocks unsigned local .xpi files, or the outer folder instead of inner files was archived.',
        resolution: [
          'For quick testing on any Firefox edition, open about:debugging#/runtime/this-firefox and load firefox-dist/manifest.json.',
          'To install unsigned .xpi files permanently, use Firefox Developer Edition, Nightly, or ESR and set xpinstall.signatures.required = false in about:config.',
          'When packaging manually, always zip the contents inside firefox-dist/ rather than the parent directory, or run npm run pack:xpi.',
        ],
        code: 'npm run pack:xpi',
      },
      {
        id: 'optional-bookmarks-prompt',
        symptom: 'Browser asks for "Read and change your bookmarks" during import',
        category: 'Permissions',
        cause:
          'Firefox or Chrome native bookmark import requires optional_permissions: ["bookmarks"] to read browser.bookmarks.getTree() / chrome.bookmarks.getTree().',
        resolution: [
          'This permission is read-only in code and never requested at install time.',
          'If you prefer zero bookmark permissions, export a bookmarks.html file from your browser and use the Netscape HTML File import source instead.',
        ],
      },
      {
        id: 'secret-bookmarks-missing-search',
        symptom: 'Bookmarks inside a Secret Folder do not appear in search or Quick Views',
        category: 'Security',
        cause:
          'Locked Secret Folders remain encrypted in storage and are intentionally excluded from searchTree, flattenBookmarks, and duplicate detection until unlocked.',
        resolution: [
          'Click the locked folder in the sidebar or tree and enter its password to unlock it in RAM.',
          'Verify your Auto-Lock timer inside Vault Settings if folders lock sooner than expected (default is 5 minutes).',
        ],
      },
      {
        id: 'export-secret-password-prompt',
        symptom: 'Exporting Root Folder fails or pauses asking for Secret Folder passwords',
        category: 'Import & Export',
        cause:
          'Root exports detect any Secret Folders inside the tree and enforce password verification before exporting protected links.',
        resolution: [
          'Enter the password for each listed Secret Folder inside ExportBookmarksDialog to include its decrypted entries.',
          'Or toggle "Exclude locked secret folders" if you only want to export public folders right now.',
        ],
      },
      {
        id: 'incognito-launch-disabled',
        symptom: 'Open All in Incognito / Private Window fails or does not save from private tabs',
        category: 'Browsers' in ({} as Record<string, string>) ? 'Permissions' : 'Permissions',
        cause:
          'Browser private-window access is disabled by default for unpacked/newly installed extensions.',
        resolution: [
          'In Chrome: open chrome://extensions -> Details -> enable Allow in Incognito.',
          'In Firefox: open about:addons -> Cross-Browser Bookmark Manager -> set Run in Private Windows to Allow.',
        ],
      },
      {
        id: 'large-vault-indexeddb',
        symptom: 'Storage backend indicator switches from chrome/browser storage to IndexedDB Vault',
        category: 'Storage',
        cause:
          'Your serialized vault exceeded the 3.5 MB soft limit, triggering automatic transparent offload to IndexedDBStorageProvider.',
        resolution: [
          'No action needed—data remains synced automatically via the pointer stored in extension storage.',
          'You can inspect exact byte footprint and engine selection anytime in Vault Settings -> Storage, Auto-Lock & Backup.',
        ],
      },
    ],
  },
  {
    slug: 'faq',
    path: '/faq',
    title: 'FAQ',
    description:
      'Frequently asked questions about native bookmark isolation, encryption guarantees, multi-browser migration, and data ownership.',
    category: 'Reference',
    lastUpdated: 'December 2026',
    readingTimeMinutes: 4,
    sections: [
      {
        id: 'faq-list',
        title: 'Frequently Asked Questions',
        paragraphs: [
          'Answers below reflect the actual architecture of Nested Bookmark Manager v1.2.0.',
        ],
      },
    ],
    faqItems: [
      {
        id: 'uninstall-native-bookmarks',
        question: 'Does uninstalling the extension alter or delete my browser native bookmarks?',
        category: 'Architecture',
        answer:
          'No. The extension never writes to or modifies Chrome or Firefox native bookmarks. However, uninstalling an extension deletes its own local extension storage and IndexedDB data—always export a JSON or encrypted .enc.json backup before uninstalling.',
      },
      {
        id: 'recover-forgotten-password',
        question: 'Can I reset or recover a forgotten Secret Folder password?',
        category: 'Security',
        answer:
          'No. Because encryption keys are derived client-side via PBKDF2-HMAC-SHA256 from your password and plaintext passwords are never stored, forgotten passwords cannot be recovered or bypassed.',
      },
      {
        id: 'sync-between-devices',
        question: 'Does Nested Bookmark Manager sync across devices automatically?',
        category: 'Backup & Migration',
        answer:
          'Not automatically in v1.2.0. Everything is stored locally on your machine for strict privacy. To move your vault between browsers or devices, export an encrypted .enc.json or .json backup and restore it via Vault Settings -> Restore Backup.',
      },
      {
        id: 'difference-json-vs-html',
        question: 'When should I choose Netscape HTML vs. JSON vs. Encrypted .enc.json export?',
        category: 'Backup & Migration',
        answer:
          'Choose Netscape HTML (.html) when importing into Chrome, Firefox, Edge, or Safari native bookmarks. Choose JSON (.json) for lossless personal migration between installs of this extension. Choose Encrypted (.enc.json) whenever storing or transferring backups that include Secret Folders or sensitive links.',
      },
      {
        id: 'available-on-stores',
        question: 'Is the extension available on the Chrome Web Store or Mozilla Add-ons?',
        category: 'Browsers',
        answer:
          'Not yet. v1.2.0 is currently built and loaded locally from source (chrome-dist/, firefox-dist/, or local .xpi/.zip packages). Official store publishing is listed on the future roadmap.',
      },
      {
        id: 'why-empty-on-install',
        question: 'Why does the extension start empty instead of showing sample folders?',
        category: 'Architecture',
        answer:
          'In v1.2.0 all mock/demo data was removed so your independent vault begins cleanly empty with direct shortcuts to create a root folder, add a link, or import existing browser bookmarks.',
      },
    ],
  },
  {
    slug: 'changelog',
    path: '/changelog',
    title: 'Changelog',
    description:
      'Verified release history documenting implemented features across v1.0.0, v1.1.0, and v1.2.0.',
    category: 'Reference',
    lastUpdated: 'December 2026',
    readingTimeMinutes: 3,
    sections: [
      {
        id: 'release-history',
        title: 'Release History',
        paragraphs: [
          'Every entry below reflects verified capabilities present in the extension repository.',
        ],
      },
    ],
    releases: [
      {
        version: '1.2.0',
        label: 'Current Release',
        summary:
          'Zero mock data clean initialization, complete secret-aware Export System, and dedicated static documentation portal.',
        added: [
          'Complete Bookmark Export System (ExportBookmarksDialog + bookmarkExportService) supporting Entire Root, Selected Folder, and Selected Subfolder scopes.',
          'Netscape Bookmark HTML (.html), lossless JSON Backup (.json), and PBKDF2 + AES-256-GCM Encrypted Backup (.enc.json) export and restore.',
          'Mandatory Secret Folder password verification gate during exports, with option to explicitly exclude locked secrets on root exports.',
          'Two-step confirmed Clear Vault Data reset button and direct empty-vault onboarding actions.',
        ],
        changed: [
          'Removed all mock folders and sample bookmarks from seedData.ts so fresh installations start cleanly empty.',
          'Enabled deleting any folder including the last remaining root folder.',
        ],
        security: [
          'Added immediate self-decrypt verification check on every generated .enc.json encrypted backup before file download.',
          'Added explicit plaintext export acknowledgment when exporting unlocked secrets to unencrypted HTML or JSON.',
        ],
      },
      {
        version: '1.1.0',
        label: 'Feature Release',
        summary:
          'Bulk Tag Management modal and read-only Browser & HTML Bookmark Import Wizard.',
        added: [
          'Browser Bookmark Import Wizard with dedicated adapters for Firefox, Chrome, and Netscape HTML files.',
          'Recursive NativeFolderBrowser with expand/collapse, path display, search, duplicate URL detection, preview counts, and live progress.',
          'Bulk Tag Manager (BulkTagDialog) with Shift+Click range selection, Select all in folder, and single-pass atomic add/remove across unlocked vaults.',
        ],
        changed: [
          'Added optional_permissions: ["bookmarks"] requested strictly on-demand for native browser imports.',
        ],
      },
      {
        version: '1.0.0',
        label: 'Initial Vault Architecture',
        summary:
          'Independent cross-browser storage vault, unlimited nested folders, quick-save popup, and AES-256-GCM secret folders.',
        added: [
          'Unified StorageProvider abstraction (ChromeStorageProvider, FirefoxStorageProvider, IndexedDBStorageProvider with 3.5 MB automatic overflow).',
          'Unlimited nested folder tree with drag-and-drop reordering, notes, favorites, visit counters, and custom key/value metadata.',
          'Toolbar Quick-Save Popup (popup.html) with View Folder focus, inline folder creation, and Open All / Incognito tab launching.',
          'AES-256-GCM encrypted Secret Folders with PBKDF2-HMAC-SHA256 (210k iterations) and configurable inactivity auto-lock.',
        ],
        changed: [],
      },
    ],
  },
];
