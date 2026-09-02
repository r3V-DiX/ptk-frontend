'use client';
// src/features/dashboard/components/DashboardSkeleton.tsx
// FI-3 loading skeleton + first-run empty state. Both mirror the new
// executive layout and are built purely from Tailwind utilities + FI-1
// tokens (animate-pulse is reduced-motion gated by the global block).

import { useState, useRef, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Play,
  Plus,
  Users,
  Calendar,
  CheckCircle2,
  Circle,
  Sparkles,
  Sliders,
  Crosshair,
  ScanSearch,
  FileText,
  Layers,
  ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useAuth } from '@/contexts/auth-context';

function SkeletonBlock({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn('animate-pulse rounded-md bg-[var(--bg-elevated)]', className)} />;
}

export function DashboardSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true" aria-label="Loading dashboard">
      {/* 1 · Executive hero */}
      <SkeletonBlock className="h-64 rounded-2xl" />

      {/* Quick actions toolbar */}
      <SkeletonBlock className="h-12 rounded-xl" />

      {/* 2 · Needs attention (tri-column panel) */}
      <SkeletonBlock className="h-56 rounded-2xl" />

      {/* 3 · KPI strip */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonBlock key={`kpi-${i}`} className="h-24 rounded-2xl" />
        ))}
      </div>

      {/* Scan Health & Coverage */}
      <div className="grid gap-4 md:grid-cols-2">
        <SkeletonBlock className="h-48 rounded-2xl" />
        <SkeletonBlock className="h-48 rounded-2xl" />
      </div>

      {/* 4 · Risk distribution */}
      <div className="grid gap-4 lg:grid-cols-2">
        <SkeletonBlock className="h-64 rounded-2xl" />
        <SkeletonBlock className="h-64 rounded-2xl" />
        <SkeletonBlock className="h-56 rounded-2xl lg:col-span-2" />
      </div>

      {/* 5 · Activity + Intelligence */}
      <div className="grid gap-4 lg:grid-cols-2">
        <SkeletonBlock className="h-80 rounded-2xl" />
        <SkeletonBlock className="h-80 rounded-2xl" />
      </div>

      {/* 6 · Recent Reports */}
      <SkeletonBlock className="h-44 rounded-2xl" />

      {/* 7 · Plan & Usage */}
      <SkeletonBlock className="h-36 rounded-2xl" />
    </div>
  );
}

export function DashboardNoWorkspace({ fullName }: { fullName: string }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-6 shadow-xs">
        <h1 className="text-xl font-bold tracking-tight text-[var(--text-primary)]">
          Welcome, <span className="text-[var(--accent-primary)]">{fullName || 'Operator'}</span>
        </h1>
        <p className="mt-1 text-xs text-[var(--text-muted)]">
          You don&apos;t have an active organization workspace yet, so there&apos;s nothing to scan against.
        </p>
      </div>

      <div className="flex flex-col gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-subtle)] p-6 shadow-xs">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">No active workspace</h2>
        <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
          Targets, scans, and findings are scoped to an organization workspace. Create or join an
          organization to start tracking assets.
        </p>
      </div>
    </div>
  );
}

export { DashboardEmpty } from './DashboardEmpty';

