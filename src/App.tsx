/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { BookmarkProviderComponent } from './contexts/BookmarkContext';
import { BookmarkManagerPage } from './pages/BookmarkManagerPage';
import { PopupPage } from './pages/PopupPage';

export default function App() {
  const [isPopupRoute, setIsPopupRoute] = useState(false);

  useEffect(() => {
    // Check if loaded in extension popup context via hash or query param: ?popup=true or #popup
    const checkPopup = () => {
      const urlParams = new URLSearchParams(window.location.search);
      const isPopup = urlParams.get('mode') === 'popup' || window.location.hash === '#popup';
      setIsPopupRoute(isPopup);
    };

    checkPopup();
    window.addEventListener('hashchange', checkPopup);
    return () => window.removeEventListener('hashchange', checkPopup);
  }, []);

  return (
    <BookmarkProviderComponent>
      {isPopupRoute ? <PopupPage /> : <BookmarkManagerPage />}
    </BookmarkProviderComponent>
  );
}
