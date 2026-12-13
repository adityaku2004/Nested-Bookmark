import { buildSearchIndex, SearchDocumentEntry } from '../content';

export interface SearchHit {
  entry: SearchDocumentEntry;
  score: number;
  snippet: string;
}

const INDEX: SearchDocumentEntry[] = buildSearchIndex();

export function searchDocs(query: string, limit = 14): SearchHit[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return [];

  const terms = trimmed.split(/\s+/).filter(Boolean);
  if (terms.length === 0) return [];

  const hits: SearchHit[] = [];

  for (const entry of INDEX) {
    const titleLow = entry.pageTitle.toLowerCase();
    const headingLow = entry.heading.toLowerCase();
    const keywordsLow = entry.keywords.toLowerCase();

    const matchesAll = terms.every((term) => keywordsLow.includes(term));
    if (!matchesAll) continue;

    let score = 0;
    for (const term of terms) {
      if (titleLow === term) score += 40;
      else if (titleLow.includes(term)) score += 20;
      if (headingLow === term) score += 35;
      else if (headingLow.includes(term)) score += 16;
      score += 4;
    }

    // Prefer page-level match slightly if exact query matches title
    if (entry.id.startsWith('page:') && titleLow.includes(trimmed)) {
      score += 25;
    }

    const snippet = buildSnippet(entry.snippetSource, terms);
    hits.push({ entry, score, snippet });
  }

  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, limit);
}

function buildSnippet(source: string, terms: string[]): string {
  const clean = source.replace(/\s+/g, ' ').trim();
  if (clean.length <= 150) return clean;

  const lower = clean.toLowerCase();
  let firstIdx = -1;
  for (const t of terms) {
    const idx = lower.indexOf(t);
    if (idx !== -1 && (firstIdx === -1 || idx < firstIdx)) {
      firstIdx = idx;
    }
  }

  if (firstIdx === -1 || firstIdx < 50) {
    return clean.slice(0, 148).trimEnd() + '...';
  }

  const start = Math.max(0, firstIdx - 42);
  const end = Math.min(clean.length, start + 148);
  return (start > 0 ? '...' : '') + clean.slice(start, end).trim() + (end < clean.length ? '...' : '');
}

export interface HighlightSegment {
  text: string;
  matched: boolean;
}

export function splitHighlightSegments(text: string, query: string): HighlightSegment[] {
  const terms = query
    .trim()
    .split(/\s+/)
    .filter((t) => t.length > 0)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

  if (terms.length === 0) return [{ text, matched: false }];

  const regex = new RegExp(`(${terms.join('|')})`, 'gi');
  const parts = text.split(regex);
  return parts
    .filter((part) => part.length > 0)
    .map((part) => ({
      text: part,
      matched: terms.some((t) => new RegExp(`^${t}$`, 'i').test(part)),
    }));
}
