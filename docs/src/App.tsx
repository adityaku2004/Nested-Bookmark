import React, { useEffect, useState } from 'react';
import { SearchModal } from './components/SearchModal';
import { getDocByPath, normalizeRoutePath } from './content';
import { useRouter } from './hooks/useRouter';
import { useTheme } from './hooks/useTheme';
import { DocsLayout } from './layouts/DocsLayout';
import { DocPage } from './pages/DocPage';
import { HomePage } from './pages/HomePage';
import { NotFoundPage } from './pages/NotFoundPage';

export const App: React.FC = () => {
  const { routePath, navigate } = useRouter();
  const { theme, toggleTheme } = useTheme();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const normalized = normalizeRoutePath(routePath);
  const isHome = normalized === '/';
  const currentDoc = !isHome ? getDocByPath(normalized) : undefined;

  useEffect(() => {
    const handleGlobalShortcut = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleGlobalShortcut);
    return () => window.removeEventListener('keydown', handleGlobalShortcut);
  }, []);

  return (
    <>
      <DocsLayout
        currentPath={normalized}
        onNavigate={navigate}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenSearch={() => setSearchOpen(true)}
        mobileNavOpen={mobileNavOpen}
        onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)}
        onCloseMobileNav={() => setMobileNavOpen(false)}
        tocSections={currentDoc?.sections}
        tocTitle={currentDoc?.title}
      >
        {isHome ? (
          <HomePage onNavigate={navigate} />
        ) : currentDoc ? (
          <DocPage page={currentDoc} onNavigate={navigate} />
        ) : (
          <NotFoundPage
            attemptedPath={normalized}
            onNavigate={navigate}
            onOpenSearch={() => setSearchOpen(true)}
          />
        )}
      </DocsLayout>

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectResult={(pagePath, sectionId) => navigate(pagePath, sectionId)}
      />
    </>
  );
};

export default App;
