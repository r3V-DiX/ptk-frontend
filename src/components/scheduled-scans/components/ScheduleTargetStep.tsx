'use client';

import React, { useRef, useEffect, useMemo } from 'react';
import { AlertCircle, Globe, Layers } from 'lucide-react';

interface Props {
  targetMode: 'single' | 'bulk';
  setTargetMode: (m: 'single' | 'bulk') => void;
  label: string;
  setLabel: (v: string) => void;
  target: string;
  setTarget: (v: string) => void;
  bulkTargets: string;
  setBulkTargets: (v: string) => void;
  error: string | null;
  setError: (v: string | null) => void;
}

export default function ScheduleTargetStep({
  targetMode,
  setTargetMode,
  label,
  setLabel,
  target,
  setTarget,
  bulkTargets,
  setBulkTargets,
  error,
  setError,
}: Props) {
  const singleInputRef = useRef<HTMLInputElement>(null);
  const bulkTextareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (targetMode === 'single') {
      singleInputRef.current?.focus();
    } else {
      bulkTextareaRef.current?.focus();
    }
  }, [targetMode]);

  // Compute parsed target count and duplicates in real-time
  const parsedBulkInfo = useMemo(() => {
    if (!bulkTargets.trim()) return { count: 0, items: [], duplicates: 0 };
    const raw = bulkTargets
      .split(/[\n,]+/)
      .map(s => s.trim())
      .filter(Boolean);
    const unique = Array.from(new Set(raw.map(item => {
      let t = item;
      if (t.includes('://')) t = t.split('://')[1];
      return t.split('/')[0].trim();
    }).filter(Boolean)));
    return {
      count: unique.length,
      items: unique,
      duplicates: raw.length - unique.length,
    };
  }, [bulkTargets]);

  return (
    <div style={{
      flex: 1, display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      padding: '0 48px',
    }}>
      <div style={{ width: '100%', maxWidth: 540 }}>
        <h2 style={{
          fontFamily: 'var(--font-sans)', fontSize: 20, fontWeight: 600,
          color: 'var(--text-primary)', marginBottom: 6,
        }}>
          Which target(s) to schedule?
        </h2>
        <p style={{
          fontFamily: 'var(--font-sans)', fontSize: 13, color: 'var(--text-muted)',
          lineHeight: 1.6, marginBottom: 20,
        }}>
          Schedule automated recurring scans for a single host or bulk targets (100+ subdomains &amp; domains).
        </p>

        {/* Mode Selector */}
        <div style={{
          display: 'flex', gap: 8, marginBottom: 20,
          padding: 4, backgroundColor: 'var(--bg-elevated)',
          borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)',
        }}>
          <button
            type="button"
            onClick={() => { setTargetMode('single'); setError(null); }}
            style={{
              flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              padding: '8px 12px', borderRadius: 'var(--radius-sm)', border: 'none',
              cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 500,
              backgroundColor: targetMode === 'single' ? 'var(--bg-card)' : 'transparent',
              color: targetMode === 'single' ? 'var(--text-primary)' : 'var(--text-muted)',
              boxShadow: targetMode === 'single' ? 'var(--shadow-xs)' : 'none',
              transition: 'all var(--transition-fast)',
            }}
          >
            <Globe size={15} color={targetMode === 'single' ? 'var(--accent-primary)' : 'currentColor'} />
            <span>Single Target</span>
          </button>

          <button
            type="button"
            onClick={() => { setTargetMode('bulk'); setError(null); }}
            style={{
              flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
              padding: '8px 12px', borderRadius: 'var(--radius-sm)', border: 'none',
              cursor: 'pointer', fontFamily: 'var(--font-sans)', fontSize: 13, fontWeight: 500,
              backgroundColor: targetMode === 'bulk' ? 'var(--bg-card)' : 'transparent',
              color: targetMode === 'bulk' ? 'var(--text-primary)' : 'var(--text-muted)',
              boxShadow: targetMode === 'bulk' ? 'var(--shadow-xs)' : 'none',
              transition: 'all var(--transition-fast)',
            }}
          >
            <Layers size={15} color={targetMode === 'bulk' ? 'var(--accent-primary)' : 'currentColor'} />
            <span>Bulk Targets (100+)</span>
          </button>
        </div>

        {/* Target Input based on Mode */}
        {targetMode === 'single' ? (
          <div style={{ marginBottom: 20 }}>
            <label style={{
              fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
              color: 'var(--text-secondary)', display: 'block', marginBottom: 6,
            }}>
              Target Domain or IP
            </label>
            <input
              ref={singleInputRef}
              type="text"
              value={target}
              onChange={e => { setTarget(e.target.value); setError(null); }}
              placeholder="e.g. api.example.com or 192.168.1.1"
              style={{
                width: '100%', padding: '10px 14px', boxSizing: 'border-box',
                fontFamily: 'var(--font-mono)', fontSize: 14,
                color: 'var(--text-primary)',
                backgroundColor: 'var(--bg-input)',
                border: `1px solid ${error ? 'var(--danger)' : 'var(--border-default)'}`,
                borderRadius: 'var(--radius-sm)', outline: 'none',
                transition: 'border-color var(--transition-fast)',
              }}
              onFocus={e => { if (!error) e.currentTarget.style.borderColor = 'var(--border-focus)'; }}
              onBlur={e => { if (!error) e.currentTarget.style.borderColor = 'var(--border-default)'; }}
            />
          </div>
        ) : (
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <label style={{
                fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
                color: 'var(--text-secondary)',
              }}>
                Target List (one per line or comma-separated)
              </label>
              {parsedBulkInfo.count > 0 && (
                <span style={{
                  fontFamily: 'var(--font-sans)', fontSize: 11, fontWeight: 600,
                  color: 'var(--accent-primary)', backgroundColor: 'var(--accent-subtle)',
                  padding: '2px 8px', borderRadius: 'var(--radius-xs)',
                }}>
                  {parsedBulkInfo.count} {parsedBulkInfo.count === 1 ? 'target' : 'targets'} parsed
                  {parsedBulkInfo.duplicates > 0 && ` (${parsedBulkInfo.duplicates} duplicates removed)`}
                </span>
              )}
            </div>
            <textarea
              ref={bulkTextareaRef}
              rows={6}
              value={bulkTargets}
              onChange={e => { setBulkTargets(e.target.value); setError(null); }}
              placeholder={'api.example.com\nauth.example.com\napp.example.com\n...\n(Paste up to 500 subdomains/domains)'}
              style={{
                width: '100%', padding: '10px 14px', boxSizing: 'border-box',
                fontFamily: 'var(--font-mono)', fontSize: 13, lineHeight: 1.5,
                color: 'var(--text-primary)',
                backgroundColor: 'var(--bg-input)',
                border: `1px solid ${error ? 'var(--danger)' : 'var(--border-default)'}`,
                borderRadius: 'var(--radius-sm)', outline: 'none',
                resize: 'vertical',
                transition: 'border-color var(--transition-fast)',
              }}
              onFocus={e => { if (!error) e.currentTarget.style.borderColor = 'var(--border-focus)'; }}
              onBlur={e => { if (!error) e.currentTarget.style.borderColor = 'var(--border-default)'; }}
            />
          </div>
        )}

        {error && (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6, marginBottom: 16,
          }}>
            <AlertCircle size={13} color="var(--danger)" />
            <span style={{ fontFamily: 'var(--font-sans)', fontSize: 12, color: 'var(--danger)' }}>
              {error}
            </span>
          </div>
        )}

        {/* Schedule Label input */}
        <div>
          <label style={{
            fontFamily: 'var(--font-sans)', fontSize: 12, fontWeight: 500,
            color: 'var(--text-secondary)', display: 'block', marginBottom: 6,
          }}>
            Schedule Name / Label <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span>
          </label>
          <input
            type="text"
            value={label}
            onChange={e => setLabel(e.target.value)}
            placeholder={targetMode === 'bulk' ? "e.g. Weekly Production Subdomains Audit (110 Targets)" : "e.g. Production API Gateway"}
            style={{
              width: '100%', padding: '10px 14px', boxSizing: 'border-box',
              fontFamily: 'var(--font-sans)', fontSize: 13,
              color: 'var(--text-primary)',
              backgroundColor: 'var(--bg-input)',
              border: '1px solid var(--border-default)',
              borderRadius: 'var(--radius-sm)', outline: 'none',
              transition: 'border-color var(--transition-fast)',
            }}
            onFocus={e => (e.currentTarget.style.borderColor = 'var(--border-focus)')}
            onBlur={e => (e.currentTarget.style.borderColor = 'var(--border-default)')}
          />
        </div>
      </div>
    </div>
  );
}
