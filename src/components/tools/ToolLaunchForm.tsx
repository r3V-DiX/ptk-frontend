'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Play, CheckCircle, ArrowClockwise } from '@phosphor-icons/react';
import { ptkClient } from '@/lib/api/client';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { extractApiError, getBillingRecoveryAction } from '@/lib/utils/api-error';
import {
  getToolDefaults,
  type ToolDefinition,
  type SelectField,
  type ToggleField,
  type NumberField,
} from '@/lib/config/tools';

export default function ToolLaunchForm({
  tool,
  onLaunched,
}: {
  tool: ToolDefinition;
  onLaunched: (scanId: string) => void;
}) {
  const [target, setTarget] = useState('');
  const [options, setOptions] = useState<Record<string, string | boolean | number>>(getToolDefaults(tool.id));
  const [launching, setLaunching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorRaw, setErrorRaw] = useState<unknown>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    setOptions(getToolDefaults(tool.id));
    setTarget('');
    setError(null);
    setErrorRaw(null);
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
    } catch (err) {
      setErrorRaw(err);
      setError(extractApiError(err, 'Failed to launch scan'));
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
      {error && (() => {
        const billing = errorRaw ? getBillingRecoveryAction(errorRaw) : null;
        const billingBtn = billing ? (
          <Link
            href={billing.href}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '4px 12px', borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)',
              fontSize: 11, fontWeight: 700, fontFamily: 'var(--font-sans)',
              textDecoration: 'none', whiteSpace: 'nowrap', flexShrink: 0,
            }}
          >
            {billing.label}
          </Link>
        ) : undefined;
        return <ErrorRetryBanner error={error} compact showRequestId={false} actions={billingBtn} />;
      })()}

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
