import { useMemo, useState } from 'react';
import { BookmarkNode } from '../types/bookmark';
import { searchTree } from '../utils/treeUtils';

export function useBookmarkSearch(tree: BookmarkNode[]) {
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return searchTree(tree, query);
  }, [tree, query]);

  return {
    query,
    setQuery,
    results,
    hasResults: results.length > 0,
    isSearching: query.trim().length > 0,
    clearSearch: () => setQuery(''),
  };
}
