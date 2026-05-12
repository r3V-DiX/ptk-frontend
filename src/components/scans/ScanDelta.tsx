'use client';
// src/components/scans/ScanDelta.tsx
//
// "What changed" section shown at the top of a completed scan.
// Compares this scan's findings against the previous completed scan
// on the same target using data already available from the API.

import React from 'react';

const mono: React.CSSProperties = { fontFamily: "'JetBrains Mono','Fira Code',monospace" };

interface FindingCounts {
  critical: number;
  high:     number;
  medium:   number;
  low:      number;
  info:     number;
  total:    number;
}

interface ScanDeltaProps {
  currentFindings:  FindingCounts;
  previousFindings: FindingCounts | null;  // null = no previous scan
  currentScanId:    string;
  previousScanId:   string | null;
  target:           string;
}

const SEV_CONFIG = [
  { key: 'critical' as const, label: 'C', color: 'var(--severity-critical)' },
  { key: 'high'     as const, label: 'H', color: 'var(--severity-high)'     },
  { key: 'medium'   as const, label: 'M', color: 'var(--severity-medium)'   },
  { key: 'low'      as const, label: 'L', color: 'var(--severity-low)'      },
];

export function ScanDelta({
  currentFindings,
  previousFindings,
  previousScanId,
  target,
}: ScanDeltaProps) {
  // First scan on this target — no comparison possible
  if (!previousFindings) {
    return (
      <div style={{
        padding: '14px 20px', borderRadius: '2px',
        backgroundColor: 'var(--bg-card)',
        border: '1px solid var(--border-default)',
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <span style={{ fontSize: 11, color: 'var(--text-ghost)', ...mono }}>
          First scan on <span style={{ color: 'var(--text-muted)' }}>{target}</span> — no previous scan to compare.
        </span>
        {currentFindings.total > 0 && (
          <span style={{ fontSize: 11, color: 'var(--text-faint)', ...mono }}>
            Found {currentFindings.total} finding{currentFindings.total !== 1 ? 's' : ''} total.
          </span>
        )}
      </div>
    );
  }

  const totalDiff = currentFindings.total - previousFindings.total;
  const critDiff  = currentFindings.critical - previousFindings.critical;

  // Determine overall direction
  const isWorse   = totalDiff > 0;
  const isBetter  = totalDiff < 0;
  const isUnchanged = totalDiff === 0;

  const headerColor = isWorse
    ? 'var(--danger)'
    : isBetter
    ? 'var(--accent)'
    : 'var(--text-muted)';

  const headerBg = isWorse
    ? 'var(--danger-dim)'
    : isBetter
    ? 'color-mix(in srgb, var(--accent) 6%, var(--bg-card))'
    : 'var(--bg-card)';

  const headerBorder = isWorse
    ? 'var(--danger-border)'
    : isBetter
    ? 'var(--accent-border)'
    : 'var(--border-default)';

  const arrow = isWorse ? '↑' : isBetter ? '↓' : '→';

  const headline = isWorse
    ? `${Math.abs(totalDiff)} more finding${Math.abs(totalDiff) !== 1 ? 's' : ''} than last scan`
    : isBetter
    ? `${Math.abs(totalDiff)} fewer finding${Math.abs(totalDiff) !== 1 ? 's' : ''} than last scan`
    : 'Same number of findings as last scan';

  return (
    <div style={{
      borderRadius: '2px', overflow: 'hidden',
      border: `1px solid ${headerBorder}`,
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '12px 20px', gap: 12,
        backgroundColor: headerBg,
        borderBottom: `1px solid ${headerBorder}`,
        flexWrap: 'wrap',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ fontSize: 16, fontWeight: 800, color: headerColor, ...mono }}>{arrow}</span>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: headerColor, ...mono }}>
              {headline}
            </div>
            {critDiff > 0 && (
              <div style={{ fontSize: 10, color: 'var(--danger)', marginTop: 2, ...mono }}>
                Including {critDiff} new critical finding{critDiff !== 1 ? 's' : ''}
              </div>
            )}
            {critDiff < 0 && (
              <div style={{ fontSize: 10, color: 'var(--accent)', marginTop: 2, ...mono }}>
                {Math.abs(critDiff)} fewer critical finding{Math.abs(critDiff) !== 1 ? 's' : ''}
              </div>
            )}
          </div>
        </div>

        {previousScanId && (
          <a
            href={`/dashboard/scans/${previousScanId}`}
            style={{ fontSize: 10, color: 'var(--text-faint)', textDecoration: 'none', flexShrink: 0, ...mono }}
            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--accent)')}
            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-faint)')}>
            View previous scan →
          </a>
        )}
      </div>

      {/* Severity breakdown comparison */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 0,
        backgroundColor: 'var(--bg-card)',
        padding: '0',
      }}>
        {SEV_CONFIG.map(({ key, label, color }, idx) => {
          const curr = currentFindings[key];
          const prev = previousFindings[key];
          const diff = curr - prev;
          const isLast = idx === SEV_CONFIG.length - 1;

          return (
            <div key={key} style={{
              flex: 1, padding: '12px 16px', textAlign: 'center',
              borderRight: isLast ? 'none' : '1px solid var(--border-subtle)',
            }}>
              <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-ghost)', marginBottom: 6, ...mono }}>
                {label}
              </div>
              <div style={{ fontSize: 18, fontWeight: 800, color, ...mono, lineHeight: 1 }}>
                {curr}
              </div>
              {diff !== 0 && (
                <div style={{
                  fontSize: 9, marginTop: 4, fontWeight: 700, ...mono,
                  color: diff > 0 ? 'var(--danger)' : 'var(--accent)',
                }}>
                  {diff > 0 ? `+${diff}` : diff}
                </div>
              )}
              {diff === 0 && (
                <div style={{ fontSize: 9, marginTop: 4, color: 'var(--text-ghost)', ...mono }}>—</div>
              )}
            </div>
          );
        })}

        {/* Total */}
        <div style={{
          flex: 1, padding: '12px 16px', textAlign: 'center',
          borderLeft: '1px solid var(--border-default)',
          backgroundColor: 'var(--bg-hover)',
        }}>
          <div style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-ghost)', marginBottom: 6, ...mono }}>
            Total
          </div>
          <div style={{ fontSize: 18, fontWeight: 800, color: 'var(--text-primary)', ...mono, lineHeight: 1 }}>
            {currentFindings.total}
          </div>
          {totalDiff !== 0 && (
            <div style={{
              fontSize: 9, marginTop: 4, fontWeight: 700, ...mono,
              color: totalDiff > 0 ? 'var(--danger)' : 'var(--accent)',
            }}>
              {totalDiff > 0 ? `+${totalDiff}` : totalDiff}
            </div>
          )}
          {totalDiff === 0 && (
            <div style={{ fontSize: 9, marginTop: 4, color: 'var(--text-ghost)', ...mono }}>—</div>
          )}
        </div>
      </div>
    </div>
  );
}