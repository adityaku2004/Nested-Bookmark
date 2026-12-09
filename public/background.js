// Independent Bookmark Vault background script (MV3 Chrome service worker / Firefox background script)
// Strictly uses extension contextMenus, tabs, and runtime APIs — never touches native browser bookmarks.

const ext = typeof browser !== 'undefined' ? browser : chrome;

function registerContextMenus() {
  if (!ext || !ext.contextMenus) return;
  try {
    ext.contextMenus.removeAll(() => {
      if (ext.runtime && ext.runtime.lastError) {
        // Ignore cleanup errors during startup
      }
      ext.contextMenus.create({
        id: 'vault-save-page',
        title: 'Save page to Bookmark Vault',
        contexts: ['page', 'link'],
      });
      ext.contextMenus.create({
        id: 'vault-open-manager',
        title: 'Open Bookmark Vault',
        contexts: ['page'],
      });
    });
  } catch {
    // Ignore context menu registration errors on unsupported contexts
  }
}

if (ext && ext.runtime && ext.runtime.onInstalled) {
  ext.runtime.onInstalled.addListener(() => {
    registerContextMenus();
  });
}

if (ext && ext.runtime && ext.runtime.onStartup) {
  ext.runtime.onStartup.addListener(() => {
    registerContextMenus();
  });
}

if (ext && ext.contextMenus && ext.contextMenus.onClicked) {
  ext.contextMenus.onClicked.addListener((info, tab) => {
    if (!ext.tabs || !ext.runtime || !ext.runtime.getURL) return;

    if (info.menuItemId === 'vault-save-page') {
      const targetUrl = info.linkUrl || info.pageUrl || (tab && tab.url) || '';
      const targetTitle = (tab && tab.title) || targetUrl;
      const params = new URLSearchParams();
      if (targetUrl) params.set('quickAddUrl', targetUrl);
      if (targetTitle) params.set('quickAddTitle', targetTitle);

      ext.tabs.create({
        url: ext.runtime.getURL(`index.html?${params.toString()}`),
        windowId: tab && typeof tab.windowId === 'number' ? tab.windowId : undefined,
      });
    } else if (info.menuItemId === 'vault-open-manager') {
      ext.tabs.create({
        url: ext.runtime.getURL('index.html'),
        windowId: tab && typeof tab.windowId === 'number' ? tab.windowId : undefined,
      });
    }
  });
}
