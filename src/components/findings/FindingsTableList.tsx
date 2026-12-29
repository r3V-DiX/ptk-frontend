'use client';

import React from 'react';
import {
  CaretLeft as ChevronLeft,
  CaretRight as ChevRight,
  Shield,
  WarningCircle as AlertCircle,
} from '@phosphor-icons/react';
import type { Finding } from '@/lib/types/index';
import { SEV_ORDER, type SevKey } from './findings-shared';
import FindingsGroupHeader from './FindingsGroupHeader';
import FindingsTableRow from './FindingsTableRow';

export const LIST_COLS = '24px 1fr 120px 70px 90px 72px 58px';
const LIST_HEADERS: { label: string; cls?: string }[] = [
  { label: '' },
  { label: 'TITLE' },
  { label: 'TARGET', cls: 'ftbl-col-target' },
  { label: 'TOOL', cls: 'ftbl-col-tool' },
  { label: 'SEVERITY' },
  { label: 'STATUS', cls: 'ftbl-col-status' },
  { label: 'CVSS', cls: 'ftbl-col-cvss' },
];

export default function FindingsTableList({
  findings,
  loading,
  findingsError,
  hasActiveFilters,
  selectedFinding,
  selectedIds,
  focusedIndex,
  showInvestigation,
  page,
  totalPages,
  onSelectAll,
  onToggleSelectFinding,
  onRowClick,
  onRetry,
  onClearAll,
  onPrevPage,
  onNextPage,
}: {
  findings: Finding[];
  loading: boolean;
  findingsError: any;
  hasActiveFilters: boolean;
  selectedFinding: Finding | null;
  selectedIds: Set<string>;
  focusedIndex: number;
  showInvestigation: boolean;
  page: number;
  totalPages: number;
  onSelectAll: () => void;
  onToggleSelectFinding: (id: string) => void;
  onRowClick: (globalIdx: number, finding: Finding) => void;
  onRetry: () => void;
  onClearAll: () => void;
  onPrevPage: () => void;
  onNextPage: () => void;
}) {
  return (
    <div
      className={
        showInvestigation
          ? 'findings-list-pane findings-list-pane--split'
          : 'findings-list-pane'
      }
      style={{
        flex: showInvestigation ? '0 0 440px' : '1 1 auto',
        minWidth: 0,
        overflowY: 'auto',
        background: 'var(--bg-base)',
        borderRight: showInvestigation ? '1px solid var(--border-default)' : 'none',
        transition: 'flex 0.18s ease',
      }}
    >
      {/* Column header */}
      <div
        className="findings-tbl-hdr"
        style={{
          display: 'grid',
          gridTemplateColumns: LIST_COLS,
          padding: '0 20px',
          height: 34,
          alignItems: 'center',
          background: 'var(--bg-elevated)',
          borderBottom: '1px solid var(--border-default)',
          position: 'sticky',
          top: 0,
          zIndex: 10,
          gap: 10,
        }}
      >
        <div
          onClick={onSelectAll}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 20,
            height: 20,
            cursor: 'pointer',
          }}
          title={
            selectedIds.size === findings.length
              ? 'Deselect all'
              : 'Select all on this page'
          }
        >
          <input
            type="checkbox"
            checked={findings.length > 0 && selectedIds.size === findings.length}
            onChange={onSelectAll}
            style={{
              cursor: 'pointer',
              accentColor: 'var(--accent-primary)',
              width: 14,
              height: 14,
            }}
          />
        </div>
        {LIST_HEADERS.slice(1).map((col, i) => (
          <span
            key={i}
            className={col.cls}
            style={{
              fontSize: 10,
              fontWeight: 600,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              textAlign: i === LIST_HEADERS.length - 2 ? 'right' : 'left',
            }}
          >
            {col.label}
          </span>
        ))}
      </div>

      {/* Loading skeletons */}
      {loading && findings.length === 0 && (
        <div aria-busy="true" aria-label="Loading findings">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              aria-hidden="true"
              className="findings-tbl-row"
              style={{
                display: 'grid',
                gridTemplateColumns: LIST_COLS,
                padding: '0 20px',
                height: 44,
                alignItems: 'center',
                borderBottom: '1px solid var(--border-subtle)',
                gap: 10,
              }}
            >
              <div className="ptk-skeleton" style={{ width: 7, height: 7, borderRadius: '50%' }} />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div className="ptk-skeleton" style={{ height: 11, width: '55%', borderRadius: 3 }} />
                <div className="ptk-skeleton" style={{ height: 9, width: '25%', borderRadius: 3 }} />
              </div>
              <div className="ptk-skeleton ftbl-col-target" style={{ height: 10, width: 100, borderRadius: 3 }} />
              <div className="ptk-skeleton ftbl-col-tool" style={{ height: 10, width: 55, borderRadius: 3 }} />
              <div className="ptk-skeleton" style={{ height: 10, width: 55, borderRadius: 3 }} />
              <div className="ptk-skeleton ftbl-col-status" style={{ height: 10, width: 48, borderRadius: 3 }} />
              <div className="ptk-skeleton ftbl-col-cvss" style={{ height: 10, width: 35, borderRadius: 3 }} />
            </div>
          ))}
        </div>
      )}

      {/* Error state */}
      {!loading && findingsError && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '64px 24px',
            gap: 10,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--sev-critical-border)',
              backgroundColor: 'var(--sev-critical-bg)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <AlertCircle size={22} color="var(--sev-critical)" />
          </div>
          <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
            Findings couldn&apos;t be loaded
          </p>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>
            Check your connection or try again.
          </p>
          <button
            type="button"
            onClick={onRetry}
            style={{
              marginTop: 4,
              padding: '7px 16px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              background: 'transparent',
              color: 'var(--accent-primary)',
              fontSize: 12,
              cursor: 'pointer',
              fontFamily: 'var(--font-sans)',
            }}
          >
            Retry
          </button>
        </div>
      )}

      {/* Empty states */}
      {!loading && !findingsError && findings.length === 0 && (
        !hasActiveFilters ? (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '64px 24px',
              gap: 10,
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-default)',
                backgroundColor: 'var(--bg-elevated)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Shield size={22} color="var(--text-muted)" />
            </div>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
              No findings yet
            </p>
            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>
              Run a scan on a target to start discovering security issues.
            </p>
            <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
              <a
                href="/dashboard/targets"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 16px',
                  fontSize: 12,
                  fontWeight: 500,
                  color: 'var(--text-secondary)',
                  backgroundColor: 'transparent',
                  border: '1px solid var(--border-default)',
                  borderRadius: 'var(--radius-sm)',
                  textDecoration: 'none',
                }}
              >
                Manage targets
              </a>
              <a
                href="/dashboard/scans/new"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '7px 16px',
                  fontSize: 12,
                  fontWeight: 600,
                  color: 'var(--text-inverse)',
                  backgroundColor: 'var(--accent-primary)',
                  border: '1px solid var(--accent-primary)',
                  borderRadius: 'var(--radius-sm)',
                  textDecoration: 'none',
                }}
              >
                Run a scan
              </a>
            </div>
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '48px 24px',
              gap: 8,
            }}
          >
            <Shield size={22} color="var(--text-muted)" />
            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
              No findings match your filters
            </p>
            <button
              type="button"
              onClick={onClearAll}
              style={{
                marginTop: 4,
                padding: '6px 16px',
                borderRadius: 'var(--radius-sm)',
                border: '1px solid var(--border-default)',
                background: 'transparent',
                color: 'var(--accent-primary)',
                fontSize: 12,
                cursor: 'pointer',
              }}
            >
              Clear all filters
            </button>
          </div>
        )
      )}

      {/* Severity-grouped rows */}
      {SEV_ORDER.map((sev) => ({
        sev,
        items: findings.filter((f) => ((f.effective_severity || f.severity || 'info').toLowerCase() === sev)),
      }))
        .filter((g) => g.items.length > 0)
        .map(({ sev, items }) => (
          <div key={sev}>
            <FindingsGroupHeader
              severity={sev as SevKey}
              count={items.length}
              totalCount={findings.length}
            />
            {items.map((f) => {
              const globalIdx = findings.findIndex((item) => item.id === f.id);
              const isFocused = globalIdx === focusedIndex;
              const isChecked = selectedIds.has(f.id);

              return (
                <FindingsTableRow
                  key={f.id}
                  finding={f}
                  isSelected={selectedFinding?.id === f.id}
                  isFocused={isFocused}
                  isChecked={isChecked}
                  onToggleCheck={() => onToggleSelectFinding(f.id)}
                  cols={LIST_COLS}
                  onClick={() => onRowClick(globalIdx, f)}
                />
              );
            })}
          </div>
        ))}

      {/* Pagination */}
      {totalPages > 1 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            padding: '14px 16px',
            borderTop: '1px solid var(--border-subtle)',
          }}
        >
          <button
            type="button"
            disabled={page === 0}
            onClick={onPrevPage}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              height: 28,
              padding: '0 10px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              background: 'transparent',
              color: page === 0 ? 'var(--text-muted)' : 'var(--text-secondary)',
              fontSize: 12,
              cursor: page === 0 ? 'not-allowed' : 'pointer',
              opacity: page === 0 ? 0.5 : 1,
              fontFamily: 'var(--font-sans)',
            }}
          >
            <ChevronLeft size={12} /> Prev
          </button>
          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Page {page + 1} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages - 1}
            onClick={onNextPage}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              height: 28,
              padding: '0 10px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-default)',
              background: 'transparent',
              color: page >= totalPages - 1 ? 'var(--text-muted)' : 'var(--text-secondary)',
              fontSize: 12,
              cursor: page >= totalPages - 1 ? 'not-allowed' : 'pointer',
              opacity: page >= totalPages - 1 ? 0.5 : 1,
              fontFamily: 'var(--font-sans)',
            }}
          >
            Next <ChevRight size={12} />
          </button>
        </div>
      )}
    </div>
  );
}
