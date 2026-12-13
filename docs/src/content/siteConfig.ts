const rawRepoUrl = (import.meta.env.VITE_GITHUB_REPO_URL || '').trim().replace(/\/+$/, '');

export const SITE_CONFIG = {
  brandName: 'Nested Bookmark Manager',
  manifestName: 'Cross-Browser Bookmark Manager',
  geckoAddonId: 'cross-browser-bookmarks@local.addon',
  version: '1.2.0',
  lastUpdated: 'December 2026',
  tagline: 'Organize your bookmarks your way.',
  heroSubtitle:
    'An independent, privacy-first bookmark vault for Mozilla Firefox and Google Chrome with unlimited nested folders, PBKDF2 + AES-256-GCM secret folders, bulk tagging, browser import, and password-protected export.',
  // Null when local/not yet attached to a remote GitHub repository
  githubRepoUrl: rawRepoUrl || null,
  get issuesUrl(): string | null {
    return this.githubRepoUrl ? `${this.githubRepoUrl}/issues/new/choose` : null;
  },
  get editBaseUrl(): string | null {
    return this.githubRepoUrl ? `${this.githubRepoUrl}/blob/main/docs/src/content` : null;
  },
  supportedBrowsers: [
    {
      name: 'Mozilla Firefox',
      engine: 'Gecko · Manifest V3',
      minVersion: '109.0+',
      buildTarget: 'firefox-dist/ & .xpi',
      notes: 'Uses browser.storage.local with IndexedDB auto-offload and background.scripts.',
    },
    {
      name: 'Google Chrome & Chromium',
      engine: 'Blink · Manifest V3',
      minVersion: 'Chrome 109+ / Edge / Brave',
      buildTarget: 'chrome-dist/ & .zip',
      notes: 'Uses chrome.storage.local with IndexedDB auto-offload and MV3 service worker.',
    },
  ],
  storeStatus: {
    chromeWebStorePublished: false,
    mozillaAddonsPublished: false,
    distributionNote:
      'Currently distributed as a self-built developer package (chrome-dist/, firefox-dist/, .xpi, and .zip). Not yet listed on Mozilla Add-ons (AMO) or the Chrome Web Store.',
  },
} as const;
