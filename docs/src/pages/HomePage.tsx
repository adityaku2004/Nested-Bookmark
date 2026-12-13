import React, { useState } from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  Database,
  Download,
  FolderTree,
  Github,
  KeyRound,
  Layers,
  Tag,
  Upload,
  Zap,
} from 'lucide-react';
import { CodeBlock } from '../components/CodeBlock';
import { DOC_NAVIGATION } from '../content/navigation';
import { SITE_CONFIG } from '../content/siteConfig';
import { buildHref } from '../hooks/useRouter';

interface HomePageProps {
  onNavigate: (path: string, hash?: string) => void;
}

const FEATURE_CARDS = [
  {
    icon: Database,
    title: 'Independent Extension Storage',
    description:
      'Stores all folders, links, notes, and tags inside chrome.storage.local or browser.storage.local with transparent IndexedDB overflow above 3.5 MB.',
    path: '/introduction',
  },
  {
    icon: FolderTree,
    title: 'Unlimited Nested Hierarchy',
    description:
      'Organize folders arbitrarily deep, interleave folders after bookmarks, focus subtrees, and reorder smoothly via drag-and-drop.',
    path: '/managing-folders',
  },
  {
    icon: KeyRound,
    title: 'AES-256-GCM Secret Folders',
    description:
      'Derives non-extractable keys via PBKDF2-HMAC-SHA256 (210,000 iterations), caches keys strictly in RAM, and wipes them on auto-lock.',
    path: '/secret-folders',
  },
  {
    icon: Tag,
    title: 'Bulk Tag Manager & Metadata',
    description:
      'Shift+Click range select bookmarks to add or remove multiple tags atomically, alongside notes, favorites, visit counters, and custom key/value fields.',
    path: '/managing-bookmarks',
  },
  {
    icon: Upload,
    title: 'Browser & HTML Import Wizard',
    description:
      'Read-only import adapters for Firefox, Chrome, and Netscape HTML files with recursive selection, duplicate detection, and fresh internal IDs.',
    path: '/importing-bookmarks',
  },
  {
    icon: Download,
    title: 'Secret-Protected Export Engine',
    description:
      'Export Root, Folder, or Subfolder scopes to Netscape HTML, JSON Backup, or AES-GCM .enc.json with mandatory secret folder password verification.',
    path: '/exporting-bookmarks',
  },
  {
    icon: Zap,
    title: 'Quick-Save Popup & Tab Launcher',
    description:
      'Capture the active tab from the toolbar popup, create folders inline, jump via View Folder, or launch all folder links in normal or Incognito windows.',
    path: '/getting-started',
  },
];

export const HomePage: React.FC<HomePageProps> = ({ onNavigate }) => {
  const [repoHintVisible, setRepoHintVisible] = useState(false);
  const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
  const heroSvgSrc = `${base}/assets/hero-banner.svg`;

  return (
    <div className="mx-auto max-w-5xl space-y-16">
      {/* Hero Section */}
      <section className="pt-2">
        <div className="font-mono text-xs font-medium tracking-wide text-blue-600 dark:text-sky-400">
          v{SITE_CONFIG.version} · Firefox &amp; Chrome Manifest V3 · Zero Native Bookmark Sync
        </div>

        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-950 dark:text-white sm:text-5xl">
          {SITE_CONFIG.brandName}
        </h1>

        <p className="mt-3 font-display text-xl font-semibold text-slate-700 dark:text-slate-200 sm:text-2xl">
          {SITE_CONFIG.tagline}
        </p>

        <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-600 dark:text-slate-400">
          {SITE_CONFIG.heroSubtitle}
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <a
            href={buildHref('/getting-started')}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/getting-started');
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
          >
            <span>Get Started</span>
            <ArrowRight className="h-4 w-4" />
          </a>

          <a
            href={buildHref('/installation')}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/installation');
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 transition-colors hover:border-blue-500/50 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0b1120] dark:text-slate-200 dark:hover:border-blue-500/50 dark:hover:bg-slate-800/70"
          >
            <span>Installation Guide</span>
          </a>

          {SITE_CONFIG.githubRepoUrl ? (
            <a
              href={SITE_CONFIG.githubRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-transparent px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-950 dark:border-slate-800 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-white"
            >
              <Github className="h-4 w-4" />
              <span>GitHub Repository</span>
            </a>
          ) : (
            <button
              type="button"
              onClick={() => setRepoHintVisible((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-transparent px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-400 hover:text-slate-950 dark:border-slate-800 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:text-white cursor-pointer"
            >
              <Github className="h-4 w-4" />
              <span>GitHub Repository</span>
            </button>
          )}
        </div>

        {repoHintVisible && !SITE_CONFIG.githubRepoUrl && (
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Repository URL is auto-injected during GitHub Pages deployment via{' '}
            <code className="font-mono text-blue-600 dark:text-sky-400">VITE_GITHUB_REPO_URL</code>.
          </p>
        )}

        <div className="mt-8 overflow-hidden rounded-2xl border border-slate-200 bg-[#060913] p-3 dark:border-slate-800">
          <img
            src={heroSvgSrc}
            alt="Nested Bookmark Manager Independent Vault Architecture Overview"
            referrerPolicy="no-referrer"
            className="w-full rounded-xl"
          />
        </div>
      </section>

      {/* 7 Core Implemented Features */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Implemented Capabilities
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Every capability below is verified directly against the extension source code.
            </p>
          </div>
          <a
            href={buildHref('/features')}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/features');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-sky-400"
          >
            <span>Full feature matrix</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {FEATURE_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <a
                key={card.title}
                href={buildHref(card.path)}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(card.path);
                }}
                className="group rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-blue-500/50 dark:border-slate-800 dark:bg-[#0b1120] dark:hover:border-blue-500/40"
              >
                <div className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-blue-500/25 bg-blue-500/10 text-blue-600 dark:text-sky-400">
                  <Icon className="h-4 w-4" />
                </div>
                <h3 className="mt-4 font-display text-base font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-sky-400">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {card.description}
                </p>
              </a>
            );
          })}
        </div>
      </section>

      {/* Getting Started Preview + Supported Browsers */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0b1120] lg:col-span-7">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Layers className="h-4 w-4 text-blue-500" />
            <span>Build from Source in Two Commands</span>
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Generate Chrome (<code className="font-mono">chrome-dist/</code>), Firefox (
            <code className="font-mono">firefox-dist/</code>), and optional packaged{' '}
            <code className="font-mono">.xpi</code> / <code className="font-mono">.zip</code>{' '}
            artifacts directly from the repository root:
          </p>
          <CodeBlock
            title="Build & package extension targets"
            language="bash"
            code={`npm install\nnpm run build\nnpm run pack:all`}
          />
          <a
            href={buildHref('/installation')}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/installation');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-sky-400"
          >
            <span>Read browser loading instructions</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0b1120] lg:col-span-5">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <BookmarkCheck className="h-4 w-4 text-blue-500" />
              <span>Supported Browsers</span>
            </div>
            <div className="mt-4 space-y-3">
              {SITE_CONFIG.supportedBrowsers.map((browser) => (
                <div
                  key={browser.name}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-[#070b15]"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {browser.name}
                    </span>
                    <span className="font-mono text-xs text-blue-600 dark:text-sky-400">
                      {browser.minVersion}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {browser.engine} · {browser.buildTarget}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {browser.notes}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <p className="mt-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {SITE_CONFIG.storeStatus.distributionNote}
          </p>
        </div>
      </section>

      {/* Latest Release Highlight & Guide Directory */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0b1120]">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <div className="font-mono text-xs text-blue-600 dark:text-sky-400">
              Latest Release · v{SITE_CONFIG.version}
            </div>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
              Zero Mock Data, Secret-Gated Export &amp; Encrypted Backups
            </h2>
          </div>
          <a
            href={buildHref('/changelog')}
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/changelog');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline dark:text-sky-400"
          >
            <span>View changelog</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {DOC_NAVIGATION.slice(0, 8).map((item) => (
            <a
              key={item.path}
              href={buildHref(item.path)}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(item.path);
              }}
              className="rounded-xl border border-slate-200/80 p-3.5 transition-colors hover:border-blue-500/50 dark:border-slate-800/90 dark:hover:border-blue-500/40"
            >
              <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {item.title}
              </div>
              {item.shortDescription && (
                <p className="mt-1 line-clamp-2 text-xs text-slate-600 dark:text-slate-400">
                  {item.shortDescription}
                </p>
              )}
            </a>
          ))}
        </div>
      </section>
    </div>
  );
};
