import React from 'react';
import { useBookmarks } from '../../contexts/BookmarkContext';
import { Search, X } from 'lucide-react';

export const SearchBar: React.FC = () => {
  const { searchQuery, setSearchQuery } = useBookmarks();

  return (
    <div id="global-search-bar" className="relative w-full max-w-md">
      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none" />
      <input
        id="global-search-input"
        type="text"
        placeholder="Search bookmarks by title, URL, or folder..."
        value={searchQuery}
        onChange={e => setSearchQuery(e.target.value)}
        className="w-full pl-9 pr-8 py-1.5 text-xs rounded-lg border border-slate-800 bg-slate-950/80 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors"
      />
      {searchQuery && (
        <button
          id="clear-search-query-btn"
          type="button"
          onClick={() => setSearchQuery('')}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 p-0.5 rounded transition-colors"
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </div>
  );
};
