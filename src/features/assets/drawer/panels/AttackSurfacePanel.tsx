// src/features/assets/drawer/panels/AttackSurfacePanel.tsx
// Attack Surface panel displaying live ASM summary and deep links

'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { targetsAPI, type AsmSummary } from '@/features/targets/services/targets.service';
import { Globe, Layers, ShieldAlert, ArrowRight, Cloud, RefreshCw } from 'lucide-react';

export function AttackSurfacePanel({ assetId }: { assetId: string }) {
  const [summary, setSummary] = useState<AsmSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const fetchSummary = async () => {
      try {
        const data = await targetsAPI.getAsmSummary(assetId);
        if (mounted) setSummary(data);
      } catch {
        // Target may not have ASM initialized yet
      } finally {
        if (mounted) setLoading(false);
      }
    };
    fetchSummary();
    return () => {
      mounted = false;
    };
  }, [assetId]);

  if (loading) {
    return (
      <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 12 }}>
        <RefreshCw size={14} className="animate-spin inline mr-2" />
        Loading attack surface summary…
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Overview Card */}
      <div
        style={{
          padding: '16px',
          backgroundColor: 'var(--bg-elevated)',
          border: '1px solid var(--border-default)',
          borderRadius: 'var(--radius-md)',
        }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                display: 'grid',
                placeItems: 'center',
                width: 24,
                height: 24,
                borderRadius: 6,
                backgroundColor: 'var(--accent-subtle)',
                color: 'var(--accent-primary)',
              }}>
              <Layers size={13} />
            </span>
            <h3 style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
              Attack Surface Management
            </h3>
          </div>
        </div>

        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 14px', lineHeight: 1.5 }}>
          Continuous discovery mapping subdomains, cloud storage buckets, and dangling DNS takeover risks for{' '}
          <code style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>{summary?.root_domain || assetId}</code>.
        </p>

        {/* Metrics Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginBottom: 14 }}>
          <div
            style={{
              padding: '10px 12px',
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
            }}>
            <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Mapped Assets
            </span>
            <div style={{ fontSize: 18, fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)', marginTop: 2 }}>
              {summary?.total_assets ?? 0}
            </div>
          </div>

          <div
            style={{
              padding: '10px 12px',
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
            }}>
            <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Staged Inbox
            </span>
            <div style={{ fontSize: 18, fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)', marginTop: 2 }}>
              {summary?.staged_for_review ?? 0}
            </div>
          </div>

          <div
            style={{
              padding: '10px 12px',
              backgroundColor: 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 'var(--radius-sm)',
            }}>
            <span style={{ fontSize: 10, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase' }}>
              Cloud Exposures
            </span>
            <div style={{ fontSize: 18, fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-primary)', marginTop: 2 }}>
              {summary?.cloud_buckets ?? 0}
            </div>
          </div>

          <div
            style={{
              padding: '10px 12px',
              backgroundColor: (summary?.takeover_risks ?? 0) > 0 ? 'var(--sev-critical-bg)' : 'var(--bg-card)',
              border: `1px solid ${(summary?.takeover_risks ?? 0) > 0 ? 'var(--sev-critical-border)' : 'var(--border-subtle)'}`,
              borderRadius: 'var(--radius-sm)',
            }}>
            <span
              style={{
                fontSize: 10,
                fontWeight: 600,
                color: (summary?.takeover_risks ?? 0) > 0 ? 'var(--sev-critical-text)' : 'var(--text-muted)',
                textTransform: 'uppercase',
              }}>
              Takeover Risks
            </span>
            <div
              style={{
                fontSize: 18,
                fontWeight: 700,
                fontFamily: 'var(--font-mono)',
                color: (summary?.takeover_risks ?? 0) > 0 ? 'var(--sev-critical-text)' : 'var(--text-primary)',
                marginTop: 2,
              }}>
              {summary?.takeover_risks ?? 0}
            </div>
          </div>
        </div>

        {/* Takeover Alert */}
        {(summary?.takeover_risks ?? 0) > 0 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '8px 10px',
              marginBottom: 12,
              borderRadius: 8,
              backgroundColor: 'var(--sev-critical-bg)',
              border: '1px solid var(--sev-critical-border)',
              fontSize: 11,
              fontWeight: 600,
              color: 'var(--sev-critical-text)',
            }}>
            <ShieldAlert size={14} />
            <span>{summary?.takeover_risks} dangling CNAME takeover risk(s) detected.</span>
          </div>
        )}

        <Link
          href={`/dashboard/targets/${assetId}?tab=attack-surface`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 12,
            fontWeight: 600,
            color: 'var(--accent-primary)',
            textDecoration: 'none',
          }}>
          Open Full Attack Surface Tab <ArrowRight size={13} />
        </Link>
      </div>
    </div>
  );
}