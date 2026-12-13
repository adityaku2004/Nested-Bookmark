import React, { useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Download,
  ExternalLink,
  Folder,
  FolderPlus,
  KeyRound,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { DocVisualAsset } from '../content/types';

interface VisualDiagramProps {
  visual: DocVisualAsset;
}

export const VisualDiagram: React.FC<VisualDiagramProps> = ({ visual }) => {
  const [imgError, setImgError] = useState(false);

  if (visual.kind === 'svg-asset' && visual.src) {
    const base = import.meta.env.BASE_URL || '/';
    const resolvedSrc = `${base.endsWith('/') ? base : `${base}/`}${visual.src.replace(/^\//, '')}`;

    return (
      <figure className="my-6 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0b1120]">
        {!imgError ? (
          <div className="bg-[#060913] p-3 sm:p-4">
            <img
              src={resolvedSrc}
              alt={visual.alt}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="mx-auto w-full max-w-4xl rounded-lg border border-slate-800/70"
            />
          </div>
        ) : (
          <div className="flex min-h-40 items-center justify-center bg-slate-900 p-6 text-sm text-slate-400">
            Diagram asset unavailable: {visual.src}
          </div>
        )}
        <figcaption className="border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#090e1a] dark:text-slate-400">
          {visual.caption}
        </figcaption>
      </figure>
    );
  }

  return (
    <figure className="my-6 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0b1120]">
      <div className="border-b border-slate-200 bg-slate-50/80 px-4 py-2 text-[11px] font-medium uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-[#090e1a] dark:text-slate-400">
        Interactive Layout Schematic · {visual.alt}
      </div>
      <div className="p-4 sm:p-6 bg-slate-100/70 dark:bg-[#060913]">
        {visual.schematicId === 'popup' && <PopupSchematic />}
        {visual.schematicId === 'dashboard' && <DashboardSchematic />}
        {visual.schematicId === 'export-gate' && <ExportGateSchematic />}
      </div>
      <figcaption className="border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-[#090e1a] dark:text-slate-400">
        {visual.caption}
      </figcaption>
    </figure>
  );
};

const PopupSchematic: React.FC = () => (
  <div className="mx-auto max-w-sm rounded-xl border border-slate-300 bg-white p-4 shadow-sm dark:border-slate-700/80 dark:bg-[#0d1424]">
    <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
      <div className="flex items-center gap-2">
        <Bookmark className="h-4 w-4 text-blue-500" />
        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Quick-Save Popup (popup.html)
        </span>
      </div>
      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">v1.2.0</span>
    </div>
    <div className="mt-3 space-y-2.5 text-xs">
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-[#090d16]">
        <div className="text-[11px] text-slate-500 dark:text-slate-400">Active Tab Title &amp; URL</div>
        <div className="mt-0.5 truncate font-medium text-slate-800 dark:text-slate-200">
          Web Crypto API Reference — MDN
        </div>
        <div className="truncate font-mono text-[11px] text-blue-600 dark:text-sky-400">
          https://developer.mozilla.org/...
        </div>
      </div>
      <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-[#090d16]">
        <span className="flex items-center gap-2 text-slate-700 dark:text-slate-200">
          <Folder className="h-3.5 w-3.5 text-blue-500" />
          Engineering / Security
        </span>
        <span className="inline-flex items-center gap-1 text-[11px] text-blue-600 dark:text-sky-400">
          <FolderPlus className="h-3 w-3" /> New Folder
        </span>
      </div>
      <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-slate-600 dark:border-slate-800 dark:bg-[#090d16] dark:text-slate-300">
        <Tag className="h-3.5 w-3.5 text-slate-400" />
        <span className="font-mono text-[11px]">crypto, reference</span>
      </div>
      <div className="grid grid-cols-2 gap-2 pt-1">
        <div className="rounded-lg bg-blue-600 px-3 py-1.5 text-center font-medium text-white">
          Save to Vault
        </div>
        <div className="flex items-center justify-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 font-medium text-slate-700 dark:border-slate-700 dark:text-slate-200">
          <ExternalLink className="h-3 w-3" /> View Folder
        </div>
      </div>
    </div>
  </div>
);

const DashboardSchematic: React.FC = () => (
  <div className="overflow-hidden rounded-xl border border-slate-300 bg-white dark:border-slate-700/80 dark:bg-[#0d1424]">
    <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2 text-xs dark:border-slate-800">
      <div className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
        <Bookmark className="h-3.5 w-3.5 text-blue-500" />
        <span>Bookmark Vault Dashboard (index.html)</span>
      </div>
      <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
        <span className="inline-flex items-center gap-1">
          <Search className="h-3 w-3" /> Search unlocked vault
        </span>
        <span className="inline-flex items-center gap-1 text-blue-600 dark:text-sky-400">
          <Plus className="h-3 w-3" /> Add Bookmark
        </span>
      </div>
    </div>
    <div className="grid grid-cols-1 gap-px bg-slate-200 text-xs dark:bg-slate-800 sm:grid-cols-12">
      <div className="bg-slate-50 p-3 dark:bg-[#090e1a] sm:col-span-3">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Sidebar</div>
        <ul className="mt-2 space-y-1.5 text-slate-700 dark:text-slate-300">
          <li>All Bookmarks</li>
          <li>Favorites · Recently Added</li>
          <li className="flex items-center gap-1.5 font-medium text-blue-600 dark:text-sky-400">
            <Folder className="h-3 w-3" /> Work Docs
          </li>
          <li className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
            <Lock className="h-3 w-3" /> Private Keys (Locked)
          </li>
        </ul>
      </div>
      <div className="bg-white p-3 dark:bg-[#0b1120] sm:col-span-6">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            Tree &amp; Multi-Select
          </span>
          <span className="font-mono text-[10px] text-blue-600 dark:text-sky-400">
            Bulk Tag Manager
          </span>
        </div>
        <div className="mt-2 space-y-1.5">
          <div className="flex items-center justify-between rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-800">
            <span className="text-slate-800 dark:text-slate-200">[x] TypeScript Handbook</span>
            <span className="font-mono text-[10px] text-slate-500">#docs #ts</span>
          </div>
          <div className="flex items-center justify-between rounded border border-slate-200 px-2.5 py-1.5 dark:border-slate-800">
            <span className="text-slate-800 dark:text-slate-200">[x] WebExtension MDN</span>
            <span className="font-mono text-[10px] text-slate-500">#firefox #chrome</span>
          </div>
        </div>
      </div>
      <div className="bg-slate-50 p-3 dark:bg-[#090e1a] sm:col-span-3">
        <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Inspector</div>
        <div className="mt-2 space-y-1 text-slate-600 dark:text-slate-400">
          <div className="text-slate-800 dark:text-slate-200">Notes &amp; Tags</div>
          <div>Favorite · Visit Count</div>
          <div className="font-mono text-[10px]">customMeta: key / value</div>
        </div>
      </div>
    </div>
  </div>
);

const ExportGateSchematic: React.FC = () => (
  <div className="mx-auto max-w-md rounded-xl border border-slate-300 bg-white p-4 dark:border-slate-700/80 dark:bg-[#0d1424]">
    <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 text-xs dark:border-slate-800">
      <span className="flex items-center gap-2 font-semibold text-slate-900 dark:text-slate-100">
        <Download className="h-4 w-4 text-blue-500" />
        ExportBookmarksDialog — Secret Gate
      </span>
      <span className="font-mono text-[11px] text-slate-500">.html · .json · .enc.json</span>
    </div>
    <div className="mt-3 space-y-2.5 text-xs">
      <div className="flex items-center justify-between rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2">
        <span className="flex items-center gap-2 font-medium text-amber-700 dark:text-amber-300">
          <KeyRound className="h-3.5 w-3.5" />
          Secret Folder Detected: Vault-Private
        </span>
        <span className="font-mono text-[11px] text-amber-600 dark:text-amber-400">Verify</span>
      </div>
      <div className="flex items-center justify-between rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-emerald-700 dark:text-emerald-300">
        <span className="flex items-center gap-2">
          <CheckCircle2 className="h-3.5 w-3.5" />
          PBKDF2 Verifier Matched (or Excluded)
        </span>
        <ShieldCheck className="h-3.5 w-3.5" />
      </div>
    </div>
  </div>
);
