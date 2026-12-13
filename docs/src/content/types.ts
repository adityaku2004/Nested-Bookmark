export type DocCategory =
  | 'Overview'
  | 'User Guide'
  | 'Security & Data'
  | 'Reference';

export interface DocStep {
  title: string;
  description: string;
  code?: string;
}

export interface DocTable {
  headers: string[];
  rows: string[][];
}

export interface DocCodeBlock {
  title?: string;
  language: string;
  code: string;
}

export interface DocCallout {
  variant: 'info' | 'warning' | 'security' | 'tip';
  title: string;
  body: string;
}

export interface DocVisualAsset {
  kind: 'svg-asset' | 'ui-schematic';
  src?: string;
  alt: string;
  caption: string;
  schematicId?: 'popup' | 'dashboard' | 'secret-lock' | 'export-gate';
}

export interface DocSection {
  id: string;
  title: string;
  paragraphs?: string[];
  bullets?: string[];
  steps?: DocStep[];
  codeBlock?: DocCodeBlock;
  table?: DocTable;
  callout?: DocCallout;
  visual?: DocVisualAsset;
}

export interface TroubleshootingItem {
  id: string;
  symptom: string;
  category: 'Installation' | 'Storage' | 'Security' | 'Import & Export' | 'Permissions';
  cause: string;
  resolution: string[];
  code?: string;
}

export interface FaqItem {
  id: string;
  question: string;
  category: 'Architecture' | 'Security' | 'Browsers' | 'Backup & Migration';
  answer: string;
}

export interface ChangelogRelease {
  version: string;
  label: string;
  summary: string;
  added: string[];
  changed: string[];
  security?: string[];
}

export interface DocPageData {
  slug: string;
  path: string;
  title: string;
  description: string;
  category: DocCategory;
  lastUpdated: string;
  readingTimeMinutes: number;
  sections: DocSection[];
  troubleshootingItems?: TroubleshootingItem[];
  faqItems?: FaqItem[];
  releases?: ChangelogRelease[];
}

export interface NavItem {
  title: string;
  path: string;
  category: DocCategory;
  shortDescription?: string;
}
