'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-findings.tsx
// Consolidated findings: the same issue on several targets is one row. New findings animate in as they arrive.

import React, { useMemo, useState } from 'react';
import { CheckCircle2, Radar, RefreshCw, Search } from 'lucide-react';
import type { Finding } from '@/features/findings/services/findings.service';
import { findingSeverity, pluralise, type SeverityCounts } from '@/features/scans/lib/scan-metrics';
import { useFlipList } from '@/features/scans/hooks/use-flip-list';
import { useNewFindingIds } from '@/features/scans/hooks/use-new-finding-ids';
import { consolidateFindings, findingScanId, scanLabels, type FindingGroup } from './bulk-scan-model';
import { BulkSeverityFilter } from './bulk-scan-severity-cards';
import { onSpotlightMove } from './use-page-utils';
import ScanFindingCard from '@/features/scans/components/ScanFindingCard';
import '@/features/scans/components/scan-report.css';

const PAGE_ROWS = 30;
const MAX_CHIPS = 4;

interface BulkScanFindingsProps {
  findings: readonly Finding[];
  findingsTotal: number;
  findingsReady: boolean;
  totalTargets: number;
  severityFilter: string;
  severityCounts: SeverityCounts;
  severityPartialNote: string | null;
  onSeverityFilter: (severity: string) => void;
  isLive: boolean;
  loading: boolean;
  onRefresh: () => void;
  onLoadMore: () => void;
  onSelectFinding: (finding: Finding, scope: readonly Finding[]) => void;
}

/** One consolidated issue, shown as the Single Scan finding card. A group spanning targets picks one target's real finding. */
function GroupRow({
  group,
  totalTargets,
  fresh,
  onSelect,
}: {
  group: FindingGroup;
  totalTargets: number;
  fresh: boolean;
  onSelect: (finding: Finding) => void;
}) {
  const [picked, setPicked] = useState<string | null>(null);
  const finding = group.findings.find((item) => item.id === picked) ?? group.findings[0];
  const multi = group.findings.length > 1;
  const labels = useMemo(() => scanLabels(group.findings, (item) => item.target ?? 'Unknown target'), [group.findings]);
  return (
    <div data-flip-id={group.key} className={`grid gap-1.5 ${fresh ? 'bs-enter bs-flash' : ''}`}>
      {multi && (
        <div className="flex flex-wrap items-center gap-1.5 px-1 text-xs text-[var(--text-muted)]" role="group" aria-label="Show this issue on target">
          <span className="whitespace-nowrap">
            <b className="font-bold tabular-nums text-[var(--text-primary)]">{group.scanIds.length || group.findings.length}</b> of {totalTargets} targets
          </span>
          {group.findings.slice(0, MAX_CHIPS * 2).map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === finding.id}
              onClick={() => setPicked(item.id)}
              className={`inline-flex max-w-full cursor-pointer items-center rounded-full border px-2.5 py-0.5 text-xs [overflow-wrap:anywhere] ${
                item.id === finding.id
                  ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)] font-semibold text-[var(--accent-primary)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]'
              }`}
            >
              {labels.get(item.id)}
            </button>
          ))}
          {group.findings.length > MAX_CHIPS * 2 && <span>+{group.findings.length - MAX_CHIPS * 2} more</span>}
        </div>
      )}
      <ScanFindingCard key={finding.id} finding={finding} index={0} onSelectFinding={onSelect} strict />
    </div>
  );
}

export function BulkScanFindings({
  findings,
  findingsTotal,
  findingsReady,
  totalTargets,
  severityFilter,
  severityCounts,
  severityPartialNote,
  onSeverityFilter,
  isLive,
  loading,
  onRefresh,
  onLoadMore,
  onSelectFinding,
}: BulkScanFindingsProps) {
  const [search, setSearch] = useState('');
  const [targetFilter, setTargetFilter] = useState('all');
  const [limit, setLimit] = useState(PAGE_ROWS);
  const fresh = useNewFindingIds(findings, findingsReady);

  // Filter by child scan id: a hostname shared by two child scans is two targets, labelled apart.
  const targets = useMemo(() => {
    const labels = scanLabels(findings, (finding) => finding.target ?? 'Unknown target');
    const byScan = new Map<string, string>();
    for (const finding of findings) {
      const id = findingScanId(finding);
      if (id && !byScan.has(id)) byScan.set(id, labels.get(finding.id) ?? 'Unknown target');
    }
    return [...byScan].map(([id, label]) => ({ id, label })).sort((a, b) => a.label.localeCompare(b.label));
  }, [findings]);

  const groups = useMemo(() => {
    const query = search.trim().toLowerCase();
    const visible = findings.filter((finding) => {
      if (severityFilter !== 'all' && findingSeverity(finding) !== severityFilter) return false;
      if (targetFilter !== 'all' && findingScanId(finding) !== targetFilter) return false;
      if (!query) return true;
      return [finding.title, finding.target, finding.tool].some((value) => value?.toLowerCase().includes(query));
    });
    return consolidateFindings(visible);
  }, [findings, severityFilter, targetFilter, search]);

  const shown = groups.slice(0, limit);
  const listRef = useFlipList<HTMLDivElement>(`${groups.length}|${shown.slice(0, 24).map((group) => group.key).join('|')}`);
  const filtered = severityFilter !== 'all' || targetFilter !== 'all' || search.trim() !== '';

  return (
    <section id="bulk-findings" aria-label="Consolidated findings" style={{ '--d': 4 } as React.CSSProperties} className="bs-rv scroll-mt-20">
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2.5">
        <h2 className="m-0 flex items-center gap-2.5 text-xl font-bold tracking-tight text-[var(--text-primary)]">
          Consolidated findings
          <span className="inline-grid h-[21px] min-w-[22px] place-items-center rounded-full bg-[var(--accent-subtle)] px-2 text-xs font-bold tabular-nums text-[var(--accent-primary)]">
            {groups.length}
          </span>
        </h2>
        <span className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[var(--text-muted)]" role="status">
          <i className={`size-1.5 rounded-full bg-[var(--accent-primary)] ${isLive ? 'animate-pulse' : 'opacity-40'}`} aria-hidden />
          {isLive ? 'Streaming' : 'Up to date'}
        </span>
        <label className="relative ml-auto min-w-[200px] flex-1 sm:max-w-[340px] sm:flex-none">
          <Search size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setLimit(PAGE_ROWS);
            }}
            placeholder="Search findings, CVEs…"
            aria-label="Search findings"
            className="h-11 w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] pl-10 pr-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </label>
        {targets.length > 1 && (
          <select
            value={targetFilter}
            onChange={(event) => {
              setTargetFilter(event.target.value);
              setLimit(PAGE_ROWS);
            }}
            aria-label="Filter by target"
            className="h-11 max-w-full cursor-pointer rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none max-sm:flex-1"
          >
            <option value="all">All targets ({targets.length})</option>
            {targets.map((target) => (
              <option key={target.id} value={target.id}>{target.label}</option>
            ))}
          </select>
        )}
        <BulkSeverityFilter
          counts={severityCounts}
          severityFilter={severityFilter}
          partialNote={severityPartialNote}
          onSeverityFilter={(severity) => {
            onSeverityFilter(severity);
            setLimit(PAGE_ROWS);
          }}
        />
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          title="Refresh findings"
          className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] px-3.5 text-[13px] font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-elevated)] disabled:opacity-50"
        >
          <RefreshCw size={15} className={loading ? 'animate-spin text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'} aria-hidden />
          <span className="max-sm:sr-only">Refresh</span>
        </button>
      </div>

      <div ref={listRef} className="relative grid gap-2.5" onPointerMove={onSpotlightMove}>
        {shown.map((group) => (
          <GroupRow
            key={group.key}
            group={group}
            totalTargets={totalTargets}
            fresh={group.findings.some((finding) => fresh.has(finding.id))}
            onSelect={(finding) => onSelectFinding(finding, group.findings)}
          />
        ))}
      </div>

      {groups.length === 0 && (
        <div className="grid justify-items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-5 py-9 text-center shadow-2xs">
          {!findingsReady || (isLive && findings.length === 0) ? (
            <>
              {[1, 0.6, 0.3].map((opacity) => (
                <div key={opacity} className="grid w-full grid-cols-[auto_1fr] items-center gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3.5" style={{ opacity }} aria-hidden>
                  <i className="bs-skel block size-[38px] rounded-[11px]" />
                  <div className="grid gap-2">
                    <i className="bs-skel block h-[11px] w-1/2 rounded-md" />
                    <i className="bs-skel block h-[9px] w-3/4 rounded-md" />
                  </div>
                </div>
              ))}
              <p className="m-0 mt-1 inline-flex items-center gap-2 text-[13px] text-[var(--text-muted)]">
                <Radar size={17} className="animate-spin text-[var(--accent-primary)] [animation-duration:3s]" aria-hidden />
                Waiting for the first finding…
              </p>
            </>
          ) : filtered ? (
            <>
              <b className="text-[var(--text-primary)]">No findings match</b>
              <span className="text-sm text-[var(--text-muted)]">Try another search or clear the filters.</span>
            </>
          ) : (
            <>
              <CheckCircle2 size={22} className="text-[var(--status-success)]" aria-hidden />
              <b className="text-[var(--text-primary)]">No findings detected</b>
              <span className="text-sm text-[var(--text-muted)]">None of the targets reported a finding.</span>
            </>
          )}
        </div>
      )}

      {groups.length > limit && (
        <button
          type="button"
          onClick={() => setLimit((current) => current + PAGE_ROWS)}
          className="mt-3 inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-card)] text-[13px] font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)]"
        >
          Show more · {pluralise(groups.length - limit, 'finding')} remaining
        </button>
      )}
      {findings.length < findingsTotal && (
        <button
          type="button"
          onClick={onLoadMore}
          disabled={loading}
          className="mt-3 inline-flex h-9 w-full cursor-pointer items-center justify-center rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-card)] text-[13px] font-semibold text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] disabled:opacity-50"
        >
          Load more from the server · {findings.length} of {findingsTotal} loaded
        </button>
      )}
    </section>
  );
}
