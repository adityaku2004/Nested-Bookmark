import { IndependentBookmarkDatabase } from '../types/bookmark';

export function createInitialDatabase(
  preferredTheme: 'dark' | 'light' = 'dark'
): IndependentBookmarkDatabase {
  const now = Date.now();

  return {
    schemaVersion: 2,
    createdAt: now,
    updatedAt: now,
    folders: {},
    links: {},
    settings: {
      theme: preferredTheme,
      autoLockMinutes: 5,
      lastSelectedFolderId: null,
      storagePreference: 'auto',
    },
  };
}
