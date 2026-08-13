'use client';
// src/app/dashboard/page.tsx
// Thin route wrapper — the entire Executive Security Dashboard (fetching,
// polling, states, and all eight FI-3 sections) lives in DashboardShell.

import { DashboardShell } from '@/features/dashboard/components/DashboardShell';

export default function DashboardPage() {
  return (
    <div className="mx-auto w-full min-w-0 max-w-[var(--content-max-width-wide)]">
      <DashboardShell />
    </div>
  );
}
