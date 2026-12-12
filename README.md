<div align="center">

<img src="./docs/svg/hero-banner.svg" alt="Cross-Browser Bookmark Manager v1.2.0 — Independent Vault & Live Overview" width="100%" />

# 🔖 Cross-Browser Bookmark Manager Extension (`v1.2.0`)

**A 100% independent, privacy-first bookmark vault, quick-save popup, tab launcher, import/export engine, bulk tag manager, and AES-GCM encrypted folder manager for Google Chrome and Mozilla Firefox.**

[![Version 1.2.0](https://img.shields.io/badge/Version-1.2.0-0ea5e9?style=for-the-badge)](#-whats-new-in-v120)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-2563eb?style=for-the-badge&logo=googlechrome&logoColor=white)](#-building-dist-chrome-dist-and-firefox-dist)
[![Chrome Ready](https://img.shields.io/badge/Chrome-chrome--dist-16a34a?style=for-the-badge&logo=googlechrome&logoColor=white)](#-testing-in-google-chrome--chromium-chrome-dist)
[![Firefox Ready](https://img.shields.io/badge/Firefox-firefox--dist%20%2B%20.xpi-ea580c?style=for-the-badge&logo=firefoxbrowser&logoColor=white)](#-testing-in-mozilla-firefox-firefox-dist--xpi)
[![Independent Vault](https://img.shields.io/badge/Storage-Independent%20Vault-0284c7?style=for-the-badge)](#-independent-storage-architecture)
[![Encrypted Vault](https://img.shields.io/badge/Private%20Folders-PBKDF2%20%2B%20AES--GCM-6d28d9?style=for-the-badge&logo=lock&logoColor=white)](#-security-crypto--bulk-tagging-live-pipeline)

[![React 19](https://img.shields.io/badge/React-19-087ea4?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 6](https://img.shields.io/badge/Vite-6-646cff?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Zero Native Bookmarks](https://img.shields.io/badge/Native%20Bookmarks%20API-None-10b981?style=flat-square)](#-permissions--security)

</div>

---

## 📌 Table of Contents

1. [🎬 Live Workflow Visualization](#-live-workflow-visualization)
2. [✨ Features & What's New in `v1.2.0`](#-features--whats-new-in-v120)
3. [🗄️ Independent Storage Architecture](#️-independent-storage-architecture)
4. [🔐 Security, Crypto & Bulk Tagging Live Pipeline](#-security-crypto--bulk-tagging-live-pipeline)
5. [🛠️ Prerequisites & Installation](#️-prerequisites--installation)
6. [💻 Local Development Preview](#-local-development-preview)
7. [📦 Building `dist`, `chrome-dist`, and `firefox-dist`](#-building-dist-chrome-dist-and-firefox-dist)
8. [🦊 Creating the Firefox `.xpi` Package](#-creating-the-firefox-xpi-package)
9. [🌐 Testing in Google Chrome & Chromium (`chrome-dist/`)](#-testing-in-google-chrome--chromium-chrome-dist)
10. [🔥 Testing in Mozilla Firefox (`firefox-dist/` & `.xpi`)](#-testing-in-mozilla-firefox-firefox-dist--xpi)
11. [⚡ Automated Firefox Workflow with `web-ext`](#-automated-firefox-workflow-with-web-ext)
12. [🔒 Permissions & Security](#-permissions--security)
13. [📂 Project Structure](#-project-structure)
14. [🩺 Troubleshooting & FAQ](#-troubleshooting--faq)

---

## 🎬 Live Workflow Visualization

<div align="center">
  <img src="./docs/svg/workflow-live.svg" alt="Live Extension Working Cycle: Quick-Save Popup, Vault Tree & Bulk Tags, Private Crypto, and Cross-Browser Dist" width="100%" />
</div>

1. **Click Toolbar Icon (`popup.html`)**: Reads the active tab's title and URL via `chrome.tabs` / `browser.tabs`, lets you choose any folder in your independent tree, attach `#tags` + notes, and save directly into the vault—or click **View Folder** to open the full dashboard focused on that folder.
2. **Organize in Full Vault (`index.html`)**: Manage unlimited nested folders with crisp Light/Dark mode tree connector lines, Shift-click multi-selection, and the **Bulk Tag Manager** modal.
3. **Lock Sensitive Collections**: Mark any folder as **Secret** to derive a RAM-only **AES-256-GCM** key from your password and automatically wipe decrypted keys after inactivity.
4. **Build & Migrate Anywhere**: `npm run build` compiles `chrome-dist/` and `firefox-dist/` simultaneously, while JSON Backup & Restore transfers your entire vault across browsers without touching native bookmarks.

---

## ✨ Features & What's New in `v1.2.0`

### 🆕 What's New in `v1.2.0`
- 🧹 **Zero Mock Data & Clean Empty Vault Start**:
  - Removed all pre-populated sample folders and mock links—fresh installations start cleanly empty with direct actions to create root folders, add bookmarks, or import from your browser, plus a confirmed **Clear Vault Data** control in settings.
- 📤 **Bookmark Export System (Root, Folders, Subfolders & Encrypted Secret Backups)**:
  - Export the entire root folder, any selected folder, subfolder, or folder tree in **Netscape HTML**, **JSON Backup**, or password-encrypted **`.enc.json`** formats.
  - Password verification is enforced before exporting any password-protected secret folder, with explicit include/exclude handling when exporting a root tree containing secret folders.
- 📥 **Browser & HTML Bookmark Import Wizard**:
  - One-click optional import from **Firefox**, **Chrome**, or exported **Netscape HTML** files with recursive folder selection, duplicate URL detection, and encrypted secret folder destination support.
- 🏷️ **Bulk Tag Manager (`BulkTagDialog`)**:
  - Multi-select checkboxes on tree rows and search results with **Shift+Click** range selection, **Select all in folder**, and simultaneous **+ Add Tags** / **- Remove Tags** persistence across public and unlocked secret vaults.

### Core Capabilities
- 🗄️ **Completely Independent Bookmark Database (Zero Native Bookmark APIs)**:
  - Never calls `chrome.bookmarks` or `browser.bookmarks` and does **not** request the `"bookmarks"` permission.
  - All folders, links, parent-child hierarchy, tags, notes, favorites, visit counts, timestamps, and custom key/value metadata live inside the extension's own isolated database.
- 🌐 **Unified Cross-Browser Storage Abstraction (`src/services/storage/`)**:
  - `ChromeStorageProvider`: uses `chrome.storage.local` on Chromium browsers.
  - `FirefoxStorageProvider`: uses `browser.storage.local` on Mozilla Firefox.
  - `IndexedDBStorageProvider`: powers standalone web builds, large databases (>3.5 MB automatic offloading), or explicit IndexedDB preference.
- 🔐 **AES-256-GCM Encrypted Private Folders + Configurable Auto-Lock**:
  - Choose between **Normal** and **Secret** folders when creating folders in the dashboard or popup.
  - Passwords derive a non-extractable 256-bit **AES-GCM** encryption key + separate verification digest via **PBKDF2-HMAC-SHA256** (210,000 iterations, random 16-byte salt). Plaintext passwords are never stored.
  - Locked private folder data cannot appear in search results, tag suggestions, or bulk tag pickers.
  - Configurable inactivity auto-lock timer (`1 min`–`1 hr` or disabled) plus instant **Lock All** controls.
- ⚡ **Quick-Save, View Folder & Tab Launcher Popup (`popup.html`)**:
  - Captures the active tab's title and URL via the `tabs` API, saves directly to your independent vault, opens a folder's contents in a full dashboard tab (**View Folder**), or opens all links in a folder (including **Incognito / Private Mode**).
  - Includes a browser context menu (`Save page to Bookmark Vault` / `Open Bookmark Vault`).
- 🏷️ **Tags, Notes, Custom Metadata & JSON Backup/Restore**:
  - Organize links with `#tags`, personal notes, favorites, creation/modification timestamps, and arbitrary `key: value` metadata fields.
  - Full **JSON Backup Export & Restore** (`Replace All` or `Merge Into Existing`) from **Storage, Auto-Lock & Backup**.
- 🌗 **Refined Light & Dark Mode**:
  - High-contrast Light and Dark themes with vertical and horizontal folder tree connector lines.

---

## 🗄️ Independent Storage Architecture

<div align="center">
  <img src="./docs/svg/architecture-flow.svg" alt="Live Independent Storage Architecture and Native Bookmark Isolation Diagram" width="100%" />
</div>

- React components **never** touch `chrome.storage`, `browser.storage`, `localStorage`, or `indexedDB` directly.
- Every read, write, bulk tag update, and folder unlock flows through `BookmarkContext` → `BookmarkService` → `StorageProvider`.
- Uninstalling or reinstalling the extension never alters or deletes your browser's native bookmarks.

---

## 🔐 Security, Crypto & Bulk Tagging Live Pipeline

<div align="center">
  <img src="./docs/svg/private-crypto-live.svg" alt="Live AES-256-GCM Private Folder Encryption and Bulk Tag Manager Pipeline" width="100%" />
</div>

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
```

Type-check verification:

```bash
npm run lint
```

---

## 💻 Local Development Preview

You can preview and test the full dashboard and popup UI in a standard browser tab (backed automatically by `IndexedDBStorageProvider`):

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
| `dist/` | Base Vite multi-page production build | Shared base manifest |
| `chrome-dist/` | **Google Chrome / Chromium unpacked build** | Chrome MV3 manifest (`background.service_worker: "background.js"`, `options_ui`, no Gecko keys) |
| `firefox-dist/` | **Mozilla Firefox MV3 build** | Firefox MV3 manifest (`background.scripts: ["background.js"]`, `browser_specific_settings.gecko`, `options_ui`) |

Each extension directory contains:

```text
chrome-dist/  (and firefox-dist/)
├── manifest.json       # Browser-tailored WebExtension Manifest V3
├── background.js       # Context menu worker (uses contextMenus + tabs only)
├── index.html          # Full-screen Bookmark Vault Dashboard
├── popup.html          # Extension Toolbar Popup (Quick Save, View Folder & Open All Tabs)
├── assets/             # Bundled JS and CSS files
└── icons/              # Extension icons (Icon.png + 16x16, 48x48, 128x128)
```

---

## 🦊 Creating the Firefox `.xpi` Package

An `.xpi` file is a standard ZIP archive of `firefox-dist/` with `manifest.json` at the archive root. Choose any method below:

### Option A: Built-in Zero-Dependency Packager (Recommended)

```bash
# Builds dist/, chrome-dist/, firefox-dist/ AND packages the Firefox .xpi
npm run pack:xpi
```

Output:
```text
web-ext-artifacts/cross-browser-bookmark-manager.xpi
```

To package **both** the Firefox `.xpi` and Chrome `.zip` at once:

```bash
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

1. 🏗️ **Build the extension**:
   ```bash
   npm run build
   ```
2. 🧩 **Open Chrome Extensions**: Navigate to `chrome://extensions`.
3. 🛠️ **Enable Developer Mode** in the top-right corner.
4. 📂 **Click "Load unpacked"** and select the **`chrome-dist`** directory.
5. 📌 **Pin to Toolbar** via the Chrome Extensions puzzle icon.
6. 🕵️ **Allow in Incognito**: Click **Details** → switch **Allow in Incognito** ON.
7. 🔄 **Reload After Edits**: Re-run `npm run build` and click **Reload (↻)** on `chrome://extensions`.

---

## 🔥 Testing in Mozilla Firefox (`firefox-dist/` & `.xpi`)

### Method 1: Load Unpacked from `firefox-dist/` (Any Firefox Edition)

1. 🏗️ Run `npm run build`.
2. 🧭 Navigate to `about:debugging#/runtime/this-firefox`.
3. 📂 Click **"Load Temporary Add-on..."** and choose **`firefox-dist/manifest.json`**.
4. 📌 Open `about:addons` → **Extensions** → **Cross-Browser Bookmark Manager** → set **Run in Private Windows** to **Allow**.

### Method 2: Install & Test the `.xpi` File

> ℹ️ Standard stable Firefox requires `.xpi` packages to be signed by AMO. To test an **unsigned** local `.xpi`, use **Firefox Developer Edition**, **Firefox Nightly**, or **Firefox ESR**.

1. 📦 Generate the package:
   ```bash
   npm run pack:xpi
   ```
2. 🔓 In `about:config`, set `xpinstall.signatures.required` to **`false`** (Developer Edition / Nightly / ESR).
3. 🧩 Open `about:addons` → **⚙️ Gear icon** → **"Install Add-on From File..."** → choose **`web-ext-artifacts/cross-browser-bookmark-manager.xpi`**.
4. ✅ Verify:
   - Popup Quick-Save saves tabs into your independent extension vault without touching Firefox's native bookmarks (`Ctrl+Shift+O`).
   - **View Folder** in the popup opens the full dashboard focused on that folder.
   - Multi-select + **Bulk Tag Manager** adds and removes tags across multiple links in one action.
   - Private folders encrypt contents with AES-256-GCM, auto-lock on inactivity, and hide encrypted entries from search while locked.
   - JSON Backup Export/Restore restores your complete database independently across browsers.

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

## 🔒 Permissions & Security

| Permission | Purpose |
|------------|---------|
| `storage` | Persist the independent bookmark database, settings, and IndexedDB overflow metadata via `chrome.storage.local` / `browser.storage.local`. |
| `tabs` | Query the active tab's title/URL for saving and launch saved links or folder tab groups via WebExtension Tabs API. |
| `activeTab` | Read the currently focused tab when the user invokes Quick-Save. |
| `contextMenus` | Register optional right-click *"Save page to Bookmark Vault"* and *"Open Bookmark Vault"* actions. |

- 🚫 **Zero `bookmarks` Permission**: This extension never accesses, syncs, modifies, or deletes native Chrome or Firefox browser bookmarks.
- 🛡️ **Zero Telemetry or External Servers**: Everything executes locally inside your browser.
- 🔐 **Web Crypto Encryption (`PBKDF2` + `AES-256-GCM`)**:
  - 210,000-iteration `PBKDF2-HMAC-SHA256` with per-folder random 16-byte salt derives a 512-bit master secret split into a non-extractable `AES-GCM` `CryptoKey` and a `SHA-256` verifier digest.
  - Decrypted keys and subtrees exist strictly in RAM while unlocked and are wiped on manual lock or inactivity timeout.

---

## 📂 Project Structure

```text
├── docs/
│   └── svg/                          # Live animated SVG diagrams for README
│       ├── hero-banner.svg           # Animated v1.2.0 vault overview banner
│       ├── workflow-live.svg         # Animated 4-step extension working flow
│       ├── architecture-flow.svg     # StorageProvider & isolation boundary diagram
│       └── private-crypto-live.svg   # AES-256-GCM & Bulk Tag Manager pipeline
├── public/
│   ├── manifest.json                 # Base WebExtension Manifest V3 template (v1.2.0)
│   ├── background.js                 # Cross-browser MV3 context menu background worker
│   └── icons/                        # Extension icons (Icon.png + 16/48/128px)
├── scripts/
│   └── pack-xpi.mjs                  # Zero-dependency .xpi & .zip packager
├── src/
│   ├── components/
│   │   ├── BookmarkDetails/          # Inspector (tags, notes, timestamps, custom metadata)
│   │   ├── BookmarkHeader/           # Search bar, lock status, Vault Settings trigger
│   │   ├── BookmarkManager/          # Full-screen dashboard, multi-select action bar & dialogs
│   │   ├── BookmarkSearch/           # Search across unlocked folders, URLs, tags & notes
│   │   ├── BookmarkSidebar/          # Quick views & root folder directory
│   │   ├── BookmarkTree/             # Recursive folder & bookmark nodes with connector lines
│   │   ├── ContextMenu/              # Right-click actions (open, lock, notes, bulk tags)
│   │   ├── CurrentPagePopup/         # Toolbar popup (save tab, View Folder & open folder tabs)
│   │   ├── Dialogs/                  # BulkTagDialog, CreateFolder, UnlockSecret, Note, Settings
│   │   ├── FolderSelector/           # Searchable hierarchical folder picker
│   │   └── Toast/                    # Action feedback notifications
│   ├── contexts/
│   │   └── BookmarkContext.tsx       # Vault state, multi-select, bulk tags & auto-lock
│   ├── pages/
│   │   ├── BookmarkManagerPage.tsx   # Dashboard entry
│   │   └── PopupPage.tsx             # Toolbar popup entry
│   ├── services/
│   │   ├── storage/                  # StorageProvider abstraction layer
│   │   │   ├── storageProvider.ts
│   │   │   ├── chromeStorageProvider.ts
│   │   │   ├── firefoxStorageProvider.ts
│   │   │   └── indexedDBProvider.ts
│   │   ├── bookmarkService.ts        # Normalized independent DB, AES-GCM, bulk tags & backup
│   │   ├── browserTabService.ts      # Unified Chrome/Firefox tabs & incognito launcher
│   │   └── seedData.ts               # Empty initial independent vault schema (zero mock data)
│   ├── types/
│   │   ├── bookmark.ts               # FolderRecord, LinkRecord, encrypted & backup schemas
│   │   └── webextension.d.ts         # Scoped WebExtension API typings (storage/tabs/menus)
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
└── README.md                         # Architecture, build, XPI & testing guide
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
- **No.** Because this extension uses a completely isolated storage engine (`chrome.storage.local` / `browser.storage.local` / `IndexedDB`) and never touches native browser bookmarks, you should export a JSON backup from **Storage, Auto-Lock & Backup** before uninstalling if you want to migrate your vault data.
