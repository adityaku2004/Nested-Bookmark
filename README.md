<div align="center">

# 🔖 Cross-Browser Bookmark Manager Extension

**A privacy-first, multi-root bookmark manager, quick-save popup, tab launcher, and password-protected vault for Google Chrome and Mozilla Firefox.**

[![Manifest V3](https://img.shields.io/badge/Manifest-V3-2563eb?style=for-the-badge&logo=googlechrome&logoColor=white)](#-building-dist-chrome-dist-and-firefox-dist)
[![Chrome Ready](https://img.shields.io/badge/Chrome-chrome--dist-16a34a?style=for-the-badge&logo=googlechrome&logoColor=white)](#-testing-in-google-chrome--chromium-chrome-dist)
[![Firefox Ready](https://img.shields.io/badge/Firefox-firefox--dist%20%2B%20.xpi-ea580c?style=for-the-badge&logo=firefoxbrowser&logoColor=white)](#-testing-in-mozilla-firefox-firefox-dist--xpi)
[![Incognito Ready](https://img.shields.io/badge/Incognito-Spanning%20Mode-7c3aed?style=for-the-badge&logo=shield&logoColor=white)](#-features)
[![Secret Vault](https://img.shields.io/badge/Secret%20Folders-SHA--256%20Locked-6d28d9?style=for-the-badge&logo=lock&logoColor=white)](#-features)

[![React 19](https://img.shields.io/badge/React-19-087ea4?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 6](https://img.shields.io/badge/Vite-6-646cff?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Light & Dark Mode](https://img.shields.io/badge/Theme-Light%20%26%20Dark-f59e0b?style=flat-square)](#-features)

</div>

---

## 📌 Table of Contents

1. [✨ Features](#-features)
2. [🏗️ Project Architecture](#️-project-architecture)
3. [🛠️ Prerequisites & Installation](#️-prerequisites--installation)
4. [💻 Local Development (Simulator Mode)](#-local-development-simulator-mode)
5. [📦 Building `dist`, `chrome-dist`, and `firefox-dist`](#-building-dist-chrome-dist-and-firefox-dist)
6. [🦊 Creating the Firefox `.xpi` Package](#-creating-the-firefox-xpi-package)
7. [🌐 Testing in Google Chrome & Chromium (`chrome-dist/`)](#-testing-in-google-chrome--chromium-chrome-dist)
8. [🔥 Testing in Mozilla Firefox (`firefox-dist/` & `.xpi`)](#-testing-in-mozilla-firefox-firefox-dist--xpi)
9. [⚡ Automated Firefox Workflow with `web-ext`](#-automated-firefox-workflow-with-web-ext)
10. [🔒 Permissions & Security](#-permissions--security)
11. [📂 Project Structure](#-project-structure)
12. [🩺 Troubleshooting & FAQ](#-troubleshooting--faq)

---

## ✨ Features

- 🌐 **Cross-Browser Native Integration**:
  - Uses `chrome.bookmarks` and `chrome.tabs` in Chromium browsers (Chrome, Brave, Edge, Opera, Vivaldi).
  - Uses `browser.bookmarks` and `browser.tabs` in Mozilla Firefox.
  - Automatically detects extension runtime and falls back to an interactive `localStorage` mock database when running as a standalone web app.
- 🗂️ **Multiple Root Folders Support**:
  - Create, rename, and organize multiple top-level root directories (e.g., *Work*, *Personal*, *Research*, *Dev Tools*) alongside nested subfolders.
  - Clear `ROOT` indicators in both the sidebar directory and main tree.
- 🔐 **Secret Password-Protected Folders (`Normal` vs. `Secret`)**:
  - Choose between **Normal** and **Secret** folder types whenever creating a folder in the dashboard or inline in the popup.
  - Creating a **Secret** folder requires setting a password (stored securely as a salted `SHA-256` hash via Web Crypto — plaintext passwords are never stored).
  - Secret folders start **locked** on every session and completely hide their subfolders, bookmark links, notes, and counts across the tree, sidebar quick views, search results, details panel, context menu, and popup until unlocked.
  - Re-lock any unlocked secret folder with one click from the tree row, sidebar, context menu, subheader, details panel, or popup.
- ⚡ **Quick-Add & Folder Launcher Popup (`popup.html`)**:
  - Click the toolbar icon on any page to save the active tab (title, URL, favicon, and optional note) into **any folder of choice** or create a new Normal/Secret folder inline.
  - Switch to **Open Folder Tabs** inside the popup to preview and launch every bookmark in a selected folder at once (optionally including subfolders).
  - Full **Incognito / Private Mode** support (`"incognito": "spanning"`): bookmark private tabs, open folder tabs inside your active private window, or launch any folder directly into a new Incognito/Private window.
- 📝 **Bookmark Notes & Annotations**:
  - Attach personal notes, reminders, or summaries to any link from the tree row, details inspector, context menu, Add Bookmark dialog, or popup.
  - Full-text search matches across titles, URLs, folder paths, and notes.
- 🌗 **Light & Dark Mode**:
  - Instant **Sun / Moon** theme toggle in the dashboard header, settings menu, and extension popup header, persisted in `localStorage`.

---

## 🏗️ Project Architecture

```
┌────────────────────────────────────────────────────────┐
│                   React 19 Frontend                    │
│    BookmarkManagerPage (Full)  /  PopupPage (Toolbar)  │
└───────────────────────────┬────────────────────────────┘
                            │
              ┌─────────────▼─────────────┐
              │      BookmarkContext      │
              └─────────────┬─────────────┘
                            │
              ┌─────────────▼─────────────┐
              │      BookmarkService      │
              │ (Runtime Engine Detection)│
              └──────┬──────┬──────┬──────┘
                     │      │      │
       ┌─────────────┘      │      └─────────────┐
       ▼                    ▼                    ▼
┌──────────────┐     ┌──────────────┐     ┌──────────────┐
│ChromeAdapter │     │FirefoxAdapter│     │ MockAdapter  │
│(chrome.* API)│     │(browser.* API│     │(LocalStorage)│
└──────────────┘     └──────────────┘     └──────────────┘
```

1. `ChromeBookmarkAdapter`: Talks directly to `chrome.bookmarks` and `chrome.tabs`.
2. `FirefoxBookmarkAdapter`: Talks directly to `browser.bookmarks` and `browser.tabs`.
3. `MockBookmarkAdapter`: Powers standalone web preview mode with `localStorage`.

---

## 🛠️ Prerequisites & Installation

### 📋 Requirements
- **Node.js**: `v18.0.0` or higher (`v20.x` or `v22.x` recommended)
- **npm** (`v9+`)
- **Google Chrome** (or Edge / Brave / Opera / Vivaldi)
- **Mozilla Firefox** (`v109.0+` for Manifest V3; Firefox Developer Edition or Nightly recommended for testing unsigned `.xpi` packages)

### 📥 Install Dependencies

```bash
# 1. Navigate into the project directory
cd <project-folder>

# 2. Install all npm packages
npm install
```

Optional type-check verification:

```bash
npm run lint
```

---

## 💻 Local Development (Simulator Mode)

You can preview and test the full dashboard and popup UI in a standard browser tab before packaging:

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

You can also invoke browser-targeted aliases (`npm run build:chrome` / `npm run build:firefox`), or clear all generated folders anytime with `npm run clean`.

### 📁 Generated Output Folders

| Folder | Purpose | `manifest.json` Details |
|--------|---------|-------------------------|
| `dist/` | Base Vite multi-page production build | Shared base manifest |
| `chrome-dist/` | **Google Chrome / Chromium unpacked build** | Clean Chrome MV3 manifest (strips Gecko-specific keys to prevent Chrome warnings) + `options_ui` |
| `firefox-dist/` | **Mozilla Firefox MV3 build** | Includes `browser_specific_settings.gecko` (`id`, `strict_min_version: "109.0"`, `data_collection_permissions`) + `options_ui` |

Each extension directory contains:

```text
chrome-dist/  (and firefox-dist/)
├── manifest.json       # Browser-tailored WebExtension Manifest V3
├── index.html          # Full-screen Bookmark Manager Dashboard
├── popup.html          # Extension Toolbar Popup (Quick Save & Open All Tabs)
├── assets/             # Bundled JS and CSS files
└── icons/              # Extension icons (16x16, 48x48, 128x128)
```

---

## 🦊 Creating the Firefox `.xpi` Package

An `.xpi` file is a standard ZIP archive of `firefox-dist/` with `manifest.json` at the archive root. Choose any of the three methods below:

### Option A: Built-in Zero-Dependency Packager (Recommended)

```bash
# Builds dist/, chrome-dist/, firefox-dist/ AND packages the Firefox .xpi
npm run pack:xpi
```

This creates:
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

`web-ext` writes a `.zip` bundle inside `web-ext-artifacts/` (which can be renamed to `.xpi` or uploaded directly to Firefox Add-ons / AMO).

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
2. 🧩 **Open Chrome Extensions**:
   Navigate to `chrome://extensions` in Google Chrome, Brave, or Edge.
3. 🛠️ **Enable Developer Mode**:
   Toggle **Developer mode** ON in the top-right corner.
4. 📂 **Load `chrome-dist/`**:
   Click **"Load unpacked"** and select the **`chrome-dist`** directory (not `dist/` or the repository root).
5. 📌 **Pin to Toolbar**:
   Click the 🧩 Extensions puzzle icon in Chrome's toolbar and pin **Cross-Browser Bookmark Manager**.
6. 🕵️ **Enable Incognito Support**:
   - On `chrome://extensions`, click **Details** on the extension card.
   - Scroll to **Allow in Incognito** and switch it **ON**.
   - Open an Incognito window (`Ctrl + Shift + N` / `Cmd + Shift + N`) to save private tabs or launch folder tabs directly in Incognito.
7. 🔄 **Reload After Edits**:
   After modifying source files, run `npm run build` and click the **Reload (↻)** button on `chrome://extensions`.

---

## 🔥 Testing in Mozilla Firefox (`firefox-dist/` & `.xpi`)

You can test the extension in Firefox either directly from the unpacked **`firefox-dist/`** directory or by installing the packaged **`.xpi`** file.

### Method 1: Load Unpacked from `firefox-dist/` (Any Firefox Edition)

1. 🏗️ **Build the extension**:
   ```bash
   npm run build
   ```
2. 🧭 **Open Firefox Debugging**:
   Navigate to `about:debugging#/runtime/this-firefox`.
3. 📂 **Load Temporary Add-on**:
   - Click **"Load Temporary Add-on..."**.
   - Select **`firefox-dist/manifest.json`**.
4. 📌 **Pin & Enable Private Windows**:
   - Click the 🧩 puzzle icon in Firefox's toolbar → gear icon next to **Cross-Browser Bookmark Manager** → **Pin to Toolbar**.
   - Open `about:addons` → **Extensions** → click **Cross-Browser Bookmark Manager** → set **Run in Private Windows** to **Allow**.
5. 🔄 **Reload & Inspect**:
   After running `npm run build`, click **Reload** on `about:debugging#/runtime/this-firefox`. Click **Inspect** to open Firefox Developer Tools for the popup or dashboard.

### Method 2: Install & Test the `.xpi` File

> ℹ️ **Note on Firefox Signature Checks**: Standard stable Firefox requires add-ons installed via `.xpi` to be signed by Mozilla (AMO). To test an **unsigned** local `.xpi` directly in Firefox, use **Firefox Developer Edition**, **Firefox Nightly**, or **Firefox ESR**.

1. 📦 **Generate the `.xpi` package**:
   ```bash
   npm run pack:xpi
   ```
   Verify `web-ext-artifacts/cross-browser-bookmark-manager.xpi` was created.
2. 🔓 **Allow Unsigned `.xpi` (Firefox Developer Edition / Nightly / ESR)**:
   - Open `about:config` in Firefox and accept the caution prompt.
   - Search for `xpinstall.signatures.required`.
   - Toggle it to **`false`**.
3. 🧩 **Install the `.xpi` File**:
   - Open `about:addons` → select **Extensions**.
   - Click the **⚙️ Gear icon** at the top-right → **"Install Add-on From File..."**.
   - Choose **`web-ext-artifacts/cross-browser-bookmark-manager.xpi`** and click **Add** when prompted for permissions.
4. ✅ **Verify Functionality**:
   - **Popup Quick-Save**: Visit any webpage, click the toolbar icon, test saving to a folder, adding a note, and launching **Open Folder Tabs**.
   - **Secret Folders**: Create a **Secret** folder with a password (in the popup or dashboard), verify contents stay hidden while locked, unlock with your password, and re-lock it.
   - **Private Windows**: Open `about:addons` → enable **Run in Private Windows → Allow**, open a Private Window (`Ctrl + Shift + P` / `Cmd + Shift + P`), and confirm saving & opening tabs works cleanly.
   - **Native Sync**: Press `Ctrl + Shift + O` / `Cmd + Shift + O` to verify folders and bookmarks sync with Firefox's native Bookmark Library.

### Method 3: Signing `.xpi` for Standard Release Firefox (Optional)

If you want to distribute or install the `.xpi` in standard release Firefox without changing `about:config`:
1. Register API credentials on [Mozilla Add-ons Developer Hub (AMO)](https://addons.mozilla.org/developers/).
2. Run:
   ```bash
   npm run build
   npx web-ext sign --source-dir firefox-dist --api-key=<AMO_JWT_ISSUER> --api-secret=<AMO_JWT_SECRET>
   ```
   `web-ext sign` outputs a Mozilla-signed `.xpi` ready to drag-and-drop into any standard Firefox browser.

---

## ⚡ Automated Firefox Workflow with `web-ext`

For rapid Firefox testing in a clean temporary profile with auto-reload:

```bash
npm run build
npx web-ext run --source-dir firefox-dist
```

Whenever you re-run `npm run build`, `web-ext` automatically reloads the updated `firefox-dist/` build in the running Firefox window.

---

## 🔒 Permissions & Security

| Permission | Purpose |
|------------|---------|
| `bookmarks` | Read, create, organize, move, and delete bookmarks and folders natively. |
| `tabs` | Query the active tab's title/URL for quick-saving and launch folder tabs (Normal or Incognito/Private). |
| `activeTab` | Access active tab metadata when the user clicks the extension toolbar icon. |
| `storage` | Persist bookmark notes, secret folder password hashes/salts, UI state, and theme preferences. |

- 🛡️ **Client-Side Only**: No bookmarks, URLs, notes, or browsing activity ever leave your browser.
- 🔐 **Password Hashing**: Secret folder passwords are stored exclusively as salted `SHA-256` hashes with random 16-byte salts via Web Crypto (`crypto.subtle.digest`).

---

## 📂 Project Structure

```text
├── public/
│   ├── manifest.json                 # Base WebExtension Manifest V3 template
│   └── icons/                        # Extension icons (16px, 48px, 128px)
├── scripts/
│   └── pack-xpi.mjs                  # Zero-dependency .xpi & .zip packager
├── src/
│   ├── components/
│   │   ├── BookmarkDetails/          # Details inspector & inline note editor
│   │   ├── BookmarkHeader/           # Search bar, actions, theme & view toggles
│   │   ├── BookmarkManager/          # Full-screen dashboard layout & modals
│   │   ├── BookmarkSearch/           # Live multi-field search results
│   │   ├── BookmarkSidebar/          # Quick views & root folder directory
│   │   ├── BookmarkTree/             # Recursive folder & bookmark nodes
│   │   ├── ContextMenu/              # Right-click actions (open, lock, notes)
│   │   ├── CurrentPagePopup/         # Toolbar popup (save tab & open folder tabs)
│   │   ├── Dialogs/                  # Create folder, unlock secret, note, move, delete
│   │   ├── FolderSelector/           # Searchable hierarchical folder picker
│   │   └── Toast/                    # Action feedback notifications
│   ├── contexts/
│   │   └── BookmarkContext.tsx       # Global state, secret unlock session, mutations
│   ├── pages/
│   │   ├── BookmarkManagerPage.tsx   # Dashboard entry
│   │   └── PopupPage.tsx             # Toolbar popup entry
│   ├── services/
│   │   ├── bookmarkService.ts        # Unified provider & runtime adapter router
│   │   ├── bookmarkMetadataService.ts# Notes, favorites & secret hash persistence
│   │   ├── chromeBookmarkAdapter.ts  # chrome.bookmarks / chrome.tabs adapter
│   │   ├── firefoxBookmarkAdapter.ts # browser.bookmarks / browser.tabs adapter
│   │   └── mockBookmarkAdapter.ts    # Standalone browser localStorage adapter
│   ├── types/
│   │   └── bookmark.ts               # Core tree, folder type & metadata interfaces
│   └── utils/
│       ├── passwordUtils.ts          # Salted SHA-256 password hashing & verification
│       └── treeUtils.ts              # Traversal, lock guards, search & flatten helpers
├── chrome-dist/                      # Generated Chrome extension build (gitignored)
├── firefox-dist/                     # Generated Firefox extension build (gitignored)
├── dist/                             # Generated Vite base build (gitignored)
├── web-ext-artifacts/                # Generated .xpi / .zip packages (gitignored)
├── index.html                        # HTML entry for full dashboard
├── popup.html                        # HTML entry for toolbar popup
├── package.json                      # Build, lint, and packaging scripts
├── vite.config.ts                    # Multi-page Vite config + dual-dist generator
└── README.md                         # Setup, build, XPI & testing guide
```

---

## 🩺 Troubleshooting & FAQ

### 1. Chrome says *"Manifest file is missing or unreadable"*
- Run `npm run build` first.
- In `chrome://extensions` → **Load unpacked**, select **`chrome-dist/`** (not the root folder).

### 2. Firefox says *"This add-on could not be installed because it appears to be corrupt"*
- When installing via `about:debugging`, select **`firefox-dist/manifest.json`** via **"Load Temporary Add-on..."**.
- When installing an `.xpi` via `about:addons` → **"Install Add-on From File..."**, standard Release Firefox blocks unsigned `.xpi` packages. Either use **Firefox Developer Edition / Nightly / ESR** with `xpinstall.signatures.required = false`, or sign the bundle with `npx web-ext sign`.

### 3. Changes aren't appearing after editing code
- Re-run `npm run build` (and `npm run pack:xpi` if testing `.xpi`).
- Click **Reload (↻)** on `chrome://extensions` or `about:debugging#/runtime/this-firefox`.

### 4. Popup or Incognito tabs aren't opening
- Verify you enabled **Allow in Incognito** (Chrome) or **Run in Private Windows → Allow** (Firefox) in the browser's extension settings.
