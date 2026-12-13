import { useCallback, useEffect, useState } from 'react';
import { getDocByPath, normalizeRoutePath } from '../content';
import { SITE_CONFIG } from '../content/siteConfig';

function getBasePrefix(): string {
  const raw = import.meta.env.BASE_URL || '/';
  if (raw === '/') return '';
  return raw.endsWith('/') ? raw.slice(0, -1) : raw;
}

export function toAppRelativePath(browserPathname: string): string {
  const prefix = getBasePrefix();
  let path = browserPathname || '/';
  if (prefix && path.startsWith(prefix)) {
    path = path.slice(prefix.length) || '/';
  }
  if (!path.startsWith('/')) path = `/${path}`;
  return normalizeRoutePath(path);
}

export function buildHref(routePath: string, hash?: string): string {
  const prefix = getBasePrefix();
  const clean = normalizeRoutePath(routePath);
  const fullPath = clean === '/' ? `${prefix || ''}/` : `${prefix}${clean}`;
  return hash ? `${fullPath}#${hash}` : fullPath;
}

function updateDocumentMeta(routePath: string) {
  const doc = getDocByPath(routePath);
  const pageTitle =
    routePath === '/'
      ? `${SITE_CONFIG.brandName} — Documentation (v${SITE_CONFIG.version})`
      : doc
        ? `${doc.title} · ${SITE_CONFIG.brandName} Docs`
        : `Page Not Found · ${SITE_CONFIG.brandName} Docs`;

  const pageDescription =
    routePath === '/'
      ? SITE_CONFIG.heroSubtitle
      : doc
        ? doc.description
        : 'The requested documentation page could not be found.';

  document.title = pageTitle;

  const descEl = document.querySelector('meta[name="description"]');
  if (descEl) descEl.setAttribute('content', pageDescription);

  const ogTitleEl = document.querySelector('meta[property="og:title"]');
  if (ogTitleEl) ogTitleEl.setAttribute('content', pageTitle);

  const ogDescEl = document.querySelector('meta[property="og:description"]');
  if (ogDescEl) ogDescEl.setAttribute('content', pageDescription);
}

export function useRouter() {
  const [routePath, setRoutePath] = useState<string>(() =>
    toAppRelativePath(window.location.pathname)
  );

  useEffect(() => {
    updateDocumentMeta(routePath);
  }, [routePath]);

  useEffect(() => {
    const onPopState = () => {
      const next = toAppRelativePath(window.location.pathname);
      setRoutePath(next);
      if (window.location.hash) {
        const id = window.location.hash.slice(1);
        requestAnimationFrame(() => {
          document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((targetPath: string, hash?: string) => {
    const clean = normalizeRoutePath(targetPath);
    const fullHref = buildHref(clean, hash);
    const currentFull =
      window.location.pathname + (window.location.hash ? window.location.hash : '');

    if (currentFull !== fullHref) {
      window.history.pushState(null, '', fullHref);
    }

    setRoutePath(clean);

    if (hash) {
      requestAnimationFrame(() => {
        setTimeout(() => {
          const el = document.getElementById(hash);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
          }
        }, 40);
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  return { routePath, navigate };
}
