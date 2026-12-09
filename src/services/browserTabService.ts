import { WebExtTab } from '../types/webextension';

export interface ActiveTabDetails {
  title: string;
  url: string;
  favicon?: string;
  windowId?: number;
  incognito?: boolean;
}

class BrowserTabService {
  isExtensionTabsAvailable(): boolean {
    if (typeof window === 'undefined') return false;
    return Boolean(window.browser?.tabs?.create || window.chrome?.tabs?.create);
  }

  isIncognitoSync(): boolean {
    if (typeof window === 'undefined') return false;
    return Boolean(
      window.chrome?.extension?.inIncognitoContext ||
        window.browser?.extension?.inIncognitoContext
    );
  }

  async detectIncognitoContext(): Promise<boolean> {
    if (typeof window === 'undefined') return false;
    if (this.isIncognitoSync()) return true;

    try {
      const browserApi = window.browser;
      if (browserApi?.tabs?.query) {
        const tabs = await browserApi.tabs.query({ active: true, currentWindow: true });
        if (tabs?.[0]?.incognito) return true;
      }
      if (browserApi?.windows?.getCurrent) {
        const win = await browserApi.windows.getCurrent();
        if (win?.incognito) return true;
      }

      const chromeApi = window.chrome;
      if (chromeApi?.tabs?.query) {
        const tabIncognito = await new Promise<boolean>((resolve) => {
          chromeApi.tabs!.query({ active: true, currentWindow: true }, (tabs) => {
            if (chromeApi.runtime?.lastError) return resolve(false);
            resolve(Boolean(tabs?.[0]?.incognito));
          });
        });
        if (tabIncognito) return true;
      }
      if (chromeApi?.windows?.getCurrent) {
        const winIncognito = await new Promise<boolean>((resolve) => {
          chromeApi.windows!.getCurrent((win) => {
            if (chromeApi.runtime?.lastError) return resolve(false);
            resolve(Boolean(win?.incognito));
          });
        });
        if (winIncognito) return true;
      }
    } catch {
      // Ignore outside WebExtension context
    }

    return false;
  }

  async getActiveTab(): Promise<ActiveTabDetails | null> {
    if (typeof window === 'undefined') return null;

    try {
      if (window.browser?.tabs?.query) {
        const tabs: WebExtTab[] = await window.browser.tabs.query({
          active: true,
          currentWindow: true,
        });
        const active = tabs?.[0];
        if (active) {
          return {
            title: active.title || 'New Bookmark',
            url: active.url || '',
            favicon: active.favIconUrl,
            windowId: active.windowId,
            incognito: active.incognito,
          };
        }
      }

      if (window.chrome?.tabs?.query) {
        const active = await new Promise<WebExtTab | undefined>((resolve) => {
          window.chrome!.tabs!.query({ active: true, currentWindow: true }, (tabs) => {
            if (window.chrome?.runtime?.lastError) return resolve(undefined);
            resolve(tabs?.[0]);
          });
        });
        if (active) {
          return {
            title: active.title || 'New Bookmark',
            url: active.url || '',
            favicon: active.favIconUrl,
            windowId: active.windowId,
            incognito: active.incognito,
          };
        }
      }
    } catch {
      // Ignore outside extension context
    }

    return null;
  }

  async openExtensionPage(relativePath: string, windowId?: number): Promise<void> {
    if (typeof window === 'undefined') return;

    const runtimeApi = window.browser?.runtime || window.chrome?.runtime;
    const browserTabs = window.browser?.tabs;
    const chromeTabs = window.chrome?.tabs;

    if (runtimeApi?.getURL) {
      const targetUrl = runtimeApi.getURL(relativePath);
      if (browserTabs?.create) {
        await browserTabs.create({ url: targetUrl, windowId });
        return;
      }
      if (chromeTabs?.create) {
        await new Promise<void>((resolve) => {
          chromeTabs.create({ url: targetUrl, windowId }, () => resolve());
        });
        return;
      }
    }

    // Standalone web fallback
    const cleanPath = relativePath.replace(/^\//, '');
    const targetUrl = new URL(window.location.href);
    const [pathPart, queryPart] = cleanPath.split('?');
    if (targetUrl.pathname.endsWith('popup.html')) {
      targetUrl.pathname = targetUrl.pathname.replace(/popup\.html$/, pathPart);
    } else if (!targetUrl.pathname.endsWith(pathPart)) {
      targetUrl.pathname = targetUrl.pathname.replace(/[^/]*$/, pathPart);
    }
    targetUrl.hash = '';
    targetUrl.search = queryPart ? `?${queryPart}` : '';

    const anchor = document.createElement('a');
    anchor.href = targetUrl.toString();
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  }

  async openUrl(url: string, newTab = true): Promise<void> {
    if (typeof window === 'undefined') return;

    if (!newTab) {
      window.location.href = url;
      return;
    }

    const browserApi = window.browser;
    if (browserApi?.tabs?.create) {
      let windowId: number | undefined;
      if (browserApi.windows?.getCurrent) {
        try {
          const win = await browserApi.windows.getCurrent();
          windowId = win?.id;
        } catch {
          // Ignore
        }
      }
      await browserApi.tabs.create({ url, windowId });
      return;
    }

    const chromeApi = window.chrome;
    if (chromeApi?.tabs?.create) {
      const windowId = await new Promise<number | undefined>((resolve) => {
        if (!chromeApi.windows?.getCurrent) return resolve(undefined);
        chromeApi.windows.getCurrent((win) => {
          if (chromeApi.runtime?.lastError) return resolve(undefined);
          resolve(win?.id);
        });
      });

      await new Promise<void>((resolve) => {
        chromeApi.tabs!.create({ url, windowId }, () => resolve());
      });
      return;
    }

    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  }

  async openMultipleUrls(
    urls: string[],
    options?: {
      incognito?: boolean;
      newWindow?: boolean;
      windowId?: number;
    }
  ): Promise<number> {
    if (typeof window === 'undefined' || urls.length === 0) return 0;

    const browserApi = window.browser;
    if (browserApi?.tabs?.create) {
      if (options?.incognito || options?.newWindow) {
        if (!browserApi.windows?.create) {
          throw new Error('Window API unavailable in this browser context');
        }
        await browserApi.windows.create({
          url: urls,
          incognito: Boolean(options?.incognito),
        });
        return urls.length;
      }

      let targetWindowId = options?.windowId;
      if (targetWindowId === undefined && browserApi.windows?.getCurrent) {
        const currentWin = await browserApi.windows.getCurrent();
        targetWindowId = currentWin?.id;
      }

      let openedCount = 0;
      for (const tabUrl of urls) {
        await browserApi.tabs.create({
          url: tabUrl,
          windowId: targetWindowId,
          active: false,
        });
        openedCount++;
      }
      return openedCount;
    }

    const chromeApi = window.chrome;
    if (chromeApi?.tabs?.create) {
      if (options?.incognito || options?.newWindow) {
        if (!chromeApi.windows?.create) {
          throw new Error('Window API unavailable in this browser context');
        }
        await new Promise<void>((resolve, reject) => {
          chromeApi.windows!.create(
            {
              url: urls,
              incognito: Boolean(options?.incognito),
            },
            () => {
              if (chromeApi.runtime?.lastError) {
                reject(new Error(chromeApi.runtime.lastError.message));
                return;
              }
              resolve();
            }
          );
        });
        return urls.length;
      }

      let targetWindowId = options?.windowId;
      if (targetWindowId === undefined && chromeApi.windows?.getCurrent) {
        targetWindowId = await new Promise<number | undefined>((resolve) => {
          chromeApi.windows!.getCurrent((win) => {
            if (chromeApi.runtime?.lastError) return resolve(undefined);
            resolve(win?.id);
          });
        });
      }

      let openedCount = 0;
      for (const tabUrl of urls) {
        await new Promise<void>((resolve, reject) => {
          chromeApi.tabs!.create(
            {
              url: tabUrl,
              windowId: targetWindowId,
              active: false,
            },
            () => {
              if (chromeApi.runtime?.lastError) {
                reject(new Error(chromeApi.runtime.lastError.message));
                return;
              }
              resolve();
            }
          );
        });
        openedCount++;
      }
      return openedCount;
    }

    // Standalone web fallback
    let openedCount = 0;
    for (const tabUrl of urls) {
      const anchor = document.createElement('a');
      anchor.href = tabUrl;
      anchor.target = '_blank';
      anchor.rel = 'noopener noreferrer';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      openedCount++;
    }
    return openedCount;
  }
}

export const browserTabService = new BrowserTabService();
