import React from 'react';
import { CurrentPageBookmarkPopup } from '../components/CurrentPagePopup/CurrentPageBookmarkPopup';
import { UnlockFolderDialog } from '../components/Dialogs/UnlockFolderDialog';
import { ToastContainer } from '../components/Toast/ToastContainer';
import { useBookmarks } from '../contexts/BookmarkContext';

export const PopupPage: React.FC = () => {
  const { theme, isIncognito } = useBookmarks();

  const isStandalonePopup =
    typeof window !== 'undefined' && window.location.pathname.endsWith('popup.html');

  return (
    <div
      className={`${isStandalonePopup ? 'min-h-[480px] w-[380px] p-2' : 'min-h-screen p-2 sm:p-4'} ${
        theme === 'light'
          ? 'bg-slate-100 text-slate-900 light'
          : isIncognito
          ? 'bg-[#0c0a1a] text-slate-100 dark'
          : 'bg-[#090d16] text-slate-100 dark'
      } flex items-center justify-center transition-colors duration-150`}
    >
      <CurrentPageBookmarkPopup />
      <UnlockFolderDialog />
      <ToastContainer />
    </div>
  );
};
