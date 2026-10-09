'use client';

import React, { useState, useMemo } from 'react';
import {
  Globe,
  Browsers,
  ArrowSquareUpRight,
  ShieldCheck,
  BookOpen,
  Copy,
  Check,
  ShieldWarning,
  LinkSimple,
} from '@phosphor-icons/react';
import type { ReferenceItem } from './finding-references';
import { FindingCopyButton } from './FindingCopyButton';

function getDomain(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url.replace(/^https?:\/\//, '').split('/')[0];
  }
}

function getCategoryLabel(cat: string): string {
  switch (cat) {
    case 'all':
      return 'All Sources';
    case 'standard':
      return 'Standards';
    case 'advisory':
      return 'Advisories';
    case 'knowledge':
      return 'Evidence';
    case 'asset':
      return 'Hosts';
    default:
      return cat;
  }
}

export function FindingReferencesTab({ references }: { references: ReferenceItem[] }) {
  const [filterCategory, setFilterCategory] = useState<string>('all');

  const categories = useMemo(() => {
    const counts: Record<string, number> = { all: references.length };
    references.forEach((r) => {
      counts[r.category] = (counts[r.category] || 0) + 1;
    });
    return counts;
  }, [references]);

  const filteredItems = useMemo(() => {
    if (filterCategory === 'all') return references;
    return references.filter((r) => r.category === filterCategory);
  }, [references, filterCategory]);

  return (
    <div className="flex flex-col gap-3.5 text-[var(--text-primary)]">
      {/* ── Category Filter Header ── */}
      <div className="flex items-center justify-between gap-3 p-4 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl flex-wrap shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="size-9 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center text-[var(--accent-primary-text)] shrink-0 shadow-2xs">
            <Globe size={18} weight="bold" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0 leading-tight">
              Intelligence Sources &amp; References
            </h3>
            <span className="text-[11px] text-[var(--text-muted)] font-normal">
              Industry standards, security advisories, and scan evidence
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {(['all', 'standard', 'advisory', 'knowledge', 'asset'] as const)
            .filter((cat) => cat === 'all' || (categories[cat] && categories[cat] > 0))
            .map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                  filterCategory === cat
                    ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)]'
                }`}
              >
                <span>{getCategoryLabel(cat)}</span>
                <span
                  className={`font-mono text-[10px] px-1.5 py-0.2 rounded-full ${
                    filterCategory === cat
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-default)]'
                  }`}
                >
                  {categories[cat] || 0}
                </span>
              </button>
            ))}
        </div>
      </div>

      {/* ── Reference Cards Stream ── */}
      <div className="flex flex-col gap-2.5">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            className="p-4 sm:p-4.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--border-strong)] transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs group"
          >
            {/* Left: Icon + Metadata + Title + Description */}
            <div className="flex items-start gap-3.5 min-w-0 flex-1">
              <div className="size-10 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex items-center justify-center text-[var(--accent-primary-text)] shrink-0 shadow-2xs group-hover:border-[var(--accent-border)] transition-colors">
                {item.category === 'standard' ? (
                  <ShieldCheck size={18} weight="bold" />
                ) : item.category === 'advisory' ? (
                  <ShieldWarning size={18} weight="bold" />
                ) : item.category === 'asset' ? (
                  <Browsers size={18} weight="bold" />
                ) : (
                  <BookOpen size={18} weight="bold" />
                )}
              </div>

              <div className="flex flex-col gap-1 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold tracking-tight"
                    style={{
                      color: item.badgeColor?.text || 'var(--accent-primary-text)',
                      backgroundColor: item.badgeColor?.bg || 'var(--accent-subtle)',
                      border: `1px solid ${item.badgeColor?.border || 'var(--accent-border)'}`,
                    }}
                  >
                    {item.badge}
                  </span>
                  <span className="text-[11px] font-mono text-[var(--text-muted)] flex items-center gap-1">
                    <span>{getDomain(item.url)}</span>
                  </span>
                </div>

                <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0 leading-snug group-hover:text-[var(--accent-primary-text)] transition-colors">
                  {item.title}
                </h4>

                {item.description && (
                  <p className="text-xs text-[var(--text-secondary)] m-0 leading-relaxed font-normal">
                    {item.description}
                  </p>
                )}
              </div>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2 self-start sm:self-center shrink-0 pt-1 sm:pt-0">
              <FindingCopyButton text={item.url} label="Copy Link" />
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] active:bg-[var(--accent-secondary)] text-xs font-semibold text-white transition-all shadow-2xs no-underline group/btn"
              >
                <span>Open</span>
                <ArrowSquareUpRight
                  size={13}
                  weight="bold"
                  className="transition-transform group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5"
                />
              </a>
            </div>
          </div>
        ))}

        {filteredItems.length === 0 && (
          <div className="p-8 text-center text-xs text-[var(--text-muted)] bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl flex flex-col items-center justify-center gap-2">
            <BookOpen size={24} className="text-[var(--text-muted)]" />
            <span>No references found for this filter category.</span>
          </div>
        )}
      </div>
    </div>
  );
}

