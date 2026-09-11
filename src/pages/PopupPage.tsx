import React from 'react';
import { CurrentPageBookmarkPopup } from '../components/CurrentPagePopup/CurrentPageBookmarkPopup';

export const PopupPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#090d16] flex items-center justify-center p-4">
      <CurrentPageBookmarkPopup />
    </div>
  );
};
