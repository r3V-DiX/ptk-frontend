'use client';

import React from 'react';
import Link from 'next/link';
import {
  Sparkle,
  Plus,
  Pulse,
  ShieldWarning,
  WarningCircle,
  Stack as Layers,
  Crosshair,
  Lightning,
} from '@phosphor-icons/react';
import type { CopilotAction } from './copilot-types';
import type { DetectedEntities } from './CopilotEntityParser';

export function AutoNavigationCards({
  entities,
  onClose,
  onAction,
}: {
  entities: DetectedEntities;
  onClose: () => void;
  onAction?: (prompt: string) => void;
}) {
  const {
    scanIds,
    bulkScanIds = [],
    findingQuery,
    target,
    unmonitoredTarget,
    monitoredTargets,
    priorityFinding,
  } = entities;

  const hasAny =
    scanIds.length > 0 ||
    bulkScanIds.length > 0 ||
    Boolean(findingQuery) ||
    Boolean(target) ||
    Boolean(unmonitoredTarget) ||
    monitoredTargets.length > 0 ||
    Boolean(priorityFinding);

  if (!hasAny) return null;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        padding: '12px 14px',
        borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--bg-elevated)',
        border: '1px solid var(--accent-border)',
        animation: 'ptk-slide-up 0.2s ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Sparkle size={13} weight="fill" color="var(--accent-primary)" />
          <span
            style={{
              fontSize: 10,
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              color: 'var(--accent-primary)',
            }}
          >
            Interactive Quick Actions
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {/* Unmonitored Target: 1-Click Add & Scan */}
        {unmonitoredTarget && (
          <>
            <Link
              href={`/dashboard/targets?add=${encodeURIComponent(unmonitoredTarget)}`}
              onClick={onClose}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--accent-primary)',
                color: '#ffffff',
                fontSize: 11,
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              <Plus size={12} weight="bold" />
              <span>Add {unmonitoredTarget} to Targets</span>
            </Link>

            <Link
              href={`/dashboard/scans/new?target=${encodeURIComponent(unmonitoredTarget)}`}
              onClick={onClose}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 12px',
                borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                color: 'var(--text-primary)',
                fontSize: 11,
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              <Pulse size={12} color="var(--status-info)" />
              <span>Scan Preflight Wizard</span>
            </Link>
          </>
        )}

        {/* Priority Finding Action Card */}
        {priorityFinding && (
          <Link
            href={`/dashboard/findings?q=${encodeURIComponent(priorityFinding.target || '')}`}
            onClick={onClose}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--sev-high-bg)',
              color: 'var(--sev-high-text)',
              border: '1px solid var(--sev-high-border)',
              fontSize: 11,
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            <ShieldWarning size={13} weight="fill" />
            <span>
              Remediate {priorityFinding.label} ({priorityFinding.target}) &rarr;
            </span>
          </Link>
        )}

        {/* Finding Query Link */}
        {findingQuery && !priorityFinding && (
          <Link
            href={`/dashboard/findings?q=${encodeURIComponent(findingQuery)}`}
            onClick={onClose}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--accent-primary)',
              color: '#ffffff',
              fontSize: 11,
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            <WarningCircle size={13} weight="fill" />
            <span>Open Finding in Console &rarr;</span>
          </Link>
        )}

        {/* Bulk Scan IDs */}
        {bulkScanIds.map((bid) => (
          <Link
            key={bid}
            href={`/dashboard/bulk-scans/${bid}`}
            onClick={onClose}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--accent-primary)',
              color: '#ffffff',
              fontSize: 11,
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            <Layers size={13} weight="fill" />
            <span>View Bulk Scan {bid.slice(0, 16)}… &rarr;</span>
          </Link>
        ))}

        {/* Scan IDs */}
        {scanIds.map((sid) => (
          <Link
            key={sid}
            href={`/dashboard/scans/${sid}`}
            onClick={onClose}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-default)',
              color: 'var(--text-primary)',
              fontSize: 11,
              fontWeight: 600,
              textDecoration: 'none',
            }}
          >
            <Pulse size={13} color="var(--status-info)" />
            <span>View Scan {sid.slice(0, 16)}…</span>
          </Link>
        ))}

        {/* Target link */}
        {target && (
          <Link
            href={`/dashboard/targets`}
            onClick={onClose}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 10px',
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-default)',
              color: 'var(--text-secondary)',
              fontSize: 11,
              fontWeight: 500,
              textDecoration: 'none',
            }}
          >
            <Crosshair size={12} />
            <span>Target: {target}</span>
          </Link>
        )}
      </div>

      {/* Monitored targets quick scan chips */}
      {monitoredTargets.length > 0 && onAction && (
        <div style={{ marginTop: 4, paddingTop: 8, borderTop: '1px solid var(--border-subtle)' }}>
          <p
            style={{
              margin: '0 0 6px',
              fontSize: 10,
              fontWeight: 600,
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
          >
            Quick Scan Monitored Targets:
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {monitoredTargets.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onAction(`Run a vulnerability scan on ${t}`)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '3px 8px',
                  borderRadius: 'var(--radius-pill)',
                  border: '1px solid var(--border-default)',
                  backgroundColor: 'var(--bg-card)',
                  color: 'var(--text-secondary)',
                  fontSize: 10,
                  fontFamily: 'var(--font-mono)',
                  cursor: 'pointer',
                  transition: 'all var(--transition-fast)',
                }}
              >
                <Lightning size={10} color="var(--accent-primary)" />
                <span>Scan {t}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function ActionExecutionCard({ action, onClose }: { action: CopilotAction; onClose: () => void }) {
  const isScan = action.action === 'scan_started' || Boolean(action.scan_id && !action.scan_id.startsWith('bulk_'));
  const isBulkScan = action.action === 'bulk_scan_started' || (action.scan_id && action.scan_id.startsWith('bulk_'));
  const isTargetAdded = action.action === 'target_added' || action.action === 'targets_added' || (action as any).type === 'target_added';
  if (!isScan && !isBulkScan && !isTargetAdded && !action.url) return null;

  const totalCount = (action as any).total_targets || (action as any).total || (action.targets ? action.targets.length : 1);

  return (
    <div
      style={{
        background: 'var(--bg-elevated)',
        border: '1px solid var(--border-default)',
        borderRadius: 'var(--radius-md)',
        padding: '10px 12px',
        display: 'flex',
        flexDirection: 'column',
        gap: 8,
        animation: 'ptk-slide-up 0.2s ease',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: 'var(--status-success)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: 'var(--status-success)',
              animation: 'ptk-pulse 1.5s infinite',
            }}
          />
          {isBulkScan
            ? `Bulk Scan Running (${totalCount} targets)`
            : isTargetAdded
            ? `${totalCount > 1 ? `${totalCount} Targets` : 'Target'} Registered in Inventory`
            : 'Scan Enqueued & Running'}
        </span>
        {action.target && (
          <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
            {action.target}
          </span>
        )}
      </div>
      {action.url && (
        <Link
          href={action.url}
          onClick={onClose}
          style={{
            background: 'var(--accent-primary)',
            color: '#ffffff',
            padding: '6px 12px',
            borderRadius: 'var(--radius-sm)',
            fontSize: 11,
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            textDecoration: 'none',
            transition: 'opacity 0.15s ease',
          }}
        >
          {isBulkScan ? (
            <>
              <Layers size={12} weight="bold" />
              <span>View Live Bulk Scan Dashboard &rarr;</span>
            </>
          ) : isTargetAdded ? (
            <>
              <Crosshair size={12} weight="bold" />
              <span>View Asset Inventory &rarr;</span>
            </>
          ) : (
            <>
              <Lightning size={12} weight="fill" />
              <span>View Live Scan Pipeline &rarr;</span>
            </>
          )}
        </Link>
      )}
    </div>
  );
}
