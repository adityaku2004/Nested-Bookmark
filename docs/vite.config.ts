import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, Plugin } from 'vite';

function normalizeBasePath(raw?: string): string {
  if (!raw || raw === '/') return '/';
  let clean = raw.trim();
  if (!clean.startsWith('/')) clean = `/${clean}`;
  if (!clean.endsWith('/')) clean = `${clean}/`;
  return clean.replace(/\/+/g, '/');
}

const ALL_DOC_PATHS = [
  '/',
  '/introduction',
  '/getting-started',
  '/installation',
  '/features',
  '/managing-folders',
  '/managing-bookmarks',
  '/secret-folders',
  '/importing-bookmarks',
  '/exporting-bookmarks',
  '/backup-and-restore',
  '/browser-compatibility',
  '/privacy-and-security',
  '/visual-guides',
  '/troubleshooting',
  '/faq',
  '/changelog',
];

function githubPagesDocsPlugin(basePath: string, originUrl: string): Plugin {
  return {
    name: 'github-pages-docs-plugin',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      if (!fs.existsSync(distDir)) return;

      const normalizedBase = normalizeBasePath(basePath);
      const baseSegments = normalizedBase === '/' ? 0 : normalizedBase.replace(/^\/|\/$/g, '').split('/').length;

      // Write GitHub Pages SPA 404.html redirect script supporting arbitrary repo subpaths
      const spa404Html = `<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Redirecting — Nested Bookmark Manager Docs</title>
    <script>
      (function () {
        var pathSegmentsToKeep = ${baseSegments};
        var l = window.location;
        var pathname = l.pathname;
        var prefix = pathname.split('/').slice(0, 1 + pathSegmentsToKeep).join('/');
        var rest = pathname.slice(prefix.length).replace(/^\\//, '');
        var target =
          l.protocol +
          '//' +
          l.hostname +
          (l.port ? ':' + l.port : '') +
          prefix +
          '/?p=' +
          encodeURIComponent('/' + rest) +
          (l.search ? '&q=' + encodeURIComponent(l.search.slice(1)) : '') +
          l.hash;
        l.replace(target);
      })();
    </script>
  </head>
  <body style="background:#060913;color:#e2e8f0;font-family:sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;">
    <p>Loading documentation page...</p>
  </body>
</html>
`;
      fs.writeFileSync(path.join(distDir, '404.html'), spa404Html, 'utf-8');

      // Generate sitemap.xml & robots.txt tailored to configured origin + base path when provided
      const cleanOrigin = originUrl.replace(/\/$/, '');
      const baseWithoutTrailing = normalizedBase === '/' ? '' : normalizedBase.replace(/\/$/, '');
      const urlPrefix = cleanOrigin ? `${cleanOrigin}${baseWithoutTrailing}` : baseWithoutTrailing;

      const sitemapUrls = ALL_DOC_PATHS.map((route) => {
        const loc = route === '/' ? `${urlPrefix || ''}/` : `${urlPrefix}${route}`;
        const priority = route === '/' ? '1.0' : '0.8';
        return `  <url>\n    <loc>${loc}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${priority}</priority>\n  </url>`;
      }).join('\n');

      const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls}
</urlset>
`;
      fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf-8');

      const sitemapLine = cleanOrigin ? `Sitemap: ${urlPrefix}/sitemap.xml\n` : `Sitemap: ${normalizedBase}sitemap.xml\n`;
      const robotsTxt = `User-agent: *\nAllow: /\n\n${sitemapLine}`;
      fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsTxt, 'utf-8');
    },
  };
}

export default defineConfig(() => {
  const basePath = normalizeBasePath(process.env.VITE_DOCS_BASE || '/');
  const originUrl = (process.env.VITE_DOCS_ORIGIN || '').trim();

  return {
    base: basePath,
    plugins: [react(), tailwindcss(), githubPagesDocsPlugin(basePath, originUrl)],
    build: {
      outDir: 'dist',
      emptyOutDir: true,
    },
  };
});
