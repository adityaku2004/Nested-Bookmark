import React from 'react';
import { ArrowLeft, Compass, Search } from 'lucide-react';
import { buildHref } from '../hooks/useRouter';

interface NotFoundPageProps {
  attemptedPath: string;
  onNavigate: (path: string) => void;
  onOpenSearch: () => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({
  attemptedPath,
  onNavigate,
  onOpenSearch,
}) => {
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-blue-500/30 bg-blue-500/10 text-blue-500">
        <Compass className="h-6 w-6" />
      </div>
      <div className="mt-4 font-mono text-xs text-slate-500 dark:text-slate-400">
        404 · Route Not Found ({attemptedPath})
      </div>
      <h1 className="mt-2 font-display text-3xl font-bold text-slate-950 dark:text-white">
        Documentation Page Not Found
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        The documentation path you opened does not exist. Return to the documentation home or
        search across all guides.
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <a
          href={buildHref('/')}
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Documentation Home</span>
        </a>
        <button
          type="button"
          onClick={onOpenSearch}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-blue-500/40 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <Search className="h-4 w-4" />
          <span>Search Docs</span>
        </button>
      </div>
    </div>
  );
};
