'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  LayoutDashboard,
  Radar,
  Crosshair,
  Bug,
  FileText,
  CreditCard,
  Settings,
  ShieldAlert,
  Activity,
  Terminal,
} from 'lucide-react';

export default function NotFound() {
  const router = useRouter();
  const [currentPath, setCurrentPath] = useState<string>('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCurrentPath(window.location.pathname);
    }
  }, []);

  const handleGoBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
    } else {
      router.push('/dashboard');
    }
  };

  const quickLinks = [
    { label: 'Security Scans', href: '/dashboard/scans', icon: Radar },
    { label: 'Target Inventory', href: '/dashboard/targets', icon: Crosshair },
    { label: 'Vulnerability Findings', href: '/dashboard/findings', icon: Bug },
    { label: 'Executive Reports', href: '/dashboard/reports', icon: FileText },
    { label: 'Plans & Billing', href: '/dashboard/billing', icon: CreditCard },
    { label: 'Organization Settings', href: '/dashboard/org-settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen w-full bg-[var(--bg-base)] text-[var(--text-primary)] font-sans flex flex-col justify-between relative overflow-hidden select-none">
      
      {/* Background Cyber Grid & Ambient Radial Lighting */}
      <div className="absolute inset-0 pointer-events-none z-0">
        <div
          className="absolute inset-0 opacity-[0.035]"
          style={{
            backgroundImage: `
              linear-gradient(to right, currentColor 1px, transparent 1px),
              linear-gradient(to bottom, currentColor 1px, transparent 1px)
            `,
            backgroundSize: '48px 48px',
          }}
        />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] bg-[var(--accent-primary)] opacity-8 blur-[140px] rounded-full" />
      </div>

      {/* Top Header */}
      <header className="w-full max-w-7xl mx-auto px-6 lg:px-12 py-6 flex items-center justify-between relative z-10">
        <Link href="/dashboard" className="inline-flex items-center no-underline transition-opacity hover:opacity-90">
          <Image
            src="/logo.svg"
            alt="Pentoolkit"
            width={140}
            height={38}
            className="object-contain"
            priority
            unoptimized
          />
        </Link>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs text-[var(--text-muted)] bg-[var(--bg-card)] border border-[var(--border-subtle)] px-3 py-1.5 rounded-full shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-[var(--status-success)] animate-pulse" />
            <span className="font-mono font-medium text-[var(--text-secondary)]">SOC Active</span>
          </div>

          <Link
            href="/dashboard"
            className="text-xs font-bold text-[var(--text-primary)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] px-4 py-2 rounded-xl no-underline transition-all shadow-xs"
          >
            Dashboard
          </Link>
        </div>
      </header>

      {/* Center Immersive 404 Presentation */}
      <main className="flex-1 w-full max-w-5xl mx-auto px-6 py-6 sm:py-10 flex flex-col items-center justify-center text-center relative z-10">
        
        {/* Large Animated Radar Centerpiece */}
        <div className="relative w-full max-w-md h-52 sm:h-60 flex items-center justify-center mb-2">
          
          {/* SVG Animated Sonar Grid */}
          <svg
            className="absolute inset-0 w-full h-full text-[var(--accent-primary)] opacity-25 pointer-events-none"
            viewBox="0 0 400 240"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Concentric Radar Rings */}
            <circle cx="200" cy="120" r="110" stroke="currentColor" strokeWidth="1" strokeDasharray="4 4" className="animate-[spin_40s_linear_infinite]" />
            <circle cx="200" cy="120" r="80" stroke="currentColor" strokeWidth="1.2" opacity="0.6" />
            <circle cx="200" cy="120" r="50" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" className="animate-[spin_25s_linear_infinite_reverse]" />
            
            {/* Crosshairs */}
            <line x1="200" y1="10" x2="200" y2="230" stroke="currentColor" strokeWidth="1" opacity="0.4" />
            <line x1="60" y1="120" x2="340" y2="120" stroke="currentColor" strokeWidth="1" opacity="0.4" />

            {/* Scanning Radar Beam Cone */}
            <g className="origin-[200px_120px] animate-[spin_5s_linear_infinite]">
              <path
                d="M200 120 L310 120 A110 110 0 0 0 277 42 Z"
                fill="url(#radarSweepGlow)"
                opacity="0.6"
              />
            </g>

            {/* Target Detection Nodes */}
            <circle cx="270" cy="80" r="4" fill="var(--status-warning, #f59e0b)" className="animate-ping opacity-75" />
            <circle cx="270" cy="80" r="3" fill="var(--status-warning, #f59e0b)" />

            <circle cx="130" cy="160" r="3" fill="var(--accent-primary, #3b82f6)" className="animate-pulse" />
            <circle cx="260" cy="170" r="3" fill="var(--status-success, #22c55e)" className="animate-pulse" />

            <defs>
              <radialGradient id="radarSweepGlow" cx="200" cy="120" r="110" gradientUnits="userSpaceOnUse">
                <stop stopColor="currentColor" stopOpacity="0.5" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </radialGradient>
            </defs>
          </svg>

          {/* Floating 404 Glassmorphism Hologram */}
          <div className="relative z-10 flex items-center justify-center gap-3 sm:gap-4 animate-[float_4s_ease-in-out_infinite]">
            <span className="font-black text-6xl sm:text-7xl tracking-tighter text-[var(--text-primary)] opacity-90 drop-shadow-md">
              4
            </span>
            <div className="relative w-18 h-18 sm:w-20 sm:h-20 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-strong)] flex items-center justify-center shadow-xl shadow-[var(--accent-primary)]/10">
              <ShieldAlert size={36} className="text-[var(--accent-primary-text)] animate-pulse" />
              <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[var(--status-warning)] animate-ping" />
            </div>
            <span className="font-black text-6xl sm:text-7xl tracking-tighter text-[var(--text-primary)] opacity-90 drop-shadow-md">
              4
            </span>
          </div>
        </div>

        {/* Security Status Pill */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs font-mono font-bold text-[var(--text-secondary)] mb-3 tracking-wider shadow-2xs">
          <span className="w-2 h-2 rounded-full bg-[var(--status-warning)] animate-pulse" />
          <span>HTTP 404 · PACKET_DROPPED_IN_CYBERSPACE</span>
        </div>

        {/* Headline */}
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)] m-0 leading-tight">
          Lost in Cyber Space?
        </h1>

        {/* Description */}
        <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-xl mt-2.5 mb-6">
          Our reconnaissance probes scanned every subnet, but this endpoint vanished into the digital void (or never existed at all).
        </p>

        {/* Active Route Telemetry Bar */}
        {currentPath && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] font-mono text-xs text-[var(--text-muted)] mb-8 shadow-2xs max-w-md truncate">
            <Terminal size={14} className="text-[var(--accent-primary)] flex-shrink-0" />
            <span className="text-[var(--text-secondary)] truncate">
              path: <strong className="text-[var(--text-primary)]">{currentPath}</strong>
            </span>
            <span className="text-[var(--sev-critical-text)] font-semibold flex-shrink-0">[UNRESOLVED]</span>
          </div>
        )}

        {/* Primary Navigation Actions */}
        <div className="flex items-center justify-center flex-wrap gap-3 mb-10 w-full">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 h-11 px-6 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] text-xs font-bold rounded-xl no-underline shadow-md shadow-[var(--accent-primary)]/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <LayoutDashboard size={16} />
            <span>Return to Dashboard</span>
          </Link>

          <button
            type="button"
            onClick={handleGoBack}
            className="inline-flex items-center justify-center gap-2 h-11 px-5 bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-default)] text-xs font-bold rounded-xl cursor-pointer shadow-xs transition-all hover:scale-[1.02] active:scale-[0.98]"
          >
            <ArrowLeft size={16} />
            <span>Back to Previous Page</span>
          </button>
        </div>

        {/* Quick Access Security Hub Navigation */}
        <div className="w-full max-w-3xl border-t border-[var(--border-subtle)] pt-6">
          <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider mb-3">
            Quick Navigation Hub
          </p>
          <div className="flex items-center justify-center flex-wrap gap-2.5">
            {quickLinks.map((link) => {
              const Icon = link.icon;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] hover:border-[var(--accent-border)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] no-underline transition-all shadow-2xs hover:translate-y-[-1px]"
                >
                  <Icon size={14} className="text-[var(--accent-primary-text)]" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </main>

      {/* Bottom Footer Bar */}
      <footer className="w-full max-w-7xl mx-auto px-6 lg:px-12 py-5 flex items-center justify-between text-xs text-[var(--text-muted)] border-t border-[var(--border-subtle)] relative z-10">
        <div className="flex items-center gap-2">
          <Activity size={13} className="text-[var(--status-success)]" />
          <span>Pentoolkit Security Cloud · All Systems Operational</span>
        </div>
        <div className="flex items-center gap-4">
          <Link href="/dashboard/org-settings" className="text-inherit hover:text-[var(--text-primary)] no-underline">
            Support
          </Link>
          <Link href="/terms-and-conditions" className="text-inherit hover:text-[var(--text-primary)] no-underline">
            Terms
          </Link>
          <Link href="/privacy-policy" className="text-inherit hover:text-[var(--text-primary)] no-underline">
            Privacy
          </Link>
        </div>
      </footer>

      {/* CSS Keyframe Animation */}
      <style>{`
        @keyframes float {
          0%, 100% {
            transform: translateY(0px);
          }
          50% {
            transform: translateY(-8px);
          }
        }
      `}</style>
    </div>
  );
}
