# Cross-Browser Bookmark Manager Extension

A modern, high-performance browser extension and management dashboard for **Google Chrome** and **Mozilla Firefox**. Built with **React 19**, **TypeScript**, **Vite 6**, and **Tailwind CSS**.

Supports recursive nested folders, multiple root-level directories, drag-and-drop hierarchy reorganization, fast multi-field search, quick-add active tab popup, and an intelligent adapter layer that interacts with native browser bookmark APIs while offering a standalone mock preview environment.

---

## Table of Contents

1. [Features](#features)
2. [Project Architecture](#project-architecture)
3. [Prerequisites & Installation](#prerequisites--installation)
4. [Local Development (Web / Simulator Mode)](#local-development-web--simulator-mode)
5. [Compiling the Extension](#compiling-the-extension)
6. [Testing in Google Chrome & Chromium Browsers](#testing-in-google-chrome--chromium-browsers)
7. [Testing in Mozilla Firefox](#testing-in-mozilla-firefox)
8. [Automated Firefox Workflow with `web-ext` (Optional)](#automated-firefox-workflow-with-web-ext-optional)
9. [Permissions & Security](#permissions--security)
10. [Project Structure](#project-structure)
11. [Troubleshooting & FAQ](#troubleshooting--faq)

---

## Features

- **Cross-Browser Native Integration**:
  - Connects to `chrome.bookmarks` in Chromium browsers (Chrome, Brave, Edge, Opera, Vivaldi).
  - Connects to `browser.bookmarks` in Mozilla Firefox.
  - Automatically detects extension runtime and falls back to an interactive mock database when running in a standalone web browser.
- **Multiple Root Folders Support**:
  - Unlike conventional browser trees locked to a single "Other Bookmarks" node, you can create, rename, and manage multiple top-level root folders (e.g., *Work*, *Personal*, *Research*, *Dev Tools*).
  - Distinct root styling and visual `ROOT` badges in the sidebar directory and main tree.
- **Deep Hierarchical Organization**:
  - Infinite recursive folder nesting with collapsible tree branches.
  - Drag-and-drop support to move bookmarks and folders between subtrees or root directories.
- **Quick-Add & Folder Launcher Popup (`popup.html`)**:
  - Click the toolbar icon on any webpage to immediately bookmark the current tab to **any folder of choice** via a searchable folder picker (or create a new folder inline).
  - Automatically captures the active tab title, URL, favicon, and optional personal note using the `tabs` API.
  - Switch to the **Open Folder Tabs** view inside the popup (or click **Open All** in the footer) to launch every bookmark in a chosen folder at once, with an option to include nested subfolders.
  - Supports **Incognito / Private Mode** out of the box (using `"incognito": "spanning"`), allowing you to save tabs from Incognito windows, open folder tabs inside your active Incognito window, or launch any folder directly into a new Incognito/Private window.
  - "Dashboard" button launches the full-screen manager in the active window (including Incognito).
- **One-Click "Open All Folder Tabs"**:
  - Open all links in any folder from the extension popup, folder hover controls, right-click context menu, folder subheader, or the Details inspector panel.
  - Choose between opening direct bookmarks, including nested subfolders, or launching the entire folder in a dedicated Incognito / Private window.
- **Bookmark Notes & Annotations**:
  - Attach personal notes, tags, summaries, or reminders to each individual bookmark link.
  - Quick Note action button directly on each bookmark item row in the tree.
  - Subtle note badge preview pill on links containing saved notes.
  - Rich interactive Notes editor in the right details inspector with inline editing, word/character counter, and update timestamps.
  - Right-click context menu "Add Note" / "Edit Note" option.
  - Accessible `NoteDialog` modal with keyboard shortcut support (`Ctrl+Enter` / `Cmd+Enter` to save, `Esc` to cancel).
  - Optional note field when saving links via the "Add Bookmark" dialog or the quick-save toolbar popup.
  - Instant full-text search through bookmark notes as well as titles, URLs, and folder paths.
  - Persistent across sessions in both standalone web and loaded extension modes.
- **Secret Password-Protected Folders (Normal & Secret Folder Types)**:
  - Choose between **Normal** and **Secret** folder types whenever creating a folder in the dashboard (`Create Folder` dialog) or inline in the extension popup.
  - Creating a **Secret** folder requires setting a password (stored securely using salted SHA-256 hashes—never plaintext).
  - Secret folders start locked on every session and hide all subfolders, bookmark links, notes, and item counts across the tree, sidebar quick views, search results, details inspector, and popup until unlocked with the correct password.
  - One-click **Lock** / **Unlock** actions directly on folder rows, sidebar items, right-click context menu, subheader, details panel, and inline inside the extension popup.
- **Theme & UI (Light & Dark Mode)**:
  - Full support for both **Dark Mode** and crisp **Light Mode** with high contrast and balanced typography.
  - Dedicated one-click Theme Toggle button (Sun / Moon) in the header navigation bar, extension popup header, and Settings dropdown.
  - Theme preference automatically persists in `localStorage` and respects system `prefers-color-scheme` defaults.
  - Frosted glass aesthetics, keyboard accessibility, smooth transitions, and toast notifications.

---

## Project Architecture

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

The extension uses the **Adapter Pattern**:
1. `ChromeBookmarkAdapter`: Interacts with `chrome.bookmarks` and `chrome.tabs`.
2. `FirefoxBookmarkAdapter`: Interacts with `browser.bookmarks` and `browser.tabs`.
3. `MockBookmarkAdapter`: Uses `localStorage` with rich default sample data, allowing complete UI development and testing outside the browser extension environment.

---

## Prerequisites & Installation

### Requirements
- **Node.js**: `v18.0.0` or higher (`v20.x` or `v22.x` recommended)
- **npm** (`v9+`) or **bun** / **yarn** / **pnpm**
- **Google Chrome** (or Chromium-based browser: Edge, Brave, etc.)
- **Mozilla Firefox** (`v109.0` or newer for Manifest V3 support)

### Step 1: Clone & Install Dependencies
In your terminal, navigate to the project directory and install dependencies:

```bash
# Install npm dependencies
npm install
```

---

## Local Development (Web / Simulator Mode)

Before compiling as an unpacked extension, you can develop and test the entire UI in your browser using the local Vite dev server.

### Start the Dev Server

```bash
npm run dev
```

The application will be available at:
- **Full Dashboard Manager**: [http://localhost:3000/](http://localhost:3000/)
- **Quick-Add Toolbar Popup Preview**: [http://localhost:3000/popup.html](http://localhost:3000/popup.html) (or `http://localhost:3000/#popup`)

### Development Features:
- **Target Browser Switcher**: In the top navigation bar, open the settings menu to toggle between **Mock Data**, **Chrome Adapter Simulation**, and **Firefox Adapter Simulation**.
- **Tab Simulator**: In the Popup preview, click any preset website chips (React, TypeScript, Vite, Tailwind) to test saving tabs without needing an actual browser tab context.
- **Reset Mock Data**: Click "Reset to Defaults" at any time to restore the initial sample bookmark tree.

---

## Compiling the Extension

To generate the extension bundle for Chrome and Firefox, run:

```bash
npm run build
```

### Build Output (`dist/`)
The production build outputs to the `/dist` directory with the following structure:

```
dist/
├── manifest.json       # WebExtension Manifest V3 (Chrome & Firefox compatible)
├── index.html          # Full-screen Bookmark Manager Dashboard
├── popup.html          # Extension Action Popup (Toolbar Quick-Save)
├── assets/             # Bundled JS and CSS files
└── icons/              # Extension icons (16x16, 48x48, 128x128)
```

The build process copies `public/manifest.json` and `public/icons/` into `dist/`, and bundles both `index.html` and `popup.html` using Vite.

---

## Testing in Google Chrome & Chromium Browsers

Follow these steps to load and test the compiled extension in Google Chrome, Brave, Microsoft Edge, or Opera:

### 1. Compile the Project
Ensure you have created the latest production build:
```bash
npm run build
```

### 2. Open the Chrome Extensions Page
- Open Google Chrome.
- Navigate to `chrome://extensions` in the address bar (or go to **Menu (⋮)** → **Extensions** → **Manage Extensions**).

### 3. Enable Developer Mode
- In the top-right corner of the Extensions page, toggle the **Developer mode** switch to **ON**.

### 4. Load the Extension
- Click the **"Load unpacked"** button in the top-left menu.
- In the file selector dialog, navigate to this project folder and select the **`dist`** directory (make sure you choose the `dist` folder, not the root repository folder).
- Click **Select Folder** (or **Open**).

### 5. Pin the Extension
- Click the puzzle icon (🧩 Extensions) in the top-right Chrome toolbar.
- Locate **Cross-Browser Bookmark Manager** and click the **Pin** icon to pin it to your toolbar.

### 6. Test Features in Chrome (Normal & Incognito)
1. **Quick-Add & Open Folder Tabs Popup**:
   - Navigate to any website (e.g. `https://github.com` or `https://news.ycombinator.com`).
   - Click the extension icon in the toolbar.
   - The popup will automatically read the current tab's title, URL, and favicon.
   - Filter or pick any destination folder (or click **New Folder**), optionally attach a note, and click **Save to Folder**.
   - Switch to **Open Folder Tabs** inside the popup to preview and open every bookmark inside any selected folder at once (optionally including subfolders or launching in a new Incognito window).
2. **Enable Incognito Mode in Chrome**:
   - Go to `chrome://extensions` and click **Details** on **Cross-Browser Bookmark Manager**.
   - Scroll down and toggle **Allow in Incognito** to **ON**.
   - Open a Chrome Incognito window (`Ctrl + Shift + N` / `Cmd + Shift + N`). The extension icon will appear in your Incognito toolbar with an **Incognito** indicator, letting you bookmark Incognito tabs and launch folder tabs directly inside your Incognito window.
3. **Full Manager Dashboard**:
   - Click **"Dashboard"** in the popup header, or right-click the extension icon and select **Options** (or open `chrome-extension://<EXTENSION_ID>/index.html`).
   - Test creating a new root folder by clicking the **+ Root** button in the sidebar.
   - Drag and drop bookmarks between folders, use **Open All Tabs** on any folder, and search across titles, URLs, and notes.
4. **Verify with Native Chrome Bookmarks**:
   - Press `Ctrl + Shift + O` (Windows/Linux) or `Cmd + Option + B` (macOS) to open Chrome's native Bookmark Manager.
   - Notice that changes created inside the extension are reflected directly in Chrome's native bookmarks!

### 7. Reloading Changes During Development
Whenever you make changes to the source code:
1. Re-run `npm run build` (or run a watch script).
2. Go back to `chrome://extensions`.
3. Locate the **Cross-Browser Bookmark Manager** card and click the **circular Reload (↻)** button.
4. Any open popup or dashboard tab will instantly use the updated code.

### 8. Debugging
- **Popup Debugging**: Right-click the extension icon in Chrome → Click **Inspect popup** to open Chrome DevTools for the popup.
- **Dashboard Debugging**: Right-click anywhere inside the manager dashboard page → Click **Inspect** to view console logs and network requests.

---

## Testing in Mozilla Firefox

Firefox 109+ supports Manifest V3 extensions and the `browser.bookmarks` API.

### 1. Compile the Project
```bash
npm run build
```

### 2. Open Firefox Debugging
- Open Mozilla Firefox.
- In the address bar, enter:
  ```text
  about:debugging#/runtime/this-firefox
  ```
  *(Or navigate to `about:debugging` → click **"This Firefox"** in the left sidebar).*

### 3. Load the Temporary Add-on
- Click the **"Load Temporary Add-on..."** button.
- In the file browser, navigate to your project's **`dist/`** directory.
- Select either:
  - `dist/manifest.json`, OR
  - Any file inside the `dist` folder.
- Click **Open**.

### 4. Verify & Pin to Firefox Toolbar
- You will see **Cross-Browser Bookmark Manager** listed under **Temporary Extensions**.
- Click the Extensions puzzle piece icon (🧩) on the Firefox navigation bar.
- Click the gear icon next to **Cross-Browser Bookmark Manager** and choose **Pin to Toolbar**.

### 5. Test Features in Firefox (Normal & Private Windows)
1. **Quick-Add & Open Folder Tabs**:
   - Visit any site in Firefox (e.g. `https://developer.mozilla.org`).
   - Click the extension icon.
   - The popup displays the current page title and URL—choose any folder (or create one inline) and click **Save to Folder**.
   - Switch to **Open Folder Tabs** in the popup to launch all bookmarks from a selected folder in one click.
2. **Enable Private Browsing Support in Firefox**:
   - Open `about:addons` in Firefox and select **Extensions**.
   - Click **Cross-Browser Bookmark Manager**.
   - Next to **Run in Private Windows**, select **Allow**.
   - Open a Private Window (`Ctrl + Shift + P` / `Cmd + Shift + P`). Clicking the toolbar icon inside the Private window lets you bookmark private tabs or open all folder tabs right inside your Private window.
3. **Multiple Root Folders & Tree Management**:
   - Click **"Dashboard"** from the popup.
   - Add a root directory (e.g. *Firefox Workspaces*), launch all folder tabs via context menu or details panel, and move items using drag-and-drop.
4. **Verify with Firefox Library**:
   - Press `Ctrl + Shift + O` (Windows/Linux) or `Cmd + Shift + O` (macOS) to open the Firefox Bookmark Library.
   - Your newly created bookmarks and folders will appear in Firefox's native bookmark tree.

### 6. Reloading in Firefox
- When you rebuild (`npm run build`), return to `about:debugging#/runtime/this-firefox`.
- Click the **"Reload"** button on the extension card. Firefox will reload the updated bundle immediately.

### 7. Debugging in Firefox
- On the `about:debugging` card for the extension, click **"Inspect"**.
- This launches the Firefox Developer Tools dedicated to the extension background, popup, and tabs.

---

## Automated Firefox Workflow with `web-ext` (Optional)

Mozilla provides the official [`web-ext`](https://github.com/mozilla/web-ext) CLI utility to run and reload Firefox extensions automatically:

```bash
# Run the built extension in a clean temporary Firefox profile
npx web-ext run --source-dir dist
```

With `web-ext`:
- A new Firefox instance starts automatically with the extension pre-loaded.
- If you run `npm run build` after editing code, `web-ext` will automatically reload the extension in Firefox without requiring manual clicks.

---

## Permissions & Security

The extension requests only the minimum permissions necessary for bookmark organization:

| Permission | Purpose |
|------------|---------|
| `bookmarks` | Required to read, create, organize, move, and delete bookmarks and folders in the browser. |
| `tabs` | Used by the quick-add popup to read the active tab's title and URL so you can bookmark the page with one click. |
| `activeTab` | Grants temporary host permissions to retrieve the favicon and page title when the user clicks the extension action. |
| `storage` | Stores user interface preferences (expanded folders, active view mode, sorting). |

> **Privacy Note**: The extension runs entirely on the client side. No bookmarks, URLs, or browsing history are ever transmitted to external servers.

---

## Project Structure

```
├── public/
│   ├── manifest.json            # WebExtension Manifest V3 specification
│   └── icons/                   # High-res extension icons (16px, 48px, 128px)
├── src/
│   ├── components/
│   │   ├── BookmarkHeader/      # Search bar, actions, view switcher
│   │   ├── BookmarkSidebar/     # Root folder directory and navigation tree
│   │   ├── BookmarkTree/        # Recursive folder and bookmark item nodes
│   │   ├── CurrentPagePopup/    # Extension quick-save popup card
│   │   ├── Dialogs/             # Create folder / add bookmark / delete modals
│   │   ├── FolderSelector/      # Hierarchical destination folder picker
│   │   └── Toast/               # User feedback notifications
│   ├── contexts/
│   │   └── BookmarkContext.tsx  # Global state, tree mutations, active selection
│   ├── services/
│   │   ├── bookmarkService.ts   # Unified provider interface & adapter router
│   │   ├── chromeBookmarkAdapter.ts   # chrome.bookmarks implementation
│   │   ├── firefoxBookmarkAdapter.ts  # browser.bookmarks implementation
│   │   └── mockBookmarkAdapter.ts     # Standalone browser mock storage
│   ├── types/
│   │   └── bookmark.ts          # BookmarkNode, Folder, Tree data models
│   ├── utils/
│   │   └── treeUtils.ts         # Tree traversal, flattening, search helpers
│   ├── App.tsx                  # Main router (manager view vs popup view)
│   └── main.tsx                 # React application entry point
├── index.html                   # HTML entry for full dashboard
├── popup.html                   # HTML entry for toolbar popup
├── package.json                 # Project scripts and dependencies
├── tsconfig.json                # TypeScript compiler configuration
├── vite.config.ts               # Multi-page Vite build configuration
└── README.md                    # Setup and testing documentation
```

---

## Troubleshooting & FAQ

### 1. Chrome says "Manifest file is missing or unreadable"
- Make sure you ran `npm run build` first.
- In `chrome://extensions` → "Load unpacked", make sure you select the **`dist`** folder inside the project, **not** the root project folder. The `dist` folder contains `manifest.json`.

### 2. Firefox says "This add-on could not be installed because it appears to be corrupt"
- Ensure you are loading via `about:debugging` → **"This Firefox"** → **"Load Temporary Add-on..."**.
- Do not attempt to drag and drop the folder into `about:addons`, as regular installation requires signed packages; `about:debugging` allows temporary unsigned development extensions.

### 3. Changes aren't appearing after editing code
- Remember to re-run `npm run build`.
- Click the **Reload (↻)** button on the extension card in `chrome://extensions` or `about:debugging`.

### 4. How do I switch back to the simulated mock data?
- In the full manager dashboard (`index.html`), click the settings / slider icon in the top header.
- Under **Target Browser API**, select **Mock Data (Isolated Preview)**.
- You can also click **Reset to Defaults** to restore the default sample structure.

### 5. How can I build a zipped package for the Chrome Web Store or Firefox Add-ons (AMO)?
You can zip the contents of the `dist/` directory:
```bash
# Inside the dist folder:
cd dist
zip -r ../bookmark-manager-extension.zip ./*
```
The resulting `bookmark-manager-extension.zip` is ready for submission to the Chrome Web Store Developer Dashboard and Mozilla Developer Hub.
