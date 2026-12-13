import React from 'react';
import { DocSection } from '../content/types';
import { DocsTheme } from '../hooks/useTheme';
import { useScrollSpy } from '../hooks/useScrollSpy';
import { Header } from '../components/Header';
import { Sidebar } from '../components/Sidebar';
import { TableOfContents } from '../components/TableOfContents';

interface DocsLayoutProps {
  currentPath: string;
  onNavigate: (path: string, hash?: string) => void;
  theme: DocsTheme;
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  mobileNavOpen: boolean;
  onToggleMobileNav: () => void;
  onCloseMobileNav: () => void;
  tocSections?: DocSection[];
  tocTitle?: string;
  children: React.ReactNode;
}

export const DocsLayout: React.FC<DocsLayoutProps> = ({
  currentPath,
  onNavigate,
  theme,
  onToggleTheme,
  onOpenSearch,
  mobileNavOpen,
  onToggleMobileNav,
  onCloseMobileNav,
  tocSections = [],
  tocTitle = '',
  children,
}) => {
  const sectionIds = tocSections.map((s) => s.id);
  const { activeId, progress } = useScrollSpy(sectionIds, currentPath);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#060913] dark:text-slate-100">
      <Header
        theme={theme}
        onToggleTheme={onToggleTheme}
        onOpenSearch={onOpenSearch}
        onToggleMobileNav={onToggleMobileNav}
        mobileNavOpen={mobileNavOpen}
        onNavigate={(path) => onNavigate(path)}
      />

      <div className="mx-auto flex max-w-[1440px] gap-8 px-4 pt-8 pb-16 sm:px-6 lg:px-8">
        <Sidebar
          currentPath={currentPath}
          onNavigate={(path) => onNavigate(path)}
          mobileOpen={mobileNavOpen}
          onCloseMobile={onCloseMobileNav}
        />

        <main className="min-w-0 flex-1">{children}</main>

        {tocSections.length > 0 && (
          <TableOfContents
            sections={tocSections}
            activeId={activeId}
            progress={progress}
            pageTitle={tocTitle}
          />
        )}
      </div>
    </div>
  );
};
