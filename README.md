<div align="center">

<img src="./docs/svg/hero-banner.svg" alt="Cross-Browser Bookmark Manager v1.2.0 — Independent Vault & Live Overview" width="100%" />

# 🔖 Cross-Browser Bookmark Manager Extension (`v1.2.0`)

**A 100% independent, privacy-first bookmark vault, quick-save popup, tab launcher, browser/HTML import wizard, secret-protected export engine, bulk tag manager, and AES-256-GCM encrypted folder manager for Google Chrome and Mozilla Firefox.**

[![Version 1.2.0](https://img.shields.io/badge/Version-1.2.0-0ea5e9?style=for-the-badge)](#-features--whats-new-in-v120)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-2563eb?style=for-the-badge&logo=googlechrome&logoColor=white)](#-building-dist-chrome-dist-and-firefox-dist)
[![Chrome Ready](https://img.shields.io/badge/Chrome-chrome--dist-16a34a?style=for-the-badge&logo=googlechrome&logoColor=white)](#-testing-in-google-chrome--chromium-chrome-dist)
[![Firefox Ready](https://img.shields.io/badge/Firefox-firefox--dist%20%2B%20.xpi-ea580c?style=for-the-badge&logo=firefoxbrowser&logoColor=white)](#-testing-in-mozilla-firefox-firefox-dist--xpi)
[![Independent Vault](https://img.shields.io/badge/Storage-Independent%20Vault-0284c7?style=for-the-badge)](#-independent-storage-architecture)
[![Encrypted Vault](https://img.shields.io/badge/Private%20Folders-PBKDF2%20%2B%20AES--GCM-6d28d9?style=for-the-badge&logo=lock&logoColor=white)](#-security-crypto--bulk-tagging-live-pipeline)

[![React 19](https://img.shields.io/badge/React-19-087ea4?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 6](https://img.shields.io/badge/Vite-6-646cff?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Zero Mock Data](https://img.shields.io/badge/Initial%20Vault-Zero%20Mock%20Data-10b981?style=flat-square)](#-clean-empty-vault--reset-ux)

</div>

---

## 📌 Table of Contents

1. [🎬 Live Workflow Visualization](#-live-workflow-visualization)
2. [✨ Features & What's New in `v1.2.0`](#-features--whats-new-in-v120)
3. [🗄️ Independent Storage Architecture](#️-independent-storage-architecture)
4. [🔐 Security, Crypto & Bulk Tagging Live Pipeline](#-security-crypto--bulk-tagging-live-pipeline)
5. [🔄 Browser Import & Secret-Protected Export Live Pipeline](#-browser-import--secret-protected-export-live-pipeline)
6. [🧹 Clean Empty Vault & Reset UX](#-clean-empty-vault--reset-ux)
7. [🛠️ Prerequisites & Installation](#️-prerequisites--installation)
8. [💻 Local Development Preview](#-local-development-preview)
9. [📦 Building `dist`, `chrome-dist`, and `firefox-dist`](#-building-dist-chrome-dist-and-firefox-dist)
10. [🦊 Creating the Firefox `.xpi` & Chrome `.zip` Packages](#-creating-the-firefox-xpi--chrome-zip-packages)
11. [🌐 Testing in Google Chrome & Chromium (`chrome-dist/`)](#-testing-in-google-chrome--chromium-chrome-dist)
12. [🔥 Testing in Mozilla Firefox (`firefox-dist/` & `.xpi`)](#-testing-in-mozilla-firefox-firefox-dist--xpi)
13. [⚡ Automated Firefox Workflow with `web-ext`](#-automated-firefox-workflow-with-web-ext)
14. [🔒 Permissions & Privacy](#-permissions--privacy)
15. [📂 Project Structure](#-project-structure)
16. [🩺 Troubleshooting & FAQ](#-troubleshooting--faq)

---

## 🎬 Live Workflow Visualization

<div align="center">
  <img src="./docs/svg/workflow-live.svg" alt="Live Extension Working Cycle: Quick-Save Popup, Vault Tree & Bulk Tags, Private Crypto, and Import/Export" width="100%" />
</div>

1. **Click Toolbar Icon (`popup.html`)**: Reads the active tab's title and URL via `chrome.tabs` / `browser.tabs`, lets you choose any folder in your independent tree (including creating Normal or Secret folders on the spot), attach `#tags` + notes, and save directly into the vault—or click **View Folder** to open the full dashboard focused on that folder.
2. **Organize in Full Vault (`index.html`)**: Manage unlimited nested folders with Light/Dark mode tree connector lines, Shift-click multi-selection, drag-and-drop reordering, and the **Bulk Tag Manager** modal.
3. **Lock Sensitive Collections**: Mark any folder as **Secret** to derive a RAM-only **AES-256-GCM** key from your password and automatically wipe decrypted keys after configurable inactivity.
4. **Import, Export & Build Anywhere**: Import from Firefox, Chrome, or Netscape HTML files with fresh internal IDs, export scopes in **Netscape HTML**, **JSON Backup**, or password-encrypted **`.enc.json`** with secret folder password verification, and compile `chrome-dist/` + `firefox-dist/` simultaneously.

---

## ✨ Features & What's New in `v1.2.0`

### 🆕 What's New in `v1.2.0`
- 🧹 **Zero Mock Data & Clean Empty Vault Initialization**:
  - Removed all pre-populated sample folders and mock links. New installs start cleanly empty with direct onboarding buttons (**New Root Folder**, **Add Bookmark**, **Import Bookmarks**), plus full support for deleting any root folder and a two-step confirmed **Clear Vault Data** reset action.
- 📤 **Complete Bookmark Export System (`ExportBookmarksDialog` + `bookmarkExportService.ts`)**:
  - Accessible from the main header toolbar, sidebar, folder subheader, right-click context menus (root area, folders, subfolders, and locked secret folders), and Vault Settings.
  - Export **Entire Root Folder**, **Selected Folder**, **Selected Subfolder**, or **Folder + All Nested Subfolders** while preserving full folder hierarchy, tags, notes, timestamps, and metadata.
  - Supports **Netscape HTML** (compatible with Chrome & Firefox import), **JSON Backup** (lossless restore), and **Encrypted `.enc.json`** (`PBKDF2` + `AES-256-GCM`).
  - **Mandatory Secret Folder Protection**: Exporting any password-protected secret folder—or a root tree containing secret folders—prompts for each secret folder's password and verifies it against its KDF verifier before unlocking export, or lets you explicitly exclude locked secret folders when exporting a root tree.
- 📥 **Browser & HTML Bookmark Import Wizard (`ImportBookmarksDialog` + Adapters)**:
  - Dedicated adapters for **Firefox Bookmarks** (`firefoxBookmarkImportAdapter.ts`), **Chrome Bookmarks** (`chromeBookmarkImportAdapter.ts`), and **Netscape HTML** files (`htmlBookmarkImportAdapter.ts`).
  - Interactive recursive folder browser (`NativeFolderBrowser`) with expand/collapse, multi-folder or individual bookmark selection, search filtering, duplicate URL detection, preview counts, progress tracking, and encrypted secret folder destination support.
- 🏷️ **Bulk Tag Manager (`BulkTagDialog`)**:
  - Multi-select checkboxes on tree rows and search results with **Shift+Click** range selection, **Select all in folder**, and simultaneous **+ Add Tags** / **- Remove Tags** across public and unlocked secret vaults.

### Core Capabilities
- 🗄️ **Independent Bookmark Database**:
  - Primary storage never writes to or syncs with `chrome.bookmarks` or `browser.bookmarks`.
  - All folders, links, hierarchy, tags, notes, favorites, visit counts, timestamps, and custom key/value metadata live inside the extension's own isolated vault.
- 🌐 **Unified Cross-Browser Storage Abstraction (`src/services/storage/`)**:
  - `ChromeStorageProvider` (`chrome.storage.local`), `FirefoxStorageProvider` (`browser.storage.local`), and `IndexedDBStorageProvider` (standalone web preview, explicit IndexedDB mode, or transparent overflow above `3.5 MB`).
- 🔐 **AES-256-GCM Encrypted Private Folders + Configurable Auto-Lock**:
  - **PBKDF2-HMAC-SHA256** (`210,000` iterations, random 16-byte salt) derives a non-extractable 256-bit `AES-GCM` `CryptoKey` and a separate `SHA-256` verifier digest. Plaintext passwords are never stored.
  - Locked folders are hidden from search results, tag suggestions, and bulk operations.
  - Configurable inactivity auto-lock timer (`1 min`–`1 hr` or disabled) plus instant **Lock All** controls.
- ⚡ **Quick-Save, View Folder & Tab Launcher Popup (`popup.html`)**:
  - Captures active tab title & URL via `tabs`, saves into your independent vault, opens a folder's contents in a full dashboard tab (**View Folder**), or launches all links in a folder (including **Incognito / Private Mode**).

---

## 🗄️ Independent Storage Architecture

<div align="center">
  <img src="./docs/svg/architecture-flow.svg" alt="Live Independent Storage Architecture and Native Bookmark Isolation Diagram" width="100%" />
</div>

- React components **never** touch `chrome.storage`, `browser.storage`, `localStorage`, or `indexedDB` directly.
- Every read, write, bulk tag update, import batch, export build, and folder unlock flows through `BookmarkContext` → `BookmarkService` → `StorageProvider`.
- Uninstalling or reinstalling the extension never alters or deletes your browser's native bookmarks.
- Native browser bookmarks are never used for primary storage and are only read when the user explicitly initiates a browser import in the Import Wizard.

---

## 🔐 Security, Crypto & Bulk Tagging Live Pipeline

<div align="center">
  <img src="./docs/svg/private-crypto-live.svg" alt="Live AES-256-GCM Private Folder Encryption and Bulk Tag Manager Pipeline" width="100%" />
</div>

- **Zero Plaintext Passwords**: Every secret folder stores only `{ salt, iterations, verifierHash }` alongside its `{ iv, ciphertext }` AES-GCM payload.
- **RAM-Only Unlocking**: Decrypted `CryptoKey` instances and subtrees live strictly in memory inside `IndependentBookmarkService` and are wiped immediately on manual lock, folder deletion, vault clear, or inactivity timeout.
- **Single-Pass Atomic Bulk Tagging**: Tag additions and removals across multiple selected bookmarks re-encrypt touched secret stores and persist the database in one atomic pass.

---

## 🔄 Browser Import & Secret-Protected Export Live Pipeline

<div align="center">
  <img src="./docs/svg/import-export-live.svg" alt="Live Browser/HTML Import Wizard and Secret-Protected Export Pipeline" width="100%" />
</div>

### Import Pipeline (`src/services/import/`)
1. **Select Source**: Choose **Firefox Bookmarks**, **Chrome Bookmarks** (using on-demand `optional_permissions: ["bookmarks"]`), or upload an exported **Netscape HTML** file.
2. **Browse & Select**: Expand/collapse native folders recursively, search by folder path, title, or URL, and select whole trees or individual bookmarks.
3. **Preview & Configure**: Inspect folder counts, bookmark counts, nested folders, duplicate URLs against your existing independent vault, and unsupported entries; choose any destination folder (including root, new folder, or an unlocked/newly verified secret folder).
4. **Convert & Persist**: Every imported node receives a fresh internal ID (zero native ID dependencies) and persists through `StorageProvider` (automatically encrypting when targeting a secret folder).

### Export Pipeline (`src/services/export/`)
1. **Pick Scope**: Export **Entire Root Folder**, **Selected Folder**, **Selected Subfolder**, or **Folder Including Nested Subfolders**.
2. **Verify Secret Folders**:
   - Exporting a secret folder requires entering and verifying its password against the existing PBKDF2 verifier before decryption/export proceeds.
   - Exporting a root tree that contains secret folders clearly lists them and lets the user either **unlock/verify** each secret folder to include its decrypted contents or **exclude locked secret folders** while exporting public folders.
3. **Choose Output Format**:
   - **Netscape HTML** (`.html`): Standard browser-importable bookmark hierarchy preserving folder nesting, titles, URLs, tags, notes, and timestamps.
   - **JSON Backup** (`.json`): Complete lossless independent vault snapshot preserving IDs, hierarchy, tags, notes, favorites, timestamps, custom metadata, and KDF metadata.
   - **Encrypted Backup** (`.enc.json`): Wraps the full export JSON inside an `AES-256-GCM` envelope encrypted with a user-supplied backup password (`PBKDF2-HMAC-SHA256`), directly restorable via **Vault Settings → Restore JSON / .enc.json**.

---

## 🧹 Clean Empty Vault & Reset UX

- Fresh installations initialize via `createInitialDatabase()` with empty `folders: {}` and `links: {}` maps—no demo folders or sample URLs.
- When empty, the dashboard and sidebar display direct CTAs to **New Root Folder**, **Add Bookmark**, or **Import Bookmarks**.
- Standalone bookmarks can even be added at root level (`parentId: null`) before creating your first folder.
- Both the header Settings menu and **Storage, Auto-Lock & Backup** provide a two-step confirmed **Clear Vault Data** button (`Confirm Clear All` / `Cancel`) to prevent accidental data loss.

---

## 🛠️ Prerequisites & Installation

### 📋 Requirements
- **Node.js**: `v18.0.0` or higher (`v20.x` or `v22.x` recommended)
- **npm** (`v9+`) or **bun** (`v1.2+`)
- **Google Chrome** (or Edge / Brave / Opera / Vivaldi)
- **Mozilla Firefox** (`v109.0+` for Manifest V3; Firefox Developer Edition or Nightly recommended for testing unsigned `.xpi` packages)

### 📥 Install Dependencies

```bash
# 1. Navigate into the project directory
cd <project-folder>

# 2. Install all packages
npm install

# 3. Run TypeScript type-check
npm run lint
```

---

## 💻 Local Development Preview

Preview and test the full dashboard and popup UI in a standard browser tab (backed automatically by `IndexedDBStorageProvider`):

```bash
npm run dev
```

Open in your browser:
- 🖥️ **Full Bookmark Manager**: [http://localhost:3000/](http://localhost:3000/)
- 🧩 **Extension Popup Preview**: [http://localhost:3000/popup.html](http://localhost:3000/popup.html)

---

## 📦 Building `dist`, `chrome-dist`, and `firefox-dist`

Running the build command compiles the Vite bundle and automatically produces **all three distribution folders**:

```bash
npm run build
```

You can also run browser-targeted aliases (`npm run build:chrome` / `npm run build:firefox`), or clear generated folders anytime with `npm run clean`.

### 📁 Generated Output Folders

| Folder | Purpose | `manifest.json` Details |
|--------|---------|-------------------------|
| `dist/` | Base Vite multi-page production build | Shared base manifest (`v1.2.0`) |
| `chrome-dist/` | **Google Chrome / Chromium unpacked build** | Chrome MV3 manifest (`background.service_worker: "background.js"`, `options_ui`, no Gecko keys) |
| `firefox-dist/` | **Mozilla Firefox MV3 build** | Firefox MV3 manifest (`background.scripts: ["background.js"]`, `browser_specific_settings.gecko`, `options_ui`) |

Each extension directory contains:

```text
chrome-dist/  (and firefox-dist/)
├── manifest.json       # Browser-tailored WebExtension Manifest V3 (v1.2.0)
├── background.js       # Context menu worker (uses contextMenus + tabs only)
├── index.html          # Full-screen Bookmark Vault Dashboard
├── popup.html          # Extension Toolbar Popup (Quick Save, View Folder & Open All Tabs)
├── assets/             # Bundled JS and CSS files
└── icons/              # Extension icons (Icon.png + 16x16, 48x48, 128x128)
```

---

## 🦊 Creating the Firefox `.xpi` & Chrome `.zip` Packages

An `.xpi` file is a standard ZIP archive of `firefox-dist/` with `manifest.json` at the archive root.

### Option A: Built-in Zero-Dependency Packager (Recommended)

```bash
# Build dist/, chrome-dist/, firefox-dist/ AND package Firefox .xpi
npm run pack:xpi

# Package BOTH Firefox .xpi AND Chrome .zip
npm run pack:all
```

Outputs:
- `web-ext-artifacts/cross-browser-bookmark-manager.xpi` (Firefox Add-on package)
- `web-ext-artifacts/cross-browser-bookmark-manager-chrome.zip` (Chrome Web Store package)

### Option B: Using Mozilla `web-ext`

```bash
npm run build
npx web-ext build --source-dir firefox-dist --overwrite-dest
```

### Option C: Manual `zip` Command (macOS / Linux)

```bash
npm run build
mkdir -p web-ext-artifacts
cd firefox-dist
zip -r ../web-ext-artifacts/cross-browser-bookmark-manager.xpi ./*
cd ..
```

> ⚠️ **Important**: Always zip the **contents inside** `firefox-dist/` (`./*`), never the `firefox-dist` folder itself, so `manifest.json` sits at the root of the `.xpi`.

---

## 🌐 Testing in Google Chrome & Chromium (`chrome-dist/`)

1. 🏗️ Run `npm run build`.
2. 🧩 Navigate to `chrome://extensions`.
3. 🛠️ Enable **Developer Mode** in the top-right corner.
4. 📂 Click **"Load unpacked"** and select the **`chrome-dist`** directory.
5. 📌 Pin the extension to the toolbar via the puzzle icon.
6. 🕵️ Click **Details** → switch **Allow in Incognito** ON to enable private-window quick saving and incognito tab launches.
7. 🔄 After code edits, re-run `npm run build` and click **Reload (↻)** on `chrome://extensions`.

---

## 🔥 Testing in Mozilla Firefox (`firefox-dist/` & `.xpi`)

### Method 1: Load Unpacked from `firefox-dist/` (Any Firefox Edition)

1. 🏗️ Run `npm run build`.
2. 🧭 Navigate to `about:debugging#/runtime/this-firefox`.
3. 📂 Click **"Load Temporary Add-on..."** and choose **`firefox-dist/manifest.json`**.
4. 📌 Open `about:addons` → **Extensions** → **Cross-Browser Bookmark Manager** → set **Run in Private Windows** to **Allow**.

### Method 2: Install & Test the `.xpi` File

> ℹ️ Standard stable Firefox requires `.xpi` packages to be signed by AMO. To test an **unsigned** local `.xpi`, use **Firefox Developer Edition**, **Firefox Nightly**, or **Firefox ESR**.

1. 📦 Run `npm run pack:xpi`.
2. 🔓 In `about:config`, set `xpinstall.signatures.required` to **`false`** (Developer Edition / Nightly / ESR).
3. 🧩 Open `about:addons` → **⚙️ Gear icon** → **"Install Add-on From File..."** → choose **`web-ext-artifacts/cross-browser-bookmark-manager.xpi`**.
4. ✅ Verify end-to-end:
   - Fresh install opens completely empty with zero mock bookmarks.
   - Popup Quick-Save saves tabs into your independent extension vault without touching Firefox's native bookmarks (`Ctrl+Shift+O`).
   - Import Wizard optionally reads Firefox/Chrome/HTML bookmarks into fresh internal IDs inside the independent vault.
   - Export Dialog exports Root, Folder, or Subfolder trees to HTML, JSON, or encrypted `.enc.json` and enforces password verification on secret folders.
   - Private folders encrypt contents with AES-256-GCM, auto-lock on inactivity, and hide encrypted entries from search while locked.

### Method 3: Signing `.xpi` for Standard Release Firefox (Optional)

```bash
npm run build
npx web-ext sign --source-dir firefox-dist --api-key=<AMO_JWT_ISSUER> --api-secret=<AMO_JWT_SECRET>
```

---

## ⚡ Automated Firefox Workflow with `web-ext`

```bash
npm run build
npx web-ext run --source-dir firefox-dist
```

---

## 🔒 Permissions & Privacy

| Permission | Type | Purpose |
|------------|------|---------|
| `storage` | Required | Persist the independent bookmark database, settings, and IndexedDB overflow metadata via `chrome.storage.local` / `browser.storage.local`. |
| `tabs` | Required | Query the active tab's title/URL for saving and launch saved links or folder tab groups via WebExtension Tabs API. |
| `activeTab` | Required | Read the currently focused tab when the user invokes Quick-Save. |
| `contextMenus` | Required | Register right-click *"Save page to Bookmark Vault"* and *"Open Bookmark Vault"* actions. |
| `bookmarks` | **Optional** | Requested on-demand **only** if the user opens the Import Wizard and chooses **Import Firefox Bookmarks** or **Import Chrome Bookmarks**. Never requested at install time and never written to. |

- 🚫 **Zero Primary Native Bookmark Usage**: This extension never writes, syncs, modifies, or deletes native Chrome or Firefox browser bookmarks.
- 🛡️ **Zero Telemetry or External Servers**: Everything executes locally inside your browser.
- 🔐 **Web Crypto Encryption (`PBKDF2` + `AES-256-GCM`)**:
  - `210,000`-iteration `PBKDF2-HMAC-SHA256` with per-folder random 16-byte salt derives a 512-bit master secret split into a non-extractable `AES-GCM` `CryptoKey` and a `SHA-256` verifier digest.
  - Decrypted keys and subtrees exist strictly in RAM while unlocked and are wiped on manual lock or inactivity timeout.

---

## 📂 Project Structure

```text
├── docs/
│   └── svg/                          # Live animated SVG diagrams for README
│       ├── hero-banner.svg           # Animated v1.2.0 vault overview banner
│       ├── workflow-live.svg         # Animated 4-step extension working flow
│       ├── architecture-flow.svg     # StorageProvider & isolation boundary diagram
│       ├── private-crypto-live.svg   # AES-256-GCM & Bulk Tag Manager pipeline
│       └── import-export-live.svg    # Browser/HTML Import Wizard & Secret-Safe Export pipeline
├── public/
│   ├── manifest.json                 # Base WebExtension Manifest V3 template (v1.2.0)
│   ├── background.js                 # Cross-browser MV3 context menu background worker
│   └── icons/                        # Extension icons (Icon.png + 16/48/128px)
├── scripts/
│   └── pack-xpi.mjs                  # Zero-dependency .xpi & .zip packager
├── src/
│   ├── components/
│   │   ├── BookmarkDetails/          # Inspector (tags, notes, timestamps, custom metadata)
│   │   ├── BookmarkHeader/           # Search bar, lock status, export trigger & settings menu
│   │   ├── BookmarkManager/          # Full-screen dashboard, multi-select action bar & modals
│   │   ├── BookmarkSearch/           # Search across unlocked folders, URLs, tags & notes
│   │   ├── BookmarkSidebar/          # Quick views, folder directory, import/export buttons
│   │   ├── BookmarkTree/             # Recursive folder & bookmark nodes with connector lines
│   │   ├── ContextMenu/              # Right-click actions (open, lock, export, import, tags)
│   │   ├── CurrentPagePopup/         # Toolbar popup (save tab, View Folder & open folder tabs)
│   │   ├── Dialogs/                  # AddBookmark, BulkTag, CreateFolder, Unlock, Note, Settings
│   │   ├── EmptyState/               # Clean empty-vault onboarding CTAs & search/folder states
│   │   ├── Export/                   # ExportBookmarksDialog (scope, format & secret verification)
│   │   ├── FolderSelector/           # Searchable hierarchical folder picker
│   │   ├── Import/                   # ImportBookmarksDialog & recursive NativeFolderBrowser
│   │   └── Toast/                    # Action feedback notifications
│   ├── contexts/
│   │   └── BookmarkContext.tsx       # Vault state, multi-select, bulk tags, import/export & lock
│   ├── pages/
│   │   ├── BookmarkManagerPage.tsx   # Dashboard entry
│   │   └── PopupPage.tsx             # Toolbar popup entry
│   ├── services/
│   │   ├── export/
│   │   │   └── bookmarkExportService.ts       # Netscape HTML, JSON & AES-GCM .enc.json exporter
│   │   ├── import/
│   │   │   ├── bookmarkImportService.ts       # Import preview, dedup, progress & batch engine
│   │   │   ├── chromeBookmarkImportAdapter.ts # Chrome native bookmark adapter (read-only)
│   │   │   ├── firefoxBookmarkImportAdapter.ts# Firefox native bookmark adapter (read-only)
│   │   │   ├── htmlBookmarkImportAdapter.ts   # Netscape HTML parser adapter
│   │   │   └── importTypes.ts                 # Import sources, previews & progress types
│   │   ├── storage/                  # StorageProvider abstraction layer
│   │   │   ├── storageProvider.ts
│   │   │   ├── chromeStorageProvider.ts
│   │   │   ├── firefoxStorageProvider.ts
│   │   │   └── indexedDBProvider.ts
│   │   ├── bookmarkService.ts        # Independent DB, AES-GCM, bulk tags, import/export & backup
│   │   ├── browserTabService.ts      # Unified Chrome/Firefox tabs & incognito launcher
│   │   └── seedData.ts               # Empty initial independent vault schema (zero mock data)
│   ├── types/
│   │   ├── bookmark.ts               # FolderRecord, LinkRecord, encrypted & backup schemas
│   │   └── webextension.d.ts         # Scoped WebExtension API typings
│   └── utils/
│       ├── passwordUtils.ts          # PBKDF2-HMAC-SHA256 + AES-256-GCM crypto helpers
│       └── treeUtils.ts              # Tree traversal, lock guards, search & flatten
├── chrome-dist/                      # Generated Chrome extension build (gitignored)
├── firefox-dist/                     # Generated Firefox extension build (gitignored)
├── dist/                             # Generated Vite base build (gitignored)
├── web-ext-artifacts/                # Generated .xpi / .zip packages (gitignored)
├── index.html                        # HTML entry for full dashboard
├── popup.html                        # HTML entry for toolbar popup
├── package.json                      # Build, lint, and packaging scripts
├── vite.config.ts                    # Multi-page Vite config + dual-dist generator
└── README.md                         # Architecture, live SVG diagrams, build & testing guide
```

---

## 🩺 Troubleshooting & FAQ

### 1. Chrome says *"Manifest file is missing or unreadable"*
- Run `npm run build` first.
- In `chrome://extensions` → **Load unpacked**, select **`chrome-dist/`** (not the repository root).

### 2. Firefox says *"This add-on could not be installed because it appears to be corrupt"*
- When installing via `about:debugging`, select **`firefox-dist/manifest.json`**.
- For `.xpi` installation, standard Release Firefox blocks unsigned `.xpi` packages; use **Firefox Developer Edition / Nightly / ESR** with `xpinstall.signatures.required = false`, or sign via `npx web-ext sign`.

### 3. Does uninstalling the extension affect my browser's built-in bookmarks?
- **No.** Because this extension uses a completely isolated storage engine (`chrome.storage.local` / `browser.storage.local` / `IndexedDB`) and never writes to native browser bookmarks, you should export a JSON or encrypted `.enc.json` backup from **Export Bookmarks** or **Storage, Auto-Lock & Backup** before uninstalling if you want to migrate your vault data.
