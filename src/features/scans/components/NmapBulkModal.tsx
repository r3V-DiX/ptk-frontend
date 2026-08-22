'use client';
// src/features/scans/components/NmapBulkModal.tsx
// Modal shown after subfinder completes — lets user scan discovered subdomains with Nmap

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { X } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { ptkClient } from '@/lib/api/client';
import { bulkScansAPI } from '@/features/bulk-scans/services/bulk-scans.service';


const NMAP_PROFILES = [
  {
    value: 'quick',
    label: 'Quick Scan',
    desc: 'Top 100 ports, fast results',
    time: '~1-2 min/host',
    color: 'var(--accent-primary)',
  },
  {
    value: 'standard',
    label: 'Standard Scan',
    desc: 'Top 1000 ports, service detection',
    time: '~3-5 min/host',
    color: 'var(--sev-info-text)',
  },
  {
    value: 'deep',
    label: 'Deep Scan',
    desc: 'All ports, scripts, OS detection',
    time: '~10-15 min/host',
    color: 'var(--sev-medium-text)',
  },
] as const;

type NmapProfile = typeof NMAP_PROFILES[number]['value'];

interface Props {
  subdomains: string[];
  parentTarget: string;
  onClose: () => void;
  onLaunched?: (bulkScanId: string) => void;
}

function extractErrorMessage(err: unknown): string {
  const e = err as { error?: { detail?: unknown }; message?: string };
  const detail = e?.error?.detail;
  if (Array.isArray(detail)) {
    return (detail as Array<{ msg?: string }>).map(d => d?.msg ?? JSON.stringify(d)).join(', ');
  }
  if (typeof detail === 'string') return detail;
  return e?.message ?? (err instanceof Error ? err.message : 'Failed to launch bulk scan');
}

export default function NmapBulkModal({ subdomains, parentTarget, onClose, onLaunched }: Props) {
  const router = useRouter();
  const { isPlatformAdmin } = useAuth();
  const [profile, setProfile] = useState<NmapProfile>('standard');

  const [targets, setTargets] = useState<string[]>(subdomains);
  const [editMode, setEditMode] = useState(false);
  const [editText, setEditText] = useState(subdomains.join('\n'));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const applyEdits = () => {
    const parsed = editText
      .split('\n')
      .map(l => l.trim())
      .filter(l => l && !l.startsWith('#'));
    setTargets([...new Set(parsed)]);
    setEditMode(false);
  };

  const handleLaunch = async () => {
    if (!targets.length) return;
    setError(null);
    setLoading(true);
    try {
      const res = await bulkScansAPI.create({
        targets,
        tools: ['nmap'],
        options: { nmap: { profile } },
        parent_target: parentTarget,
        group_id: `auto:${parentTarget}`,
      });
      const id = res.bulk_scan_id ?? res.id;
      if (onLaunched && id) onLaunched(id);
      router.push(id ? `/dashboard/scans/bulk/${id}` : '/dashboard/scans');
    } catch (e) {
      setError(extractErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: 'fixed', inset: 0, zIndex: 50,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 16,
        backgroundColor: 'var(--bg-overlay)',
        backdropFilter: 'blur(4px)',
      }}
    >
      <div
        style={{
          width: '100%', maxWidth: 640,
          display: 'flex', flexDirection: 'column',
          overflow: 'hidden',
          borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--bg-card)',
          border: '1px solid var(--border-default)',
          maxHeight: '90vh',
          boxShadow: 'var(--shadow-modal)',
          fontFamily: 'var(--font-sans)',
        }}
      >
        {/* ── Header ── */}
        <div
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '16px 20px',
            borderBottom: '1px solid var(--border-default)',
            backgroundColor: 'var(--bg-card)',
            flexShrink: 0,
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <div style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: 'var(--accent-primary)' }} />
              <span style={{ fontSize: 10, letterSpacing: '0.06em', color: 'var(--text-muted)', textTransform: 'uppercase' }}>
                Subdomain Mapper → Port Scanner pipeline
              </span>
            </div>
            <h2 style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
              Scan Discovered Subdomains
            </h2>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
              {targets.length} target{targets.length !== 1 ? 's' : ''} discovered on{' '}
              <span style={{ color: 'var(--accent-primary)', fontFamily: 'var(--font-mono)' }}>{parentTarget}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              flexShrink: 0, width: 28, height: 28,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--text-muted)',
              border: '1px solid var(--border-default)',
              backgroundColor: 'transparent',
              cursor: 'pointer', transition: 'all 0.12s',
            }}
            onMouseEnter={e => {
              (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)';
              (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)';
            }}
            onMouseLeave={e => {
              (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)';
              (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
            }}
          >
            <X size={14} />
          </button>
        </div>

        {/* ── Body ── */}
        <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* Scan profile selection */}
          <div>
            <p style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', marginBottom: 12 }}>
              Scan Profile
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {NMAP_PROFILES.map(p => {
                const on = profile === p.value;
                return (
                  <div
                    key={p.value}
                    onClick={() => setProfile(p.value)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 12,
                      padding: 12, borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                      border: `1px solid ${on ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                      backgroundColor: on ? 'var(--accent-primary-muted)' : 'var(--bg-elevated)',
                      transition: 'all 0.12s',
                    }}
                    onMouseEnter={e => { if (!on) (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'; }}
                    onMouseLeave={e => { if (!on) (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; }}
                  >
                    <div
                      style={{
                        width: 13, height: 13, borderRadius: '50%', flexShrink: 0,
                        border: `1.5px solid ${on ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      {on && <div style={{ width: 5, height: 5, borderRadius: '50%', backgroundColor: 'var(--accent-primary)' }} />}
                    </div>
                    <div style={{ flex: 1 }}>
                      <span style={{ fontSize: 12, fontWeight: 600, color: on ? 'var(--accent-primary)' : 'var(--text-secondary)' }}>
                        {p.label}
                      </span>
                      <span style={{ fontSize: 11, marginLeft: 8, color: 'var(--text-muted)' }}>{p.desc}</span>
                    </div>
                    <span
                      style={{
                        fontSize: 9, padding: '2px 8px', borderRadius: 'var(--radius-sm)', flexShrink: 0,
                        color: 'var(--text-muted)', backgroundColor: 'var(--bg-primary)',
                        border: '1px solid var(--border-default)',
                      }}
                    >
                      {p.time}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Target list */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
              <p style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: 0 }}>
                Targets
                <span style={{ marginLeft: 8, padding: '1px 6px', borderRadius: 'var(--radius-sm)', fontSize: 9, color: 'var(--accent-primary)', backgroundColor: 'var(--accent-primary-muted)', border: '1px solid var(--accent-primary)' }}>
                  {targets.length}
                </span>
              </p>
              <button
                onClick={() => { setEditText(targets.join('\n')); setEditMode(v => !v); }}
                style={{ fontSize: 11, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', transition: 'color 0.12s' }}
                onMouseEnter={e => ((e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)')}
                onMouseLeave={e => ((e.currentTarget as HTMLElement).style.color = 'var(--text-muted)')}
              >
                {editMode ? 'Cancel edit' : 'Edit list'}
              </button>
            </div>

            {editMode ? (
              <div>
                <textarea
                  value={editText}
                  onChange={e => setEditText(e.target.value)}
                  rows={10}
                  style={{
                    width: '100%', borderRadius: 'var(--radius-sm)', padding: 12,
                    fontSize: 12, outline: 'none', resize: 'none', boxSizing: 'border-box',
                    backgroundColor: 'var(--bg-elevated)',
                    border: '1px solid var(--accent-primary)',
                    color: 'var(--text-primary)',
                    fontFamily: 'var(--font-mono)',
                    lineHeight: 1.8,
                  }}
                  placeholder="One target per line..."
                />
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 8 }}>
                  <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                    {editText.split('\n').filter(l => l.trim() && !l.startsWith('#')).length} valid targets
                  </p>
                  <button
                    onClick={applyEdits}
                    style={{
                      fontSize: 11, padding: '4px 12px', borderRadius: 'var(--radius-sm)',
                      color: 'var(--accent-primary)', backgroundColor: 'var(--accent-primary-muted)',
                      border: '1px solid var(--accent-primary)', cursor: 'pointer',
                    }}
                  >
                    Apply
                  </button>
                </div>
              </div>
            ) : (
              <div
                style={{ borderRadius: 'var(--radius-sm)', overflow: 'hidden', border: '1px solid var(--border-default)', maxHeight: 220, overflowY: 'auto' }}
              >
                {targets.length === 0 ? (
                  <p style={{ padding: 16, fontSize: 12, textAlign: 'center', color: 'var(--text-muted)' }}>No targets</p>
                ) : (
                  targets.map((t, i) => (
                    <div
                      key={i}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '8px 12px',
                        borderBottom: i < targets.length - 1 ? '1px solid var(--border-default)' : 'none',
                        transition: 'background 0.1s',
                      }}
                      onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                      onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>{t}</span>
                      <button
                        onClick={() => setTargets(prev => prev.filter((_, j) => j !== i))}
                        style={{ fontSize: 11, color: 'var(--sev-high-text)', background: 'none', border: 'none', cursor: 'pointer', opacity: 0.5, transition: 'opacity 0.1s' }}
                        onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}
                        onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '0.5')}
                      >
                        Remove
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Estimated time */}
          {targets.length > 0 && (
            <div
              style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: 12, borderRadius: 'var(--radius-sm)',
                backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
              }}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ flexShrink: 0 }}>
                <circle cx="6" cy="6" r="5" stroke="var(--text-muted)" strokeWidth="1.2" />
                <path d="M6 3.5v3l2 1" stroke="var(--text-muted)" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
              <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                Estimated duration:{' '}
                <span style={{ color: 'var(--text-secondary)' }}>
                  {profile === 'quick' && `${targets.length}–${targets.length * 2} min`}
                  {profile === 'standard' && `${targets.length * 3}–${targets.length * 5} min`}
                  {profile === 'deep' && `${targets.length * 10}–${targets.length * 15} min`}
                </span>
                {' '}for {targets.length} target{targets.length !== 1 ? 's' : ''} (parallel)
              </p>
            </div>
          )}

          {/* Error */}
          {error && (
            <div
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10,
                padding: '10px 14px', borderRadius: 'var(--radius-sm)',
                fontSize: 11,
                backgroundColor: 'var(--sev-critical-bg)', border: '1px solid var(--sev-critical-border)', color: 'var(--sev-critical-text)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" style={{ flexShrink: 0 }}>
                  <circle cx="6" cy="6" r="5" stroke="currentColor" strokeWidth="1.2" />
                  <path d="M6 4v2.2M6 7.8h.01" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
                </svg>
                <span style={{ lineHeight: 1.4 }}>{error}</span>
              </div>
              {!isPlatformAdmin && (error.toLowerCase().includes('quota') || error.toLowerCase().includes('limit') || error.toLowerCase().includes('upgrade')) && (
                <Link
                  href="/dashboard/billing"
                  style={{
                    flexShrink: 0, padding: '4px 10px', borderRadius: 'var(--radius-xs)',
                    backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)',
                    fontSize: 11, fontWeight: 700, textDecoration: 'none',
                  }}
                >
                  Upgrade
                </Link>
              )}

            </div>
          )}
        </div>

        {/* ── Footer ── */}
        <div
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '14px 20px', flexShrink: 0,
            borderTop: '1px solid var(--border-default)',
            backgroundColor: 'var(--bg-card)',
          }}
        >
          <button
            onClick={onClose}
            style={{
              fontSize: 12, padding: '8px 16px', borderRadius: 'var(--radius-sm)',
              color: 'var(--text-muted)', border: '1px solid var(--border-default)',
              backgroundColor: 'transparent', cursor: 'pointer', transition: 'all 0.12s',
              fontFamily: 'var(--font-sans)',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}
          >
            Cancel
          </button>

          <button
            onClick={handleLaunch}
            disabled={loading || targets.length === 0}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '8px 20px', fontSize: 12, fontWeight: 700,
              borderRadius: 'var(--radius-sm)',
              color: 'var(--text-inverse)',
              backgroundColor: 'var(--accent-primary)',
              border: '1px solid var(--accent-primary)',
              opacity: loading || targets.length === 0 ? 0.4 : 1,
              cursor: loading || targets.length === 0 ? 'not-allowed' : 'pointer',
              transition: 'all 0.15s',
              fontFamily: 'var(--font-sans)',
            }}
          >
            {loading ? (
              <>
                <span style={{
                  width: 12, height: 12, borderRadius: '50%',
                  border: '1.5px solid currentColor', borderTopColor: 'transparent',
                  animation: 'spin 0.7s linear infinite', display: 'inline-block',
                }} />
                Launching...
              </>
            ) : (
              <>Launch {targets.length} Port Scan{targets.length !== 1 ? 's' : ''}</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
