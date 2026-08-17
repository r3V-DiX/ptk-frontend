// src/components/new-scan/components/TargetStep.tsx
'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Globe,
  CheckCircle,
  Clock,
  MagnifyingGlass,
  ArrowRight,
  ShieldCheck,
  WarningCircle,
  ShieldWarning,
  Info,
  SlidersHorizontal,
  X,
} from '@phosphor-icons/react';
import { ScanMode } from './ModeSwitcher';
import BulkTargetsInput from './BulkTargetsInput';
import { targetsAPI } from '@/features/targets/services/targets.service';
import { relativeTime } from '@/lib/utils/time';

interface SavedTarget {
  id: string;
  host: string;
  name?: string;
  is_group?: boolean;
  last_scanned_at?: string | null;
  score?: number | null;
  tags?: string[];
}

interface TargetStepProps {
  mode: ScanMode;
  target: string;
  setTarget: (v: string) => void;
  targets: string;
  setTargets: (v: string) => void;
  error: string | null;
  clearError: () => void;
  onTargetSelect?: (host: string, id: string) => void;
  targetPlaceholder?: string;
  targetHint?: string;
}

function cleanTargetInput(raw: string): string {
  let cleaned = raw.trim();
  if (cleaned.startsWith('https://')) cleaned = cleaned.replace('https://', '');
  else if (cleaned.startsWith('http://')) cleaned = cleaned.replace('http://', '');
  if (cleaned.includes('/') && !cleaned.includes('/') && !/^\d{1,3}(\.\d{1,3}){3}\/\d{1,2}$/.test(cleaned)) {
    cleaned = cleaned.split('/')[0];
  }
  return cleaned;
}

interface TargetPreflight {
  type: 'CIDR' | 'IPv4' | 'IPv6' | 'DOMAIN' | 'WILDCARD' | 'LOCALHOST' | 'INTERNAL';
  isInternal: boolean;
  isCloudMeta: boolean;
  isValid: boolean;
  message?: string;
}

function analyzeTarget(value: string): TargetPreflight | null {
  const v = value.trim();
  if (!v) return null;

  if (v === '169.254.169.254' || v.includes('metadata.google.internal')) {
    return {
      type: 'INTERNAL',
      isInternal: true,
      isCloudMeta: true,
      isValid: false,
      message: 'Cloud Metadata endpoint detected. Direct scanning restricted for safety.',
    };
  }

  if (v === 'localhost' || v === '127.0.0.1' || v === '::1') {
    return {
      type: 'LOCALHOST',
      isInternal: true,
      isCloudMeta: false,
      isValid: true,
      message: 'Localhost / Loopback interface target.',
    };
  }

  if (v.includes('/')) {
    return {
      type: 'CIDR',
      isInternal: /^10\.|^192\.168\.|^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(v),
      isCloudMeta: false,
      isValid: true,
      message: 'Network CIDR range — Subnet host discovery will execute first.',
    };
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(v)) {
    const isPrivate = /^10\.|^192\.168\.|^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(v);
    return {
      type: isPrivate ? 'INTERNAL' : 'IPv4',
      isInternal: isPrivate,
      isCloudMeta: false,
      isValid: true,
      message: isPrivate ? 'RFC1918 Private IPv4 address.' : 'Public IPv4 address.',
    };
  }

  if (v.startsWith('*.')) {
    return {
      type: 'WILDCARD',
      isInternal: false,
      isCloudMeta: false,
      isValid: true,
      message: 'Wildcard scope — Deep subdomain enumeration will be prioritized.',
    };
  }

  return {
    type: 'DOMAIN',
    isInternal: false,
    isCloudMeta: false,
    isValid: true,
    message: 'Fully Qualified Domain Name (FQDN).',
  };
}

type FilterTag = 'all' | 'critical' | 'recent' | 'unscanned' | 'domains' | 'ips';

export default function TargetStep({
  mode,
  target,
  setTarget,
  targets,
  setTargets,
  error,
  clearError,
  onTargetSelect,
  targetPlaceholder,
  targetHint,
}: TargetStepProps) {
  const isBulk = mode === 'bulk';
  const [savedTargets, setSavedTargets] = useState<SavedTarget[]>([]);
  const [loadingTargets, setLoadingTargets] = useState(false);
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<FilterTag>('all');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, [mode]);

  useEffect(() => {
    if (isBulk) return;
    setLoadingTargets(true);
    targetsAPI
      .list({ limit: 100 })
      .then((res) => {
        const list = res.items as unknown as SavedTarget[];
        setSavedTargets(list.filter((t) => !t.is_group));
      })
      .catch(() => setSavedTargets([]))
      .finally(() => setLoadingTargets(false));
  }, [isBulk]);

  const preflight = useMemo(() => analyzeTarget(target), [target]);

  const filteredTargets = useMemo(() => {
    let list = savedTargets;

    // Apply tag filter
    if (activeFilter === 'critical') {
      list = list.filter((t) => t.score != null && t.score < 60);
    } else if (activeFilter === 'recent') {
      list = list.filter((t) => !!t.last_scanned_at);
    } else if (activeFilter === 'unscanned') {
      list = list.filter((t) => !t.last_scanned_at);
    } else if (activeFilter === 'domains') {
      list = list.filter((t) => !/^\d{1,3}(\.\d{1,3}){3}$/.test(t.host));
    } else if (activeFilter === 'ips') {
      list = list.filter((t) => /^\d{1,3}(\.\d{1,3}){3}$/.test(t.host));
    }

    // Apply search query
    if (target.trim()) {
      const q = target.toLowerCase().trim();
      list = list.filter(
        (t) =>
          t.host.toLowerCase().includes(q) ||
          (t.name && t.name.toLowerCase().includes(q))
      );
    }

    return list;
  }, [savedTargets, activeFilter, target]);

  const handleSelect = (t: SavedTarget) => {
    setTarget(t.host);
    setSelectedTargetId(t.id);
    clearError();
    if (onTargetSelect) onTargetSelect(t.host, t.id);
  };

  const handleInputChange = (val: string) => {
    const cleaned = cleanTargetInput(val);
    setTarget(cleaned);
    setSelectedTargetId(null);
    clearError();
  };

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '24px 20px',
        overflowY: 'auto',
        backgroundColor: 'var(--bg-base)',
      }}
    >
      <div style={{ width: '100%', maxWidth: 780 }}>
        {/* Header */}
        <div style={{ marginBottom: 18 }}>
          <h2
            style={{
              fontSize: 18,
              fontWeight: 700,
              color: 'var(--text-primary)',
              margin: '0 0 4px 0',
              fontFamily: 'var(--font-sans)',
              letterSpacing: '-0.01em',
            }}
          >
            {isBulk ? 'Define Scope Manifest' : 'Target Specification & Asset Intel'}
          </h2>
          <p
            style={{
              fontSize: 12,
              color: 'var(--text-muted)',
              margin: 0,
              fontFamily: 'var(--font-sans)',
            }}
          >
            {isBulk
              ? 'Paste hosts or upload a target manifest (.txt) — one target per line with automated deduplication.'
              : targetHint ?? 'Select a registered asset below or enter any domain, IP address, or CIDR range.'}
          </p>
        </div>

        {/* Target Input Container */}
        {isBulk ? (
          <BulkTargetsInput
            value={targets}
            onChange={setTargets}
            error={error}
            onClear={clearError}
          />
        ) : (
          <div>
            {/* Main Target Input Bar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                background: 'var(--bg-card)',
                border: `1px solid ${error ? 'var(--sev-high-border)' : 'var(--border-default)'}`,
                borderRadius: 'var(--radius-md)',
                padding: '4px 12px',
                boxShadow: error ? '0 0 0 3px var(--sev-high-bg)' : 'none',
                transition: 'all var(--transition-fast)',
                marginBottom: 10,
              }}
              onFocusCapture={(e) => {
                if (!error) {
                  e.currentTarget.style.borderColor = 'var(--accent-primary)';
                  e.currentTarget.style.boxShadow = '0 0 0 3px var(--accent-subtle)';
                }
              }}
              onBlurCapture={(e) => {
                if (!error) {
                  e.currentTarget.style.borderColor = 'var(--border-default)';
                  e.currentTarget.style.boxShadow = 'none';
                }
              }}
            >
              <MagnifyingGlass
                size={16}
                weight="bold"
                style={{ color: 'var(--text-muted)', marginRight: 10, flexShrink: 0 }}
              />
              <input
                ref={inputRef}
                type="text"
                value={target}
                onChange={(e) => handleInputChange(e.target.value)}
                placeholder={targetPlaceholder ?? 'e.g. app.example.com, 192.168.1.1, or 10.0.0.0/24'}
                style={{
                  flex: 1,
                  padding: '10px 0',
                  fontSize: 14,
                  fontFamily: 'var(--font-mono)',
                  color: 'var(--text-primary)',
                  background: 'transparent',
                  border: 'none',
                  outline: 'none',
                  minWidth: 0,
                }}
              />
              {target.trim() && (
                <button
                  type="button"
                  onClick={() => handleInputChange('')}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--text-muted)',
                    cursor: 'pointer',
                    padding: 4,
                    display: 'flex',
                    alignItems: 'center',
                    marginRight: 6,
                  }}
                >
                  <X size={13} />
                </button>
              )}
              {preflight && (
                <span
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: 'var(--radius-sm)',
                    background: preflight.isCloudMeta
                      ? 'var(--sev-high-bg)'
                      : preflight.isInternal
                        ? 'var(--sev-medium-bg)'
                        : 'var(--accent-subtle)',
                    color: preflight.isCloudMeta
                      ? 'var(--sev-high-text)'
                      : preflight.isInternal
                        ? 'var(--sev-medium-text)'
                        : 'var(--accent-primary)',
                    border: `1px solid ${
                      preflight.isCloudMeta
                        ? 'var(--sev-high-border)'
                        : preflight.isInternal
                          ? 'var(--sev-medium-border)'
                          : 'var(--accent-border)'
                    }`,
                    fontFamily: 'var(--font-mono)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    marginLeft: 4,
                    flexShrink: 0,
                  }}
                >
                  {preflight.type}
                </span>
              )}
            </div>

            {/* Target Preflight Intelligence Banner */}
            {preflight && preflight.message && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 11,
                  fontFamily: 'var(--font-sans)',
                  color: preflight.isCloudMeta
                    ? 'var(--sev-high-text)'
                    : preflight.isInternal
                      ? 'var(--sev-medium-text)'
                      : 'var(--text-secondary)',
                  background: preflight.isCloudMeta
                    ? 'var(--sev-high-bg)'
                    : preflight.isInternal
                      ? 'var(--sev-medium-bg)'
                      : 'var(--bg-elevated)',
                  border: `1px solid ${
                    preflight.isCloudMeta
                      ? 'var(--sev-high-border)'
                      : preflight.isInternal
                        ? 'var(--sev-medium-border)'
                        : 'var(--border-default)'
                  }`,
                  padding: '6px 12px',
                  borderRadius: 'var(--radius-sm)',
                  marginBottom: 14,
                }}
              >
                {preflight.isCloudMeta ? (
                  <ShieldWarning size={13} weight="fill" />
                ) : (
                  <Info size={13} weight="bold" />
                )}
                <span>{preflight.message}</span>
              </div>
            )}

            {error && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  color: 'var(--sev-high-text)',
                  fontSize: 12,
                  marginBottom: 14,
                }}
              >
                <WarningCircle size={14} weight="fill" />
                <span>{error}</span>
              </div>
            )}

            {/* Saved Targets Panel — Always visible & beautifully presented */}
            <div
              style={{
                background: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
              }}
            >
              {/* Panel Header + Quick Filter Chips */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '10px 16px',
                  background: 'var(--bg-elevated)',
                  borderBottom: '1px solid var(--border-subtle)',
                  flexWrap: 'wrap',
                  gap: 8,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Globe size={14} weight="bold" style={{ color: 'var(--accent-primary)' }} />
                  <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>
                    Registered Workspace Assets
                  </span>
                  <span
                    style={{
                      fontSize: 11,
                      fontWeight: 600,
                      padding: '1px 6px',
                      borderRadius: 99,
                      background: 'var(--bg-card)',
                      border: '1px solid var(--border-default)',
                      color: 'var(--text-muted)',
                    }}
                  >
                    {filteredTargets.length}
                  </span>
                </div>

                {/* Filter Pills */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  {(
                    [
                      { id: 'all', label: 'All' },
                      { id: 'critical', label: 'Score <60' },
                      { id: 'recent', label: 'Scanned' },
                      { id: 'unscanned', label: 'Unscanned' },
                    ] as { id: FilterTag; label: string }[]
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setActiveFilter(f.id)}
                      style={{
                        padding: '2px 8px',
                        fontSize: 10,
                        fontWeight: 600,
                        borderRadius: 'var(--radius-pill)',
                        border: `1px solid ${activeFilter === f.id ? 'var(--accent-border)' : 'var(--border-default)'}`,
                        background: activeFilter === f.id ? 'var(--accent-subtle)' : 'var(--bg-card)',
                        color: activeFilter === f.id ? 'var(--accent-primary)' : 'var(--text-muted)',
                        cursor: 'pointer',
                      }}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Target List */}
              <div style={{ maxHeight: 300, overflowY: 'auto' }}>
                {loadingTargets ? (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '32px 16px',
                      gap: 8,
                      color: 'var(--text-muted)',
                      fontSize: 12,
                    }}
                  >
                    <span
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: '50%',
                        border: '2px solid var(--border-default)',
                        borderTopColor: 'var(--accent-primary)',
                        animation: 'ns-spin 0.7s linear infinite',
                      }}
                    />
                    Loading workspace assets…
                  </div>
                ) : filteredTargets.length === 0 ? (
                  <div style={{ padding: '24px 16px', textAlign: 'center' }}>
                    {target.trim() ? (
                      <div>
                        <p style={{ margin: '0 0 6px', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                          Scan as standalone asset
                        </p>
                        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                          &ldquo;<strong style={{ fontFamily: 'var(--font-mono)' }}>{target}</strong>&rdquo; will be executed as a new on-demand scan target.
                        </p>
                      </div>
                    ) : (
                      <div>
                        <p style={{ margin: '0 0 4px', fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
                          No assets matching filter
                        </p>
                        <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)' }}>
                          Try switching filter tabs or enter a target above.
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  filteredTargets.map((t, idx) => {
                    const isSelected = target.trim() === t.host || selectedTargetId === t.id;
                    return (
                      <div
                        key={t.id}
                        onClick={() => handleSelect(t)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '10px 16px',
                          cursor: 'pointer',
                          borderTop: idx === 0 ? 'none' : '1px solid var(--border-subtle)',
                          background: isSelected ? 'var(--accent-subtle)' : 'transparent',
                          transition: 'background var(--transition-fast)',
                        }}
                        onMouseEnter={(e) => {
                          if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'var(--bg-elevated)';
                        }}
                        onMouseLeave={(e) => {
                          if (!isSelected) (e.currentTarget as HTMLElement).style.background = 'transparent';
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                          <div
                            style={{
                              width: 26,
                              height: 26,
                              borderRadius: 'var(--radius-sm)',
                              background: isSelected ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                              border: `1px solid ${isSelected ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                              color: isSelected ? 'var(--text-inverse)' : 'var(--text-secondary)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                            }}
                          >
                            {isSelected ? (
                              <CheckCircle size={14} weight="fill" />
                            ) : (
                              <Globe size={13} weight="regular" />
                            )}
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                              <span
                                style={{
                                  fontSize: 13,
                                  fontWeight: 600,
                                  color: 'var(--text-primary)',
                                  fontFamily: 'var(--font-mono)',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {t.host}
                              </span>
                              {t.name && (
                                <span
                                  style={{
                                    fontSize: 11,
                                    color: 'var(--text-muted)',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  ({t.name})
                                </span>
                              )}
                            </div>
                            <span
                              style={{
                                fontSize: 11,
                                color: 'var(--text-muted)',
                                display: 'flex',
                                alignItems: 'center',
                                gap: 4,
                              }}
                            >
                              <Clock size={11} />
                              Last scan: {relativeTime(t.last_scanned_at)}
                            </span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
                          {t.score != null ? (
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: 'var(--radius-sm)',
                                background:
                                  t.score >= 80
                                    ? 'var(--status-success-bg)'
                                    : t.score >= 60
                                      ? 'var(--sev-medium-bg)'
                                      : 'var(--sev-high-bg)',
                                color:
                                  t.score >= 80
                                    ? 'var(--status-success)'
                                    : t.score >= 60
                                      ? 'var(--sev-medium-text)'
                                      : 'var(--sev-high-text)',
                                border: `1px solid ${
                                  t.score >= 80
                                    ? 'var(--status-success-border)'
                                    : t.score >= 60
                                      ? 'var(--sev-medium-border)'
                                      : 'var(--sev-high-border)'
                                }`,
                              }}
                            >
                              Score {t.score}
                            </span>
                          ) : (
                            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>Unscanned</span>
                          )}
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 600,
                              color: isSelected ? 'var(--accent-primary)' : 'var(--text-muted)',
                            }}
                          >
                            {isSelected ? 'Selected' : 'Select'}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
