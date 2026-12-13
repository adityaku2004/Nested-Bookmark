import React, { useState } from 'react';
import { Github, Menu, Moon, Search, Sun, X } from 'lucide-react';
import { SITE_CONFIG } from '../content/siteConfig';
import { buildHref } from '../hooks/useRouter';
import { DocsTheme } from '../hooks/useTheme';

interface HeaderProps {
  theme: DocsTheme;
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  onToggleMobileNav: () => void;
  mobileNavOpen: boolean;
  onNavigate: (path: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  theme,
  onToggleTheme,
  onOpenSearch,
  onToggleMobileNav,
  mobileNavOpen,
  onNavigate,
}) => {
  const [repoNoticeOpen, setRepoNoticeOpen] = useState(false);

  const iconSrc = `${(import.meta.env.BASE_URL || '/').replace(/\/$/, '')}/assets/Icon.png`;

  return (
    <header className="no-print sticky top-0 z-40 h-16 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#060913]/85">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left: Mobile Drawer Trigger + Brand */}
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onToggleMobileNav}
            aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/70 lg:hidden cursor-pointer"
          >
            {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <a
            href={buildHref('/')}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="flex min-w-0 items-center gap-2.5 text-left"
          >
            <img
              src={iconSrc}
              alt="Nested Bookmark Manager icon"
              referrerPolicy="no-referrer"
              className="h-8 w-8 shrink-0 rounded-lg border border-slate-200/80 bg-slate-900 object-cover dark:border-slate-700/80"
            />
            <div className="min-w-0">
              <div className="truncate font-display text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-base">
                {SITE_CONFIG.brandName}
              </div>
              <div className="hidden truncate font-mono text-[11px] text-slate-500 dark:text-slate-400 sm:block">
                Docs · v{SITE_CONFIG.version}
              </div>
            </div>
          </a>
        </div>

        {/* Center/Right: Search, Theme Toggle, GitHub */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onOpenSearch}
            className="flex h-9 items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-100/80 px-3 text-sm text-slate-600 transition-colors hover:border-blue-500/50 hover:bg-white dark:border-slate-800 dark:bg-[#0d1424] dark:text-slate-400 dark:hover:border-blue-500/40 dark:hover:text-slate-200 sm:w-64 lg:w-72 cursor-pointer"
          >
            <Search className="h-4 w-4 shrink-0 text-slate-400" />
            <span className="hidden flex-1 text-left sm:inline">Search documentation...</span>
            <span className="sm:hidden text-xs">Search</span>
            <kbd className="hidden rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 sm:inline-block">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition-colors hover:border-blue-500/40 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800/70 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <div className="relative">
            {SITE_CONFIG.githubRepoUrl ? (
              <a
                href={SITE_CONFIG.githubRepoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 transition-colors hover:border-blue-500/40 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800/70"
              >
                <Github className="h-4 w-4" />
                <span className="hidden sm:inline">GitHub</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setRepoNoticeOpen((prev) => !prev)}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-medium text-slate-700 transition-colors hover:border-blue-500/40 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-200 dark:hover:bg-slate-800/70 cursor-pointer"
              >
                <Github className="h-4 w-4" />
                <span className="hidden sm:inline">GitHub</span>
              </button>
            )}

            {repoNoticeOpen && !SITE_CONFIG.githubRepoUrl && (
              <div className="absolute right-0 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3.5 text-xs text-slate-600 shadow-lg dark:border-slate-700 dark:bg-[#0d1424] dark:text-slate-300">
                <div className="font-semibold text-slate-900 dark:text-slate-100">
                  Repository URL Not Configured
                </div>
                <p className="mt-1 leading-relaxed">
                  GitHub Actions automatically populates{' '}
                  <code className="font-mono text-blue-600 dark:text-sky-400">
                    VITE_GITHUB_REPO_URL
                  </code>{' '}
                  on deploy. For local previews, set it in your environment before building.
                </p>
                <button
                  type="button"
                  onClick={() => setRepoNoticeOpen(false)}
                  className="mt-2 font-medium text-blue-600 hover:underline dark:text-sky-400 cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
