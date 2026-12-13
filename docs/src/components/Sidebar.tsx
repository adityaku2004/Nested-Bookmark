import React, { useEffect } from 'react';
import { Home } from 'lucide-react';
import { DOC_NAVIGATION, NAV_CATEGORIES } from '../content/navigation';
import { normalizeRoutePath } from '../content';
import { buildHref } from '../hooks/useRouter';

interface SidebarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentPath,
  onNavigate,
  mobileOpen,
  onCloseMobile,
}) => {
  const normalized = normalizeRoutePath(currentPath);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const navBody = (
    <nav aria-label="Documentation sidebar" className="space-y-6 pb-10">
      <div>
        <a
          href={buildHref('/')}
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
            onCloseMobile();
          }}
          className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
            normalized === '/'
              ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/12 dark:text-sky-300'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
          }`}
        >
          <Home className="h-4 w-4 shrink-0" />
          <span>Documentation Home</span>
        </a>
      </div>

      {NAV_CATEGORIES.map((category) => {
        const items = DOC_NAVIGATION.filter((item) => item.category === category);
        return (
          <div key={category}>
            <div className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {category}
            </div>
            <ul className="space-y-0.5">
              {items.map((item) => {
                const isActive = normalized === item.path;
                return (
                  <li key={item.path}>
                    <a
                      href={buildHref(item.path)}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(item.path);
                        onCloseMobile();
                      }}
                      aria-current={isActive ? 'page' : undefined}
                      className={`block rounded-lg px-3 py-1.5 text-sm transition-colors ${
                        isActive
                          ? 'bg-blue-50 font-semibold text-blue-700 dark:bg-blue-500/12 dark:text-sky-300'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100'
                      }`}
                    >
                      {item.title}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 lg:block">
        <div className="sticky top-20 max-h-[calc(100vh-5.5rem)] overflow-y-auto pr-3">
          {navBody}
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 overflow-y-auto border-r border-slate-200 bg-white px-4 pt-5 dark:border-slate-800 dark:bg-[#060913]">
            {navBody}
          </aside>
        </div>
      )}
    </>
  );
};
