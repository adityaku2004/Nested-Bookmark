import React from 'react';
import { MessageSquarePlus, Printer } from 'lucide-react';
import { DocSection } from '../content/types';
import { SITE_CONFIG } from '../content/siteConfig';

interface TableOfContentsProps {
  sections: DocSection[];
  activeId: string;
  progress: number;
  pageTitle: string;
}

export const TableOfContents: React.FC<TableOfContentsProps> = ({
  sections,
  activeId,
  progress,
  pageTitle,
}) => {
  return (
    <aside className="no-print hidden w-60 shrink-0 xl:block">
      <div className="sticky top-20 max-h-[calc(100vh-5.5rem)] overflow-y-auto pl-4">
        <nav aria-label="On this page" className="space-y-5">
          <div>
            <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <span>On this page</span>
              <span className="font-mono tabular-nums text-slate-400 dark:text-slate-500">
                {progress}%
              </span>
            </div>
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-blue-500 transition-[width] duration-150"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <ul className="space-y-1.5 border-l border-slate-200 dark:border-slate-800">
            {sections.map((section) => {
              const isActive = activeId === section.id;
              return (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className={`-ml-px block border-l pl-3 text-[13px] leading-snug transition-colors ${
                      isActive
                        ? 'border-blue-500 font-medium text-blue-600 dark:text-sky-400'
                        : 'border-transparent text-slate-600 hover:border-slate-400 hover:text-slate-900 dark:text-slate-400 dark:hover:border-slate-600 dark:hover:text-slate-200'
                    }`}
                  >
                    {section.title}
                  </a>
                </li>
              );
            })}
          </ul>

          <div className="space-y-2 border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print this guide</span>
            </button>

            {SITE_CONFIG.issuesUrl && (
              <a
                href={`${SITE_CONFIG.issuesUrl}?title=${encodeURIComponent(`Docs feedback: ${pageTitle}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-200"
              >
                <MessageSquarePlus className="h-3.5 w-3.5" />
                <span>Report doc issue</span>
              </a>
            )}
          </div>
        </nav>
      </div>
    </aside>
  );
};
