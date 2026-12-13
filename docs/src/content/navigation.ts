import { DocCategory, NavItem } from './types';

export const DOC_NAVIGATION: NavItem[] = [
  {
    title: 'Introduction',
    path: '/introduction',
    category: 'Overview',
    shortDescription: 'Architecture philosophy and why primary native bookmark APIs are never used.',
  },
  {
    title: 'Getting Started',
    path: '/getting-started',
    category: 'Overview',
    shortDescription: 'Quick-start workflow from clean empty vault to popup saving.',
  },
  {
    title: 'Installation',
    path: '/installation',
    category: 'Overview',
    shortDescription: 'Build and load unpacked or packaged extensions in Firefox and Chrome.',
  },
  {
    title: 'Features',
    path: '/features',
    category: 'Overview',
    shortDescription: 'Complete inventory of implemented v1.2.0 features and planned roadmap.',
  },
  {
    title: 'Managing Folders',
    path: '/managing-folders',
    category: 'User Guide',
    shortDescription: 'Unlimited nested hierarchies, drag-and-drop reordering, and folder focus.',
  },
  {
    title: 'Managing Bookmarks',
    path: '/managing-bookmarks',
    category: 'User Guide',
    shortDescription: 'Popup quick-save, bulk tag manager, notes, favorites, and custom metadata.',
  },
  {
    title: 'Secret Folders',
    path: '/secret-folders',
    category: 'Security & Data',
    shortDescription: 'AES-256-GCM encryption, PBKDF2 key derivation, auto-lock, and threat boundaries.',
  },
  {
    title: 'Importing Bookmarks',
    path: '/importing-bookmarks',
    category: 'Security & Data',
    shortDescription: 'Read-only import adapters for Firefox, Chrome, and Netscape HTML files.',
  },
  {
    title: 'Exporting Bookmarks',
    path: '/exporting-bookmarks',
    category: 'Security & Data',
    shortDescription: 'Root, folder, and subfolder export to HTML, JSON, or encrypted .enc.json.',
  },
  {
    title: 'Backup and Restore',
    path: '/backup-and-restore',
    category: 'Security & Data',
    shortDescription: 'Lossless JSON and AES-GCM encrypted backups, merge vs replace, and vault reset.',
  },
  {
    title: 'Browser Compatibility',
    path: '/browser-compatibility',
    category: 'Reference',
    shortDescription: 'Firefox and Chrome Manifest V3 differences, permissions, and incognito setup.',
  },
  {
    title: 'Privacy and Security',
    path: '/privacy-and-security',
    category: 'Reference',
    shortDescription: 'Permissions audit, zero telemetry guarantee, and cryptographic parameters.',
  },
  {
    title: 'Visual Guides',
    path: '/visual-guides',
    category: 'Reference',
    shortDescription: 'Interactive live architecture diagrams, UI schematics, and screenshot guide.',
  },
  {
    title: 'Troubleshooting',
    path: '/troubleshooting',
    category: 'Reference',
    shortDescription: 'Searchable solutions for installation, permissions, storage, and locking issues.',
  },
  {
    title: 'FAQ',
    path: '/faq',
    category: 'Reference',
    shortDescription: 'Answers to common questions about isolation, encryption, and migration.',
  },
  {
    title: 'Changelog',
    path: '/changelog',
    category: 'Reference',
    shortDescription: 'Verified release history through v1.2.0.',
  },
];

export const NAV_CATEGORIES: DocCategory[] = [
  'Overview',
  'User Guide',
  'Security & Data',
  'Reference',
];
