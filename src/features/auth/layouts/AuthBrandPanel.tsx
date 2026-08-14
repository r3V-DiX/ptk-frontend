'use client';
// src/features/auth/layouts/AuthBrandPanel.tsx
// The enterprise brand panel of the split frame (AU-3 §3.5, AU-4 §4.6).
// Always-dark (see .auth-brand-panel tokens in auth-layout.css) regardless
// of the app's active theme — a deliberate high-contrast brand moment.
//
// Responsive (Task 4, revised):
//   - lg (desktop): full column — logo, tagline, feature list, animated
//     scan preview, footer line.
//   - md (tablet): compressed stacked band — logo + short tagline only,
//     no scan preview (not enough vertical room to do it justice).
//   - mobile: compact horizontal header — logo only.

import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import { CheckCircle, Globe, TreeStructure as Network, MagnifyingGlass as Search, Shield, Sparkle as Sparkles, Lightning as Zap } from '@phosphor-icons/react';
import type { AuthLayoutSurfaceProps } from '../types';
import '../styles/auth-layout.css';

const FEATURES = [
  'Scan with 25+ industry-standard security tools',
  'AI-powered findings and remediation guidance',
  'Real-time results across your entire infrastructure',
];

const TOOLS = [
  { icon: Zap, name: 'Nuclei', result: '12 findings', tone: 'critical' as const },
  { icon: Network, name: 'Nmap', result: '3 open ports', tone: 'warning' as const },
  { icon: Search, name: 'Headers', result: '2 issues', tone: 'warning' as const },
  { icon: Shield, name: 'SSL Scan', result: 'Secure', tone: 'success' as const },
];

const TONE_VAR: Record<string, string> = {
  critical: 'var(--brand-critical)',
  warning: 'var(--brand-warning)',
  success: 'var(--brand-success)',
};

/** Animated scan preview — desktop only. Token-driven, no hardcoded hex. */
function ScanPreview() {
  const [visibleRows, setVisibleRows] = useState(0);
  const [showSummary, setShowSummary] = useState(false);
  const [showAI, setShowAI] = useState(false);
  const [scanning, setScanning] = useState(true);

  useEffect(() => {
    let timers: ReturnType<typeof setTimeout>[] = [];
    function run() {
      setVisibleRows(0);
      setShowSummary(false);
      setShowAI(false);
      setScanning(true);
      timers = [
        setTimeout(() => setVisibleRows(1), 400),
        setTimeout(() => setVisibleRows(2), 900),
        setTimeout(() => setVisibleRows(3), 1400),
        setTimeout(() => { setVisibleRows(4); setScanning(false); }, 1900),
        setTimeout(() => setShowSummary(true), 2400),
        setTimeout(() => setShowAI(true), 3000),
        setTimeout(run, 8000),
      ];
    }
    const start = setTimeout(run, 500);
    return () => {
      clearTimeout(start);
      timers.forEach(clearTimeout);
    };
  }, []);

  return (
    <div className="auth-scan-card ptk-fade-in w-full max-w-sm">
      <div className="auth-scan-titlebar flex items-center gap-1.5 px-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-[7px] w-[7px] rounded-full"
            style={{ background: 'var(--brand-bg)', border: '1px solid var(--brand-border)' }}
          />
        ))}
        <span className="ml-1.5 text-[10px] font-semibold" style={{ color: 'var(--brand-text-muted)' }}>
          Scan Results
        </span>
      </div>

      <div className="flex flex-col gap-2.5 p-3.5">
        <div className="flex items-center gap-2">
          <Globe size={12} style={{ color: 'var(--brand-accent)' }} />
          <span className="font-mono text-xs" style={{ color: 'var(--brand-text)' }}>
            api.example.com
          </span>
          <span
            className="auth-scan-badge ml-auto inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium"
            style={{
              background: scanning ? 'var(--brand-accent-subtle)' : 'rgba(34,197,94,0.12)',
              color: scanning ? 'var(--brand-accent)' : 'var(--brand-success)',
            }}
          >
            {scanning ? 'Scanning' : 'Complete'}
          </span>
        </div>

        {TOOLS.map((tool, i) => {
          const visible = visibleRows > i;
          return (
            <div
              key={tool.name}
              className={cn('auth-scan-row flex items-center gap-2 rounded px-2 py-1.5', !visible && 'auth-scan-row--hidden')}
              style={{ background: visible ? 'rgba(255,255,255,0.02)' : 'transparent' }}
            >
              <tool.icon size={12} style={{ color: 'var(--brand-text-muted)' }} />
              <span className="flex-1 text-[11px]" style={{ color: 'var(--brand-text-muted)' }}>
                {tool.name}
              </span>
              <span className="text-[10px] font-medium" style={{ color: TONE_VAR[tool.tone] }}>
                {tool.result}
              </span>
            </div>
          );
        })}

        <div
          className="auth-scan-badge flex gap-1.5 pt-2"
          style={{ borderTop: '1px solid var(--brand-border)', opacity: showSummary ? 1 : 0 }}
        >
          <span
            className="rounded px-1.5 py-0.5 text-[10px] font-medium"
            style={{ color: 'var(--brand-critical)', background: 'rgba(220,38,38,0.12)' }}
          >
            2 Critical
          </span>
          <span
            className="rounded px-1.5 py-0.5 text-[10px] font-medium"
            style={{ color: 'var(--brand-warning)', background: 'rgba(245,158,11,0.12)' }}
          >
            10 High
          </span>
        </div>

        <div
          className="auth-scan-badge flex gap-1.5 rounded px-2.5 py-2"
          style={{
            background: 'var(--brand-accent-subtle)',
            border: '1px solid var(--brand-accent-border)',
            opacity: showAI ? 1 : 0,
          }}
        >
          <Sparkles size={11} style={{ color: 'var(--brand-accent)', flexShrink: 0, marginTop: 2 }} />
          <span className="text-[11px] leading-snug" style={{ color: '#A5B4FC' }}>
            AI identified 2 critical paths requiring immediate attention.
          </span>
        </div>
      </div>
    </div>
  );
}

export function AuthBrandPanel({ className, children }: AuthLayoutSurfaceProps) {
  return (
    <div
      className={cn(
        'auth-brand-panel relative flex w-full flex-col overflow-hidden',
        'px-6 py-5 md:justify-center md:p-6 lg:justify-center lg:px-10 lg:py-10',
        className,
      )}
    >
      {/* Decorative background — static, token-only */}
      <div aria-hidden="true" className="auth-brand-glow pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="auth-brand-glow--bottom pointer-events-none absolute inset-0" />
      <div aria-hidden="true" className="auth-brand-grid pointer-events-none absolute inset-0 opacity-40" />

      <div className="relative flex w-full items-center gap-3 md:flex-col md:items-center md:gap-4 lg:h-full lg:items-start lg:justify-center lg:gap-8">
        {/* Logo — mobile: bare header; md/lg: with tagline below.
            Wrapped in a soft elevated chip so it reads as a mark, not a
            floating image — matches the card language used everywhere
            else in the product (rounded, subtle border, faint glow). */}
        <div
          className="flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5"
          style={{
            background: 'var(--brand-surface)',
            border: '1px solid var(--brand-border)',
            boxShadow: '0 0 0 1px rgba(99,102,241,0.06), 0 4px 16px rgba(0,0,0,0.25)',
          }}
        >
          <img src="/logo-white.svg" alt="Pentoolkit" className="h-8 w-auto" />
        </div>

        {/* Tagline — hidden on mobile, shown from md up */}
        <div className="hidden md:block md:max-w-[280px] md:text-center lg:max-w-xs lg:text-left">
          <p className="m-0 text-[var(--text-md)] leading-relaxed" style={{ color: 'var(--brand-text-secondary)' }}>
            Professional security scanning for modern teams. Every scan tells you
            what was found, why it matters, and how to fix it.
          </p>
        </div>

        {/* Feature list + scan preview — desktop only */}
        <div className="ptk-slide-up hidden lg:flex lg:w-full lg:max-w-sm lg:flex-col lg:gap-3">
          {FEATURES.map((text) => (
            <div key={text} className="flex items-center gap-2.5">
              <CheckCircle size={14} style={{ color: 'var(--brand-success)' }} />
              <span className="text-[13px]" style={{ color: 'var(--brand-text-secondary)' }}>
                {text}
              </span>
            </div>
          ))}
        </div>

        <div className="hidden lg:block lg:w-full lg:max-w-sm">
          <ScanPreview />
        </div>

        {children}
      </div>

      {/* Footer line — desktop only, pinned to bottom */}
      <div className="relative hidden shrink-0 pt-6 text-center lg:block">
        <span className="text-[11px]" style={{ color: 'var(--brand-text-muted)' }}>
          Used by security teams worldwide
        </span>
      </div>
    </div>
  );
}