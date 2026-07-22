'use client';

// ─── Copilot State Components ─────────────────────────────────────────────────
// ThinkingSequence — context-aware animated steps
// ErrorMessage     — retry state
// NoDataMessage    — onboarding / empty state

import Link from 'next/link';
import { AlertTriangle, RefreshCw, Zap } from 'lucide-react';
import { CopilotAvatar } from './CopilotHeader';
import type { PageKind } from '@/lib/shell/context-engine';
import { getThinkingSteps } from './copilot-types';

// ─── ThinkingSequence ─────────────────────────────────────────────────────────

interface ThinkingProps {
  step:     number;  // 0–3 (matches step timer in drawer)
  pageKind: PageKind;
}

export function ThinkingSequence({ step, pageKind }: ThinkingProps) {
  const steps = getThinkingSteps(pageKind);
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
      <CopilotAvatar size={28} status="thinking" />
      <div style={{ flex: 1, paddingTop: 2 }}>
        {/* Bouncing dots */}
        <div style={{ display: 'flex', gap: 3, alignItems: 'center', marginBottom: 10 }}>
          {[0, 1, 2].map(i => (
            <span key={i} style={{
              width: 5, height: 5, borderRadius: '50%',
              background: 'var(--accent-primary)',
              animation: `copilot-dot 1.4s ease ${i * 0.18}s infinite`,
            }} />
          ))}
        </div>
        {/* Step list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {steps.map((label, i) => {
            const done    = i < step;
            const current = i === step;
            return (
              <div key={label} style={{
                display: 'flex', alignItems: 'center', gap: 7,
                opacity: i <= step ? 1 : 0.25,
                transition: 'opacity 0.35s ease',
              }}>
                {/* Step indicator */}
                <span style={{
                  width: 14, height: 14, borderRadius: '50%', flexShrink: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  background: done    ? 'var(--status-success-bg)'
                             : current ? 'var(--accent-subtle)'
                             : 'transparent',
                  border: `1px solid ${done    ? 'var(--success-border)'
                                      : current ? 'var(--accent-border)'
                                      : 'var(--border-subtle)'}`,
                  transition: 'all 0.35s ease',
                }}>
                  {done && (
                    <svg width="8" height="8" viewBox="0 0 8 8">
                      <path d="M1 4l2 2 4-4" stroke="var(--status-success)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
                    </svg>
                  )}
                  {current && (
                    <span style={{
                      width: 4, height: 4, borderRadius: '50%',
                      background: 'var(--accent-primary)',
                      animation: 'ptk-pulse 1s ease infinite',
                    }} />
                  )}
                </span>
                <span style={{
                  fontSize: 'var(--text-xs)',
                  color: i <= step ? 'var(--text-secondary)' : 'var(--text-muted)',
                  transition: 'color 0.35s ease',
                }}>
                  {label}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── ErrorMessage ─────────────────────────────────────────────────────────────

interface ErrorProps {
  msg:     string;
  onRetry: () => void;
}

export function ErrorMessage({ msg, onRetry }: ErrorProps) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', animation: 'ptk-slide-up 0.22s ease' }}>
      <CopilotAvatar size={28} status="error" />
      <div style={{
        flex: 1, padding: '11px 13px', borderRadius: 'var(--radius-lg)',
        background: 'var(--bg-elevated)', border: '1px solid var(--border-default)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 6 }}>
          <AlertTriangle size={12} color="var(--status-error)" />
          <span style={{
            fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)',
            color: 'var(--text-primary)',
          }}>
            I couldn&apos;t complete the analysis
          </span>
        </div>
        <p style={{
          margin: '0 0 10px',
          fontSize: 'var(--text-xs)', color: 'var(--text-muted)',
          lineHeight: 'var(--leading-relaxed)',
        }}>
          {msg || 'Something went wrong. Please try again in a moment.'}
        </p>
        <button
          onClick={onRetry}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            fontSize: 'var(--text-xs)', fontWeight: 'var(--font-medium)',
            color: 'var(--accent-primary)', background: 'var(--accent-subtle)',
            border: '1px solid var(--accent-border)', borderRadius: 'var(--radius-sm)',
            cursor: 'pointer', padding: '5px 11px',
            fontFamily: 'var(--font-sans)',
            transition: 'opacity var(--transition-fast)',
          }}
        >
          <RefreshCw size={10} strokeWidth={2} /> Try again
        </button>
      </div>
    </div>
  );
}

// ─── NoDataMessage ────────────────────────────────────────────────────────────

export function NoDataMessage({ onClose }: { onClose: () => void }) {
  return (
    <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start', animation: 'ptk-slide-up 0.25s ease' }}>
      <CopilotAvatar size={28} status="live" />
      <div style={{ flex: 1, paddingTop: 3 }}>
        <p style={{
          margin: '0 0 8px',
          fontSize: 'var(--text-sm)', color: 'var(--text-primary)',
          lineHeight: 'var(--leading-relaxed)',
        }}>
          Hi there 👋 I&apos;m your Pentoolkit Security Copilot.
        </p>
        <p style={{
          margin: '0 0 10px',
          fontSize: 'var(--text-xs)', color: 'var(--text-secondary)',
          lineHeight: 'var(--leading-relaxed)',
        }}>
          I analyse vulnerabilities, explain risk, prioritise remediation, and help you
          investigate findings — like an experienced security engineer at your side.
        </p>
        <p style={{
          margin: '0 0 14px',
          fontSize: 'var(--text-xs)', color: 'var(--text-muted)',
          lineHeight: 'var(--leading-relaxed)',
        }}>
          Run your first scan to get started.
        </p>
        <Link
          href="/dashboard/scans/new"
          onClick={onClose}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 6,
            padding: '8px 14px', borderRadius: 'var(--radius-md)',
            backgroundColor: 'var(--accent-primary)', color: 'var(--text-inverse)',
            fontSize: 'var(--text-xs)', fontWeight: 'var(--font-semibold)',
            textDecoration: 'none', transition: 'opacity var(--transition-fast)',
          }}
        >
          <Zap size={11} /> Start first scan
        </Link>
      </div>
    </div>
  );
}
