import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Info,
  Lightbulb,
  MessageSquarePlus,
  Search,
  ShieldAlert,
} from 'lucide-react';
import { CodeBlock } from '../components/CodeBlock';
import { VisualDiagram } from '../components/VisualDiagram';
import { getAdjacentDocs } from '../content';
import { SITE_CONFIG } from '../content/siteConfig';
import { DocCallout, DocPageData } from '../content/types';
import { buildHref } from '../hooks/useRouter';

interface DocPageProps {
  page: DocPageData;
  onNavigate: (path: string, hash?: string) => void;
}

const CalloutBox: React.FC<{ callout: DocCallout }> = ({ callout }) => {
  const styles: Record<DocCallout['variant'], { border: string; icon: React.ReactNode; title: string }> = {
    info: {
      border: 'border-blue-500/30 bg-blue-500/8',
      icon: <Info className="h-4 w-4 shrink-0 text-blue-500" />,
      title: 'text-blue-700 dark:text-sky-300',
    },
    warning: {
      border: 'border-amber-500/35 bg-amber-500/10',
      icon: <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />,
      title: 'text-amber-700 dark:text-amber-300',
    },
    security: {
      border: 'border-indigo-500/35 bg-indigo-500/10',
      icon: <ShieldAlert className="h-4 w-4 shrink-0 text-indigo-400" />,
      title: 'text-indigo-700 dark:text-indigo-300',
    },
    tip: {
      border: 'border-emerald-500/30 bg-emerald-500/10',
      icon: <Lightbulb className="h-4 w-4 shrink-0 text-emerald-500" />,
      title: 'text-emerald-700 dark:text-emerald-300',
    },
  };

  const theme = styles[callout.variant];
  return (
    <div className={`my-5 rounded-xl border p-4 ${theme.border}`}>
      <div className={`flex items-center gap-2 text-sm font-semibold ${theme.title}`}>
        {theme.icon}
        <span>{callout.title}</span>
      </div>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        {callout.body}
      </p>
    </div>
  );
};

export const DocPage: React.FC<DocPageProps> = ({ page, onNavigate }) => {
  const { prev, next } = getAdjacentDocs(page.path);

  const [troubleQuery, setTroubleQuery] = useState('');
  const [troubleCategory, setTroubleCategory] = useState<string>('All');
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaqIds, setOpenFaqIds] = useState<Set<string>>(() => new Set(['uninstall-native-bookmarks']));

  const filteredTrouble = useMemo(() => {
    if (!page.troubleshootingItems) return [];
    const q = troubleQuery.trim().toLowerCase();
    return page.troubleshootingItems.filter((item) => {
      const catOk = troubleCategory === 'All' || item.category === troubleCategory;
      if (!catOk) return false;
      if (!q) return true;
      return (
        item.symptom.toLowerCase().includes(q) ||
        item.cause.toLowerCase().includes(q) ||
        item.resolution.some((r) => r.toLowerCase().includes(q))
      );
    });
  }, [page.troubleshootingItems, troubleQuery, troubleCategory]);

  const filteredFaqs = useMemo(() => {
    if (!page.faqItems) return [];
    const q = faqQuery.trim().toLowerCase();
    if (!q) return page.faqItems;
    return page.faqItems.filter(
      (f) =>
        f.question.toLowerCase().includes(q) ||
        f.answer.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
    );
  }, [page.faqItems, faqQuery]);

  const toggleFaq = (id: string) => {
    setOpenFaqIds((prevSet) => {
      const nextSet = new Set(prevSet);
      if (nextSet.has(id)) nextSet.delete(id);
      else nextSet.add(id);
      return nextSet;
    });
  };

  return (
    <article className="mx-auto max-w-3xl">
      {/* Breadcrumbs */}
      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
        <a
          href={buildHref('/')}
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="hover:text-blue-600 dark:hover:text-sky-400"
        >
          Docs
        </a>
        <ChevronRight className="h-3.5 w-3.5" />
        <span>{page.category}</span>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-slate-800 dark:text-slate-200">{page.title}</span>
      </nav>

      {/* Title & Metadata */}
      <header className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <div className="font-mono text-xs text-blue-600 dark:text-sky-400">
          {page.category} · Updated {page.lastUpdated} · {page.readingTimeMinutes} min read
        </div>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-950 dark:text-white sm:text-4xl">
          {page.title}
        </h1>
        <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-400">
          {page.description}
        </p>
      </header>

      {/* Structured Sections */}
      <div className="mt-8 space-y-10">
        {page.sections.map((section) => (
          <section key={section.id} id={section.id} className="scroll-mt-24">
            <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              <a href={`#${section.id}`} className="hover:text-blue-600 dark:hover:text-sky-400">
                {section.title}
              </a>
            </h2>

            {section.paragraphs?.map((para, i) => (
              <p
                key={i}
                className="mt-3 text-[15px] leading-relaxed text-slate-700 dark:text-slate-300"
              >
                {para}
              </p>
            ))}

            {section.callout && <CalloutBox callout={section.callout} />}

            {section.bullets && (
              <ul className="mt-4 space-y-2.5 text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">
                {section.bullets.map((bullet, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-blue-500" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            )}

            {section.steps && (
              <ol className="mt-5 space-y-5">
                {section.steps.map((step, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0b1120]"
                  >
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-blue-600 font-mono text-xs font-bold text-white tabular-nums">
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                          {step.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                          {step.description}
                        </p>
                        {step.code && <CodeBlock language="bash" code={step.code} />}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}

            {section.table && (
              <div className="my-5 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-100/80 dark:border-slate-800 dark:bg-[#0b1120]">
                      {section.table.headers.map((header) => (
                        <th
                          key={header}
                          className="px-4 py-2.5 font-display text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
                        >
                          {header}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800/80 dark:bg-[#070b15]">
                    {section.table.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-4 py-3 align-top leading-relaxed ${
                              cIdx === 0
                                ? 'font-medium text-slate-900 dark:text-slate-100'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {section.codeBlock && (
              <CodeBlock
                title={section.codeBlock.title}
                language={section.codeBlock.language}
                code={section.codeBlock.code}
              />
            )}

            {section.visual && <VisualDiagram visual={section.visual} />}
          </section>
        ))}

        {/* Interactive Troubleshooting Filter */}
        {page.troubleshootingItems && (
          <section className="space-y-4">
            <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={troubleQuery}
                  onChange={(e) => setTroubleQuery(e.target.value)}
                  placeholder="Filter troubleshooting guides..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#0b1120] dark:text-slate-100"
                />
              </div>
              <select
                value={troubleCategory}
                onChange={(e) => setTroubleCategory(e.target.value)}
                aria-label="Filter troubleshooting category"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#0b1120] dark:text-slate-200"
              >
                <option value="All">All Categories</option>
                <option value="Installation">Installation</option>
                <option value="Permissions">Permissions</option>
                <option value="Security">Security</option>
                <option value="Import & Export">Import &amp; Export</option>
                <option value="Storage">Storage</option>
              </select>
            </div>

            {filteredTrouble.length === 0 ? (
              <div className="rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                No matching troubleshooting entries found.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredTrouble.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0b1120]"
                  >
                    <div className="font-mono text-xs text-blue-600 dark:text-sky-400">
                      {item.category}
                    </div>
                    <h3 className="mt-1 font-display text-base font-semibold text-slate-900 dark:text-white">
                      {item.symptom}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        Cause:
                      </span>{' '}
                      {item.cause}
                    </p>
                    <ul className="mt-3 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                      {item.resolution.map((step, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                    {item.code && <CodeBlock language="bash" code={item.code} />}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Interactive Searchable FAQ */}
        {page.faqItems && (
          <section className="space-y-4">
            <div className="no-print relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={faqQuery}
                onChange={(e) => setFaqQuery(e.target.value)}
                placeholder="Search frequently asked questions..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder-slate-400 focus:border-blue-500 focus:outline-none dark:border-slate-800 dark:bg-[#0b1120] dark:text-slate-100"
              />
            </div>

            {filteredFaqs.length === 0 ? (
              <div className="rounded-xl border border-slate-200 p-6 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
                No matching FAQ items found.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-[#0b1120]">
                {filteredFaqs.map((faq) => {
                  const isOpen = openFaqIds.has(faq.id);
                  return (
                    <div key={faq.id}>
                      <button
                        type="button"
                        onClick={() => toggleFaq(faq.id)}
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                      >
                        <div>
                          <div className="font-mono text-[11px] text-blue-600 dark:text-sky-400">
                            {faq.category}
                          </div>
                          <div className="mt-0.5 font-display text-sm font-semibold text-slate-900 dark:text-slate-100 sm:text-base">
                            {faq.question}
                          </div>
                        </div>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-4 text-sm leading-relaxed text-slate-700 dark:border-slate-800/60 dark:bg-[#080d1a] dark:text-slate-300">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Changelog Releases */}
        {page.releases && (
          <section className="space-y-6">
            {page.releases.map((rel) => (
              <div
                key={rel.version}
                className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-[#0b1120]"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
                  <h3 className="font-display text-xl font-bold text-slate-950 dark:text-white">
                    v{rel.version}
                  </h3>
                  <span className="font-mono text-xs text-blue-600 dark:text-sky-400">
                    {rel.label}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {rel.summary}
                </p>

                {rel.added.length > 0 && (
                  <div className="mt-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                      Added
                    </div>
                    <ul className="mt-2 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                      {rel.added.map((line, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {rel.changed.length > 0 && (
                  <div className="mt-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-sky-400">
                      Changed
                    </div>
                    <ul className="mt-2 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                      {rel.changed.map((line, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-blue-500" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {rel.security && rel.security.length > 0 && (
                  <div className="mt-4">
                    <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                      Security
                    </div>
                    <ul className="mt-2 space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                      {rel.security.map((line, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                          <span>{line}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </section>
        )}
      </div>

      {/* Footer: Feedback & Previous / Next Pagination */}
      <footer className="no-print mt-12 border-t border-slate-200 pt-6 dark:border-slate-800">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Last updated {page.lastUpdated} · Extension v{SITE_CONFIG.version}
          </span>
          {SITE_CONFIG.issuesUrl ? (
            <a
              href={`${SITE_CONFIG.issuesUrl}?title=${encodeURIComponent(`Docs feedback: ${page.title}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-blue-600 hover:underline dark:text-sky-400"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              <span>Suggest an improvement on GitHub</span>
            </a>
          ) : (
            <span>Feedback link activates automatically once deployed with GitHub repository metadata.</span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {prev ? (
            <a
              href={buildHref(prev.path)}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(prev.path);
              }}
              className="group rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:border-blue-500/50 dark:border-slate-800 dark:bg-[#0b1120] dark:hover:border-blue-500/40"
            >
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Previous</span>
              </div>
              <div className="mt-1 font-display text-sm font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-sky-400">
                {prev.title}
              </div>
            </a>
          ) : (
            <div />
          )}

          {next ? (
            <a
              href={buildHref(next.path)}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(next.path);
              }}
              className="group rounded-xl border border-slate-200 bg-white p-4 text-right transition-colors hover:border-blue-500/50 dark:border-slate-800 dark:bg-[#0b1120] dark:hover:border-blue-500/40"
            >
              <div className="flex items-center justify-end gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <span>Next</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
              <div className="mt-1 font-display text-sm font-semibold text-slate-900 group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-sky-400">
                {next.title}
              </div>
            </a>
          ) : (
            <div />
          )}
        </div>
      </footer>
    </article>
  );
};
