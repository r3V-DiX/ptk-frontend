'use client';
// src/app/dashboard/page.tsx
// Thin route wrapper — the entire Executive Security Dashboard (fetching,
// polling, states, and all eight FI-3 sections) lives in DashboardShell.

import { DashboardShell } from '@/features/dashboard/components/DashboardShell';

export default function DashboardPage() {
  return (
    <div className="mx-auto w-full min-w-0 max-w-[1680px] px-1 sm:px-2 lg:px-4">
      <DashboardShell />
    </div>
  );
}
