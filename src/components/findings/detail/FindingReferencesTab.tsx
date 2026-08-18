'use client';

import React, { useState, useMemo } from 'react';
import {
  Globe,
  Browsers,
  ArrowSquareUpRight,
  ShieldCheck,
  BookOpen,
} from '@phosphor-icons/react';
import type { ReferenceItem } from './finding-references';
import { FindingCopyButton, FindingSection } from './FindingCopyButton';

export function FindingReferencesTab({ references }: { references: ReferenceItem[] }) {
  const [filterCategory, setFilterCategory] = useState<string>('all');

  const assets = useMemo(() => references.filter((r) => r.category === 'asset'), [references]);
  const standardsAndGuides = useMemo(() => references.filter((r) => r.category !== 'asset'), [references]);

  const categories = useMemo(() => {
    const counts: Record<string, number> = { all: references.length };
    references.forEach((r) => {
      counts[r.category] = (counts[r.category] || 0) + 1;
    });
    return counts;
  }, [references]);

  return (
    <div className="flex flex-col gap-3.5">
      {/* Category Filter Pills Header */}
      <div className="flex items-center justify-between gap-2 p-2.5 sm:p-3 bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl flex-wrap">
        <div className="flex items-center gap-2">
          <Globe size={15} className="text-[var(--accent-primary)]" />
          <span className="text-xs font-bold text-[var(--text-primary)]">
            Intelligence Sources ({references.length})
          </span>
        </div>

        <div className="flex items-center gap-1 flex-wrap">
          {(['all', 'asset', 'standard', 'advisory', 'knowledge'] as const)
            .filter((cat) => categories[cat] !== undefined)
            .map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition-all cursor-pointer ${
                  filterCategory === cat
                    ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] border border-[var(--border-default)]'
                }`}
              >
                {cat === 'all'
                  ? 'All'
                  : cat === 'asset'
                  ? 'Discovered Hosts'
                  : cat === 'standard'
                  ? 'Standards'
                  : cat === 'advisory'
                  ? 'Advisories'
                  : 'Knowledge'}{' '}
                <span className="opacity-75 font-mono text-[10px]">({categories[cat]})</span>
              </button>
            ))}
        </div>
      </div>

      {/* Discovered Target Hosts (Grid Layout) */}
      {(filterCategory === 'all' || filterCategory === 'asset') && assets.length > 0 && (
        <FindingSection
          icon={<Browsers size={14} />}
          title={`Discovered Target Subdomains & Endpoints (${assets.length})`}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {assets.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--border-strong)] transition-all"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-2 h-2 rounded-full bg-[var(--status-success)] flex-shrink-0" />
                  <span className="font-mono text-xs font-semibold text-[var(--text-primary)] truncate">
                    {item.title}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <FindingCopyButton text={item.url} label="" />
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)] transition-all inline-flex items-center"
                    title="Open host in new tab"
                  >
                    <ArrowSquareUpRight size={13} />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </FindingSection>
      )}

      {/* Standard Guides & Vulnerability Advisories */}
      {(filterCategory === 'all' || filterCategory !== 'asset') && standardsAndGuides.length > 0 && (
        <FindingSection
          icon={<BookOpen size={14} />}
          title={`Advisories, Remediation Standards & Frameworks (${standardsAndGuides.length})`}
        >
          <div className="flex flex-col gap-2.5">
            {standardsAndGuides
              .filter((item) => filterCategory === 'all' || item.category === filterCategory)
              .map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--accent-border)] transition-all"
                >
                  <div className="flex items-start gap-2.5 min-w-0 flex-1">
                    <div className="mt-0.5 text-[var(--accent-primary)] flex-shrink-0">
                      {item.category === 'standard' ? <ShieldCheck size={15} /> : <BookOpen size={15} />}
                    </div>
                    <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider whitespace-nowrap"
                          style={{
                            color: item.badgeColor?.text || 'var(--text-secondary)',
                            background: item.badgeColor?.bg || 'var(--bg-card)',
                            border: `1px solid ${item.badgeColor?.border || 'var(--border-default)'}`,
                          }}
                        >
                          {item.badge}
                        </span>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-semibold text-xs text-[var(--text-primary)] hover:text-[var(--accent-primary)] hover:underline inline-flex items-center gap-1 truncate"
                        >
                          <span>{item.title}</span>
                          <ArrowSquareUpRight size={11} className="flex-shrink-0 opacity-70" />
                        </a>
                      </div>
                      {item.description && (
                        <p className="text-[11px] text-[var(--text-muted)] m-0 leading-relaxed">
                          {item.description}
                        </p>
                      )}
                      <span className="font-mono text-[10px] text-[var(--text-muted)] opacity-75 break-all select-all">
                        {item.url}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0">
                    <FindingCopyButton text={item.url} label="Copy Link" />
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-md bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary)] hover:text-white transition-all no-underline shadow-2xs"
                    >
                      <span>Open</span>
                      <ArrowSquareUpRight size={11} />
                    </a>
                  </div>
                </div>
              ))}
          </div>
        </FindingSection>
      )}
    </div>
  );
}
