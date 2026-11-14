import React from 'react';
import { CurrentPageBookmarkPopup } from '../components/CurrentPagePopup/CurrentPageBookmarkPopup';
import { useBookmarks } from '../contexts/BookmarkContext';

export const PopupPage: React.FC = () => {
  const { theme } = useBookmarks();

  return (
    <div
      className={`min-h-screen ${
        theme === 'light' ? 'bg-slate-100 text-slate-900 light' : 'bg-[#090d16] text-slate-100 dark'
      } flex items-center justify-center p-2 sm:p-4 transition-colors duration-150`}
    >
      <CurrentPageBookmarkPopup />
    </div>
  );
};
