// Path: src/app/admin/dashboard/_components/DashboardTechnicalDetails.tsx
// Authoritative Pentoolkit V2 Platform Technical Details & Low-Level Infrastructure (FE-V2-PLATFORM-ADMIN-OVERVIEW)

'use client';

import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Terminal } from 'lucide-react';
import type { PlatformHealth } from '@/features/platform-admin/types';

interface DashboardTechnicalDetailsProps {
  health?: PlatformHealth;
}

export function DashboardTechnicalDetails({ health }: DashboardTechnicalDetailsProps) {
  const [isOpen, setIsOpen] = useState(false);

  const brokerDb = health?.celery_queues?.broker_db ?? 1;
  const resultDb = health?.celery_queues?.result_backend_db ?? 4;

  return (
    <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] overflow-hidden shadow-2xs">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-6 py-3.5 flex items-center justify-between text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/50 transition-colors cursor-pointer"
      >
        <span className="flex items-center gap-2.5">
          <Terminal size={15} className="text-indigo-400" />
          <span>Technical Details &amp; Low-Level Infrastructure Specifications</span>
        </span>
        {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
      </button>

      {isOpen && (
        <div className="px-6 py-5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/30 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 text-xs font-mono">
          <div className="space-y-1">
            <span className="text-[10px] uppercase text-[var(--text-muted)] block font-bold">
              Broker Storage
            </span>
            <span className="text-[var(--text-primary)] font-semibold">
              Redis DB {brokerDb} (Queues)
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase text-[var(--text-muted)] block font-bold">
              Result Backend
            </span>
            <span className="text-[var(--text-primary)] font-semibold">
              Redis DB {resultDb} (Results)
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase text-[var(--text-muted)] block font-bold">
              Database Engine
            </span>
            <span className="text-[var(--text-primary)] font-semibold">
              PostgreSQL 16 (Primary)
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase text-[var(--text-muted)] block font-bold">
              Execution Runtime
            </span>
            <span className="text-[var(--text-primary)] font-semibold">
              Celery / Docker Runners
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase text-[var(--text-muted)] block font-bold">
              Tenant Isolation
            </span>
            <span className="text-[var(--text-primary)] font-semibold">
              Org Boundary Guard
            </span>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] uppercase text-[var(--text-muted)] block font-bold">
              Result Expiration
            </span>
            <span className="text-[var(--text-primary)] font-semibold">
              Auto-Purge 24h
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
