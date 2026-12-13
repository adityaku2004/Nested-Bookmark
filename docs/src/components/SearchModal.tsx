import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, FileText, Search, X } from 'lucide-react';
import { searchDocs, SearchHit, splitHighlightSegments } from '../utils/search';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectResult: (pagePath: string, sectionId?: string) => void;
}

const HighlightText: React.FC<{ text: string; query: string }> = ({ text, query }) => {
  const segments = splitHighlightSegments(text, query);
  return (
    <>
      {segments.map((seg, i) =>
        seg.matched ? (
          <mark key={i} className="doc-highlight">
            {seg.text}
          </mark>
        ) : (
          <React.Fragment key={i}>{seg.text}</React.Fragment>
        )
      )}
    </>
  );
};

export const SearchModal: React.FC<SearchModalProps> = ({ open, onClose, onSelectResult }) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results: SearchHit[] = useMemo(() => searchDocs(query, 12), [query]);

  useEffect(() => {
    if (!open) return;
    setActiveIndex(0);
    const id = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => cancelAnimationFrame(id);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          results.length > 0 ? (prev - 1 + results.length) % results.length : 0
        );
      } else if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault();
        const hit = results[activeIndex];
        onSelectResult(hit.entry.pagePath, hit.entry.sectionId);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, results, activeIndex, onClose, onSelectResult]);

  if (!open) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-slate-950/75 px-4 pt-16 backdrop-blur-xs sm:pt-24"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Search documentation"
    >
      <div
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700/80 dark:bg-[#0b1120]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <Search className="h-4 w-4 shrink-0 text-blue-500" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guides, AES-256-GCM, Firefox install, export, troubleshooting..."
            className="w-full bg-transparent text-sm text-slate-900 placeholder-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder-slate-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search query"
              className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <kbd className="rounded border border-slate-300 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:border-slate-700 dark:text-slate-400">
            ESC
          </kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {!query.trim() ? (
            <div className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Type a keyword to search across all 16 documentation guides, troubleshooting articles, and FAQs.
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No documentation matches found for{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                &ldquo;{query}&rdquo;
              </span>
              . Try searching for <code className="font-mono">secret</code>,{' '}
              <code className="font-mono">firefox</code>, <code className="font-mono">export</code>, or{' '}
              <code className="font-mono">indexeddb</code>.
            </div>
          ) : (
            <ul className="space-y-1">
              {results.map((hit, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <li key={hit.entry.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        onSelectResult(hit.entry.pagePath, hit.entry.sectionId);
                        onClose();
                      }}
                      className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-blue-50 dark:bg-blue-500/15'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                      }`}
                    >
                      <FileText
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          isSelected ? 'text-blue-500' : 'text-slate-400'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                          <span>{hit.entry.category}</span>
                          <span>·</span>
                          <span>{hit.entry.pageTitle}</span>
                        </div>
                        <div className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                          <HighlightText text={hit.entry.heading} query={query} />
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                          <HighlightText text={hit.snippet} query={query} />
                        </p>
                      </div>
                      {isSelected && (
                        <CornerDownLeft className="mt-1 h-4 w-4 shrink-0 text-blue-500" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
