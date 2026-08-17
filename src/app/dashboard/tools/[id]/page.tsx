'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Play,
  SlidersHorizontal,
  Circle,
  ArrowSquareOut,
  WarningCircle,
  CheckCircle,
  Wrench,
  ArrowClockwise,
} from '@phosphor-icons/react';
import { ptkClient } from '@/lib/api/client';
import {
  getTool,
  TOOLS,
  getToolDefaults,
  type ToolDefinition,
  type SelectField,
  type ToggleField,
  type NumberField,
} from '@/lib/config/tools';

interface RecentScan {
  id: string;
  target: string;
  status: string;
  findings_count: number;
  created_at: string;
  completed_at?: string;
}

const STATUS_COLORS: Record<string, { color: string; bg: string }> = {
  completed: { color: 'var(--status-success)', bg: 'var(--status-success-bg)' },
  running:   { color: 'var(--status-running)', bg: 'var(--status-running-bg)' },
  queued:    { color: 'var(--text-muted)',      bg: 'var(--bg-elevated)' },
  failed:    { color: 'var(--danger)',          bg: 'var(--status-error-bg)' },
  cancelled: { color: 'var(--text-muted)',      bg: 'var(--bg-elevated)' },
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_COLORS[status] ?? STATUS_COLORS.queued;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500,
      padding: '3px 8px', borderRadius: 'var(--radius-pill)',
      color: cfg.color, backgroundColor: cfg.bg,
    }}>
      <Circle size={6} fill={cfg.color} color={cfg.color} />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

function formatDate(d?: string) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function OptionReference({ tool }: { tool: ToolDefinition }) {
  if (tool.fields.length === 0) {
    return (
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '16px 20px', borderRadius: 'var(--radius-sm)',
        backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)',
      }}>
        <CheckCircle size={16} color="var(--accent-primary)" />
        <div>
          <p style={{
            fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 500,
            color: 'var(--text-primary)', margin: '0 0 2px 0',
          }}>
            No configuration needed
          </p>
          <p style={{
            fontFamily: 'var(--font-sans)', fontSize: 12,
            color: 'var(--text-muted)', margin: 0,
          }}>
            {tool.label} runs with optimised built-in defaults.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {tool.fields.map((field, idx) => {
        const isLast = idx === tool.fields.length - 1;
        const baseRow: React.CSSProperties = {
          padding: '12px 20px',
          borderBottom: isLast ? 'none' : '1px solid var(--border-subtle)',
        };

        if (field.type === 'select') {
          const f = field as SelectField;
          return (
            <div key={f.key} style={baseRow}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600,
                  color: 'var(--text-primary)',
                }}>
                  {f.key}
                </span>
                <span style={{
                  fontFamily: 'var(--font-sans)', fontSize: 10, fontWeight: 500,
                  padding: '1px 6px', borderRadius: 'var(--radius-xs)',
                  backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
                  color: 'var(--text-muted)',
                }}>
                  select
                </span>
                <span style={{ flex: 1 }} />
                <span style={{
                  fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)',
                }}>
                  default: <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)' }}>{f.default}</span>
                </span>
              </div>
              <p style={{
                fontFamily: 'var(--font-sans)', fontSize: 12,
                color: 'var(--text-muted)', margin: '0 0 8px 0',
              }}>
                {f.label}
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {f.choices.map(choice => (
                  <span key={choice.value} style={{
                    fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500,
                    padding: '3px 8px', borderRadius: 'var(--radius-sm)',
                    backgroundColor: choice.value === f.default ? 'var(--accent-subtle)' : 'var(--bg-elevated)',
                    border: `1px solid ${choice.value === f.default ? 'var(--accent-border)' : 'var(--border-default)'}`,
                    color: choice.value === f.default ? 'var(--accent-primary)' : 'var(--text-secondary)',
                  }}>
                    {choice.label}
                    {choice.time && <span style={{ color: 'var(--text-muted)', marginLeft: 4 }}>{choice.time}</span>}
                  </span>
                ))}
              </div>
            </div>
          );
        }

        if (field.type === 'toggle') {
          const f = field as ToggleField;
          return (
            <div key={f.key} style={{ ...baseRow, display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                  <span style={{
                    fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600,
                    color: 'var(--text-primary)',
                  }}>
                    {f.key}
                  </span>
                  <span style={{
                    fontFamily: 'var(--font-sans)', fontSize: 10, fontWeight: 500,
                    padding: '1px 6px', borderRadius: 'var(--radius-xs)',
                    backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
                    color: 'var(--text-muted)',
                  }}>
                    toggle
                  </span>
                </div>
                <p style={{
                  fontFamily: 'var(--font-sans)', fontSize: 12,
                  color: 'var(--text-muted)', margin: 0,
                }}>
                  {f.desc}
                </p>
              </div>
              <span style={{
                fontFamily: 'var(--font-mono)', fontSize: 12,
                color: 'var(--accent-primary)',
              }}>
                {f.default ? 'on' : 'off'}
              </span>
            </div>
          );
        }

        if (field.type === 'number') {
          const f = field as NumberField;
          return (
            <div key={f.key} style={baseRow}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 2 }}>
                <span style={{
                  fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600,
                  color: 'var(--text-primary)',
                }}>
                  {f.key}
                </span>
                <span style={{
                  fontFamily: 'var(--font-sans)', fontSize: 10, fontWeight: 500,
                  padding: '1px 6px', borderRadius: 'var(--radius-xs)',
                  backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
                  color: 'var(--text-muted)',
                }}>
                  number
                </span>
                <span style={{ flex: 1 }} />
                <span style={{
                  fontFamily: 'var(--font-sans)', fontSize: 11, color: 'var(--text-muted)',
                }}>
                  range: {f.min}–{f.max} &middot; default: <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--accent-primary)' }}>{f.default}</span>
                </span>
              </div>
              <p style={{
                fontFamily: 'var(--font-sans)', fontSize: 12,
                color: 'var(--text-muted)', margin: 0,
              }}>
                {f.desc}
              </p>
            </div>
          );
        }

        return null;
      })}
    </div>
  );
}

function LaunchForm({ tool, onLaunched }: { tool: ToolDefinition; onLaunched: (scanId: string) => void }) {
  const [target, setTarget] = useState('');
  const [options, setOptions] = useState<Record<string, string | boolean | number>>(getToolDefaults(tool.id));
  const [launching, setLaunching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setOptions(getToolDefaults(tool.id));
    setTarget('');
    setError(null);
    setSuccess(null);
  }, [tool.id]);

  const setOption = (key: string, value: string | boolean | number) => {
    setOptions(prev => ({ ...prev, [key]: value }));
  };

  const handleLaunch = async () => {
    const t = target.trim();
    if (!t) { setError('Target is required'); return; }
    setError(null);
    setSuccess(null);
    setLaunching(true);
    try {
      const res = await ptkClient.post('/api/v2/scans', {
        target: t,
        tools: [tool.id],
        options: { [tool.id]: options },
      });
      const data = res.data?.data ?? res.data;
      const scanId = data?.id ?? data?.scan_id ?? res.data?.scan_id ?? res.data?.id;
      const id = typeof scanId === 'string' ? scanId : String(scanId);
      setSuccess(id);
      onLaunched(id);
    } catch (err: any) {
      const msg = err?.error?.detail || err?.message || 'Failed to launch scan';
      setError(msg);
    } finally {
      setLaunching(false);
    }
  };

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', gap: 16,
      padding: 20, borderRadius: 'var(--radius-md)',
      backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
    }}>
      <div>
        <p style={{
          fontFamily: 'var(--font-sans)', fontSize: 14, fontWeight: 600,
          color: 'var(--text-primary)', margin: '0 0 4px 0',
        }}>
          Run a Scan
        </p>
        <p style={{
          fontFamily: 'var(--font-sans)', fontSize: 12,
          color: 'var(--text-muted)', margin: 0,
        }}>
          Use {tool.label} on a target
        </p>
      </div>

      {/* Target input */}
      <div>
        <label style={{
          fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
          color: 'var(--text-secondary)', display: 'block', marginBottom: 6,
        }}>
          Target
        </label>
        <input
          type="text"
          value={target}
          onChange={e => { setTarget(e.target.value); setError(null); setSuccess(null); }}
          onKeyDown={e => { if (e.key === 'Enter' && !launching) handleLaunch(); }}
          placeholder="example.com"
          style={{
            width: '100%', height: 44, padding: '0 14px', boxSizing: 'border-box',
            fontFamily: 'var(--font-mono)', fontSize: 13,
            color: 'var(--text-primary)', backgroundColor: 'var(--bg-input)',
            border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
            outline: 'none', transition: 'border-color var(--transition-fast)',
          }}
          onFocus={e => (e.currentTarget.style.borderColor = 'var(--accent-primary)')}
          onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-default)')}
        />
      </div>

      {/* Options */}
      {tool.fields.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {tool.fields.map(field => {
            if (field.type === 'select') {
              const f = field as SelectField;
              const current = options[f.key] as string ?? f.default;
              return (
                <div key={f.key}>
                  <label style={{
                    fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
                    color: 'var(--text-secondary)', display: 'block', marginBottom: 6,
                  }}>
                    {f.label}
                  </label>
                  <select
                    value={current}
                    onChange={e => setOption(f.key, e.target.value)}
                    style={{
                      width: '100%', height: 38, padding: '0 12px', boxSizing: 'border-box',
                      fontFamily: 'var(--font-sans)', fontSize: 13,
                      color: 'var(--text-primary)', backgroundColor: 'var(--bg-input)',
                      border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
                      outline: 'none', cursor: 'pointer',
                    }}
                  >
                    {f.choices.map(c => (
                      <option key={c.value} value={c.value}>{c.label} — {c.time}</option>
                    ))}
                  </select>
                </div>
              );
            }

            if (field.type === 'toggle') {
              const f = field as ToggleField;
              const current = options[f.key] as boolean ?? f.default;
              return (
                <div key={f.key} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12,
                  padding: '10px 12px', borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)',
                }}>
                  <div>
                    <p style={{
                      fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
                      color: 'var(--text-primary)', margin: '0 0 2px 0',
                    }}>
                      {f.label}
                    </p>
                    <p style={{
                      fontFamily: 'var(--font-sans)', fontSize: 11,
                      color: 'var(--text-muted)', margin: 0,
                    }}>
                      {f.desc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOption(f.key, !current)}
                    style={{
                      position: 'relative', width: 36, height: 20, borderRadius: 10, flexShrink: 0,
                      backgroundColor: current ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                      border: `1px solid ${current ? 'var(--accent-primary)' : 'var(--border-strong)'}`,
                      cursor: 'pointer', transition: 'all var(--transition-fast)',
                    }}
                  >
                    <span style={{
                      position: 'absolute', top: 2,
                      left: current ? 17 : 2,
                      width: 14, height: 14, borderRadius: '50%',
                      backgroundColor: current ? 'var(--text-inverse)' : 'var(--text-muted)',
                      transition: 'left var(--transition-fast)',
                    }} />
                  </button>
                </div>
              );
            }

            if (field.type === 'number') {
              const f = field as NumberField;
              const current = options[f.key] as number ?? f.default;
              return (
                <div key={f.key}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                    <label style={{
                      fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
                      color: 'var(--text-secondary)',
                    }}>
                      {f.label}
                    </label>
                    <span style={{
                      fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 600,
                      color: 'var(--accent-primary)',
                    }}>
                      {current}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={f.min} max={f.max}
                    value={current}
                    onChange={e => setOption(f.key, Number(e.target.value))}
                    style={{ width: '100%', accentColor: 'var(--accent-primary)' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>{f.min}</span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-muted)' }}>{f.max}</span>
                  </div>
                </div>
              );
            }

            return null;
          })}
        </div>
      )}

      {/* Error */}
      {error && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '10px 12px', borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--danger-border)', backgroundColor: 'var(--status-error-bg)',
        }}>
          <WarningCircle size={13} color="var(--danger)" />
          <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--danger)' }}>
            {error}
          </span>
        </div>
      )}

      {/* Success */}
      {success && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '10px 12px', borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--success-border)', backgroundColor: 'var(--status-success-bg)',
        }}>
          <CheckCircle size={13} color="var(--status-success)" />
          <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--status-success)', flex: 1 }}>
            Scan launched!
          </span>
          <Link
            href={`/dashboard/scans/${success}`}
            style={{
              fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
              color: 'var(--accent-primary)', textDecoration: 'none',
            }}
          >
            View scan
          </Link>
        </div>
      )}

      {/* Launch button */}
      <button
        type="button"
        onClick={handleLaunch}
        disabled={launching || !target.trim()}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
          width: '100%', height: 40, borderRadius: 'var(--radius-sm)',
          border: 'none',
          backgroundColor: (!target.trim() || launching) ? 'var(--bg-elevated)' : 'var(--accent-primary)',
          color: (!target.trim() || launching) ? 'var(--text-disabled)' : 'var(--text-inverse)',
          cursor: (!target.trim() || launching) ? 'not-allowed' : 'pointer',
          fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600,
          transition: 'all var(--transition-fast)',
          opacity: (!target.trim() || launching) ? 0.6 : 1,
        }}
      >
        {launching ? (
          <>
            <ArrowClockwise size={14} className="animate-spin" />
            Launching...
          </>
        ) : (
          <>
            <Play size={13} weight="fill" />
            Run Scan
          </>
        )}
      </button>
    </div>
  );
}

export default function ToolDetailPage() {
  const params = useParams();
  const router = useRouter();
  const toolId = params.id as string;
  const tool = getTool(toolId);

  const [recentScans, setRecentScans] = useState<RecentScan[]>([]);
  const [scansLoading, setScansLoading] = useState(true);
  const [totalScans, setTotalScans] = useState(0);

  const fetchRecentScans = useCallback(async () => {
    try {
      const res = await ptkClient.get('/api/v2/scans', { params: { limit: 10, offset: 0 } });
      const raw = res.data?.data ?? res.data;
      const all: any[] = Array.isArray(raw) ? raw : raw?.items ?? raw?.scans ?? [];
      const filtered = all.filter((s: any) => (s.tools ?? s.tools_used ?? []).includes(toolId));
      setRecentScans(filtered);
      setTotalScans(filtered.length);
    } catch {
      setRecentScans([]);
    } finally {
      setScansLoading(false);
    }
  }, [toolId]);

  useEffect(() => { fetchRecentScans(); }, [fetchRecentScans]);

  const handleLaunched = (scanId: string) => {
    router.push(`/dashboard/scans/${scanId}`);
  };

  if (!tool) {
    return (
      <div style={{
        display: 'flex', flexDirection: 'column', gap: 20,
        padding: 'clamp(16px, 3vw, 24px)', minHeight: '100%',
      }}>
        <Link
          href="/dashboard/tools"
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            fontFamily: 'var(--font-sans)', fontSize: 13,
            color: 'var(--text-muted)', textDecoration: 'none',
            transition: 'color var(--transition-fast)',
          }}
          onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
          onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
        >
          <ArrowLeft size={14} />
          Back to Tools
        </Link>
        <div style={{
          padding: 20, borderRadius: 'var(--radius-md)',
          backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
        }}>
          <p style={{
            fontFamily: 'var(--font-sans)', fontSize: 14, fontWeight: 500,
            color: 'var(--danger)', margin: '0 0 12px 0',
          }}>
            Tool <span style={{ fontFamily: 'var(--font-mono)' }}>{toolId}</span> not found
          </p>
          <p style={{
            fontFamily: 'var(--font-sans)', fontSize: 12,
            color: 'var(--text-muted)', margin: '0 0 12px 0',
          }}>
            Available tools:
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {TOOLS.map(t => (
              <Link
                key={t.id}
                href={`/dashboard/tools/${t.id}`}
                style={{
                  fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
                  padding: '4px 10px', borderRadius: 'var(--radius-sm)',
                  backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
                  color: 'var(--text-secondary)', textDecoration: 'none',
                }}
              >
                {t.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', gap: 20,
      padding: 'clamp(16px, 3vw, 24px)', minHeight: '100%',
    }}>
      {/* Back link */}
      <Link
        href="/dashboard/tools"
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          fontFamily: 'var(--font-sans)', fontSize: 13,
          color: 'var(--text-muted)', textDecoration: 'none',
          transition: 'color var(--transition-fast)',
        }}
        onMouseEnter={e => (e.currentTarget.style.color = 'var(--text-primary)')}
        onMouseLeave={e => (e.currentTarget.style.color = 'var(--text-muted)')}
      >
        <ArrowLeft size={14} />
        Back to Tools
      </Link>

      {/* Header card */}
      <div style={{
        display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 20,
        padding: '20px 24px', borderRadius: 'var(--radius-md)',
        backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
      }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
            <h1 style={{
              fontFamily: 'var(--font-sans)', fontSize: 22, fontWeight: 700,
              color: 'var(--text-primary)', margin: 0,
            }}>
              {tool.label}
            </h1>
            {tool.configurable && (
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500,
                padding: '3px 8px', borderRadius: 'var(--radius-sm)',
                color: 'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)',
              }}>
                <SlidersHorizontal size={10} />
                Configurable
              </span>
            )}
          </div>
          <p style={{
            fontFamily: 'var(--font-sans)', fontSize: 13, lineHeight: 1.6,
            color: 'var(--text-muted)', margin: '0 0 4px 0',
          }}>
            {tool.desc}
          </p>
          <span style={{
            fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--text-muted)',
          }}>
            {tool.id}
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            fontFamily: 'var(--font-sans)', fontSize: 14, fontWeight: 600,
            padding: '6px 14px', borderRadius: 'var(--radius-pill)',
            color: 'var(--status-success)', backgroundColor: 'var(--status-success-bg)',
          }}>
            <Circle size={8} fill="var(--status-success)" color="var(--status-success)" />
            Active
          </span>
          {!scansLoading && totalScans > 0 && (
            <span style={{
              fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)',
            }}>
              {totalScans} runs
            </span>
          )}
        </div>
      </div>

      {/* Two-column layout */}
      <div style={{
        display: 'grid', gap: 20,
        gridTemplateColumns: '1fr minmax(280px, 340px)',
      }}>
        {/* Left column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, minWidth: 0 }}>
          {/* Configuration Options */}
          <div style={{
            borderRadius: 'var(--radius-md)', overflow: 'hidden',
            backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
          }}>
            <div style={{
              padding: '14px 20px',
              backgroundColor: 'var(--bg-elevated)',
              borderBottom: '1px solid var(--border-default)',
            }}>
              <p style={{
                fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600,
                color: 'var(--text-primary)', margin: 0,
              }}>
                Configuration Options
              </p>
            </div>
            <OptionReference tool={tool} />
          </div>

          {/* Recent Scans */}
          <div style={{
            borderRadius: 'var(--radius-md)', overflow: 'hidden',
            backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
          }}>
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '14px 20px',
              backgroundColor: 'var(--bg-elevated)',
              borderBottom: '1px solid var(--border-default)',
            }}>
              <p style={{
                fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 600,
                color: 'var(--text-primary)', margin: 0,
              }}>
                Recent Scans
              </p>
              {totalScans > 0 && (
                <span style={{
                  fontFamily: 'var(--font-sans)', fontSize: 11,
                  color: 'var(--text-muted)',
                }}>
                  {totalScans} found
                </span>
              )}
            </div>

            {scansLoading ? (
              <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="skeleton" style={{ height: 16, borderRadius: 'var(--radius-sm)' }} />
                ))}
              </div>
            ) : recentScans.length === 0 ? (
              <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                justifyContent: 'center', padding: '40px 20px', gap: 8,
              }}>
                <Wrench size={18} color="var(--text-muted)" />
                <p style={{
                  fontFamily: 'var(--font-sans)', fontSize: 13,
                  color: 'var(--text-muted)', margin: 0,
                }}>
                  No scans with {tool.label} yet
                </p>
              </div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                {/* Table header */}
                <div style={{
                  display: 'grid', gridTemplateColumns: '1.5fr 1fr 0.8fr 1fr auto',
                  padding: '8px 20px', gap: 12,
                  backgroundColor: 'var(--bg-elevated)',
                  borderBottom: '1px solid var(--border-default)',
                }}>
                  {['Target', 'Status', 'Findings', 'Date', ''].map(h => (
                    <span key={h} style={{
                      fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 500,
                      textTransform: 'uppercase', letterSpacing: '0.04em',
                      color: 'var(--text-muted)',
                    }}>
                      {h}
                    </span>
                  ))}
                </div>
                {/* Table rows */}
                {recentScans.map((scan, idx) => (
                  <div
                    key={scan.id}
                    onClick={() => router.push(`/dashboard/scans/${scan.id}`)}
                    style={{
                      display: 'grid', gridTemplateColumns: '1.5fr 1fr 0.8fr 1fr auto',
                      padding: '10px 20px', gap: 12, alignItems: 'center',
                      borderBottom: idx < recentScans.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                      cursor: 'pointer', transition: 'background-color var(--transition-fast)',
                    }}
                    onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                    onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}
                  >
                    <span style={{
                      fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 500,
                      color: 'var(--text-primary)',
                      overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                      {scan.target}
                    </span>
                    <StatusBadge status={scan.status} />
                    <span style={{
                      fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 600,
                      color: scan.findings_count === 0
                        ? 'var(--text-muted)'
                        : scan.findings_count >= 10
                          ? 'var(--danger)'
                          : scan.findings_count >= 5
                            ? 'var(--status-warning)'
                            : 'var(--text-primary)',
                    }}>
                      {scan.findings_count}
                    </span>
                    <span style={{
                      fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--text-muted)',
                    }}>
                      {formatDate(scan.created_at)}
                    </span>
                    <ArrowSquareOut size={12} color="var(--text-muted)" />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column — sticky launch */}
        <div style={{ position: 'sticky', top: 20, alignSelf: 'start' }}>
          <LaunchForm tool={tool} onLaunched={handleLaunched} />
        </div>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}
