'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { CheckCircle2, Search } from 'lucide-react';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import type { FirmwareFinding } from '../../types';
import { FindingSeverityTabs, SeverityFilterType } from './FindingSeverityTabs';
import { FindingItemCard } from './FindingItemCard';

export interface FirmwareFindingsListProps {
  findings: FirmwareFinding[];
  loading?: boolean;
  initialSeverity?: SeverityFilterType;
  onSeverityChange?: (severity: SeverityFilterType) => void;
  onInspectFile?: (filePath: string) => void;
}

export function FirmwareFindingsList({
  findings,
  loading,
  initialSeverity,
  onSeverityChange,
  onInspectFile,
}: FirmwareFindingsListProps) {
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<SeverityFilterType>(initialSeverity || 'ALL');
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (initialSeverity) {
      setSeverityFilter(initialSeverity);
    }
  }, [initialSeverity]);

  const handleSetSeverity = (sev: SeverityFilterType) => {
    setSeverityFilter(sev);
    onSeverityChange?.(sev);
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleExpandAll = () => {
    if (expandedIds.size === filteredFindings.length) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(filteredFindings.map((f) => f.id)));
    }
  };

  const handleCopyText = (text: string, key: string, e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Severity and threat intel counts
  const counts = useMemo(() => {
    const res = {
      all: findings.length,
      critical: 0,
      high: 0,
      medium: 0,
      low: 0,
      secrets: 0,
      cisaKev: 0,
      highEpss: 0,
      hasPoc: 0,
    };
    findings.forEach((f) => {
      const sev = f.severity.toLowerCase();
      if (sev === 'critical') res.critical++;
      else if (sev === 'high') res.high++;
      else if (sev === 'medium') res.medium++;
      else if (sev === 'low' || sev === 'info') res.low++;

      const cat = (f.category || '').toLowerCase();
      if (
        cat.includes('secret') ||
        cat.includes('key') ||
        cat.includes('hash') ||
        f.cwe === 'CWE-798' ||
        f.cwe === 'CWE-259'
      ) {
        res.secrets++;
      }

      if (f.is_cisa_kev) {
        res.cisaKev++;
      }
      if (f.epss_score !== undefined && f.epss_score >= 0.5) {
        res.highEpss++;
      }
      if (f.exploit_url) {
        res.hasPoc++;
      }
    });
    return res;
  }, [findings]);

  const filteredFindings = useMemo(() => {
    return findings.filter((f) => {
      const q = search.toLowerCase().trim();
      const title = f.title.toLowerCase();
      const path = (f.file_path || '').toLowerCase();
      const cwe = (f.cwe || '').toLowerCase();
      const desc = (f.description || '').toLowerCase();
      const cat = (f.category || '').toLowerCase();
      const cve = (f.cve_id || '').toLowerCase();

      const matchesSearch =
        !q ||
        title.includes(q) ||
        path.includes(q) ||
        cwe.includes(q) ||
        desc.includes(q) ||
        cat.includes(q) ||
        cve.includes(q);

      let matchesSeverity = true;
      if (severityFilter === 'CRITICAL') matchesSeverity = f.severity.toLowerCase() === 'critical';
      else if (severityFilter === 'HIGH') matchesSeverity = f.severity.toLowerCase() === 'high';
      else if (severityFilter === 'MEDIUM') matchesSeverity = f.severity.toLowerCase() === 'medium';
      else if (severityFilter === 'LOW') {
        matchesSeverity = f.severity.toLowerCase() === 'low' || f.severity.toLowerCase() === 'info';
      } else if (severityFilter === 'SECRETS') {
        matchesSeverity =
          cat.includes('secret') ||
          cat.includes('key') ||
          cat.includes('hash') ||
          f.cwe === 'CWE-798' ||
          f.cwe === 'CWE-259';
      } else if (severityFilter === 'CISA_KEV') {
        matchesSeverity = Boolean(f.is_cisa_kev);
      } else if (severityFilter === 'HIGH_EPSS') {
        matchesSeverity = f.epss_score !== undefined && f.epss_score >= 0.5;
      } else if (severityFilter === 'HAS_POC') {
        matchesSeverity = Boolean(f.exploit_url);
      }

      return matchesSearch && matchesSeverity;
    });
  }, [findings, search, severityFilter]);

  if (loading) {
    return (
      <SkeletonContainer label="Loading firmware findings" className="space-y-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="p-4 sm:p-5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Skeleton width={68} height={22} radius={999} />
                <Skeleton width={200} height={16} />
              </div>
              <Skeleton width={80} height={20} radius={6} />
            </div>
            <Skeleton width="85%" height={12} />
            <Skeleton width="45%" height={11} />
          </div>
        ))}
      </SkeletonContainer>
    );
  }

  if (findings.length === 0) {
    return (
      <div className="p-8 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 flex items-center gap-4 shadow-xs">
        <div className="size-12 rounded-2xl bg-emerald-500/15 text-emerald-500 border border-emerald-500/30 flex items-center justify-center shrink-0">
          <CheckCircle2 size={24} strokeWidth={2.4} />
        </div>
        <div>
          <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0">
            Zero Security Flaws or Exposed Credentials Detected
          </h3>
          <p className="text-xs text-[var(--text-muted)] mt-1 m-0">
            All extracted partitions, configuration scripts, and compiled binaries verified against CWE signatures and secret patterns.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* ── Filter & Search Toolbar ────────────────────────────────────────── */}
      <div className="p-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Severity Filter Chips */}
        <FindingSeverityTabs
          severityFilter={severityFilter}
          counts={counts}
          onSelectSeverity={handleSetSeverity}
        />

        {/* Search and Expand All */}
        <div className="flex items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
            />
            <input
              type="text"
              placeholder="Search findings, CWE, files..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          <button
            type="button"
            onClick={handleExpandAll}
            className="px-3 py-1.5 text-xs font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
          >
            {expandedIds.size === filteredFindings.length ? 'Collapse All' : 'Expand All'}
          </button>
        </div>
      </div>

      {/* ── Findings List Cards ────────────────────────────────────────────── */}
      {filteredFindings.length === 0 ? (
        <div className="p-8 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] text-center text-xs font-mono text-[var(--text-muted)]">
          No findings match the selected severity and search filters.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredFindings.map((f) => (
            <FindingItemCard
              key={f.id}
              finding={f}
              isExpanded={expandedIds.has(f.id)}
              copiedId={copiedId}
              onToggleExpand={toggleExpand}
              onCopyText={handleCopyText}
              onInspectFile={onInspectFile}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default FirmwareFindingsList;
