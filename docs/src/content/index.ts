import { CORE_DOC_PAGES } from './pagesCore';
import { REFERENCE_DOC_PAGES } from './pagesReference';
import { SECURITY_AND_DATA_PAGES } from './pagesSecurityAndData';
import { DOC_NAVIGATION } from './navigation';
import { DocPageData } from './types';

export const ALL_DOC_PAGES: DocPageData[] = [
  ...CORE_DOC_PAGES,
  ...SECURITY_AND_DATA_PAGES,
  ...REFERENCE_DOC_PAGES,
];

const PAGE_BY_PATH = new Map<string, DocPageData>(
  ALL_DOC_PAGES.map((page) => [page.path, page])
);

export function normalizeRoutePath(pathname: string): string {
  let clean = pathname.trim();
  if (!clean.startsWith('/')) clean = `/${clean}`;
  if (clean.length > 1 && clean.endsWith('/')) {
    clean = clean.slice(0, -1);
  }
  return clean;
}

export function getDocByPath(pathname: string): DocPageData | undefined {
  return PAGE_BY_PATH.get(normalizeRoutePath(pathname));
}

export function getAdjacentDocs(currentPath: string): {
  prev: { title: string; path: string } | null;
  next: { title: string; path: string } | null;
} {
  const normalized = normalizeRoutePath(currentPath);
  const idx = DOC_NAVIGATION.findIndex((item) => item.path === normalized);
  if (idx === -1) {
    return { prev: null, next: null };
  }
  const prevItem = idx > 0 ? DOC_NAVIGATION[idx - 1] : null;
  const nextItem = idx < DOC_NAVIGATION.length - 1 ? DOC_NAVIGATION[idx + 1] : null;
  return {
    prev: prevItem ? { title: prevItem.title, path: prevItem.path } : null,
    next: nextItem ? { title: nextItem.title, path: nextItem.path } : null,
  };
}

export interface SearchDocumentEntry {
  id: string;
  pagePath: string;
  pageTitle: string;
  category: string;
  sectionId?: string;
  heading: string;
  snippetSource: string;
  keywords: string;
}

export function buildSearchIndex(): SearchDocumentEntry[] {
  const entries: SearchDocumentEntry[] = [];

  for (const page of ALL_DOC_PAGES) {
    entries.push({
      id: `page:${page.slug}`,
      pagePath: page.path,
      pageTitle: page.title,
      category: page.category,
      heading: page.title,
      snippetSource: page.description,
      keywords: `${page.title} ${page.category} ${page.description}`,
    });

    for (const section of page.sections) {
      const parts: string[] = [];
      if (section.paragraphs) parts.push(...section.paragraphs);
      if (section.bullets) parts.push(...section.bullets);
      if (section.steps) {
        for (const step of section.steps) {
          parts.push(step.title, step.description);
        }
      }
      if (section.table) {
        parts.push(...section.table.headers);
        for (const row of section.table.rows) {
          parts.push(...row);
        }
      }
      if (section.callout) {
        parts.push(section.callout.title, section.callout.body);
      }

      const bodyText = parts.join(' ');
      entries.push({
        id: `section:${page.slug}:${section.id}`,
        pagePath: page.path,
        pageTitle: page.title,
        category: page.category,
        sectionId: section.id,
        heading: section.title,
        snippetSource: bodyText || page.description,
        keywords: `${page.title} ${section.title} ${bodyText}`,
      });
    }

    if (page.troubleshootingItems) {
      for (const item of page.troubleshootingItems) {
        const text = `${item.cause} ${item.resolution.join(' ')}`;
        entries.push({
          id: `trouble:${item.id}`,
          pagePath: page.path,
          pageTitle: page.title,
          category: `Troubleshooting · ${item.category}`,
          sectionId: 'interactive-diagnostics',
          heading: item.symptom,
          snippetSource: text,
          keywords: `${item.symptom} ${item.category} ${text}`,
        });
      }
    }

    if (page.faqItems) {
      for (const faq of page.faqItems) {
        entries.push({
          id: `faq:${faq.id}`,
          pagePath: page.path,
          pageTitle: page.title,
          category: `FAQ · ${faq.category}`,
          sectionId: 'faq-list',
          heading: faq.question,
          snippetSource: faq.answer,
          keywords: `${faq.question} ${faq.category} ${faq.answer}`,
        });
      }
    }

    if (page.releases) {
      for (const rel of page.releases) {
        const text = `${rel.summary} ${rel.added.join(' ')} ${rel.changed.join(' ')} ${(rel.security || []).join(' ')}`;
        entries.push({
          id: `rel:${rel.version}`,
          pagePath: page.path,
          pageTitle: page.title,
          category: 'Changelog',
          sectionId: 'release-history',
          heading: `v${rel.version} — ${rel.label}`,
          snippetSource: rel.summary,
          keywords: `v${rel.version} ${rel.label} ${text}`,
        });
      }
    }
  }

  return entries;
}
